import { io } from "next/cache";

/**
 * The Google Analytics ID for lib/analytics.ts. Asked for by the browser, so that one build serves
 * every deployment and the pages stay prerendered. It is public: gtag.js has it in its address.
 */
export async function GET() {
  await io();
  const id = process.env.GA_MEASUREMENT_ID?.trim();
  const isValid = !!id && /^G-[A-Z0-9]+$/.test(id);
  if (id && !isValid) console.error("[analytics] GA_MEASUREMENT_ID is ignored: it must look like G-XXXXXXXXXX");
  return Response.json(
    { measurementId: isValid ? id : null },
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
