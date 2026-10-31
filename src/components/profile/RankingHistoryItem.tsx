import { useState } from "react";
import { ChevronDown, Crown, Trash2 } from "lucide-react";

import { CoverImage } from "@/components/CoverImage";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { SavedRanking } from "@/lib/cloud-records";
import { RANKING_FILTERS } from "@/lib/jikan";
import { cn } from "@/lib/utils";

export const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** One finished round: champion on top, tap to reveal the full Top 10. */
export function RankingHistoryItem({
  ranking,
  onDelete,
}: {
  ranking: SavedRanking;
  onDelete?: (() => void) | undefined;
}) {
  const [open, setOpen] = useState(false);
  const champion = ranking.slots[0]!;

  return (
    <li className="glass animate-rise-in overflow-hidden rounded-xl">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-center gap-3 p-2.5">
          <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <div className="relative shrink-0">
              <CoverImage
                src={champion.image}
                alt=""
                className="h-20 w-14 rounded-md ring-2 ring-gold"
              />
              <Crown className="absolute -right-1.5 -top-2 h-4 w-4 text-gold drop-shadow-[0_0_6px_var(--gold)]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-hud text-[10px] uppercase tracking-widest text-gold">Campeão</p>
              <p className="truncate font-bold">{champion.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ranking.filter ? RANKING_FILTERS[ranking.filter].label : "Ranking às Cegas"} ·{" "}
                {dateTimeFmt.format(new Date(ranking.createdAt))}
              </p>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-180",
              )}
              aria-label={open ? "Esconder Top 10" : "Ver Top 10"}
            />
          </CollapsibleTrigger>
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              onClick={onDelete}
              aria-label={`Excluir ranking com ${champion.title} em 1º`}
            >
              <Trash2 />
            </Button>
          )}
        </div>
        <CollapsibleContent>
          <ol className="grid gap-1.5 border-t border-glass-border p-2.5 sm:grid-cols-2">
            {ranking.slots.map((anime, i) => (
              <li
                key={`${anime.id}-${i}`}
                className="flex items-center gap-2 rounded-lg bg-background/40 p-1.5"
              >
                <span
                  className={cn(
                    "w-7 text-center font-hud text-sm font-black",
                    i === 0 ? "glow-text-gold" : i < 3 ? "glow-text-cyan" : "glow-text-purple",
                  )}
                >
                  {(i + 1).toString().padStart(2, "0")}
                </span>
                <CoverImage src={anime.image} alt="" className="h-9 w-6 shrink-0 rounded" />
                <span className="min-w-0 truncate text-sm">{anime.title}</span>
              </li>
            ))}
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
