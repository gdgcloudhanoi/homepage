import { type CommandStartedEvent, type Document, MongoClient } from "mongodb";

/** The indexes these queries may count on: a copy of the backend's, and contract.test.ts compares. */
export const photoIndexes: { key: Record<string, 1 | -1>; unique?: true; sparse?: true }[] = [
  { key: { hash: 1 }, unique: true, sparse: true },
  { key: { capturedAt: -1, _id: -1 } },
  { key: { uploadedAt: -1, _id: -1 } },
  { key: { tags: 1 } },
  { key: { group: 1 }, sparse: true },
  { key: { pinned: 1 }, sparse: true },
  { key: { name: 1 } },
];

export const registrationIndexes: typeof photoIndexes = [
  { key: { eventId: 1, email: 1 }, unique: true },
  { key: { eventId: 1, createdAt: -1, _id: -1 } },
];

/** A connection of the tests, apart from the one under test. */
export const admin = new MongoClient(process.env.MONGODB_URI!, { ignoreUndefined: true });

/** Replaces the photos and the links. */
export async function fill(data: { photos?: Document[]; links?: Document[] }) {
  const db = admin.db();
  for (const name of ["photos", "links"] as const) {
    await db.collection(name).deleteMany({});
    if (data[name]?.length) await db.collection(name).insertMany(data[name]);
  }
  for (const { key, ...options } of photoIndexes) {
    await db.collection("photos").createIndex(key, options);
  }
}

export type Command = { name: string; collection: string; command: Document };

/** The events given, and nothing else of what a registration writes. */
export async function resetRegistrations(events: { _id: string; registrationCount: number }[]) {
  const db = admin.db();
  for (const name of ["events", "registrations", "emails", "rate_limits"]) {
    await db.collection(name).deleteMany({});
  }
  await db.collection<{ _id: string }>("events").insertMany(events);
  for (const { key, ...options } of registrationIndexes) {
    await db.collection("registrations").createIndex(key, options);
  }
}

/** Every command the client under test sends from now on, but not its housekeeping. */
export function record(client: MongoClient): Command[] {
  const commands: Command[] = [];
  client.on("commandStarted", ({ commandName, command }: CommandStartedEvent) => {
    if (["endSessions", "hello", "ping"].includes(commandName)) return;
    const collection = commandName === "getMore" ? command.collection : command[commandName];
    commands.push({ name: commandName, collection, command });
  });
  return commands;
}

/** The execution statistics and the stages of a recorded query. */
export async function explain({ command }: Command) {
  const plain = Object.fromEntries(
    Object.entries(command).filter(([key]) => !key.startsWith("$") && key !== "lsid"),
  );
  const result = await admin
    .db()
    .command({ explain: { ...plain, ...(plain.pipeline && { cursor: {} }) }, verbosity: "executionStats" });
  const plan = result.stages?.[0].$cursor ?? result;
  const text = JSON.stringify(plan.queryPlanner.winningPlan);
  return {
    stages: [...text.matchAll(/"stage":"(\w+)"/g)].map(([, stage]) => stage),
    index: /"indexName":"([^"]+)"/.exec(text)?.[1],
    examined: plan.executionStats.totalDocsExamined as number,
  };
}

/** The client that lib/db/client.ts holds for this process. */
export const sharedClient = () =>
  (globalThis as unknown as Record<symbol, { client: MongoClient }>)[
    Symbol.for("gdgcloudhanoi.homepage.mongodb")
  ].client;
