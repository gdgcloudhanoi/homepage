import { describe, expect, it } from "vitest";

import { photosPage, photoTitle } from "@/content/photos";
import type { AlbumPhoto, AlbumTile } from "@/lib/album-types";
import {
  appendPage,
  capturedAtText,
  findPhoto,
  isResizable,
  startAlbum,
  toGalleryPhoto,
} from "@/lib/gallery";
import { photos } from "@/lib/photos";

const photo = (id: string, more: Partial<AlbumPhoto> = {}): AlbumPhoto => ({
  id,
  main: `/media/${id}`,
  thumb: `/media/${id}/thumb`,
  download: `/photos/download/${id}`,
  width: 3840,
  height: 2560,
  capturedAt: "2026-10-31T10:22:41.000Z",
  ...more,
});
const tile = (id: string, ...group: string[]): AlbumTile => ({
  ...photo(id),
  ...(group.length && { group: group.map((member) => photo(member)) }),
});
const ids = (pages: { id: string }[][]) => pages.map((page) => page.map(({ id }) => id).join(""));

describe("the time of a photo", () => {
  it("is that of Hanoi, as vi-VN writes it", () => {
    const format = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    for (const iso of [
      "2026-10-31T10:22:41.000Z",
      "2026-12-31T17:00:00.000Z",
      "2024-02-29T16:59:59.999Z",
      ...photos.map(({ capturedAt }) => new Date(capturedAt).toISOString()),
    ]) {
      expect(capturedAtText(iso)).toBe(format.format(new Date(iso)));
    }
    expect(capturedAtText("2026-12-31T17:00:00.000Z")).toBe("00:00 01/01/2027");
  });
});

describe("a photo for the components", () => {
  it("has the description of the 20 photos, else a name with its time, never a file name", () => {
    const described = toGalleryPhoto(photo("a", { alt: { vi: "Hội trường", en: "The hall" } }));
    expect(described).toMatchObject({ alt: "Hội trường", isDescribed: true });
    expect(toGalleryPhoto(photo("a"))).toMatchObject({
      alt: "Ảnh sự kiện chụp lúc 17:22 31/10/2026",
      caption: "17:22 31/10/2026",
      isDescribed: false,
    });
    const undated = toGalleryPhoto(photo("a", { capturedAt: null }));
    expect(undated).toMatchObject({ alt: "Ảnh sự kiện của GDG Cloud Hanoi", isDescribed: false });
    expect(undated.caption).toBeUndefined();
  });

  it("counts its group, and is found in it", () => {
    const [group, single] = [tile("a", "b", "c"), tile("d")].map(toGalleryPhoto);
    expect(group.count).toBe(3);
    expect(single).not.toHaveProperty("count");
    expect(findPhoto([single, group], "c")).toBe(group.group![1]);
    expect(findPhoto([single, group], "a")).toBe(group);
    expect(findPhoto([single, group], "x")).toBeUndefined();
  });

  it("keeps the upper part of a portrait photo in its tile", () => {
    expect(toGalleryPhoto(photo("a", { width: 2, height: 3 })).position).toBe("50% 25%");
    expect(toGalleryPhoto(photo("a")).position).toBeUndefined();
  });

  it("is never resized by next/image when it comes from the database", () => {
    expect(isResizable("/media/a")).toBe(false);
    expect(isResizable("/media/a/thumb")).toBe(false);
    expect(isResizable(photos[0].src)).toBe(true);
  });
});

describe("the loaded album", () => {
  it("adds pages and leaves the ones before as they are", () => {
    const first = startAlbum({ tiles: [tile("a"), tile("b")], next: "1" });
    const second = appendPage(first, { tiles: [tile("c"), tile("d")], next: null });
    expect(ids(second.pages)).toEqual(["ab", "cd"]);
    expect(second.pages[0]).toBe(first.pages[0]);
    expect(second.next).toBeNull();
  });

  it("shows a photo once when the album changed between two pages", () => {
    const first = startAlbum({ tiles: [tile("a"), tile("b", "c")], next: "1" });
    // "a" was unpinned, "c" left its group, and "d" became the cover of a group with "b".
    const { pages } = appendPage(first, {
      tiles: [tile("a"), tile("c"), tile("d", "b"), tile("e")],
      next: "2",
    });
    expect(ids(pages)).toEqual(["ab", "de"]);
  });

  it("goes on when a page has nothing new", () => {
    const first = startAlbum({ tiles: [tile("a")], next: "1" });
    const same = appendPage(first, { tiles: [tile("a")], next: "2" });
    expect(ids(same.pages)).toEqual(["a"]);
    expect(same.next).toBe("2");
  });
});

describe("the texts of the photo pages", () => {
  it("name every event for the album, and one for the 20 photos", () => {
    expect(photosPage.description(true)).toBe(
      "Khoảnh khắc tại DevFest Cloud Hanoi, Build with AI Cloud Hanoi, Google Cloud Next Extended Cloud Hanoi, Google I/O Extended Cloud Hanoi và nhiều sự kiện khác cùng GDG Cloud Hanoi.",
    );
    expect(photosPage.description(false)).toBe(
      "Khoảnh khắc chọn lọc tại DevFest Cloud Hanoi 2026 cùng GDG Cloud Hanoi.",
    );
  });

  it("have a title for a photo without a time", () => {
    expect(photoTitle({ caption: "17:22 31/10/2026" })).toBe("Ảnh 17:22 31/10/2026");
    expect(photoTitle({})).toBe("Ảnh sự kiện");
    expect(photoTitle()).toBe("Ảnh sự kiện");
  });
});
