import Image from "next/image";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

// Without JavaScript the buttons do nothing: hide them and let the strip scroll by itself.
const noScriptStyle = `
[data-gallery] [data-slot="carousel-content"] { overflow-x: auto; scroll-snap-type: x mandatory; }
[data-gallery] [data-slot="carousel-item"] { scroll-snap-align: start; }
[data-gallery] [data-slot^="carousel-previous"], [data-gallery] [data-slot^="carousel-next"] { display: none; }
`;

export function Gallery({
  label,
  photos,
}: {
  label: string;
  photos: readonly { src: string; alt: string }[];
}) {
  return (
    <div data-gallery className="border-t border-border">
      <noscript>
        <style>{noScriptStyle}</style>
      </noscript>
      <Carousel opts={{ loop: true }} aria-label={label}>
        <CarouselContent>
          {photos.map(({ src, alt }, index) => (
            <CarouselItem key={src} aria-label={`${index + 1} / ${photos.length}`}>
              {/* The fixed ratio keeps the layout when a photo fails to load; its alt text shows. */}
              <div className="relative aspect-2048/1365 text-center text-caption text-on-dark">
                <Image
                  src={src}
                  alt={alt}
                  fill
                  sizes="(min-width: 1080px) 1078px, 100vw"
                  className="object-cover"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}
