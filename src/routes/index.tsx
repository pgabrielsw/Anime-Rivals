import { createFileRoute } from "@tanstack/react-router";
import { EyeOff, Flame } from "lucide-react";

import { BlindRanking } from "@/components/blind/BlindRanking";
import { HotTakes } from "@/components/hottakes/HotTakes";
import { RateLimitNotice } from "@/components/ApiStatus";
import { SoundToggle } from "@/components/SoundToggle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Anime Rivals — Ranking às Cegas e Opiniões Polêmicas" },
      {
        name: "description",
        content:
          "Monte seu Top 10 às cegas com animes reais do MyAnimeList e solte suas opiniões mais polêmicas com nota e tag.",
      },
      { property: "og:title", content: "Anime Rivals" },
      {
        property: "og:description",
        content:
          "Ranking às cegas e opiniões polêmicas sobre qualquer anime do MyAnimeList — sem filtro, sem volta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <div className="fixed right-4 top-4 z-40 sm:right-6 sm:top-6">
        <SoundToggle className="bg-background/70" />
      </div>
      <header className="relative border-b border-glass-border">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-neon opacity-70 shadow-neon"
          aria-hidden
        />
        <div className="mx-auto flex max-w-7xl flex-col gap-2 py-7 pl-4 pr-16 sm:px-6 sm:py-10">
          <p className="font-hud text-[10px] font-bold uppercase tracking-[0.35em] glow-text-cyan sm:text-xs">
            アニメ // Sem filtro // v3.0
          </p>
          <h1 className="font-display text-4xl uppercase leading-[1.05] sm:text-6xl lg:text-7xl">
            <span className="text-neon">Anime</span> Rivals
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Monte seu Top 10 às cegas e solte as opiniões que ninguém tem coragem de falar — com
            animes reais do MyAnimeList.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <Tabs defaultValue="blind">
          <TabsList className="glass mb-8 h-auto w-full rounded-xl p-1.5 sm:w-auto">
            <TabsTrigger
              value="blind"
              className="min-w-0 flex-1 gap-1.5 whitespace-normal rounded-lg px-2 py-2.5 font-hud text-[10px] font-bold uppercase leading-tight sm:flex-none sm:gap-2 sm:px-5 sm:text-xs"
            >
              <EyeOff className="h-4 w-4 shrink-0" /> Ranking às Cegas
            </TabsTrigger>
            <TabsTrigger
              value="hot"
              className="min-w-0 flex-1 gap-1.5 whitespace-normal rounded-lg px-2 py-2.5 font-hud text-[10px] font-bold uppercase leading-tight sm:flex-none sm:gap-2 sm:px-5 sm:text-xs"
            >
              <Flame className="h-4 w-4 shrink-0" /> Opiniões Polêmicas
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="blind"
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
          >
            <BlindRanking />
          </TabsContent>
          <TabsContent
            value="hot"
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
          >
            <HotTakes />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-glass-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-display uppercase text-foreground">Anime Rivals</span> · suas
            opiniões ficam salvas só neste navegador.
          </p>
          <p>
            Dados do{" "}
            <a
              href="https://myanimelist.net"
              target="_blank"
              rel="noreferrer"
              className="text-highlight hover:underline"
            >
              MyAnimeList
            </a>{" "}
            via{" "}
            <a
              href="https://jikan.moe"
              target="_blank"
              rel="noreferrer"
              className="text-highlight hover:underline"
            >
              Jikan API
            </a>
          </p>
        </div>
      </footer>
      <RateLimitNotice />
    </div>
  );
}
