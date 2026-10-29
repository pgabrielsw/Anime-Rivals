import { useCallback, useEffect, useState } from "react";
import { Crown, Lock, RotateCcw, Shuffle, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ANIMES, type Anime } from "@/data/animes";
import {
  SLOT_COUNT,
  createEmptySlots,
  createRoundQueue,
  filledCount,
  isRoundComplete,
  placeAnime,
  type Slots,
} from "@/lib/blind-ranking";
import { cn } from "@/lib/utils";

function rankGlow(position: number, filled: boolean) {
  if (position === 1) return "glow-text-gold";
  if (!filled) return "glow-text-dim";
  if (position === 2) return "glow-text-cyan";
  if (position === 3) return "glow-text-pink";
  return "glow-text-purple";
}

export function BlindRanking() {
  const [queue, setQueue] = useState<Anime[] | null>(null);
  const [slots, setSlots] = useState<Slots>(createEmptySlots);
  const [lastPlaced, setLastPlaced] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);

  const startRound = useCallback(() => {
    setQueue(createRoundQueue(ANIMES));
    setSlots(createEmptySlots());
    setLastPlaced(null);
    setShowResult(false);
  }, []);

  // Shuffle on the client only, so server and browser render the same first frame.
  useEffect(() => {
    startRound();
  }, [startRound]);

  const placed = filledCount(slots);
  const current = queue && placed < SLOT_COUNT ? queue[placed] : null;
  const complete = isRoundComplete(slots);

  const handlePlace = (index: number) => {
    if (!current || slots[index]) return;
    const next = placeAnime(slots, index, current);
    setSlots(next);
    setLastPlaced(index);
    if (isRoundComplete(next)) setTimeout(() => setShowResult(true), 450);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10">
      {/* Próximo anime */}
      <section aria-labelledby="next-anime" className="lg:sticky lg:top-6 lg:self-start">
        <div className="glass rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="next-anime" className="font-hud text-sm font-bold uppercase text-neon">
              Próximo Anime
            </h2>
            <Badge variant="outline" className="glass font-hud text-highlight">
              {Math.min(placed + 1, SLOT_COUNT).toString().padStart(2, "0")} / {SLOT_COUNT}
            </Badge>
          </div>

          {current ? (
            <div key={current.id} className="animate-card-drop">
              <div className="glow-frame mx-auto w-full max-w-[260px] rounded-2xl">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[calc(1rem-2px)] bg-popover">
                  <img
                    src={current.image}
                    alt={`Capa de ${current.title}`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 scanlines opacity-40" aria-hidden />
                  <div className="absolute inset-0 bg-cover-fade" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <Badge variant="outline" className="tag-glow mb-2 border-highlight/70 bg-background/60 text-highlight">
                      {current.genre}
                    </Badge>
                    <p className="font-display text-xl leading-tight">{current.title}</p>
                    <p className="font-hud text-xs text-muted-foreground">{current.year}</p>
                  </div>
                </div>
              </div>
              <p className="mt-5 text-center text-sm text-muted-foreground">
                Escolha uma posição. Sem volta — você não sabe o que vem depois.
              </p>
            </div>
          ) : complete ? (
            <div className="flex flex-col items-center gap-4 py-10 text-center">
              <Trophy className="h-14 w-14 animate-float-soft text-gold drop-shadow-[0_0_14px_var(--gold)]" />
              <p className="font-display text-2xl text-gold">Ranking fechado!</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="neon" onClick={() => setShowResult(true)}>
                  Ver resultado
                </Button>
                <Button variant="hot" onClick={startRound}>
                  <RotateCcw /> Reiniciar Jogo
                </Button>
              </div>
            </div>
          ) : (
            <div className="mx-auto aspect-[3/4] w-full max-w-[260px] animate-pulse rounded-2xl bg-muted" />
          )}

          {!complete && (
            <Button variant="ghost" size="sm" onClick={startRound} className="mt-4 w-full text-muted-foreground hover:text-highlight">
              <Shuffle /> Nova rodada
            </Button>
          )}
        </div>
      </section>

      {/* Slots */}
      <section aria-labelledby="slots-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <h2 id="slots-title" className="font-display text-2xl uppercase sm:text-3xl">
            Seu Top <span className="text-neon">10</span>
          </h2>
          <p className="font-hud text-xs uppercase text-muted-foreground">
            {placed}/{SLOT_COUNT} desbloqueados
          </p>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {slots.map((anime, index) => {
            const position = index + 1;
            const locked = anime !== null;
            const honor = position === 1;
            return (
              <li key={position} className={cn(honor && "sm:col-span-2")}>
                <button
                  type="button"
                  onClick={() => handlePlace(index)}
                  disabled={locked || !current}
                  aria-label={
                    locked
                      ? `${position}º lugar: ${anime.title} (travado)`
                      : `Colocar no ${position}º lugar`
                  }
                  className={cn(
                    "arcade-slot group relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3 text-left sm:gap-4 sm:px-4",
                    honor ? "arcade-slot-gold h-24 sm:h-28" : "h-20",
                    !locked && "arcade-slot-open cursor-pointer",
                    locked && "cursor-default",
                    !locked && !current && "cursor-not-allowed opacity-70",
                    lastPlaced === index && "animate-slot-lock",
                  )}
                >
                  <span className="pointer-events-none absolute inset-0 scanlines opacity-30" aria-hidden />
                  <span
                    className={cn(
                      "relative shrink-0 text-center font-hud font-black tabular-nums transition-transform duration-300 group-hover:scale-110",
                      honor ? "w-20 text-4xl sm:w-24 sm:text-5xl" : "w-12 text-3xl",
                      rankGlow(position, locked),
                      !locked && !honor && "group-hover:glow-text-cyan",
                    )}
                  >
                    {position.toString().padStart(2, "0")}
                  </span>

                  {anime ? (
                    <span key={anime.id} className="animate-slot-content relative flex min-w-0 flex-1 items-center gap-3">
                      <img
                        src={anime.image}
                        alt=""
                        className={cn(
                          "shrink-0 rounded-md object-cover",
                          honor ? "h-20 w-14 ring-2 ring-gold" : "h-14 w-10 ring-1 ring-glass-border",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        {honor && (
                          <span className="font-hud text-[10px] uppercase tracking-widest text-gold">
                            Lugar de Honra
                          </span>
                        )}
                        <span className={cn("block truncate font-bold", honor && "text-lg")}>{anime.title}</span>
                        <span className="block text-xs text-muted-foreground">{anime.genre}</span>
                      </span>
                      {honor ? (
                        <Crown className="h-6 w-6 shrink-0 text-gold drop-shadow-[0_0_8px_var(--gold)]" aria-hidden />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-highlight/70" aria-hidden />
                      )}
                    </span>
                  ) : (
                    <span className="relative flex flex-1 items-center justify-between gap-2">
                      <span className="flex flex-col">
                        {honor && (
                          <span className="flex items-center gap-1.5 font-hud text-xs uppercase tracking-widest text-gold">
                            <Crown className="h-3.5 w-3.5" /> Lugar de Honra
                          </span>
                        )}
                        <span className="text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                          {current ? "Colocar aqui" : "Vazio"}
                        </span>
                      </span>
                      <span className="font-hud text-[10px] uppercase tracking-widest text-muted-foreground/60 transition-colors group-hover:text-highlight">
                        {current ? "Insert ▸" : "—"}
                      </span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <Dialog open={showResult} onOpenChange={setShowResult}>
        <DialogContent className="glass-strong max-h-[90vh] overflow-y-auto shadow-neon sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">
              Ranking <span className="text-neon">final</span>
            </DialogTitle>
            <DialogDescription>Às cegas, sem arrependimentos. Esse é o seu Top 10.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-2">
            {slots.map((anime, index) =>
              anime ? (
                <li
                  key={anime.id}
                  className={cn(
                    "glass flex items-center gap-3 rounded-lg p-2",
                    index === 0 && "arcade-slot-gold",
                  )}
                >
                  <span className={cn("w-9 text-center font-hud text-lg font-black", rankGlow(index + 1, true))}>
                    {(index + 1).toString().padStart(2, "0")}
                  </span>
                  <img src={anime.image} alt="" className="h-12 w-9 rounded object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{anime.title}</span>
                    <span className="block text-xs text-muted-foreground">{anime.genre}</span>
                  </span>
                  {index === 0 && <Crown className="h-5 w-5 text-gold" aria-hidden />}
                </li>
              ) : null,
            )}
          </ol>
          <DialogFooter>
            <Button variant="hot" className="w-full" onClick={startRound}>
              <RotateCcw /> Reiniciar Jogo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
