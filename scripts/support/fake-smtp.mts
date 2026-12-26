// A mail server that delivers nothing, for the tests and for `pnpm dev:mailbox`.
import { once } from "node:events";
import { type AddressInfo, createServer, type Socket } from "node:net";

/**
 * What the server does with a mail: takes it, refuses the recipient, goes silent when a client
 * connects, or takes the whole mail and then keeps the client waiting for the answer.
 */
export type SmtpMode = "accept" | "refuse" | "silent" | "no_answer";

export type FakeMail = { from: string; to: string[]; raw: string };

export async function startSmtp({
  mode = "accept",
  port = 0,
  onMail = () => {},
}: { mode?: SmtpMode; port?: number; onMail?: (mail: FakeMail) => void } = {}) {
  const sockets = new Set<Socket>();
  const smtp = { mode, port, close };
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket)).on("error", () => socket.destroy());
    serve(socket);
  });

  function serve(socket: Socket) {
    let buffer = "";
    let mail: FakeMail = { from: "", to: [], raw: "" };
    let inData = false;
    const say = (line: string) => void socket.write(`${line}\r\n`);
    const address = (line: string) => /<([^>]*)>/.exec(line)?.[1] ?? "";
    if (smtp.mode !== "silent") say("220 fake.example.com ESMTP");
    socket.setEncoding("utf8").on("data", (chunk: string) => {
      buffer += chunk;
      for (;;) {
        const end = inData ? "\r\n.\r\n" : "\r\n";
        const at = buffer.indexOf(end);
        if (at < 0) return;
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + end.length);
        if (inData) {
          inData = false;
          if (smtp.mode === "no_answer") {
            // Never quiet for long, so that only a limit on the whole time ends it.
            const waiting = setInterval(say, 500, "250-2.0.0 Wait");
            socket.on("close", () => clearInterval(waiting));
            return;
          }
          onMail({ ...mail, raw: line.replace(/^\.\./gm, ".") });
          mail = { from: "", to: [], raw: "" };
          say("250 2.0.0 Ok: queued as FAKE");
        } else if (/^(EHLO|HELO)/i.test(line)) say("250 fake.example.com");
        else if (/^MAIL FROM/i.test(line)) {
          mail.from = address(line);
          say("250 2.1.0 Ok");
        } else if (/^RCPT TO/i.test(line)) {
          // Real servers repeat the address too.
          if (smtp.mode === "refuse") say(`550 5.1.1 <${address(line)}> no such mailbox`);
          else {
            mail.to.push(address(line));
            say("250 2.1.5 Ok");
          }
        } else if (/^DATA/i.test(line)) {
          inData = true;
          say("354 End data with <CR><LF>.<CR><LF>");
        } else if (/^QUIT/i.test(line)) socket.end("221 2.0.0 Bye\r\n");
        else if (/^STARTTLS/i.test(line)) say("502 5.5.1 Not supported");
        else say("250 2.0.0 Ok");
      }
    });
  }

  async function close() {
    for (const socket of sockets) socket.destroy();
    if (server.listening) await new Promise((resolve) => server.close(resolve));
  }

  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  smtp.port = (server.address() as AddressInfo).port;
  return smtp;
}
