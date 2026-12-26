import type { Metadata } from "next";
import Link from "next/link";

import { RootDocument } from "@/components/root-document";
import { SiteShell } from "@/components/site-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Section } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Không tìm thấy trang",
};

export default function NotFound() {
  return (
    <RootDocument lang="vi">
      <SiteShell>
        <Section className="py-16 lg:py-24">
          <Badge>404</Badge>
          <h1 className="mt-4 text-[1.75rem] leading-normal font-bold text-balance md:text-display">
            Không tìm thấy trang
          </h1>
          <p className="mt-2 max-w-xl text-body">Trang này không tồn tại hoặc đã được chuyển đi.</p>
          <Link href="/" className={buttonVariants({ className: "mt-8" })}>
            Về trang chủ
          </Link>
        </Section>
      </SiteShell>
    </RootDocument>
  );
}
