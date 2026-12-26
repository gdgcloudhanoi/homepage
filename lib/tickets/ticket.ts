/**
 * Event tickets, format 1: `T1.<key id>.<event id>.<registration id>.<signature>`.
 *
 * docs/TICKET.md is the contract and docs/ticket-vectors.json its test data. Only web-standard APIs
 * are used, so homepage (sign) and cms (verify in the browser) can copy this file as it is.
 */

export type Ticket = { keyId: string; eventId: string; registrationId: string };

export type TicketProblem =
  /** Not a format 1 ticket: damaged, or one of the old site's. */
  | 'malformed'
  /** A later format than this code knows. */
  | 'unsupported_version'
  /** Signed with a key that is not, or no longer, accepted. */
  | 'unknown_key'
  /** Changed after it was signed, or signed by someone else. */
  | 'bad_signature'
  /** Genuine, but for another event. */
  | 'wrong_event';

export type TicketResult =
  { ok: true; ticket: Ticket } | { ok: false; problem: TicketProblem };

const MAX_LENGTH = 200;
const UUID =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const KEY_ID = '[a-z0-9]{1,8}';
const EVENT_ID = '(?=[a-z0-9-]{1,64}\\.)[a-z0-9]+(?:-[a-z0-9]+)*';
const FORMAT = new RegExp(
  `^(T1\\.(${KEY_ID})\\.(${EVENT_ID})\\.(${UUID}))\\.([\\w-]{86})$`,
);

/** Keys by id: `{ k1: '<raw 32-byte public key, base64url>' }`. */
export type TicketPublicKeys = Readonly<Record<string, string>>;

/** The signature and the event only: whether the registration exists is the database's to say. */
export async function verifyTicket(
  text: string,
  { keys, eventId }: { keys: TicketPublicKeys; eventId: string },
): Promise<TicketResult> {
  const fail = (problem: TicketProblem): TicketResult => ({
    ok: false,
    problem,
  });
  if (text.length > MAX_LENGTH) return fail('malformed');
  const match = FORMAT.exec(text);
  if (!match)
    return fail(
      /^T(?!1\.)[1-9]\d*\./.test(text) ? 'unsupported_version' : 'malformed',
    );

  const [, signed, keyId, ticketEvent, registrationId, encodedSignature] =
    match;
  const signature = fromBase64Url(encodedSignature);
  // 86 characters hold 4 bits more than 64 bytes: one signature has one spelling.
  if (toBase64Url(signature) !== encodedSignature) return fail('malformed');
  if (!Object.hasOwn(keys, keyId)) return fail('unknown_key');

  const key = await crypto.subtle.importKey(
    'raw',
    fromBase64Url(keys[keyId]),
    'Ed25519',
    false,
    ['verify'],
  );
  const valid = await crypto.subtle.verify(
    'Ed25519',
    key,
    signature,
    new TextEncoder().encode(signed),
  );
  if (!valid) return fail('bad_signature');
  if (ticketEvent !== eventId) return fail('wrong_event');
  return { ok: true, ticket: { keyId, eventId: ticketEvent, registrationId } };
}

/** `privateKey` is the raw 32-byte Ed25519 seed, base64url. Only homepage has one. */
export async function signTicket(
  { keyId, eventId, registrationId }: Ticket,
  privateKey: string,
): Promise<string> {
  const signed = `T1.${keyId}.${eventId}.${registrationId}`;
  const seed = fromBase64Url(privateKey);
  if (seed.length !== 32)
    throw new TypeError('The private key must be 32 bytes');
  // WebCrypto takes a private key as PKCS#8: this prefix, then the seed.
  const prefix = [
    0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70,
    0x04, 0x22, 0x04, 0x20,
  ];
  const key = await crypto.subtle.importKey(
    'pkcs8',
    new Uint8Array([...prefix, ...seed]),
    'Ed25519',
    false,
    ['sign'],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign('Ed25519', key, new TextEncoder().encode(signed)),
  );
  const text = `${signed}.${toBase64Url(signature)}`;
  if (!FORMAT.test(text))
    throw new TypeError(
      'The key id, event id or registration id has a wrong format',
    );
  return text;
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
