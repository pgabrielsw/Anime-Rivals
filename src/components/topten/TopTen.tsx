import { useState } from "react";
import { ListOrdered, Shuffle, type LucideIcon } from "lucide-react";

import { BlindRanking } from "@/components/blind/BlindRanking";
import { RANKING_MODES, type RankingMode } from "@/lib/blind-ranking";
import { cn } from "@/lib/utils";
import { ManualRanking } from "./ManualRanking";

const MODES: Record<RankingMode, { label: string; icon: LucideIcon; hint: string }> = {
  manual: {
    label: "Do meu jeito",
    icon: ListOrdered,
    hint: "Busque e escolha os 10 animes que você mais gosta, na ordem que quiser.",
  },
  surpresa: {
    label: "Modo surpresa",
    icon: Shuffle,
    hint: "A gente sorteia 10 animes e mostra um de cada vez. Você decide a posição sem saber o que vem depois — e não dá para mudar.",
  },
};

/** "Top 10" tab: hand-picked by default, with the random "Modo surpresa" as an option. */
export function TopTen() {
  const [mode, setMode] = useState<RankingMode>("manual");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="glass grid grid-cols-2 gap-1 rounded-xl p-1 sm:w-auto"
          role="group"
          aria-label="Como montar o Top 10"
        >
          {RANKING_MODES.map((id) => {
            const { label, icon: Icon } = MODES[id];
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(id)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-hud text-[11px] font-bold uppercase transition-all sm:px-5 sm:text-xs",
                  active
                    ? "bg-neon text-primary-foreground shadow-neon"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden /> {label}
              </button>
            );
          })}
        </div>
        <p className="max-w-xl text-sm text-muted-foreground sm:text-right">{MODES[mode].hint}</p>
      </div>

      {/* Both stay mounted so switching modes never loses a Top 10 in progress. */}
      <div hidden={mode !== "manual"}>
        <ManualRanking />
      </div>
      <div hidden={mode !== "surpresa"}>
        <BlindRanking />
      </div>
    </div>
  );
}
