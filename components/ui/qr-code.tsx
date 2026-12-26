"use client"

import * as React from "react"
import { QRCodeSVG } from "qrcode.react"

import { cn } from "@/lib/utils"

/**
 * A QR code, always black on white with a quiet zone, in dark mode too, because
 * many scanners cannot read it inverted.
 */
function QrCode({
  value,
  size = 256,
  logo,
  level = logo ? "Q" : "M",
  label = "Mã QR",
  className,
  style,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  value: string
  /** Largest width in CSS pixels. The code shrinks with its container. */
  size?: number
  /** Image drawn in the middle, over at most 18% of the width. */
  logo?: string
  /** Error correction. A logo hides modules, so it needs "Q" or "H". */
  level?: "L" | "M" | "Q" | "H"
  /** Accessible name. Say what the code is for. */
  label?: string
}) {
  const logoSize = Math.round(size * 0.18)

  return (
    <div
      data-slot="qr-code"
      role="img"
      aria-label={label}
      className={cn(
        "aspect-square w-full forced-color-adjust-none [print-color-adjust:exact]",
        className
      )}
      style={{ maxWidth: size, ...style }}
      {...props}
    >
      <QRCodeSVG
        aria-hidden
        value={value}
        size={size}
        level={level}
        // The quiet zone the standard asks for, in modules.
        marginSize={4}
        fgColor="black"
        bgColor="white"
        imageSettings={
          logo ? { src: logo, width: logoSize, height: logoSize, excavate: true } : undefined
        }
        className="block size-full"
      />
    </div>
  )
}

export { QrCode }
