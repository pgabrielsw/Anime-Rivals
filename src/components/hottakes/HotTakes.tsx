import { useEffect, useMemo, useState } from "react";
import { Flame, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ANIMES } from "@/data/animes";
import {
  TAG_STYLES,
  loadHotTakes,
  saveHotTakes,
  type HotTake,
  type HotTakeMap,
} from "@/lib/hot-takes";
import { cn } from "@/lib/utils";
import { HotTakeCard } from "./HotTakeCard";

const animeById = Object.fromEntries(ANIMES.map((a) => [a.id, a]));

export function HotTakes() {
  const [takes, setTakes] = useState<HotTakeMap>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setTakes(loadHotTakes(window.localStorage));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveHotTakes(window.localStorage, takes);
  }, [takes, loaded]);

  const handleSave = (take: Omit<HotTake, "updatedAt">) => {
    const isUpdate = Boolean(takes[take.animeId]);
    setTakes((prev) => ({ ...prev, [take.animeId]: { ...take, updatedAt: Date.now() } }));
    toast.success(isUpdate ? "Hot take atualizado" : "Hot take salvo 🔥", {
      description: animeById[take.animeId]?.title,
    });
  };

  const handleDelete = (animeId: string) => {
    setTakes((prev) => {
      const next = { ...prev };
      delete next[animeId];
      return next;
    });
  };

  const list = useMemo(
    () => Object.values(takes).sort((a, b) => b.updatedAt - a.updatedAt),
    [takes],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:gap-8">
      <section aria-labelledby="hot-grid" className="order-2 lg:order-1">
        <h2 id="hot-grid" className="mb-4 font-display text-2xl uppercase sm:text-3xl">
          Dê sua <span className="text-fire">opinião</span>
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ANIMES.map((anime) => (
            <HotTakeCard key={anime.id} anime={anime} saved={takes[anime.id]} onSave={handleSave} />
          ))}
        </div>
      </section>

      <aside aria-labelledby="my-takes" className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start">
        <Card className="border-2 border-foreground bg-card p-4 shadow-highlight">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="my-takes" className="flex items-center gap-2 font-display text-lg uppercase">
              <Flame className="h-5 w-5 text-primary" /> Meus Hot Takes
            </h2>
            <Badge className="bg-fire text-primary-foreground">{list.length}</Badge>
          </div>

          {list.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-border p-6 text-center halftone">
              <p className="font-bold">Nenhum take ainda.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Dê uma nota, escolha uma opinião e solte o verbo.
              </p>
            </div>
          ) : (
            <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1 lg:max-h-[calc(100vh-10rem)]">
              {list.map((take) => {
                const anime = animeById[take.animeId];
                if (!anime) return null;
                return (
                  <li key={take.animeId} className="flex gap-3 rounded-lg bg-muted/60 p-2.5">
                    <img src={anime.image} alt="" className="h-16 w-11 shrink-0 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-bold">{anime.title}</p>
                        <span className="shrink-0 font-display text-base text-highlight">
                          {take.rating}
                          <span className="text-xs text-muted-foreground">/10</span>
                        </span>
                      </div>
                      <Badge variant="outline" className={cn("mt-1 text-[10px]", TAG_STYLES[take.tag])}>
                        {take.tag}
                      </Badge>
                      {take.comment && (
                        <p className="mt-1.5 text-xs italic text-muted-foreground">"{take.comment}"</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(take.animeId)}
                      aria-label={`Apagar hot take de ${anime.title}`}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
