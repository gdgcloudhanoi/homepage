import { z } from "zod";

const tokenSchema = z.object({ access_token: z.string().min(1), expires_in: z.number() });

/**
 * Access tokens of the service account the site runs as, from the metadata server that every
 * Google Cloud runtime has. The MongoDB driver signs in the same way. No key file is involved.
 */
export function metadataToken(origin = "http://metadata.google.internal"): () => Promise<string> {
  let current: { token: string; until: number } | undefined;
  return async () => {
    if (current && Date.now() < current.until) return current.token;
    const response = await fetch(
      `${origin}/computeMetadata/v1/instance/service-accounts/default/token`,
      {
        headers: { "Metadata-Flavor": "Google" },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5_000),
      },
    );
    if (!response.ok) throw new Error(`the metadata server answered ${response.status}`);
    const { access_token, expires_in } = tokenSchema.parse(await response.json());
    // The metadata server hands out a new token during the last five minutes of the old one.
    current = { token: access_token, until: Date.now() + (expires_in - 240) * 1000 };
    return access_token;
  };
}
