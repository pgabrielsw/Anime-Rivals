import { createFileRoute } from "@tanstack/react-router";
import { EyeOff, Flame } from "lucide-react";

import { BlindRanking } from "@/components/blind/BlindRanking";
import { HotTakes } from "@/components/hottakes/HotTakes";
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
      <header className="border-b-2 border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 sm:px-6 sm:py-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-highlight">
            アニメ · sem filtro
          </p>
          <h1 className="font-display text-3xl uppercase leading-none sm:text-5xl">
            Anime <span className="text-fire">Hot Takes</span>
            <span className="text-muted-foreground"> &amp; </span>
            Blind Ranking
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Tabs defaultValue="blind">
          <TabsList className="mb-6 h-auto w-full border-2 border-border bg-card p-1.5 sm:w-auto">
            <TabsTrigger value="blind" className="flex-1 gap-2 px-4 py-2 font-bold sm:flex-none">
              <EyeOff className="h-4 w-4" /> Blind Ranking
            </TabsTrigger>
            <TabsTrigger value="hot" className="flex-1 gap-2 px-4 py-2 font-bold sm:flex-none">
              <Flame className="h-4 w-4" /> Hot Takes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="blind">
            <BlindRanking />
          </TabsContent>
          <TabsContent value="hot">
            <HotTakes />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
