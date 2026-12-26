import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { openPhoto } from "@/app/(site)/photos/(gallery)/photo-overlay";
import { TileImage, useThumbnails } from "@/components/tile-image";
import { type GalleryPhoto, toGalleryPhoto } from "@/lib/gallery";
import { photos } from "@/lib/photos";

const [first, second] = photos.map(
  ({ src, ...photo }): GalleryPhoto =>
    toGalleryPhoto({ ...photo, main: src, thumb: src, download: `/photos/download/${photo.id}` }),
);

describe("the small copy in the viewer", () => {
  // React hydrates with the same snapshot as it renders with on the server.
  it("is not there while hydrating, even when a tile has loaded it already", () => {
    const tile = TileImage({ photoId: first.id, src: first.thumb, alt: "" }) as ReactElement<{
      onLoad: (event: unknown) => void;
    }>;
    tile.props.onLoad({ currentTarget: { currentSrc: "/_next/image?w=384" } });

    const Thumbnail = () => useThumbnails()(first) ?? "none";
    expect(renderToString(createElement(Thumbnail))).toBe("none");
  });
});

describe("a click on a tile", () => {
  afterEach(() => vi.unstubAllGlobals());

  const click = (pathname: string, photo: GalleryPhoto) => {
    const pushState = vi.fn();
    vi.stubGlobal("location", { pathname });
    vi.stubGlobal("history", { pushState });
    openPhoto(photo);
    return pushState;
  };

  it("opens the photo, also from the page of a photo that could not be shown", () => {
    for (const pathname of ["/photos", second.href]) {
      expect(click(pathname, first)).toHaveBeenCalledExactlyOnceWith(
        { fromGrid: true },
        "",
        first.href,
      );
    }
  });

  it("adds one entry when it is doubled", () => {
    expect(click(first.href, first)).not.toHaveBeenCalled();
  });
});
