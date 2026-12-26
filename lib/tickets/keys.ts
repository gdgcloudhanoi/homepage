import "server-only";

import { createPrivateKey, createPublicKey } from "node:crypto";

import { ConfigError } from "../config-error";
import type { TicketPublicKeys } from "./ticket";

export type TicketKeys = {
  keyId: string;
  /** Never leaves the server, not even in an error. */
  privateKey: string;
  /** The key above and the older ones of TICKET_PUBLIC_KEY. */
  publicKeys: TicketPublicKeys;
};

/** The public halves of the keys in the backend's docs/ticket-vectors.json. Everyone has both. */
const SAMPLE_KEYS = [
  "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo",
  "PUAXw-hDiVqStwqnTRt-vJyYLM8uxJaMwM1V8Sr0Zgw",
];

let current: { source: string; keys: TicketKeys } | undefined;

/** Reads and checks the keys once. The format is that of section 4 of docs/TICKET.md. */
export function ticketKeys(): TicketKeys {
  const own = process.env.TICKET_PRIVATE_KEY?.trim() ?? "";
  const older = process.env.TICKET_PUBLIC_KEY?.trim() ?? "";
  const source = `${own}\n${older}`;
  if (current?.source !== source) current = { source, keys: parse(own, older) };
  return current.keys;
}

function parse(own: string, older: string): TicketKeys {
  if (!own) throw new ConfigError("TICKET_PRIVATE_KEY is not set");
  const { keyId, key: privateKey } = readKey("TICKET_PRIVATE_KEY", own);
  const publicKeys: Record<string, string> = { [keyId]: publicHalf(privateKey) };
  for (const entry of older ? older.split(",") : []) {
    const { keyId: id, key } = readKey("TICKET_PUBLIC_KEY", entry.trim());
    if (Object.hasOwn(publicKeys, id) && publicKeys[id] !== key) {
      throw new ConfigError("TICKET_PUBLIC_KEY has another key under an id that is already used");
    }
    publicKeys[id] = key;
  }
  if (
    process.env.NODE_ENV !== "test" &&
    Object.values(publicKeys).some((key) => SAMPLE_KEYS.includes(key))
  ) {
    throw new ConfigError("TICKET_PRIVATE_KEY and TICKET_PUBLIC_KEY must not be the sample keys");
  }
  return { keyId, privateKey, publicKeys };
}

function readKey(variable: string, text: string) {
  const [, keyId, key] = /^([a-z0-9]{1,8}):([\w-]{43})$/.exec(text) ?? [];
  // 43 characters hold 2 bits more than 32 bytes: one key has one spelling.
  if (!key || Buffer.from(key, "base64url").toString("base64url") !== key) {
    throw new ConfigError(`${variable} must be <key id>:<32 bytes in base64url>`);
  }
  return { keyId, key };
}

function publicHalf(privateKey: string): string {
  // PKCS#8: this prefix, then the seed.
  const prefix = Buffer.from("302e020100300506032b657004220420", "hex");
  const der = Buffer.concat([prefix, Buffer.from(privateKey, "base64url")]);
  const key = createPrivateKey({ key: der, format: "der", type: "pkcs8" });
  return createPublicKey(key).export({ format: "jwk" }).x!;
}
