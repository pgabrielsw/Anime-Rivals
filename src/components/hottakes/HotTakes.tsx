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
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <section aria-labelledby="hot-grid" className="order-2 lg:order-1">
        <h2 id="hot-grid" className="mb-5 font-display text-2xl uppercase sm:text-3xl">
          Dê sua <span className="text-neon">opinião</span>
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          {ANIMES.map((anime) => (
            <HotTakeCard key={anime.id} anime={anime} saved={takes[anime.id]} onSave={handleSave} />
          ))}
        </div>
      </section>

      <aside aria-labelledby="my-takes" className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start">
        <div className="glow-frame rounded-2xl">
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="my-takes" className="flex items-center gap-2 font-display text-lg uppercase">
                <Flame className="h-5 w-5 text-neon-pink drop-shadow-[0_0_8px_var(--neon-pink)]" />
                <span className="text-neon">Meus Hot Takes</span>
              </h2>
              <Badge className="bg-neon font-hud text-primary-foreground shadow-neon">{list.length}</Badge>
            </div>

            {list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-glass-border p-6 text-center scanlines">
                <p className="font-bold">Nenhum take ainda.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Dê uma nota, escolha uma opinião e solte o verbo.
                </p>
              </div>
            ) : (
              <ul className="max-h-[50vh] space-y-2.5 overflow-y-auto pr-1 lg:max-h-[calc(100vh-11rem)]">
                {list.map((take) => {
                  const anime = animeById[take.animeId];
                  if (!anime) return null;
                  return (
                    <li
                      key={take.animeId}
                      className="glass flex gap-3 rounded-xl p-2.5 transition-colors hover:border-primary/50"
                    >
                      <img src={anime.image} alt="" className="h-16 w-11 shrink-0 rounded-md object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{anime.title}</p>
                        <Badge variant="outline" className={cn("mt-1 text-[10px]", TAG_STYLES[take.tag])}>
                          {take.tag}
                        </Badge>
                        {take.comment && (
                          <p className="mt-1.5 text-xs italic text-muted-foreground">"{take.comment}"</p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-center justify-between gap-1">
                        <RatingSeal rating={take.rating} size="sm" />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                          onClick={() => handleDelete(take.animeId)}
                          aria-label={`Apagar hot take de ${anime.title}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
