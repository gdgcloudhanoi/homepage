"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  distance,
  fitView,
  GAP,
  isDoubleTap,
  middle,
  nearEnd,
  pageLoader,
  photoKey,
  placeOf,
  REST,
  STEP_ZOOM,
  SWIPE,
  swipeDirection,
  swipeOffset,
  toStage,
  wheelFactor,
  zoomAt,
  type Place,
  type Point,
  type Size,
  type Tap,
  type View,
} from "@/components/ui/photo-viewer-logic"
import { ShareButton, type ShareMethod } from "@/components/ui/share-button"
import { Spinner } from "@/components/ui/spinner"

type ViewerPhoto = {
  /** Names the photo in `photoId`. The default is `src`. */
  id?: string
  /** The large copy. */
  src: string
  alt: string
  /** Size of the file. Without it, zooming waits for the image to load. */
  width?: number
  height?: number
  /** A small copy in the same proportions, shown while the large one loads. */
  thumbnail?: string
  /** Short text next to the position, such as the date. */
  caption?: string
  downloadUrl?: string
  /** The other photos behind this tile. */
  group?: readonly ViewerPhoto[]
}

/** Ready to spread on an `<img>`, or on `next/image` together with `fill`. */
type ViewerImageProps = {
  src: string
  alt: string
  sizes: string
  loading: "eager" | "lazy"
  fetchPriority?: "high"
  decoding: "async"
  draggable: false
  className: string
  ref?: React.Ref<HTMLImageElement>
  onLoad?: React.ReactEventHandler<HTMLImageElement>
  onError?: React.ReactEventHandler<HTMLImageElement>
}

type ViewerImageState = {
  /** Whether the photo is zoomed in, so that a sharper file is worth loading. */
  zoomed: boolean
}

const number = new Intl.NumberFormat("vi-VN")

const defaultLabels = {
  close: "Đóng",
  previous: "Ảnh trước",
  next: "Ảnh sau",
  zoomIn: "Phóng to",
  zoomOut: "Đặt lại thu phóng",
  download: "Tải xuống",
  downloading: "Đang tải xuống",
  share: "Chia sẻ",
  loading: "Đang tải ảnh",
  loadingMore: "Đang tải thêm ảnh",
  error: "Không tải được ảnh.",
  retry: "Thử lại",
  /** Name of a photo without `alt`. */
  photo: "Ảnh",
  group: (count: number) => `Nhóm ${count} ảnh`,
  groupItem: (index: number, count: number) => `Ảnh ${index} / ${count}`,
  /** Visible position. `total` is null when it is unknown. */
  position: (index: number, total: number | null) =>
    total === null
      ? number.format(index)
      : `${number.format(index)} / ${number.format(total)}`,
  /** Read by screen readers after the photo changes. */
  announcement: (name: string, position: string | null, group: string | null) =>
    [name, position, group].filter(Boolean).join(", "),
}

type PhotoViewerLabels = typeof defaultLabels

type PhotoViewerProps<Photo extends ViewerPhoto> = {
  /** Loaded photos in order, one per tile. */
  photos: readonly Photo[]
  /** The photo on screen: the `id`, or else the `src`, of a tile or a group member. */
  photoId: string
  /** Called to show another photo. Change `photoId` in return. */
  onNavigate: (photo: Photo) => void
  /** Called to close. Stop rendering the viewer in return. */
  onClose: () => void
  /** Whether there are photos after the loaded ones. */
  hasMore?: boolean
  /** Loads the next page. Called near the end of `photos`, and again after a failure. */
  onLoadMore?: () => void | Promise<unknown>
  /** Tiles in the whole album. Needed only with `hasMore`. */
  total?: number
  /**
   * Called when the download button is used. Without `preventDefault` the browser
   * downloads `downloadUrl`. The button is busy until a returned promise settles,
   * and downloads `downloadUrl` if it fails.
   */
  onDownload?: (
    photo: Photo,
    event: React.MouseEvent<HTMLElement>
  ) => void | Promise<unknown>
  /** Address to share. Without it there is no share button. */
  shareUrl?: (photo: Photo) => string
  onShare?: (photo: Photo, method: ShareMethod) => void
  /** Extra controls before the close button. */
  actions?: (photo: Photo) => React.ReactNode
  renderImage?: (
    props: ViewerImageProps,
    photo: Photo,
    state: ViewerImageState
  ) => React.ReactNode
  /**
   * Where the focus goes after closing. The default is the tile with `data-photo`.
   * An element that is not visible is skipped.
   */
  returnFocus?: (photo: Photo) => HTMLElement | null | undefined
  labels?: Partial<PhotoViewerLabels>
  className?: string
}

