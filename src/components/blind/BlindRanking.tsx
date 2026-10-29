import { useCallback, useEffect, useState } from "react";
import { Lock, RotateCcw, Shuffle, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

function rankColor(position: number) {
  if (position === 1) return "text-gold";
  if (position === 2) return "text-silver";
  if (position === 3) return "text-bronze";
  return "text-muted-foreground";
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
    if (isRoundComplete(next)) setShowResult(true);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10">
      {/* Próximo anime */}
      <section aria-labelledby="next-anime" className="lg:sticky lg:top-6 lg:self-start">
        <Card className="relative overflow-hidden border-2 border-border bg-card p-5">
          <div className="pointer-events-none absolute inset-0 speed-lines opacity-60" aria-hidden />
          <div className="relative">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="next-anime" className="font-display text-lg uppercase">
                Próximo Anime
              </h2>
              <Badge className="border-foreground bg-highlight text-highlight-foreground font-bold">
                {Math.min(placed + 1, SLOT_COUNT)} / {SLOT_COUNT}
              </Badge>
            </div>

            {current ? (
              <div key={current.id} className="animate-card-drop">
                <div className="relative mx-auto aspect-[3/4] w-full max-w-[260px] overflow-hidden rounded-lg border-2 border-foreground shadow-ink">
                  <img
                    src={current.image}
                    alt={`Capa de ${current.title}`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-cover-fade" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <Badge variant="outline" className="mb-2 border-highlight/60 bg-background/70 text-highlight">
                      {current.genre}
                    </Badge>
                    <p className="font-display text-xl leading-tight">{current.title}</p>
                    <p className="text-xs text-muted-foreground">{current.year}</p>
                  </div>
                </div>
                <p className="mt-4 text-center text-sm text-muted-foreground">
                  Escolha uma posição. Sem volta — você não sabe o que vem depois.
                </p>
              </div>
            ) : complete ? (
              <div className="flex flex-col items-center gap-4 py-10 text-center">
                <Trophy className="h-12 w-12 text-gold" />
                <p className="font-display text-xl">Ranking fechado!</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="outline" onClick={() => setShowResult(true)}>
                    Ver resultado
                  </Button>
                  <Button variant="hot" onClick={startRound}>
                    <RotateCcw /> Reiniciar Jogo
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mx-auto aspect-[3/4] w-full max-w-[260px] animate-pulse rounded-lg bg-muted" />
            )}

            {!complete && (
              <Button variant="ghost" size="sm" onClick={startRound} className="mt-3 w-full text-muted-foreground">
                <Shuffle /> Nova rodada
              </Button>
            )}
          </div>
        </Card>
      </section>

      {/* Slots */}
      <section aria-labelledby="slots-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="slots-title" className="font-display text-2xl uppercase sm:text-3xl">
            Seu Top <span className="text-fire">10</span>
          </h2>
          <p className="text-sm text-muted-foreground">{placed} de {SLOT_COUNT} preenchidos</p>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2">
          {slots.map((anime, index) => {
            const position = index + 1;
            const locked = anime !== null;
            return (
              <li key={position}>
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
                    "group flex h-20 w-full items-center gap-3 rounded-lg border-2 px-3 text-left transition-all",
                    locked
                      ? "cursor-not-allowed border-border bg-card"
                      : "border-dashed border-border bg-transparent halftone hover:-translate-y-0.5 hover:border-primary hover:bg-primary/10 hover:shadow-hot disabled:hover:translate-y-0",
                    lastPlaced === index && "animate-slot-stamp border-highlight",
                  )}
                >
                  <span
                    className={cn(
                      "w-12 shrink-0 text-center font-display text-3xl tabular-nums",
                      locked ? rankColor(position) : "text-muted-foreground group-hover:text-primary",
                    )}
                  >
                    {position}
                  </span>
                  {anime ? (
                    <>
                      <img
                        src={anime.image}
                        alt=""
                        className="h-14 w-10 shrink-0 rounded object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{anime.title}</span>
                        <span className="block text-xs text-muted-foreground">{anime.genre}</span>
                      </span>
                      <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground group-hover:text-foreground">
                      {current ? "Colocar aqui" : "Vazio"}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <Dialog open={showResult} onOpenChange={setShowResult}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-2 border-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">
              Ranking <span className="text-fire">final</span>
            </DialogTitle>
            <DialogDescription>Às cegas, sem arrependimentos. Esse é o seu Top 10.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-2">
            {slots.map((anime, index) =>
              anime ? (
                <li key={anime.id} className="flex items-center gap-3 rounded-md bg-muted/60 p-2">
                  <span className={cn("w-8 text-center font-display text-xl", rankColor(index + 1))}>
                    {index + 1}
                  </span>
                  <img src={anime.image} alt="" className="h-12 w-9 rounded object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{anime.title}</span>
                    <span className="block text-xs text-muted-foreground">{anime.genre}</span>
                  </span>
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
