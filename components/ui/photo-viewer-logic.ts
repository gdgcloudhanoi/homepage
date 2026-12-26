export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type Box = Size & { left: number; top: number }

/** Where the photo is drawn: moved by x, y px from the stage centre, after scaling. */
export type View = Point & { scale: number }

export const MAX_ZOOM = 4
/** Zoom of a click, a double tap, the zoom button and the first + key. */
export const STEP_ZOOM = 2.5
/** Horizontal travel in px that turns a drag into previous or next. */
export const SWIPE = 60
/** Space in px between neighbouring photos while swiping. */
export const GAP = 16
/** Photos left before the end of the list when the next page is requested. */
export const LOAD_AHEAD = 4

const DOUBLE_TAP_MS = 300
const DOUBLE_TAP_DISTANCE = 40

export const REST: View = { scale: 1, x: 0, y: 0 }

const clamp = (value: number, min: number, max: number) =>
  // `+ 0` turns -0 into 0.
  Math.min(Math.max(value, min), max) + 0

/** Limits the zoom, and the pan so that the photo never leaves a gap it could cover. */
export function fitView(photo: Size, stage: Size, view: View): View {
  const scale = clamp(view.scale, 1, MAX_ZOOM)
  const contain = Math.min(
    stage.width / photo.width,
    stage.height / photo.height
  )
  const maxX = Math.max(0, (photo.width * contain * scale - stage.width) / 2)
  const maxY = Math.max(0, (photo.height * contain * scale - stage.height) / 2)
  return {
    scale,
    x: clamp(view.x, -maxX, maxX),
    y: clamp(view.y, -maxY, maxY),
  }
}

/** Zooms and keeps the spot of the photo under `at`, moved to `to` when a pinch travels. */
export function zoomAt(
  photo: Size,
  stage: Size,
  from: View,
  scale: number,
  at: Point,
  to: Point = at
): View {
  const next = clamp(scale, 1, MAX_ZOOM)
  const ratio = next / from.scale
  return fitView(photo, stage, {
    scale: next,
    x: to.x - (at.x - from.x) * ratio,
    y: to.y - (at.y - from.y) * ratio,
  })
}

/** Screen point to px from the stage centre. */
export const toStage = ({ x, y }: Point, box: Box): Point => ({
  x: x - box.left - box.width / 2,
  y: y - box.top - box.height / 2,
})

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export const middle = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
})

/** Zoom factor of one wheel step. Trackpad pinches arrive as ctrl + small deltas. */
export function wheelFactor({
  deltaY,
  deltaMode,
  ctrlKey,
}: Pick<WheelEvent, "deltaY" | "deltaMode" | "ctrlKey">) {
  const delta = deltaMode === 1 ? deltaY * 16 : deltaY
  return Math.exp(-delta * (ctrlKey ? 0.01 : 0.002))
}

/** How far the photos follow a finger. Mostly vertical drags don't count, and an end resists. */
export function swipeOffset(
  start: Point,
  now: Point,
  { previous, next }: { previous: boolean; next: boolean }
) {
  const dx = now.x - start.x
  if (Math.abs(dx) <= Math.abs(now.y - start.y)) return null
  const atEnd = dx < 0 ? !next : !previous
  return atEnd ? dx / 3 : dx
}

/** Which way a released swipe goes: 1 to the next photo, -1 to the previous, 0 back. */
export function swipeDirection(
  offset: number,
  { previous, next }: { previous: boolean; next: boolean }
): -1 | 0 | 1 {
  if (offset <= -SWIPE && next) return 1
  if (offset >= SWIPE && previous) return -1
  return 0
}

export type Tap = Point & { time: number }

export const isDoubleTap = (last: Tap | null, tap: Tap) =>
  !!last &&
  tap.time - last.time < DOUBLE_TAP_MS &&
  distance(last, tap) < DOUBLE_TAP_DISTANCE

type Grouped = { id?: string; src: string; group?: readonly Grouped[] }

export const photoKey = ({ id, src }: { id?: string; src: string }) => id ?? src

/** A tile and the other photos of its group, or null when it stands alone. */
export function groupOf<Photo extends Grouped>(tile: Photo): Photo[] | null {
  const others = ((tile.group ?? []) as readonly Photo[]).filter(
    (member) => photoKey(member) !== photoKey(tile)
  )
  return others.length > 0 ? [tile, ...others] : null
}

export type Place<Photo> = {
  photo: Photo
  /** Index of its tile in the list. */
  index: number
  group: Photo[] | null
  previous: Photo | null
  next: Photo | null
}

/**
 * Finds a photo, group members included. Paging goes through the photos of a
 * group and then on to the next tile; backwards it enters a group at its end.
 */
export function placeOf<Photo extends Grouped>(
  photos: readonly Photo[],
  key: string
): Place<Photo> | null {
  for (let index = 0; index < photos.length; index++) {
    const group = groupOf(photos[index])
    const members = group ?? [photos[index]]
    const at = members.findIndex((member) => photoKey(member) === key)
    if (at < 0) continue
    const before = photos[index - 1]
    return {
      photo: members[at],
      index,
      group,
      previous:
        members[at - 1] ?? (before && (groupOf(before)?.at(-1) ?? before)) ?? null,
      next: members[at + 1] ?? photos[index + 1] ?? null,
    }
  }
  return null
}