const renderImg = ({ alt, ...image }: ViewerImageProps) => (
  // eslint-disable-next-line @next/next/no-img-element -- apps pass next/image as `renderImage`
  <img alt={alt} {...image} />
)

type Gesture =
  | { kind: "swipe"; start: Point }
  | { kind: "pan"; start: Point; from: View }
  | { kind: "pinch"; distance: number; center: Point; from: View }

// Belongs to one photo, so it is ignored as soon as another one is current.
type Keyed<Value> = Value & { key: string }

type Drag<Photo> = Keyed<{ offset: number; to?: Photo | null }>

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches

// Large text can't make the buttons of the bar too wide for a small screen.
const barButton = "w-[min(--spacing(9),13vw)]"

/** Makes everything around the viewer inert, except layers that open above it. */
function isolate(root: HTMLElement) {
  const changed: HTMLElement[] = []
  for (
    let node = root;
    node !== document.body && node.parentElement;
    node = node.parentElement
  ) {
    for (const sibling of node.parentElement.children) {
      if (
        sibling === node ||
        !(sibling instanceof HTMLElement) ||
        sibling.inert ||
        // Toasts, and custom elements such as the route announcer of Next.js.
        sibling.matches("[data-base-ui-portal]") ||
        sibling.tagName.includes("-")
      ) {
        continue
      }
      sibling.inert = true
      changed.push(sibling)
    }
  }
  return () => {
    for (const element of changed) element.inert = false
  }
}

const isVisible = (element: Element | null | undefined) =>
  !!element?.checkVisibility({ visibilityProperty: true })

/**
 * Focuses the first visible target, once the viewer has gone. Next.js keeps
 * the pages left behind in the document, hidden, and with them their tiles and
 * even the viewer. A page may also take a moment to appear.
 */
function returnFocusTo(
  targets: () => (HTMLElement | null | undefined)[],
  frames = 30
) {
  // After the browser restored the scroll position of the page.
  requestAnimationFrame(() => {
    const active = document.activeElement
    // The user has moved on, or another viewer is open. A focused element that was
    // hidden stays the active one for a moment.
    if (active !== document.body && isVisible(active)) return
    const viewers = document.querySelectorAll("[data-slot=photo-viewer]")
    if ([...viewers].some(isVisible)) return

    const target = targets().find(isVisible)
    if (target) {
      target.scrollIntoView({ block: "nearest", behavior: "instant" })
      target.focus({ preventScroll: true })
    } else if (frames > 1) returnFocusTo(targets, frames - 1)
  })
}

const noSubscription = () => () => {}

/** True in the HTML from the server and until React has taken it over. */
const useHydrating = () =>
  React.useSyncExternalStore(
    noSubscription,
    () => false,
    () => true
  )

/**
 * In the HTML from the server the viewer is part of the page, so a photo opened
 * by its address shows before any JavaScript runs. Opened later, it goes to the
 * end of the body, where no ancestor can clip or cover it.
 */
function Layer({ children }: { children: React.ReactNode }) {
  const [inline] = React.useState(useHydrating())
  return inline ? children : createPortal(children, document.body)
}

/** A full-screen photo viewer. The app owns the current photo, and its address if any. */
function PhotoViewer<Photo extends ViewerPhoto>(
  props: PhotoViewerProps<Photo>
) {
  const place = placeOf(props.photos, props.photoId)
  if (!place) return null
  return (
    <Layer>
      <Viewer {...props} place={place} />
    </Layer>
  )
}

