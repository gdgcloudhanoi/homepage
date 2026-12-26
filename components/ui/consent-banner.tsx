"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

/**
 * Asks to accept or decline, fixed to the bottom of the window. Render it last
 * in the page, only while there is no answer. It is not a dialog: focus stays
 * where it is, and the page keeps room for it so that nothing stays covered.
 */
function ConsentBanner({
  onAccept,
  onDecline,
  children = "Trang dùng cookie để thống kê lượt truy cập. Bạn có thể đồng ý hoặc từ chối.",
  acceptLabel = "Đồng ý",
  declineLabel = "Từ chối",
  label = "Cookie",
  announcement = "Có câu hỏi về cookie ở cuối trang.",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  onAccept: () => void
  onDecline: () => void
  acceptLabel?: string
  declineLabel?: string
  /** Name of the region. */
  label?: string
  /** Read by screen readers, politely, when the banner appears. */
  announcement?: string
}) {
  const bannerRef = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState(0)
  const [announced, setAnnounced] = React.useState("")

  React.useEffect(() => {
    // A live region is only read when its text changes after it exists.
    const timer = setTimeout(() => setAnnounced(announcement), 500)
    return () => clearTimeout(timer)
  }, [announcement])

  React.useEffect(() => {
    const banner = bannerRef.current
    if (!banner) return
    const root = document.documentElement
    const previous = root.style.scrollPaddingBottom

    const observer = new ResizeObserver(() => {
      setHeight(banner.offsetHeight)
      root.style.scrollPaddingBottom = `${banner.offsetHeight}px`
    })
    observer.observe(banner)

    // Browsers count an element behind a fixed bar as visible, so focusing it
    // does not scroll: move it out from under the banner. Not on a click, which
    // would move the page under the pointer and miss what was clicked.
    function reveal(event: FocusEvent) {
      const target = event.target as Element
      if (!banner || banner.contains(target) || !target.matches(":focus-visible")) return
      requestAnimationFrame(() => {
        const box = target.getBoundingClientRect()
        const room = banner.getBoundingClientRect().top
        // Something taller than the room, such as <main>, stays if it is in view.
        if (box.bottom <= room || (box.height > room && box.top < room)) return
        window.scrollBy(0, Math.min(box.bottom - room + 8, box.top))
      })
    }
    document.addEventListener("focusin", reveal)

    return () => {
      observer.disconnect()
      document.removeEventListener("focusin", reveal)
      root.style.scrollPaddingBottom = previous
    }
  }, [])

  return (
    <>
      {/* The room at the end of the page that the banner takes. */}
      <div aria-hidden data-slot="consent-spacer" className="print:hidden" style={{ height }} />
      <p role="status" className="sr-only">
        {announced}
      </p>
      <div
        ref={bannerRef}
        role="region"
        aria-label={label}
        data-slot="consent-banner"
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 max-h-[60svh] overflow-y-auto border-t bg-background text-foreground print:hidden",
          className
        )}
        {...props}
      >
        <div className="mx-auto flex max-w-frame flex-wrap items-center justify-between gap-x-8 gap-y-3 pt-4 pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1.5rem,env(safe-area-inset-left))] lg:px-20">
          <p className="min-w-0 text-caption text-muted-foreground">{children}</p>
          {/* The same look and size: neither answer is pushed. */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3 max-sm:w-full sm:w-64">
            <Button variant="outline" className="h-auto min-h-10 whitespace-normal" onClick={onDecline}>
              {declineLabel}
            </Button>
            <Button variant="outline" className="h-auto min-h-10 whitespace-normal" onClick={onAccept}>
              {acceptLabel}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

export { ConsentBanner }
