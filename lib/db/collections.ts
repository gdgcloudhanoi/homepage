import type { Collection } from "mongodb";

/**
 * Everything this site may do in the database it shares with the backend: section 2 of the
 * backend's docs/DATA.md. The database account can reach every collection, so this list is the
 * only limit. `faces`, `face_searches` and `settings` are allowed there too, and left out until
 * something needs them.
 */
export const operations = {
  photos: ["find", "findOne", "aggregate"],
  links: ["findOne", "updateOne"],
  events: ["find", "findOne", "updateOne"],
  registrations: ["insertOne"],
  emails: ["insertOne"],
  rate_limits: ["findOneAndUpdate", "updateOne"],
} as const satisfies Record<string, readonly (keyof Collection)[]>;

export type CollectionName = keyof typeof operations;

/** Fields without a value are `undefined`, which the client leaves out of the document. */
export type RegistrationDocument = {
  _id: string;
  eventId: string;
  email: string;
  name: string;
  phone?: string;
  birthYear?: number;
  company?: string;
  title?: string;
  linkedin?: string;
  gender?: string;
  role?: string;
  level?: string;
  topics: string[];
  laptop?: boolean;
  question?: string;
  terms: boolean;
  updates: boolean;
  createdAt: Date;
};

export type EmailDocument = {
  _id: string;
  kind: "registration";
  to: string;
  eventId: string;
  subject: string;
  text: string;
  html: string;
  messageId?: string;
  response?: string;
  sentAt: Date;
};

/** Only the fields that queries here name. Documents are checked with Zod after reading. */
type Documents = {
  photos: {
    _id: string;
    capturedAt?: Date;
    uploadedAt: Date;
    hidden: boolean;
    pinned?: number;
    group?: string;
  };
  links: { _id: string; clicks: number };
  events: { _id: string; registrationCount: number };
  registrations: RegistrationDocument;
  emails: EmailDocument;
  rate_limits: { _id: string; scope: string; count: number; expiresAt: Date };
};

export type AllowedCollection<N extends CollectionName> = Pick<
  Collection<Documents[N]>,
  (typeof operations)[N][number]
>;
