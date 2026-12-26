"use client"

import * as React from "react"
import { CheckIcon, EllipsisIcon, Link2Icon, Share2Icon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { FacebookIcon, LinkedInIcon, XIcon } from "@/components/ui/social"

type ShareMethod = "native" | "copy" | "facebook" | "linkedin" | "x"

const item = "h-auto min-h-9 w-full justify-start gap-2.5 px-2 text-left font-normal wrap-anywhere whitespace-normal"

const subscribe = (onChange: () => void) => {
  const query = matchMedia("(pointer: coarse)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

/** Phones share through the system sheet, which lists Zalo, Messenger and so on. */
const useNativeShare = () =>
  React.useSyncExternalStore(
    subscribe,
    () => matchMedia("(pointer: coarse)").matches && "share" in navigator,
    () => false
  )

type ShareTexts = {
  copyLabel?: string
  copiedLabel?: string
  /** Shown with a field holding the link when the browser refuses to copy. */
  copyFailedLabel?: string
  /** Opens the system share sheet on a computer that has one. */
  moreLabel?: string
}

function ShareButton({
  url,
  title,
  onShare,
  onOpenChange,
  label = "Chia sẻ",
  copyLabel,
  copiedLabel,
  copyFailedLabel,
  moreLabel,
  children = <Share2Icon />,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "title"> &
  ShareTexts & {
    /** Absolute, or relative to the current page. */
    url: string
    title: string
    /** Called after a share, a copy or a click on a network. */
    onShare?: (method: ShareMethod) => void
    onOpenChange?: (open: boolean) => void
    /** Accessible name and tooltip of the button. */
    label?: string
  }) {
  const native = useNativeShare()
  const [open, setOpen] = React.useState(false)

  function change(next: boolean) {
    setOpen(next)
    onOpenChange?.(next)
  }

  async function shareNatively() {
    try {
      await navigator.share({ title, url: new URL(url, location.href).href })
    } catch (error) {
      // The user closed the sheet, or tapped twice and it is already open. Anything
      // else, such as an in-app browser that blocks it, falls back to the menu.
      const name = error instanceof Error ? error.name : ""
      if (name !== "AbortError" && name !== "InvalidStateError") change(true)
      return
    }
    onShare?.("native")
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        if (next && native) {
          details.cancel()
          void shareNatively()
        } else change(next)
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            data-slot="share-button"
            aria-label={label}
            title={label}
            {...props}
          />
        }
      >
        {children}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label={label}
        className="w-60 gap-0.5 p-1"
      >
        <ShareMenu
          url={url}
          title={title}
          onShare={onShare}
          onNativeShare={shareNatively}
          copyLabel={copyLabel}
          copiedLabel={copiedLabel}
          copyFailedLabel={copyFailedLabel}
          moreLabel={moreLabel}
        />
      </PopoverContent>
    </Popover>
  )
}

/** Mounted only while the menu is open, so it can read `location`. */
function ShareMenu({
  url,
  title,
  onShare,
  onNativeShare,
  copyLabel = "Sao chép link",
  copiedLabel = "Đã sao chép",
  copyFailedLabel = "Trình duyệt không cho sao chép. Hãy chép link này:",
  moreLabel = "Khác…",
}: ShareTexts & {
  url: string
  title: string
  onShare?: (method: ShareMethod) => void
  onNativeShare: () => void
}) {
  const [copy, setCopy] = React.useState<"done" | "failed">()
  const fieldId = React.useId()
  const href = new URL(url, location.href).href

  React.useEffect(() => {
    if (copy !== "done") return
    const timer = setTimeout(() => setCopy(undefined), 2000)
    return () => clearTimeout(timer)
  }, [copy])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(href)
    } catch {
      setCopy("failed")
      return
    }
    setCopy("done")
    onShare?.("copy")
  }

  const networks = [
    {
      method: "facebook",
      name: "Facebook",
      Icon: FacebookIcon,
      base: "https://www.facebook.com/sharer/sharer.php",
      params: { u: href },
    },
    {
      method: "linkedin",
      name: "LinkedIn",
      Icon: LinkedInIcon,
      base: "https://www.linkedin.com/sharing/share-offsite/",
      params: { url: href },
    },
    {
      method: "x",
      name: "X",
      Icon: XIcon,
      base: "https://x.com/intent/post",
      params: { url: href, text: title },
    },
  ] as const

  return (
    <>
      <Button variant="ghost" className={item} onClick={copyLink}>
        {copy === "done" ? (
          <CheckIcon className="text-success dark:text-chart-4" />
        ) : (
          <Link2Icon />
        )}
        {copy === "done" ? copiedLabel : copyLabel}
      </Button>
      {/* A changed button label is not announced. */}
      <span role="status" className="sr-only">
        {copy === "done" && copiedLabel}
      </span>
      {copy === "failed" && (
        <div className="px-2 pt-1 pb-2">
          <label
            htmlFor={fieldId}
            role="alert"
            className="text-caption leading-snug"
          >
            {copyFailedLabel}
          </label>
          <input
            id={fieldId}
            readOnly
            value={href}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            className="mt-1 h-9 w-full rounded-lg border border-input bg-muted px-2 text-base outline-none focus-visible:outline-hidden focus-visible:border-ring"
          />
        </div>
      )}
      {networks.map(({ method, name, Icon, base, params }) => (
        <a
          key={method}
          href={`${base}?${new URLSearchParams(params)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onShare?.(method)}
          className={cn(buttonVariants({ variant: "ghost" }), item)}
        >
          <Icon role="presentation" aria-label={undefined} aria-hidden />
          {name}
        </a>
      ))}
      {"share" in navigator && (
        <Button variant="ghost" className={item} onClick={onNativeShare}>
          <EllipsisIcon />
          {moreLabel}
        </Button>
      )}
    </>
  )
}

export { ShareButton, type ShareMethod }
