import "server-only";

import { MongoClient, type MongoClientOptions } from "mongodb";

import { type AllowedCollection, type CollectionName, operations } from "./collections";
import { requireDatabaseUri } from "./config";

export const clientOptions = {
  appName: "homepage",
  // Firestore has no retryable writes.
  retryWrites: false,
  // `undefined` would be stored as null, and nothing here is ever null.
  ignoreUndefined: true,
  // Few and short queries, on many small instances.
  maxPoolSize: 5,
  maxIdleTimeMS: 60_000,
  // Someone is waiting for the page: fail rather than hang.
  serverSelectionTimeoutMS: 5_000,
  connectTimeoutMS: 5_000,
  socketTimeoutMS: 10_000,
  waitQueueTimeoutMS: 5_000,
} satisfies MongoClientOptions;

// On globalThis: proxy.ts is a bundle of its own, and a dev reload runs this module again. Both
// have to find the client of this process instead of opening another.
const key = Symbol.for("gdgcloudhanoi.homepage.mongodb");
const outageKey = Symbol.for("gdgcloudhanoi.homepage.mongodb.outage");
const shared = globalThis as {
  [key]?: { uri: string; client: MongoClient };
  [outageKey]?: { uri: string; until: number };
};

// Finding out that the database cannot be reached takes five seconds, and one page can need it
// twice: in proxy.ts and to render. So after that, queries fail at once for a moment.
const OUTAGE_PAUSE = 3_000;

/** Remembers that the database could not be reached. For lib/db/errors.ts. */
export function noteFailure(error: unknown) {
  const { name } = error as { name?: string };
  if (name !== "MongoServerSelectionError" && name !== "MongoNetworkTimeoutError") return;
  shared[outageKey] = { uri: requireDatabaseUri(), until: Date.now() + OUTAGE_PAUSE };
}

function getClient() {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    throw new Error("the database must not be used while building");
  }
  const uri = requireDatabaseUri();
  const outage = shared[outageKey];
  if (outage?.uri === uri && Date.now() < outage.until) {
    throw new Error("the database could not be reached a moment ago");
  }
  const current = shared[key];
  if (current?.uri === uri) return current.client;
  void current?.client.close();
  // Connects at the first query.
  const client = new MongoClient(uri, clientOptions);
  shared[key] = { uri, client };
  // A client whose first connection fails stays closed for good: the next query needs another.
  client.once("topologyClosed", () => {
    if (shared[key]?.client === client) delete shared[key];
  });
  return client;
}

/** A collection with nothing but the operations allowed on it. The only way to the database. */
export function collection<N extends CollectionName>(name: N): AllowedCollection<N> {
  if (!Object.hasOwn(operations, name)) throw new Error(`collection ${name} is off limits`);
  const target = getClient().db().collection(name) as unknown as Record<string, () => unknown>;
  return Object.fromEntries(
    operations[name].map((operation) => [operation, target[operation].bind(target)]),
  ) as unknown as AllowedCollection<N>;
}

/** For lib/db/transaction.ts. */
export const startSession = () => getClient().startSession();

/**
 * Whether the database is on this machine, as the driver reads the address and not as it looks.
 * False without a usable address.
 */
export function isLocalDatabase(): boolean {
  try {
    // A client that never connects: the shared one is refused for a moment after an outage.
    const { hosts, srvHost, proxyHost } = new MongoClient(requireDatabaseUri(), clientOptions).options;
    const isLocal = ({ host }: { host?: string }) => host === "localhost" || host === "127.0.0.1";
    return !srvHost && !proxyHost && hosts.length > 0 && hosts.every(isLocal);
  } catch {
    return false;
  }
}

/** For tests and scripts that have to exit. */
export async function closeDatabase() {
  const current = shared[key];
  delete shared[key];
  delete shared[outageKey];
  await current?.client.close();
}
