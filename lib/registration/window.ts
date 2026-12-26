import "server-only";

import { io } from "next/cache";

import { type RegistrationEvent, registrationEvents } from "@/content/registration";

import { isLocalDatabase } from "../db/client";

export type RegistrationStatus = "upcoming" | "open" | "closed";

export const findRegistrationEvent = (id: unknown): RegistrationEvent | undefined =>
  registrationEvents.find((event) => event.id === id);

/** Whether people can register at this moment. What the action goes by, whatever a page showed. */
export function registrationStatus({ id, window }: RegistrationEvent): RegistrationStatus {
  if (isOnTrial(id)) return "open";
  if (!window) return "closed";
  const now = Date.now();
  if (now < Date.parse(window.opensAt)) return "upcoming";
  return now < Date.parse(window.closesAt) ? "open" : "closed";
}

/** For pages: read when a request arrives, so it has to be inside a <Suspense>. */
export async function getRegistrationStatus(id: string): Promise<RegistrationStatus> {
  await io();
  const event = findRegistrationEvent(id);
  return event ? registrationStatus(event) : "closed";
}

let warned = false;

/** REGISTRATION_TRIAL_EVENT opens one event on a developer's machine, and never anywhere else. */
function isOnTrial(id: string): boolean {
  if (process.env.REGISTRATION_TRIAL_EVENT?.trim() !== id) return false;
  if (isLocalDatabase()) return true;
  if (!warned) {
    warned = true;
    console.warn(
      "[registration] REGISTRATION_TRIAL_EVENT is ignored: MONGODB_URI is not a database on localhost or 127.0.0.1",
    );
  }
  return false;
}
