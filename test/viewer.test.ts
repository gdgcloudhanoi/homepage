import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TileImage, useThumbnails } from "@/components/tile-image";
import { type GalleryPhoto, toGalleryPhoto } from "@/lib/gallery";
import { photos } from "@/lib/photos";

const [first] = photos.map(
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
