import { cn } from "@/lib/utils";

export function RatingSeal({
  rating,
  size = "md",
}: {
  rating?: number | undefined;
  size?: "sm" | "md";
}) {
  const top = rating !== undefined && rating >= 9;
  return (
    <div
      className={cn(
        "rating-seal shrink-0 font-hud font-black",
        rating === undefined ? "rating-seal-empty" : top && "rating-seal-gold",
        size === "md" ? "h-14 w-14" : "h-10 w-10",
      )}
      aria-label={rating === undefined ? "Sem nota" : `Nota ${rating} de 10`}
    >
      <span className="flex flex-col items-center leading-none">
        <span
          className={cn(
            size === "md" ? "text-lg" : "text-sm",
            rating === undefined
              ? "text-muted-foreground"
              : top
                ? "glow-text-gold"
                : "glow-text-cyan",
          )}
        >
          {rating ?? "?"}
        </span>
        {size === "md" && <span className="mt-0.5 text-[8px] text-muted-foreground">/10</span>}
      </span>
    </div>
  );
}
