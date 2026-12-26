import type { Position } from "./db/photos";
import { isPhotoId } from "./photo-id";

// The capture time and id of the last tile, not its id alone: the list then goes on from the same
// place after that photo is hidden, grouped or deleted.
const pattern = /^(none|-?\d{1,16})_(.+)$/;
const MAX_TIME = 8.64e15;

export const encodeCursor = ({ id, capturedAt }: Position) =>
  `${capturedAt?.getTime() ?? "none"}_${id}`;

/** The position, or null when the text is not a cursor of ours. */
export function decodeCursor(cursor: string): Position | null {
  const [, time, id] = pattern.exec(cursor) ?? [];
  if (!time || !isPhotoId(id)) return null;
  if (time === "none") return { id, capturedAt: null };
  return Math.abs(Number(time)) <= MAX_TIME ? { id, capturedAt: new Date(Number(time)) } : null;
}
