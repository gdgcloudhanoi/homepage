// Makes a ticket key pair for this machine, in the format of section 4 of the backend's
// docs/TICKET.md. Run with `pnpm dev:ticket-key` to print it, or with `--write` to add the private
// key to .env. The keys of production are made on their own, never with this.
import { generateKeyPairSync } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: { id: { type: "string", default: "dev1" }, write: { type: "boolean", default: false } },
});
if (!/^[a-z0-9]{1,8}$/.test(values.id)) {
  throw new Error("--id must be 1 to 8 characters out of a-z and 0-9");
}

const { d, x } = generateKeyPairSync("ed25519").privateKey.export({ format: "jwk" });
const privateLine = `TICKET_PRIVATE_KEY=${values.id}:${d}`;
const publicLine = `TICKET_PUBLIC_KEY=${values.id}:${x}`;

if (values.write) {
  const file = path.resolve(import.meta.dirname, "..", ".env");
  const env = await readFile(file, "utf8").catch(() => "");
  if (/^TICKET_PRIVATE_KEY=\S/m.test(env)) {
    console.error("Refused: .env already has a TICKET_PRIVATE_KEY. Tickets in use depend on it.");
    process.exitCode = 1;
  } else {
    const kept = env.replace(/^TICKET_PRIVATE_KEY=[^\S\n]*\n?/m, "").replace(/\n?$/, env ? "\n" : "");
    await writeFile(file, `${kept}${privateLine}\n`, { mode: 0o600 });
    console.log(`The private key is in .env. For the backend and cms on this machine:\n${publicLine}`);
  }
} else {
  console.log(`${privateLine}\n${publicLine}`);
}
