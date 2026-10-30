import { createFileRoute } from "@tanstack/react-router";
import { EyeOff, Flame } from "lucide-react";

import { BlindRanking } from "@/components/blind/BlindRanking";
import { HotTakes } from "@/components/hottakes/HotTakes";
import { SoundToggle } from "@/components/SoundToggle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Anime Hot Takes & Blind Ranking" },
      {
        name: "description",
        content:
          "Monte seu Top 10 de animes às cegas e solte suas opiniões mais polêmicas com notas e tags.",
      },
      { property: "og:title", content: "Anime Hot Takes & Blind Ranking" },
      {
        property: "og:description",
        content: "Blind ranking de animes e hot takes polêmicos — sem filtro, sem volta.",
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
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-neon opacity-70 shadow-neon" aria-hidden />
        <div className="mx-auto flex max-w-7xl flex-col gap-2 py-7 pl-4 pr-16 sm:px-6 sm:py-10">
          <p className="font-hud text-[10px] font-bold uppercase tracking-[0.35em] glow-text-cyan sm:text-xs">
            アニメ // Sem filtro // v2.0
          </p>
          <h1 className="font-display text-3xl uppercase leading-[1.05] sm:text-5xl lg:text-6xl">
            <span className="text-neon">Anime Hot Takes</span>
            <span className="text-muted-foreground"> &amp; </span>
            <span className="block sm:inline">Blind Ranking</span>
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <Tabs defaultValue="blind">
          <TabsList className="glass mb-8 h-auto w-full rounded-xl p-1.5 sm:w-auto">
            <TabsTrigger value="blind" className="flex-1 gap-2 rounded-lg px-5 py-2.5 font-hud text-xs font-bold uppercase sm:flex-none">
              <EyeOff className="h-4 w-4" /> Blind Ranking
            </TabsTrigger>
            <TabsTrigger value="hot" className="flex-1 gap-2 rounded-lg px-5 py-2.5 font-hud text-xs font-bold uppercase sm:flex-none">
              <Flame className="h-4 w-4" /> Hot Takes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="blind" className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <BlindRanking />
          </TabsContent>
          <TabsContent value="hot" className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <HotTakes />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
