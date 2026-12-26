"use client"

import * as React from "react"
import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type CarouselApi = UseEmblaCarouselType[1]
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
type CarouselOptions = UseCarouselParameters[0]
type CarouselPlugin = UseCarouselParameters[1]

type CarouselContextProps = {
  carouselRef: UseEmblaCarouselType[0]
  api: CarouselApi
  scrollPrev: () => void
  scrollNext: () => void
  canScrollPrev: boolean
  canScrollNext: boolean
}

const CarouselContext = React.createContext<CarouselContextProps | null>(null)

function useCarousel() {
  const context = React.useContext(CarouselContext)

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />")
  }

  return context
}

// Read at the time of the scroll: with reduced motion, slides change without sliding.
const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

function Carousel({
  opts,
  plugins,
  setApi,
  onKeyDownCapture,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  opts?: Omit<NonNullable<CarouselOptions>, "axis">
  plugins?: CarouselPlugin
  setApi?: (api: CarouselApi) => void
}) {
  const [carouselRef, api] = useEmblaCarousel(opts, plugins)
  const [canScrollPrev, setCanScrollPrev] = React.useState(false)
  const [canScrollNext, setCanScrollNext] = React.useState(false)

  const scrollPrev = () => api?.scrollPrev(prefersReducedMotion())
  const scrollNext = () => api?.scrollNext(prefersReducedMotion())

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    onKeyDownCapture?.(event)
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    // Arrow keys move the caret or the value inside a form control or editable text.
    const target = event.target as HTMLElement
    if (target.isContentEditable || target.closest("input, textarea, select")) return

    if (event.key === "ArrowLeft") {
      event.preventDefault()
      scrollPrev()
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      scrollNext()
    }
  }

  React.useEffect(() => {
    if (api) setApi?.(api)
  }, [api, setApi])

  React.useEffect(() => {
    if (!api) return

    const update = () => {
      setCanScrollPrev(api.canScrollPrev())
      setCanScrollNext(api.canScrollNext())
    }
    update()
    api.on("reInit", update).on("select", update)

    return () => {
      api.off("reInit", update).off("select", update)
    }
  }, [api])

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api,
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
      }}
    >
      <div
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        className={cn("relative bg-surface-dark", className)}
        // Before the buttons see the key: a disabled one cancels every key but Tab.
        onKeyDownCapture={handleKeyDown}
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  )
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef } = useCarousel()

  return (
    <div
      ref={carouselRef}
      // Without JavaScript nothing moves the strip: it scrolls by itself.
      className="overflow-hidden noscript:snap-x noscript:snap-mandatory noscript:overflow-x-auto"
      data-slot="carousel-content"
    >
      <div
        className={cn("flex touch-pan-y touch-pinch-zoom", className)}
        {...props}
      />
    </div>
  )
}

function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn("min-w-0 shrink-0 grow-0 basis-full noscript:snap-start", className)}
      {...props}
    />
  )
}

// Opaque in dark mode too, because the buttons sit on photos.
const navClassName =
  "absolute inset-y-0 my-auto touch-manipulation rounded-full focus-visible:ring-offset-0 forced-colors:focus-visible:-outline-offset-2 data-disabled:cursor-default data-disabled:text-ash noscript:hidden dark:bg-background dark:hover:bg-muted dark:data-disabled:hover:bg-background"

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "children">) {
  const { scrollPrev, canScrollPrev } = useCarousel()

  return (
    <Button
      data-slot="carousel-previous"
      aria-label="Ảnh trước"
      variant={variant}
      size={size}
      className={cn(navClassName, "left-4", className)}
      disabled={!canScrollPrev}
      // Keeps the focus on the button when it reaches the first slide.
      focusableWhenDisabled
      onClick={scrollPrev}
      {...props}
    >
      <ChevronLeftIcon />
    </Button>
  )
}

function CarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "children">) {
  const { scrollNext, canScrollNext } = useCarousel()

  return (
    <Button
      data-slot="carousel-next"
      aria-label="Ảnh sau"
      variant={variant}
      size={size}
      className={cn(navClassName, "right-4", className)}
      disabled={!canScrollNext}
      focusableWhenDisabled
      onClick={scrollNext}
      {...props}
    >
      <ChevronRightIcon />
    </Button>
  )
}

export {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  useCarousel,
}
