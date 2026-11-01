import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt: string;
  /** Size/shape of the frame (e.g. "h-14 w-10 rounded-md"). */
  className?: string | undefined;
  imgClassName?: string | undefined;
  lazy?: boolean;
};

/** Cover with a shimmering skeleton until the HD image arrives, and a fallback if it fails. */
export function CoverImage(props: Props) {
  // Remount per image so the skeleton shows again when the cover changes.
  return <CoverInner key={props.src} {...props} />;
}

function CoverInner({ src, alt, className, imgClassName, lazy }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">(src ? "loading" : "error");

  // Already-cached images can finish before React attaches onLoad.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) setState(img.naturalWidth > 0 ? "ready" : "error");
  }, []);

  return (
    <div className={cn("relative overflow-hidden bg-popover", className)}>
      {state === "loading" && <div className="skeleton-shimmer absolute inset-0" aria-hidden />}
      {state === "error" ? (
        <div
          className="absolute inset-0 grid place-items-center text-muted-foreground"
          aria-label={alt}
        >
          <ImageOff className="h-1/4 max-h-8 w-1/4 max-w-8" aria-hidden />
        </div>
      ) : (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={lazy ? "lazy" : undefined}
          onLoad={() => setState("ready")}
          onError={() => setState("error")}
          className={cn(
            "h-full w-full object-cover transition-[opacity,filter] duration-500",
            state === "ready" ? "opacity-100 blur-0" : "opacity-0 blur-sm",
            imgClassName,
          )}
        />
      )}
    </div>
  );
}
