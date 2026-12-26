"use client";

import { track } from "@/lib/analytics";

/** Goes down to the form. */
export const RegisterLink = (props: Omit<React.ComponentProps<"a">, "href" | "onClick">) => (
  <a href="#register" onClick={() => track("register_click")} {...props} />
);
