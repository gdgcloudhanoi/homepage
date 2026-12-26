import Image from "next/image";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

export function Gallery({
  label,
  photos,
}: {
  label: string;
  photos: readonly { src: string; alt: string }[];
}) {
  return (
    <div className="border-t border-border">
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
