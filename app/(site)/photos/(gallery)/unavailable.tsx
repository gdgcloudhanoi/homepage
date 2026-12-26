"use client";

import { usePathname } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { Section } from "@/components/ui/section";

/** What could not be shown, and a link that loads this address again. */
export function Unavailable({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Section role="alert">
      <p className="text-body">{children} Bạn thử lại sau ít phút nhé.</p>
      <a href={pathname} className={buttonVariants({ variant: "outline", className: "mt-4" })}>
        Thử lại
      </a>
    </Section>
  );
}
