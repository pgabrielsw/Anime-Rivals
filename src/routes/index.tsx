import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Flame, Linkedin, Trophy, UserRound, Users } from "lucide-react";

import { AuthMenu } from "@/components/auth/AuthMenu";
import { ProfilePanel } from "@/components/profile/ProfilePanel";

import { TopTen } from "@/components/topten/TopTen";
import { CommunityFeed } from "@/components/feed/CommunityFeed";
import { HotTakes } from "@/components/hottakes/HotTakes";
import { RateLimitNotice } from "@/components/ApiStatus";
import { SoundToggle } from "@/components/SoundToggle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DEFAULT_FEED_SORT, isFeedSort, type FeedSort } from "@/lib/feed";

/** In display order; the first one is the default and is left out of the URL. */
const TABS = ["feed", "opinioes", "ranking", "perfil"] as const;
const DEFAULT_TAB: Tab = "feed";
const AUTHOR_LINKEDIN = "https://www.linkedin.com/in/pgabrielsw";
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab; ordem?: FeedSort } => {
    const out: { tab?: Tab; ordem?: FeedSort } = {};
    const tab = search["tab"];
    if (TABS.includes(tab as Tab) && tab !== DEFAULT_TAB) out.tab = tab as Tab;
    const ordem = search["ordem"];
    if (isFeedSort(ordem) && ordem !== DEFAULT_FEED_SORT) out.ordem = ordem;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Anime Rivals" },
      {
        name: "description",
        content:
          "Monte seu Top 10 de animes, dê sua opinião sobre qualquer um e veja se outros fãs concordam com você.",
      },
      { property: "og:title", content: "Anime Rivals" },
      {
        property: "og:description",
        content:
          "Monte seu Top 10, compartilhe sua opinião sobre qualquer anime do MyAnimeList e veja o que outros fãs pensam.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TRIGGER =
  "min-w-0 flex-1 gap-1.5 whitespace-normal rounded-lg px-2 py-2.5 font-hud text-[10px] font-bold uppercase leading-tight sm:flex-none sm:gap-2 sm:px-5 sm:text-xs";

/** Short label on phones (4 tabs side by side), full label from `sm` up. */
function TabLabel({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

function Index() {
  const { tab = DEFAULT_TAB } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const setTab = (value: string) =>
    void navigate({
      search: value === DEFAULT_TAB ? {} : { tab: value as Tab },
      replace: true,
      resetScroll: false,
    });

  return (
    <div className="min-h-screen">
      <header className="relative border-b border-glass-border">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-neon opacity-70 shadow-neon"
          aria-hidden
        />
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 sm:px-6 sm:py-8">
          <div className="flex items-center justify-between gap-3">
            <h1 className="min-w-0">
              <img
                src="/brand/logo-horizontal.png"
                alt="Anime Rivals"
                width={681}
                height={160}
                className="h-12 w-auto sm:h-16 lg:h-20"
              />
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <SoundToggle className="bg-background/70" />
              <AuthMenu />
            </div>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Monte seu Top 10 de animes, compartilhe o que você pensa de cada um e descubra quem
            concorda com você — com animes reais do MyAnimeList.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="glass mb-8 h-auto w-full rounded-xl p-1.5 sm:w-auto">
            <TabsTrigger value="feed" className={TRIGGER}>
              <Users className="h-4 w-4 shrink-0" />
              <TabLabel short="Feed" full="Feed da comunidade" />
            </TabsTrigger>
            <TabsTrigger value="opinioes" className={TRIGGER}>
              <Flame className="h-4 w-4 shrink-0" />
              <TabLabel short="Opiniões" full="Opiniões" />
            </TabsTrigger>
            <TabsTrigger value="ranking" className={TRIGGER}>
              <Trophy className="h-4 w-4 shrink-0" />
              <TabLabel short="Top 10" full="Meu Top 10" />
            </TabsTrigger>
            <TabsTrigger value="perfil" className={TRIGGER}>
              <UserRound className="h-4 w-4 shrink-0" />
              <TabLabel short="Perfil" full="Meu perfil" />
            </TabsTrigger>
          </TabsList>

          {/* Kept mounted so a round in progress survives a tab switch. */}
          <TabsContent
            value="ranking"
            forceMount
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300 data-[state=inactive]:hidden"
          >
            <TopTen />
          </TabsContent>
          <TabsContent
            value="opinioes"
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
          >
            <HotTakes />
          </TabsContent>
          <TabsContent
            value="feed"
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
          >
            <CommunityFeed />
          </TabsContent>
          <TabsContent
            value="perfil"
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
          >
            <ProfilePanel />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-glass-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-1">
            <p>
              <span className="font-display uppercase text-foreground">Anime Rivals</span> · um
              lugar para fãs trocarem opiniões sobre anime.
            </p>
            <p className="flex items-center gap-1.5">
              Desenvolvido por <span className="font-bold text-foreground">Pablo Gabriel</span>
              <a
                href={AUTHOR_LINKEDIN}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn de Pablo Gabriel"
                title="LinkedIn de Pablo Gabriel"
                className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-highlight/10 hover:text-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Linkedin className="h-4 w-4" aria-hidden />
              </a>
            </p>
          </div>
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
              href="https://tenrai.org"
              target="_blank"
              rel="noreferrer"
              className="text-highlight hover:underline"
            >
              Tenrai
            </a>
          </p>
        </div>
      </footer>
      <RateLimitNotice />
    </div>
  );
}
