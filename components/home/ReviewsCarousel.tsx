"use client";

import * as React from "react";
import Autoplay from "embla-carousel-autoplay";
import { Star } from "@phosphor-icons/react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

export interface ReviewItem {
  name: string;
  route: string;
  text: string;
  rating: number;
}

interface ReviewsCarouselProps {
  reviews: ReviewItem[];
}

export function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);

  const plugin = React.useRef(
    Autoplay({
      delay: 4200,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
    })
  );

  React.useEffect(() => {
    if (!api) return;
    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <Carousel
        setApi={setApi}
        opts={{
          align: "center",
          loop: true,
        }}
        plugins={[plugin.current]}
        className="w-full"
        onMouseEnter={() => plugin.current.stop()}
        onMouseLeave={() => plugin.current.play()}
      >
        <CarouselContent className="-ml-3 sm:-ml-4">
          {reviews.map((rev) => (
            <CarouselItem
              key={rev.name}
              className="basis-[88%] pl-3 sm:basis-[85%] sm:pl-4"
            >
              <blockquote className="flex h-full min-h-[200px] flex-col rounded-2xl border border-border bg-card px-6 py-6 text-center shadow-xs sm:px-8 sm:py-7">
                <div className="flex items-center justify-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      weight="fill"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-foreground sm:text-[15px]">
                  &ldquo;{rev.text}&rdquo;
                </p>
                <footer className="mt-6 border-t border-border pt-4 text-xs">
                  <cite className="not-italic font-medium text-foreground">
                    {rev.name}
                  </cite>
                  <span className="mt-0.5 block text-neutral-500 dark:text-neutral-400">
                    {rev.route}
                  </span>
                </footer>
              </blockquote>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden border-border sm:inline-flex" />
        <CarouselNext className="hidden border-border sm:inline-flex" />
      </Carousel>

      <div className="mt-5 flex items-center justify-center gap-2">
        {reviews.map((rev, index) => (
          <button
            key={rev.name}
            type="button"
            aria-label={`Go to review ${index + 1}`}
            aria-current={current === index}
            onClick={() => api?.scrollTo(index)}
            className={cn(
              "h-2 rounded-full transition-all",
              current === index
                ? "w-6 bg-primary-500"
                : "w-2 bg-neutral-300 hover:bg-neutral-400 dark:bg-neutral-700 dark:hover:bg-neutral-500"
            )}
          />
        ))}
      </div>
    </div>
  );
}
