import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Flame, ThumbsDown, ThumbsUp, Trophy } from "lucide-react";

import { ApiError, NeonSpinner } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { RatingSeal } from "@/components/hottakes/RatingSeal";
import { RankingHistoryItem } from "@/components/profile/RankingHistoryItem";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { feedKeys, fetchFeed, fetchPublicProfile, fetchPublicRankings } from "@/lib/cloud";
import { ANONYMOUS_NAME } from "@/lib/feed";
import { TAG_STYLES } from "@/lib/hot-takes";
import { cn } from "@/lib/utils";

export type ProfileTarget = { id: string; name: string; avatarUrl: string | null };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });

/** Someone's public page: their opinions gallery and finished rankings. */
export function PublicProfileDialog({
  target,
  onClose,
}: {
  target: ProfileTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass-strong max-h-[90vh] max-w-3xl overflow-y-auto">
        {target && <ProfileBody target={target} />}
      </DialogContent>
    </Dialog>
  );
}

function ProfileBody({ target }: { target: ProfileTarget }) {
  const profile = useQuery({
    queryKey: feedKeys.publicProfile(target.id),
    queryFn: () => fetchPublicProfile(target.id),
    staleTime: 60_000,
  });
  const takes = useQuery({
    queryKey: feedKeys.user(target.id),
    queryFn: () => fetchFeed({ sort: "recentes", limit: 200, userId: target.id }),
    staleTime: 30_000,
  });
  const rankings = useQuery({
    queryKey: feedKeys.publicRankings(target.id),
    queryFn: () => fetchPublicRankings(target.id),
    staleTime: 60_000,
  });

  const name = profile.data?.username?.trim() || target.name || ANONYMOUS_NAME;
  const avatarUrl = profile.data?.avatarUrl ?? target.avatarUrl;
  const average = useMemo(() => {
    const list = takes.data ?? [];
    if (list.length === 0) return "—";
    return (list.reduce((s, t) => s + t.rating, 0) / list.length).toFixed(1).replace(".", ",");
  }, [takes.data]);

  return (
    <>
      <DialogHeader className="flex-row items-center gap-4 space-y-0 text-left">
        <UserAvatar name={name} url={avatarUrl} className="h-16 w-16 text-base" />
        <div className="min-w-0 flex-1">
          <p className="font-hud text-[10px] uppercase tracking-[0.3em] glow-text-cyan">
            Perfil público
          </p>
          <DialogTitle className="truncate font-display text-2xl">{name}</DialogTitle>
          <DialogDescription>
            {profile.data
              ? `No Anime Rivals desde ${dateFmt.format(new Date(profile.data.createdAt))}`
              : "Membro do Anime Rivals"}
          </DialogDescription>
        </div>
      </DialogHeader>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Opiniões" value={takes.data ? String(takes.data.length) : "…"} />
        <Stat label="Rankings" value={rankings.data ? String(rankings.data.length) : "…"} />
        <Stat label="Nota média" value={takes.data ? average : "…"} />
      </dl>

      <Tabs defaultValue="opinioes">
        <TabsList className="glass grid h-auto w-full grid-cols-2 rounded-xl p-1">
          <TabsTrigger
            value="opinioes"
            className="gap-1.5 font-hud text-[10px] uppercase sm:text-xs"
          >
            <Flame className="h-4 w-4" /> Opiniões
          </TabsTrigger>
          <TabsTrigger
            value="rankings"
            className="gap-1.5 font-hud text-[10px] uppercase sm:text-xs"
          >
            <Trophy className="h-4 w-4" /> Rankings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="opinioes" className="mt-4">
          {takes.isError ? (
            <ApiError
              error={takes.error}
              onRetry={() => void takes.refetch()}
              title="Não deu para carregar"
              message="As opiniões dessa pessoa não chegaram agora. Tente de novo."
            />
          ) : takes.isPending ? (
            <NeonSpinner label="Carregando opiniões…" className="py-10" />
          ) : takes.data.length === 0 ? (
            <Empty text="Essa pessoa ainda não publicou nenhuma opinião." />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {takes.data.map((t) => (
                <li
                  key={t.id}
                  className="glass animate-rise-in flex flex-col overflow-hidden rounded-xl"
                >
                  <div className="relative aspect-[3/4]">
                    <CoverImage
                      src={t.anime.image}
                      alt={`Capa de ${t.anime.title}`}
                      lazy
                      className="h-full w-full"
                      imgClassName="object-top"
                    />
                    <div className="absolute inset-0 bg-cover-fade" aria-hidden />
                    <div className="absolute right-2 top-2">
                      <RatingSeal rating={t.rating} size="sm" />
                    </div>
                    <p className="absolute inset-x-0 bottom-0 line-clamp-2 p-2 font-display text-sm leading-tight">
                      {t.anime.title}
                    </p>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-2">
                    <Badge
                      variant="outline"
                      className={cn("w-fit max-w-full truncate text-[10px]", TAG_STYLES[t.tag])}
                    >
                      {t.tag}
                    </Badge>
                    {t.comment && (
                      <p className="line-clamp-3 text-xs italic text-muted-foreground">
                        "{t.comment}"
                      </p>
                    )}
                    <p className="mt-auto flex items-center gap-2 font-hud text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="h-3 w-3" aria-label="Concordam" /> {t.counts.agree}
                      </span>
                      <span className="flex items-center gap-1">
                        <ThumbsDown className="h-3 w-3" aria-label="Discordam" />{" "}
                        {t.counts.disagree}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="rankings" className="mt-4">
          {rankings.isError ? (
            <ApiError
              error={rankings.error}
              onRetry={() => void rankings.refetch()}
              title="Não deu para carregar"
              message="Os rankings dessa pessoa não chegaram agora. Tente de novo."
            />
          ) : rankings.isPending ? (
            <NeonSpinner label="Carregando rankings…" className="py-10" />
          ) : rankings.data.length === 0 ? (
            <Empty text="Essa pessoa ainda não montou nenhum Top 10." />
          ) : (
            <ul className="space-y-2.5">
              {rankings.data.map((r) => (
                <RankingHistoryItem key={r.id} ranking={r} />
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl px-3 py-2">
      <dd className="font-hud text-xl font-black glow-text-cyan">{value}</dd>
      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-glass-border p-6 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}
