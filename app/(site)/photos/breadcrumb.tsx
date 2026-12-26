import Link from "next/link";

import { photosPage } from "@/content/photos";

const linkClass =
  "rounded-sm underline underline-offset-4 outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function PhotosBreadcrumb({ inAlbum = false }: { inAlbum?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
      <Link href="/" className={linkClass}>
        Trang chủ
      </Link>
      {inAlbum && (
        <>
          <span aria-hidden> / </span>
          <Link href={photosPage.path} className={linkClass}>
            {photosPage.title}
          </Link>
        </>
      )}
    </nav>
  );
}
