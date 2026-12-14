import { animeMeta, type Anime } from "@/data/animes";
import type { RankingMode, Slots } from "@/lib/blind-ranking";
import type { HotTake, OpinionTag } from "@/lib/hot-takes";
import { RANKING_TAGLINE } from "@/lib/share";
import { cn } from "@/lib/utils";

/*
 * Fixed-size (1080×1350) cards rendered off-screen and captured as PNG.
 * Kept to simple CSS (solid fills, linear gradients, borders) so the capture
 * matches what the browser shows.
 */

const CARD = { width: 1080, height: 1350 } as const;

const TAG_SOLID: Record<OpinionTag, string> = {
  "Aclamação Imparável": "border-tag-acclaim text-tag-acclaim",
  Superestimado: "border-tag-overrated text-tag-overrated",
  Subestimado: "border-tag-underrated text-tag-underrated",
  "Obra-Prima": "border-tag-masterpiece text-tag-masterpiece",
  Decepcionante: "border-tag-disappointing text-tag-disappointing",
};

/**
 * Cover with a distinct URL: the page may have cached the same image without
 * CORS headers, and reusing that cache entry would block the capture.
 */
function shareCover(url: string) {
  // Legacy AniList covers: only "bx" ones have a large version.
  const hiRes = url.includes("/cover/medium/bx")
    ? url.replace("/cover/medium/", "/cover/large/")
    : url;
  return `${hiRes}${hiRes.includes("?") ? "&" : "?"}share=1`;
}

function today() {
  return new Date().toLocaleDateString("pt-BR");
}

function CardFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={CARD}
      className="share-card relative flex flex-col overflow-hidden bg-background font-sans text-foreground"
    >
      <div className="absolute inset-x-0 top-0 h-3 bg-neon" />
      <div className="absolute inset-x-0 bottom-0 h-3 bg-neon" />
      {children}
    </div>
  );
}

function CardFooter({ signature }: { signature: string }) {
  return (
    <div className="mt-auto flex items-end justify-between border-t-2 border-glass-border pt-7">
      <div>
        <p className="font-hud text-[18px] uppercase tracking-[0.3em] text-muted-foreground">
          Assinado por
        </p>
        <p className="mt-1 font-display text-[44px] leading-none text-neon-pink">
          {signature.trim() || "Anônimo"}
        </p>
      </div>
      <div className="text-right">
        <img
          src="/brand/logo-horizontal.png"
          alt="Anime Rivals"
          style={{ height: 72, width: "auto" }}
          className="ml-auto"
        />
        <p className="mt-2 font-hud text-[16px] text-muted-foreground">{today()}</p>
      </div>
    </div>
  );
}

export function RankingShareCard({
  slots,
  signature,
  mode,
}: {
  slots: Slots;
  signature: string;
  mode: RankingMode;
}) {
  const [champion, ...rest] = slots;
  return (
    <CardFrame>
      <div className="flex flex-1 flex-col px-14 pb-14 pt-14">
        <p className="font-hud text-[20px] font-bold uppercase tracking-[0.4em] text-highlight">
          {mode === "surpresa" ? "アニメ // Modo surpresa" : "アニメ // Meu Top 10"}
        </p>
        <h1 className="mt-2 font-display text-[92px] uppercase leading-none">
          Meu Top <span className="text-neon-pink">10</span>
        </h1>
        <p className="mt-2 text-[24px] text-muted-foreground">{RANKING_TAGLINE[mode]}</p>

        {champion && (
          <div className="mt-8 flex items-center gap-8 rounded-3xl border-4 border-gold bg-card p-6">
            <img
              src={shareCover(champion.image)}
              crossOrigin="anonymous"
              alt=""
              style={{ width: 168, height: 236 }}
              className="shrink-0 rounded-2xl border-4 border-gold object-cover"
            />
            <div className="min-w-0">
              <p className="font-hud text-[22px] font-bold uppercase tracking-[0.3em] text-gold">
                01 · Lugar de honra
              </p>
              <p className="mt-3 line-clamp-3 font-display text-[56px] leading-[1.05]">
                {champion.title}
              </p>
              <p className="mt-3 text-[26px] text-muted-foreground">{animeMeta(champion)}</p>
            </div>
          </div>
        )}

        <ol className="mt-6 grid grid-cols-2 gap-4">
          {rest.map((anime, i) =>
            anime ? (
              <li
                key={anime.id}
                style={{ height: 104 }}
                className="flex items-center gap-4 overflow-hidden rounded-2xl border-2 border-glass-border bg-card px-4"
              >
                <span
                  className={cn(
                    "w-[64px] shrink-0 text-center font-hud text-[40px] font-black",
                    i === 0 ? "text-highlight" : i === 1 ? "text-neon-pink" : "text-neon-purple",
                  )}
                >
                  {(i + 2).toString().padStart(2, "0")}
                </span>
                <img
                  src={shareCover(anime.image)}
                  crossOrigin="anonymous"
                  alt=""
                  style={{ width: 56, height: 80 }}
                  className="shrink-0 rounded-lg object-cover"
                />
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-[24px] font-bold leading-tight">
                    {anime.title}
                  </span>
                  <span className="block text-[18px] text-muted-foreground">{anime.genre}</span>
                </span>
              </li>
            ) : null,
          )}
        </ol>

        <CardFooter signature={signature} />
      </div>
    </CardFrame>
  );
}

export function HotTakeShareCard({
  anime,
  take,
  signature,
}: {
  anime: Anime;
  take: HotTake;
  signature: string;
}) {
  const top = take.rating >= 9;
  return (
    <CardFrame>
      <div className="relative shrink-0" style={{ height: 700 }}>
        <img
          src={shareCover(anime.image)}
          crossOrigin="anonymous"
          alt=""
          className="h-full w-full object-cover object-top"
        />
        <div className="share-cover-fade absolute inset-0" />
        <div className="absolute left-14 top-14 rounded-full border-2 border-neon-pink bg-background px-6 py-2 font-hud text-[22px] font-black uppercase tracking-[0.3em] text-neon-pink">
          Minha opinião
        </div>
        <div
          style={{ width: 190, height: 190 }}
          className={cn(
            "absolute right-14 top-14 flex flex-col items-center justify-center rounded-full border-[10px] bg-popover",
            top ? "border-gold" : "border-highlight",
          )}
        >
          <span
            className={cn(
              "font-hud text-[84px] font-black leading-none",
              top ? "text-gold" : "text-highlight",
            )}
          >
            {take.rating}
          </span>
          <span className="font-hud text-[22px] text-muted-foreground">/10</span>
        </div>
      </div>

      <div className="-mt-28 flex flex-1 flex-col px-14 pb-14">
        <p className="relative font-hud text-[22px] uppercase tracking-[0.3em] text-highlight">
          {animeMeta(anime)}
        </p>
        <h1 className="relative mt-2 line-clamp-3 font-display text-[76px] leading-[1.02]">
          {anime.title}
        </h1>
        <div className="mt-6 flex">
          <span
            className={cn(
              "rounded-full border-4 bg-background px-7 py-2 font-hud text-[28px] font-black uppercase tracking-wider",
              TAG_SOLID[take.tag],
            )}
          >
            {take.tag}
          </span>
        </div>
        <p className="mt-8 text-[40px] font-medium italic leading-snug">
          {take.comment ? `“${take.comment}”` : "Sem comentário — a nota fala por si."}
        </p>
        <CardFooter signature={signature} />
      </div>
    </CardFrame>
  );
}