function Viewer<Photo extends ViewerPhoto>({
  photos,
  place: { photo, index, group, previous, next },
  onNavigate,
  onClose,
  hasMore = false,
  onLoadMore,
  total,
  onDownload,
  shareUrl,
  onShare,
  actions,
  renderImage = renderImg,
  returnFocus,
  labels: labelOverrides,
  className,
}: PhotoViewerProps<Photo> & { place: Place<Photo> }) {
  const labels = { ...defaultLabels, ...labelOverrides }
  const key = photoKey(photo)
  const hydrating = useHydrating()

  const root = React.useRef<HTMLDivElement>(null)
  const opener = React.useRef<Element>(null)
  const scrollLock = React.useRef<HTMLStyleElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const strip = React.useRef<HTMLDivElement>(null)
  const pointers = React.useRef(new Map<number, Point>())
  const gesture = React.useRef<Gesture | null>(null)
  const press = React.useRef<(Tap & { moved: boolean }) | null>(null)
  const lastTap = React.useRef<Tap | null>(null)

  const [natural, setNatural] = React.useState<Record<string, Size>>({})
  // The ref is the current value inside a gesture, before React has rendered it.
  const viewRef = React.useRef<Keyed<View> | null>(null)
  const [view, setView] = React.useState<
    (Keyed<View> & { animate: boolean }) | null
  >(null)
  // How far the photos follow a finger. `to` is set once it is released: they
  // glide to a neighbour, or back when it is null.
  const [drag, setDragState] = React.useState<Drag<Photo> | null>(null)
  // A quick flick ends before React has rendered its last move.
  const dragRef = React.useRef<Drag<Photo> | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [waiting, setWaiting] = React.useState(false)
  const [retries, setRetries] = React.useState(0)
  const [loadPage] = React.useState(() =>
    pageLoader({
      onLoading: setWaiting,
      onAgain: () => setRetries((count) => count + 1),
    })
  )

  // Coming back to a photo starts afresh, not with its old zoom or swipe.
  const [shownKey, setShownKey] = React.useState(key)
  if (shownKey !== key) {
    setShownKey(key)
    setView(null)
    setDragState(null)
  }

  const zoom = view?.key === key ? view : { ...REST, key, animate: false }
  const zoomed = zoom.scale > 1
  const offset = drag?.key === key ? drag.offset : 0
  const settling = drag?.key === key && drag.to !== undefined

  const currentView = (): View =>
    viewRef.current?.key === key ? viewRef.current : REST
  const box = () => stage.current?.getBoundingClientRect() ?? new DOMRect()
  // Without any size, act as if the photo fills the stage.
  const size = (): Size =>
    photo.width && photo.height
      ? { width: photo.width, height: photo.height }
      : (natural[key] ?? box())

  function setDrag(next: Drag<Photo> | null) {
    dragRef.current = next
    setDragState(next)
  }
  function apply(next: View, animate = false) {
    viewRef.current = { ...next, key }
    setView({ ...next, key, animate })
  }
  function zoomBy(factor: number) {
    const from = currentView()
    apply(zoomAt(size(), box(), from, from.scale * factor, { x: 0, y: 0 }), true)
  }
  function toggleZoom(at: Point) {
    const from = currentView()
    apply(from.scale > 1 ? REST : zoomAt(size(), box(), from, STEP_ZOOM, at), true)
  }

  // ---- Paging ----

  const moreToLoad = hasMore && !!onLoadMore

  const loadMore = React.useEffectEvent(() => {
    if (moreToLoad) void loadPage(onLoadMore)
  })
  const wantsMore = nearEnd({ index, next }, photos.length)
  const atEnd = !next
  React.useEffect(() => {
    if (!wantsMore) return
    const timer = setTimeout(() => loadMore())
    return () => clearTimeout(timer)
  }, [index, photos.length, hasMore, retries, wantsMore, atEnd])

  function goNext() {
    if (next) onNavigate(next)
    else if (moreToLoad) setRetries((count) => count + 1)
  }

  // ---- Focus, background and keyboard ----

  const closing = React.useEffectEvent(() => {
    const tiles = (photo: Photo) =>
      document.querySelectorAll<HTMLElement>(
        `[data-photo="${CSS.escape(photoKey(photo))}"]`
      )
    returnFocusTo(() => [
      returnFocus?.(photo),
      ...tiles(photo),
      ...tiles(photos[index]),
      opener.current instanceof HTMLElement ? opener.current : null,
    ])
  })
  React.useLayoutEffect(() => {
    if (!root.current) return
    const active = document.activeElement
    // Strict mode runs this twice, and the second time the viewer has the focus.
    if (active !== root.current) {
      opener.current = active === document.body ? null : active
    }
    const release = isolate(root.current)
    const lock = scrollLock.current
    if (lock) lock.media = "all"
    root.current.focus({ preventScroll: true })
    return () => {
      release()
      // A stylesheet also applies while the page it is in is hidden.
      if (lock) lock.media = "not all"
      closing()
    }
  }, [])

  // The focused thumbnail or button may be gone after a change of photo.
  React.useEffect(() => {
    const active = document.activeElement
    if (!active || active === document.body) {
      root.current?.focus({ preventScroll: true })
    }
    if (viewRef.current?.key !== key) viewRef.current = null
    if (dragRef.current?.key !== key) dragRef.current = null
    // A pan or pinch started on the last photo.
    if (gesture.current?.kind !== "swipe") gesture.current = null
  }, [key])

  const onKeyDown = React.useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement
    const dialog = root.current
    // Menus, dialogs and toasts above the viewer handle their own keys.
    if (!dialog || (target !== document.body && !dialog.contains(target))) return
    // An open tooltip also marks its button, but takes no keys.
    if (dialog.querySelector("[data-popup-open][aria-expanded=true]")) return
    if (event.altKey || event.ctrlKey || event.metaKey) return

    if (event.key === "Tab") {
      const items = [
        ...dialog.querySelectorAll<HTMLElement>(
          "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex='0']"
        ),
      ].filter((item) => item.tabIndex >= 0 && item.checkVisibility())
      const active = document.activeElement
      const leaving = event.shiftKey
        ? active === items[0] || active === dialog || active === document.body
        : active === items.at(-1)
      if (!leaving) return
      items.at(event.shiftKey ? -1 : 0)?.focus()
    } else if (event.key === "Escape") onClose()
    else if (target.matches("input, select, textarea, [contenteditable]")) return
    else if (event.key === "ArrowLeft") {
      if (previous) onNavigate(previous)
    } else if (event.key === "ArrowRight") goNext()
    else if (event.key === "+" || event.key === "=") {
      zoomBy(currentView().scale > 1 ? 1.5 : STEP_ZOOM)
    } else if (event.key === "-") zoomBy(1 / 1.5)
    else if (event.key === "0") apply(REST, true)
    else return
    event.preventDefault()
  })
  React.useEffect(() => {
    // Captured, so that it sees an open menu before Escape closes it.
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener("keydown", listener, true)
    return () => window.removeEventListener("keydown", listener, true)
  }, [])

  // ---- Wheel and resize ----

  const onWheel = React.useEffectEvent((event: WheelEvent) => {
    event.preventDefault()
    const rect = box()
    const from = currentView()
    const at = toStage({ x: event.clientX, y: event.clientY }, rect)
    apply(zoomAt(size(), rect, from, from.scale * wheelFactor(event), at))
  })
  const onResize = React.useEffectEvent(() => {
    // Rotating the phone changes how far the photo may move.
    if (viewRef.current?.key === key) apply(fitView(size(), box(), viewRef.current))
  })
  React.useEffect(() => {
    const element = stage.current
    if (!element) return
    const wheel = (event: WheelEvent) => onWheel(event)
    // React's own wheel listener is passive and can't stop the page from zooming.
    element.addEventListener("wheel", wheel, { passive: false })
    const observer = new ResizeObserver(() => onResize())
    observer.observe(element)
    return () => {
      element.removeEventListener("wheel", wheel)
      observer.disconnect()
    }
  }, [])

  // ---- Touch and mouse: a finger swipes, or pans once zoomed; two fingers pinch ----

  /** The photo a swipe was released to, unless it left the list since. */
  const landing = (to: Photo) => placeOf(photos, photoKey(to))?.photo
  const finishSettle = React.useEffectEvent(() => {
    if (!drag || drag.key !== key || drag.to === undefined) return
    // The offset stays until `photoId` changes, so the old photo never jumps back.
    const to = drag.to && landing(drag.to)
    if (to) onNavigate(to)
    else setDrag(null)
  })
  const stopSettle = React.useEffectEvent(() => setDrag(null))
  React.useEffect(() => {
    if (!settling) return
    // As long as the CSS transition. No transitionend comes when nothing has to move.
    const glide = setTimeout(() => finishSettle(), 300)
    // The app did not change `photoId`.
    const reset = setTimeout(() => stopSettle(), 1500)
    return () => {
      clearTimeout(glide)
      clearTimeout(reset)
    }
  }, [settling, key])

  function startPinch(from: View): Gesture {
    const [a, b] = [...pointers.current.values()]
    return {
      kind: "pinch",
      distance: Math.max(1, distance(a, b)),
      center: toStage(middle(a, b), box()),
      from,
    }
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    // Capturing a press on a button would send its click to the stage.
    if ((event.target as Element).closest("button")) return
    if (event.pointerType === "mouse" && event.button !== 0) return
    // The next swipe may start while the last one still glides.
    if (settling) {
      const to = drag?.to && landing(drag.to)
      if (to) onNavigate(to)
      setDrag(null)
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, point)
    const from = currentView()
    if (pointers.current.size > 1) {
      press.current = null
      lastTap.current = null
      setDrag(null)
      gesture.current = startPinch(from)
      return
    }
    press.current = { ...point, time: event.timeStamp, moved: false }
    if (from.scale > 1) gesture.current = { kind: "pan", start: point, from }
    else if (event.pointerType === "mouse") gesture.current = null
    else gesture.current = { kind: "swipe", start: point }
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!pointers.current.has(event.pointerId)) return
    const point = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, point)
    if (press.current && distance(point, press.current) > 10) {
      press.current.moved = true
    }
    const active = gesture.current
    if (active?.kind === "swipe") {
      const offset = swipeOffset(active.start, point, {
        previous: !!previous,
        next: !!next,
      })
      if (offset !== null) setDrag({ key, offset })
    } else if (active?.kind === "pan") {
      const { from, start } = active
      apply(
        fitView(size(), box(), {
          scale: from.scale,
          x: from.x + point.x - start.x,
          y: from.y + point.y - start.y,
        })
      )
    } else if (active?.kind === "pinch") {
      const [a, b] = [...pointers.current.values()]
      const rect = box()
      const scale = (active.from.scale * distance(a, b)) / active.distance
      apply(
        zoomAt(size(), rect, active.from, scale, active.center, toStage(middle(a, b), rect))
      )
    }
  }

  function onPointerEnd(event: React.PointerEvent) {
    if (!pointers.current.delete(event.pointerId)) return
    const ended = gesture.current
    const from = currentView()
    if (pointers.current.size > 1) {
      gesture.current = startPinch(from)
      return
    }
    if (pointers.current.size === 1) {
      const [start] = pointers.current.values()
      gesture.current = from.scale > 1 ? { kind: "pan", start, from } : null
      return
    }
    gesture.current = null

    const released = event.type === "pointerup"
    const offset = dragRef.current?.key === key ? dragRef.current.offset : 0
    if (ended?.kind === "swipe" && offset) {
      const direction = released
        ? swipeDirection(offset, { previous: !!previous, next: !!next })
        : 0
      const to = direction > 0 ? next : direction < 0 ? previous : null
      if (reducedMotion()) {
        setDrag(null)
        if (to) onNavigate(to)
      } else {
        setDrag({ key, to, offset: -direction * (box().width + GAP) })
      }
      if (to) return
      // At the last loaded photo the drag resists, to a third of the way.
      if (released && !next && offset * 3 <= -SWIPE) goNext()
    }

    const pressed = press.current
    press.current = null
    if (!released || !pressed || pressed.moved) return
    const tap = { x: event.clientX, y: event.clientY, time: event.timeStamp }
    // A mouse click zooms at once. A single touch waits for the second tap.
    if (event.pointerType === "mouse" || isDoubleTap(lastTap.current, tap)) {
      lastTap.current = null
      toggleZoom(toStage(tap, box()))
    } else lastTap.current = tap
  }

  // ---- Group strip ----

  // Scrolls only the strip, never the page.
  const scrolledGroup = React.useRef<string | null>(null)
  const groupKey = group && photoKey(group[0])
  React.useEffect(() => {
    const list = strip.current
    const item = list?.querySelector<HTMLElement>("[aria-current=true]")
    if (!list || !item) return
    const outer = list.getBoundingClientRect()
    const inner = item.getBoundingClientRect()
    list.scrollBy({
      left: inner.left - outer.left - (outer.width - inner.width) / 2,
      // A new strip jumps; within one, it glides.
      behavior:
        scrolledGroup.current === groupKey && !reducedMotion()
          ? "smooth"
          : "instant",
    })
    scrolledGroup.current = groupKey
  }, [key, groupKey])

  // ---- Download ----

  function download(event: React.MouseEvent<HTMLElement>) {
    if (saving) return event.preventDefault()
    const result = onDownload?.(photo, event)
    if (!(result instanceof Promise)) return
    setSaving(true)
    const { downloadUrl } = photo
    result
      .catch(() => {
        // The file as it is, rather than nothing.
        if (!downloadUrl) return
        const link = document.createElement("a")
        link.href = downloadUrl
        link.download = ""
        link.click()
      })
      .finally(() => setSaving(false))
  }

  const name = photo.alt || labels.photo
  const count = hasMore
    ? total === undefined
      ? null
      : Math.max(total, photos.length)
    : photos.length
  const position =
    photos.length > 1 || hasMore ? labels.position(index + 1, count) : null
  const inGroup =
    group && labels.groupItem(group.indexOf(photo) + 1, group.length)
  const showArrows = !!previous || !!next || moreToLoad

  const downloadProps = {
    "aria-label": saving ? labels.downloading : labels.download,
    title: labels.download,
    "aria-busy": saving || undefined,
    onClick: download,
    children: saving ? (
      <Spinner aria-label={labels.downloading} />
    ) : (
      <DownloadIcon />
    ),
  }

  return (
    <div
      ref={root}
      data-slot="photo-viewer"
      role="dialog"
      // Without JavaScript the page around it stays in use.
      aria-modal={!hydrating || undefined}
      aria-label={name}
      tabIndex={-1}
      className={cn(
        // The stage is black in both themes, so its controls use the dark one.
        "dark fixed inset-0 z-50 flex animate-in flex-col bg-ink-deep pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-base text-on-dark duration-200 outline-none fade-in motion-reduce:animate-none",
        // Without JavaScript nothing can close it, so it becomes a part of the page. Classes
        // and not a <style>, which a Content-Security-Policy may block.
        "noscript:relative noscript:z-auto noscript:h-[90svh] noscript:[&_button]:hidden! noscript:[html:has(&)]:overflow-auto! noscript:[html:has(&)]:bg-transparent!",
        className
      )}
    >
      {/* Locks the page's scroll before hydration too. The gutter keeps the page from
          shifting, and is black like the viewer beside it. */}
      <style ref={scrollLock}>
        {
          "html{overflow:hidden;scrollbar-gutter:stable;background:var(--ink-deep)}"
        }
      </style>
      <p role="status" className="sr-only">
        {labels.announcement(name, position, inGroup)}
      </p>

      <div className="flex min-h-14 shrink-0 flex-wrap content-center items-center gap-x-1 px-2 py-1 sm:px-4 [@media(max-height:30rem)]:min-h-11">
        <p className="line-clamp-2 min-w-0 flex-[1_1_6rem] px-2 text-caption leading-snug wrap-break-word text-on-dark-mute empty:hidden">
          {[position, photo.caption].filter(Boolean).join(" · ")}
        </p>
        {/* With large text on a small screen, the controls take a row of their own. */}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-lg"
            className={barButton}
            aria-label={zoomed ? labels.zoomOut : labels.zoomIn}
            title={zoomed ? labels.zoomOut : labels.zoomIn}
            onClick={() => toggleZoom({ x: 0, y: 0 })}
          >
            {zoomed ? <ZoomOutIcon /> : <ZoomInIcon />}
          </Button>
          {photo.downloadUrl ? (
            <a
              href={photo.downloadUrl}
              download
              className={buttonVariants({
                variant: "ghost",
                size: "icon-lg",
                className: barButton,
              })}
              {...downloadProps}
            />
          ) : (
            onDownload && (
              <Button
                variant="ghost"
                size="icon-lg"
                className={barButton}
                {...downloadProps}
              />
            )
          )}
          {shareUrl && (
            <ShareButton
              // A menu left open would share the previous photo's feedback.
              key={key}
              url={shareUrl(photo)}
              title={name}
              label={labels.share}
              className={barButton}
              onShare={onShare && ((method) => onShare(photo, method))}
            />
          )}
          {actions?.(photo)}
          <Button
            variant="ghost"
            size="icon-lg"
            className={barButton}
            aria-label={labels.close}
            title={labels.close}
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </div>
      </div>

      {/* Stage and strip share a box of fixed height, so the arrows stay put with or without a strip. */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={stage}
          data-slot="photo-viewer-stage"
          className={cn(
            "relative min-h-0 flex-1 touch-none overflow-hidden select-none noscript:touch-auto noscript:cursor-auto",
            zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <div
            className={cn(
              "absolute inset-0",
              settling && "transition-transform duration-300 ease-out"
            )}
            style={
              offset ? { transform: `translateX(${offset}px)` } : undefined
            }
          >
            {/* Keyed, so that a neighbour keeps its loaded image when it becomes current,
                and a new photo never shows the image of the last one. */}
            {[previous, photo, next].map(
              (item, slot) =>
                item && (
                  <Slide
                    key={photoKey(item)}
                    photo={item}
                    slot={slot - 1}
                    view={slot === 1 ? zoom : REST}
                    animate={slot === 1 && zoom.animate}
                    renderImage={renderImage}
                    labels={labels}
                    onSize={(size) =>
                      setNatural((sizes) => ({
                        ...sizes,
                        [photoKey(item)]: size,
                      }))
                    }
                    onRetry={() => root.current?.focus({ preventScroll: true })}
                  />
                )
            )}
          </div>
        </div>

        {showArrows && (
          <>
            <ArrowButton
              side="left"
              label={labels.previous}
              disabled={!previous}
              onClick={() => previous && onNavigate(previous)}
            >
              <ChevronLeftIcon />
            </ArrowButton>
            <ArrowButton
              side="right"
              label={labels.next}
              disabled={!next && (!moreToLoad || waiting)}
              onClick={goNext}
            >
              {!next && waiting ? (
                <Spinner aria-label={labels.loadingMore} />
              ) : (
                <ChevronRightIcon />
              )}
            </ArrowButton>
          </>
        )}

        {group && (
          <div
            ref={strip}
            data-slot="photo-viewer-strip"
            role="group"
            aria-label={labels.group(group.length)}
            className="shrink-0 overflow-x-auto overscroll-x-contain pb-[env(safe-area-inset-bottom)] [scrollbar-width:none] noscript:hidden"
          >
            {/* w-max + mx-auto: centred while it fits, scrolls once it doesn't. */}
            <div className="mx-auto flex w-max gap-1.5 p-2 sm:gap-2 sm:p-3 [@media(max-height:30rem)]:p-1.5">
              {group.map((item, i) => {
                const current = item === photo
                return (
                  <button
                    key={photoKey(item)}
                    type="button"
                    aria-current={current}
                    aria-label={labels.groupItem(i + 1, group.length)}
                    onClick={() => onNavigate(item)}
                    // Tab leaves a thumbnail half outside the strip. A press must not move
                    // it away from the pointer.
                    onFocus={({ currentTarget }) => {
                      if (!currentTarget.matches(":focus-visible")) return
                      currentTarget.scrollIntoView({
                        block: "nearest",
                        inline: "nearest",
                      })
                    }}
                    className={cn(
                      "relative size-12 shrink-0 overflow-hidden bg-surface-dark ring-on-dark transition-opacity outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid motion-reduce:transition-none sm:size-14 [@media(max-height:30rem)]:size-[min(2.5rem,15vh)]",
                      current
                        ? "ring-2"
                        : "opacity-50 hover:opacity-100 focus-visible:opacity-100"
                    )}
                  >
                    {renderImage(
                      {
                        src: item.thumbnail ?? item.src,
                        alt: "",
                        sizes: "84px",
                        loading: "lazy",
                        decoding: "async",
                        draggable: false,
                        className: "absolute inset-0 size-full object-cover",
                      },
                      item,
                      { zoomed: false }
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ArrowButton({
  side,
  label,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "className"> & {
  side: "left" | "right"
  label: string
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 z-10 flex items-center",
        side === "left" ? "left-2 sm:left-4" : "right-2 sm:right-4"
      )}
    >
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={label}
        title={label}
        // Keeps the focus at the first and the last photo.
        focusableWhenDisabled
        className="pointer-events-auto size-10 bg-ink-deep/60 active:not-aria-[haspopup]:translate-y-0 data-disabled:cursor-default data-disabled:opacity-40 dark:hover:bg-surface-dark-elevated dark:data-disabled:hover:bg-ink-deep/60"
        {...props}
      />
    </div>
  )
}

/** The browser would draw an icon and a frame around the photo. */
const hideBroken = (image: HTMLImageElement) => {
  image.style.visibility = "hidden"
}

/** One photo of the swipe track. Keeps its own loading state. */
function Slide<Photo extends ViewerPhoto>({
  photo,
  slot,
  view,
  animate,
  renderImage,
  labels,
  onSize,
  onRetry,
}: {
  photo: Photo
  /** -1 for the previous photo, 0 for the current one, 1 for the next. */
  slot: number
  view: View
  animate: boolean
  renderImage: NonNullable<PhotoViewerProps<Photo>["renderImage"]>
  labels: PhotoViewerLabels
  onSize: (size: Size) => void
  onRetry: () => void
}) {
  const [status, setStatus] = React.useState<"loading" | "loaded" | "failed">(
    "loading"
  )
  const [attempt, setAttempt] = React.useState(0)
  const current = slot === 0

  const settle = React.useEffectEvent((image: HTMLImageElement) => {
    const { naturalWidth: width, naturalHeight: height } = image
    setStatus(width ? "loaded" : "failed")
    if (width && !(photo.width && photo.height)) onSize({ width, height })
  })
  const image = React.useRef<HTMLImageElement>(null)
  React.useEffect(() => {
    // Finished before hydration: neither onLoad nor onError fires for it.
    const element = image.current
    if (element?.complete && element.currentSrc) settle(element)
  }, [attempt])

  return (
    <div
      data-slot="photo-viewer-slide"
      aria-hidden={!current || undefined}
      inert={!current}
      className={cn("absolute inset-0", !current && "noscript:hidden")}
      style={
        slot
          ? {
              transform: `translateX(calc(${slot * 100}% + ${slot * GAP}px))`,
            }
          : undefined
      }
    >
      {/* Behind the image, which covers it even before hydration. */}
      {current && status === "loading" && !photo.thumbnail && (
        <Spinner
          aria-label={labels.loading}
          className="absolute inset-0 m-auto size-6 text-on-dark-mute motion-reduce:animate-none noscript:hidden"
        />
      )}
      <div
        className={cn(
          "absolute inset-0",
          animate &&
            "transition-transform duration-200 ease-out motion-reduce:transition-none"
        )}
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
        }}
      >
        {/* Usually cached by the grid under the same address, so something shows at once. */}
        {photo.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element -- next/image would use another address
          <img
            // May have failed before hydration, when onError never fires.
            ref={(image) => {
              if (image?.complete && !image.naturalWidth) hideBroken(image)
            }}
            src={photo.thumbnail}
            alt=""
            draggable={false}
            onError={(event) => hideBroken(event.currentTarget)}
            className="absolute inset-0 size-full object-contain"
          />
        )}
        <React.Fragment key={attempt}>
          {renderImage(
            {
              ref: image,
              src: photo.src,
              // The browser would draw the text of a broken image.
              alt: current && status !== "failed" ? photo.alt : "",
              // Lets a responsive image load a sharper copy for the zoom.
              sizes: view.scale > 1 ? "300vw" : "100vw",
              loading: "eager",
              fetchPriority: current ? "high" : undefined,
              decoding: "async",
              draggable: false,
              onLoad: (event) => settle(event.currentTarget),
              onError: () => setStatus("failed"),
              className: cn(
                "absolute inset-0 size-full object-contain transition-opacity duration-300 motion-reduce:transition-none",
                (status === "failed" ||
                  (status === "loading" && photo.thumbnail)) &&
                  "opacity-0 noscript:opacity-100"
              ),
            },
            photo,
            { zoomed: view.scale > 1 }
          )}
        </React.Fragment>
      </div>

      {current && status === "failed" && (
        <div
          role="alert"
          className="absolute inset-0 m-auto flex size-fit flex-col items-center gap-3 rounded-lg bg-ink-deep/60 p-4 text-center"
        >
          <p>{labels.error}</p>
          <Button
            variant="outline"
            onClick={() => {
              setStatus("loading")
              setAttempt(attempt + 1)
              onRetry()
            }}
          >
            {labels.retry}
          </Button>
        </div>
      )}
    </div>
  )
}

export {
  PhotoViewer,
  type PhotoViewerLabels,
  type PhotoViewerProps,
  type ViewerImageProps,
  type ViewerImageState,
  type ViewerPhoto,
}
