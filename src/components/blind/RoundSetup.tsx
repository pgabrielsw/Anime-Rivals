import { Disc3, Play, Swords, Trophy, Tv, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RANKING_FILTERS, RANKING_FILTER_IDS, type RankingFilterId } from "@/lib/jikan";
import { cn } from "@/lib/utils";

const ICONS: Record<RankingFilterId, LucideIcon> = {
  top: Trophy,
  season: Tv,
  action: Swords,
  retro: Disc3,
};

/** Filter picker shown before each round. */
export function RoundSetup({
  value,
  onChange,
  onStart,
}: {
  value: RankingFilterId;
  onChange: (id: RankingFilterId) => void;
  onStart: () => void;
}) {
  return (
    <div className="animate-rise-in flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Escolha de onde vêm os animes. São sorteados <strong className="text-foreground">10</strong>{" "}
        do MyAnimeList, que aparecem um de cada vez — você decide a posição sem saber quais vêm
        depois.
      </p>
      <div role="radiogroup" aria-label="De onde vêm os animes" className="grid gap-2">
        {RANKING_FILTER_IDS.map((id) => {
          const Icon = ICONS[id];
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(id)}
              className={cn(
                "group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200",
                active
                  ? "border-highlight bg-highlight/10 shadow-cyan"
                  : "border-glass-border bg-glass hover:-translate-y-0.5 hover:border-primary/60",
              )}
            >
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors",
                  active
                    ? "border-highlight text-highlight"
                    : "border-glass-border text-muted-foreground group-hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight">
                  {RANKING_FILTERS[id].label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {RANKING_FILTERS[id].hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <Button variant="neon" size="lg" onClick={onStart} className="w-full">
        <Play /> Começar rodada
      </Button>
    </div>
  );
}
