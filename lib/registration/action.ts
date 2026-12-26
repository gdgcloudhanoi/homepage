"use server";

import { headers } from "next/headers";

import { registerVisitor } from "./register";
import type { RegistrationState } from "./schema";

/**
 * For `useActionState(register, initialRegistration)`, which also works without JavaScript. Anyone
 * can call it with anything, so `previous` is not used and the form is checked here again.
 */
export async function register(
  previous: RegistrationState,
  form: FormData,
): Promise<RegistrationState> {
  if (!(form instanceof FormData)) return { status: "closed" };
  return registerVisitor(form, (await headers()).get("x-forwarded-for"));
}
