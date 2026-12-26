// A mailbox for development: takes every mail the site sends and saves it to .mail/ instead of
// delivering it. Run with `pnpm dev:mailbox`, with SMTP_ENDPOINT and SMTP_PORT of .env.example.
//   --refuse      refuses every recipient
//   --hang        takes the mail and never answers, so the site gives up
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import PostalMime from "postal-mime";

import { type FakeMail, startSmtp } from "./support/fake-smtp.mts";

const { values } = parseArgs({
  options: {
    port: { type: "string", default: process.env.SMTP_PORT || "1025" },
    refuse: { type: "boolean", default: false },
    hang: { type: "boolean", default: false },
  },
});
const folder = path.resolve(import.meta.dirname, "..", ".mail");

async function save({ to, raw }: FakeMail) {
  const { subject, text = "", html = "" } = await PostalMime.parse(raw);
  const name = new Date().toISOString().replace(/\W/g, "-");
  await mkdir(folder, { recursive: true });
  await Promise.all(
    Object.entries({ eml: raw, txt: text, html }).map(([type, content]) =>
      writeFile(path.join(folder, `${name}.${type}`), content),
    ),
  );
  console.log(`\n${subject}\n  to:     ${to.join(", ")}\n  file:   ${path.join(folder, name)}.html`);
  // The mail names the real site. The same page is on this machine.
  const ticket = /https:\/\/[^/\s]+(\/events\/\S+\?ticket=\S+)/.exec(text)?.[1];
  if (ticket) console.log(`  ticket: http://localhost:${process.env.PORT || 3000}${ticket}`);
}

const smtp = await startSmtp({
  port: Number(values.port),
  mode: values.refuse ? "refuse" : values.hang ? "no_answer" : "accept",
  onMail: (mail) => void save(mail).catch((error) => console.error("Not saved:", error)),
});
console.log(`Mailbox on 127.0.0.1:${smtp.port} (${smtp.mode}), mails in ${folder}. Ctrl+C stops it.`);
