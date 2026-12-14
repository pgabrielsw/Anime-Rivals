import { useMemo, useState } from "react";
import { Cloud, Flame, ImageDown, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
import { GuestBanner } from "@/components/auth/GuestBanner";
import type { Anime } from "@/data/animes";
import { useHotTakes } from "@/hooks/use-hot-takes";
import {
  OPINION_TAGS,
  TAG_STYLES,
  TAKE_SORTS,
  sortAndFilterTakes,
  type HotTake,
  type TagFilter,
  type TakeSort,
} from "@/lib/hot-takes";
import { playClick, playPop } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { AnimeSearch } from "./AnimeSearch";
import { HotTakeEditDialog } from "./HotTakeEditDialog";
import { HotTakeShareDialog } from "./HotTakeShareDialog";
import { RatingSeal } from "./RatingSeal";

export function HotTakes() {
  const store = useHotTakes();
  const { takes } = store;
  const [sort, setSort] = useState<TakeSort>("recent");
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [formAnime, setFormAnime] = useState<Anime | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);

  const handleSave = (take: Omit<HotTake, "updatedAt">) => {
    const isUpdate = Boolean(takes[take.animeId]);
    playPop(take.rating);
    toast.success(isUpdate ? "Opinião atualizada" : "Opinião salva", {
      description:
        store.mode === "cloud"
          ? `${take.anime.title} · já aparece no feed da comunidade`
          : `${take.anime.title} · salva neste navegador`,
    });
    void store.save(take).then((ok) => {
      if (!ok)
        toast.error("Não deu para salvar na sua conta. Tente de novo.", {
          description: take.anime.title,
        });
    });
  };

  const handleDelete = (animeId: string) => {
    const removed = takes[animeId];
    if (!removed) return;
    playClick();
    void store.remove(animeId).then((ok) => {
      if (!ok) {
        toast.error("Não deu para apagar agora. Tente de novo.");
        return;
      }
      toast("Opinião apagada", {
        description: removed.anime.title,
        action: { label: "Desfazer", onClick: () => void store.save(removed) },
      });
    });
  };

  const all = useMemo(() => Object.values(takes), [takes]);
  const list = useMemo(() => sortAndFilterTakes(all, sort, tagFilter), [all, sort, tagFilter]);
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of all) counts[t.tag] = (counts[t.tag] ?? 0) + 1;
    return counts;
  }, [all]);

  const formTake = formAnime ? (takes[formAnime.id] ?? null) : null;
  const sharingTake = sharingId ? (takes[sharingId] ?? null) : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <section aria-labelledby="hot-grid" className="order-2 lg:order-1">
        <h2 id="hot-grid" className="mb-5 font-display text-2xl uppercase sm:text-3xl">
          Dê sua <span className="text-neon">opinião</span>
        </h2>
        {store.mode === "local" && store.ready && <GuestBanner className="mb-5" />}
        <AnimeSearch takes={takes} onOpen={setFormAnime} onShare={setSharingId} />
      </section>

      <aside
        aria-labelledby="my-takes"
        className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start"
      >
        <div className="glow-frame rounded-2xl">
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="my-takes" className="flex items-center gap-2 font-display text-lg uppercase">
                <Flame className="h-5 w-5 text-neon-pink drop-shadow-[0_0_8px_var(--neon-pink)]" />
                <span className="text-neon">Minhas opiniões</span>
                {store.mode === "cloud" && (
                  <Cloud className="h-4 w-4 text-highlight" aria-label="Salvas na sua conta" />
                )}
              </h2>
              <Badge className="bg-neon font-hud text-primary-foreground shadow-neon">
                {all.length}
              </Badge>
            </div>

            {all.length > 0 && (
              <div className="mb-4 space-y-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-highlight" aria-hidden />
                  <Select value={sort} onValueChange={(v) => setSort(v as TakeSort)}>
                    <SelectTrigger aria-label="Ordenar opiniões" className="glass h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="glass-strong">
                      {(Object.keys(TAKE_SORTS) as TakeSort[]).map((key) => (
                        <SelectItem key={key} value={key} className="text-xs">
                          {TAKE_SORTS[key]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Filtrar por etiqueta"
                >
                  <FilterChip active={tagFilter === "all"} onClick={() => setTagFilter("all")}>
                    Todas · {all.length}
                  </FilterChip>
                  {OPINION_TAGS.map((tag) => (
                    <FilterChip
                      key={tag}
                      active={tagFilter === tag}
                      onClick={() => setTagFilter(tagFilter === tag ? "all" : tag)}
                      className={tagFilter === tag ? TAG_STYLES[tag] : undefined}
                    >
                      {tag} · {tagCounts[tag] ?? 0}
                    </FilterChip>
                  ))}
                </div>
              </div>
            )}

            {store.error ? (
              <ApiError
                error={store.error}
                onRetry={store.retry}
                title="Não deu para carregar"
                message="Suas opiniões estão na sua conta, mas não chegaram agora."
              />
            ) : store.loading ? (
              <div className="space-y-2.5" aria-label="Carregando opiniões">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="skeleton-shimmer h-20 rounded-xl" />
                ))}
              </div>
            ) : all.length === 0 ? (
              <div className="rounded-xl border border-dashed border-glass-border p-6 text-center scanlines">
                <p className="font-bold">Nada por aqui ainda.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Escolha um anime ao lado, dê uma nota e conte o que achou.
                </p>
              </div>
            ) : list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-glass-border p-5 text-center">
                <p className="text-sm text-muted-foreground">Nenhuma opinião com essa etiqueta.</p>
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setTagFilter("all")}
                  className="text-highlight"
                >
                  Ver todas
                </Button>
              </div>
            ) : (
              <ul className="max-h-[50vh] space-y-2.5 overflow-y-auto pr-1 lg:max-h-[calc(100vh-17rem)]">
                {list.map((take) => {
                  const anime = take.anime;
                  return (
                    <li
                      key={take.animeId}
                      className="glass animate-rise-in flex gap-3 rounded-xl p-2.5 transition-colors hover:border-primary/50"
                    >
                      <CoverImage
                        src={anime.image}
                        alt=""
                        className="h-16 w-11 shrink-0 rounded-md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{anime.title}</p>
                        <Badge
                          variant="outline"
                          className={cn("mt-1 text-[10px]", TAG_STYLES[take.tag])}
                        >
                          {take.tag}
                        </Badge>
                        {take.comment && (
                          <p className="mt-1.5 text-xs italic text-muted-foreground">
                            "{take.comment}"
                          </p>
                        )}
                        <div className="mt-1.5 flex gap-0.5">
                          <IconAction
                            label={`Editar opinião sobre ${anime.title}`}
                            onClick={() => setFormAnime(anime)}
                          >
                            <Pencil />
                          </IconAction>
                          <IconAction
                            label={`Compartilhar opinião sobre ${anime.title}`}
                            onClick={() => setSharingId(anime.id)}
                          >
                            <ImageDown />
                          </IconAction>
                          <IconAction
                            label={`Apagar opinião sobre ${anime.title}`}
                            onClick={() => handleDelete(anime.id)}
                            danger
                          >
                            <Trash2 />
                          </IconAction>
                        </div>
                      </div>
                      <RatingSeal rating={take.rating} size="sm" />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>

      <HotTakeEditDialog
        anime={formAnime}
        take={formTake}
        onOpenChange={(open) => !open && setFormAnime(null)}
        onSave={handleSave}
        onDelete={handleDelete}
        onShare={setSharingId}
      />
      <HotTakeShareDialog
        anime={sharingTake?.anime ?? null}
        take={sharingTake}
        onOpenChange={(open) => !open && setSharingId(null)}
      />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  className,
  children,
}: {
  active: boolean;
  onClick: () => void;
  className?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-200",
        active
          ? "border-highlight bg-highlight/15 text-highlight shadow-cyan"
          : "border-glass-border text-muted-foreground hover:border-primary/60 hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

function IconAction({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "h-7 w-7 text-muted-foreground",
        danger
          ? "hover:bg-destructive/15 hover:text-destructive"
          : "hover:bg-highlight/10 hover:text-highlight",
      )}
    >
      {children}
    </Button>
  );
}
