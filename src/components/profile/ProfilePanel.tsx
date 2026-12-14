import { useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Flame, Globe, LogIn, Pencil, Trophy, X } from "lucide-react";
import { toast } from "sonner";

import { ApiError, NeonSpinner } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { AchievementsSection } from "@/components/profile/AchievementsSection";
import { RankingHistoryItem } from "@/components/profile/RankingHistoryItem";
import { RatingSeal } from "@/components/hottakes/RatingSeal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { useHotTakes } from "@/hooks/use-hot-takes";
import { cloudKeys, deleteRanking, feedKeys, fetchRankings, updateUsername } from "@/lib/cloud";
import type { SavedRanking } from "@/lib/cloud-records";
import { TAG_STYLES } from "@/lib/hot-takes";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/** "Meu Perfil": the account's opinions and finished blind-ranking rounds. */
export function ProfilePanel() {
  const { user, ready } = useAuth();
  if (!ready) return <NeonSpinner label="Carregando…" className="py-16" />;
  if (!user) return <SignedOutProfile />;
  return <SignedInProfile />;
}

function SignedOutProfile() {
  return (
    <div className="glow-frame mx-auto max-w-xl rounded-2xl">
      <div className="glass-strong flex flex-col items-center gap-4 rounded-[calc(1rem-2px)] border-0 p-8 text-center">
        <Trophy className="h-12 w-12 text-gold drop-shadow-[0_0_14px_var(--gold)]" />
        <h2 className="font-display text-2xl uppercase">
          Seu <span className="text-neon">perfil</span> te espera
        </h2>
        <p className="text-sm text-muted-foreground">
          Com uma conta, suas opiniões e todos os seus Top 10 ficam guardados — e você acessa de
          qualquer aparelho.
        </p>
        <Button asChild variant="hot" size="lg">
          <Link to="/auth">
            <LogIn /> Entrar ou criar conta
          </Link>
        </Button>
      </div>
    </div>
  );
}

function SignedInProfile() {
  const { user, profile, name, avatarUrl } = useProfile();
  const takes = useHotTakes();
  const rankings = useQuery({
    queryKey: cloudKeys.rankings(user!.id),
    queryFn: () => fetchRankings(user!.id),
    staleTime: 60_000,
  });

  const takeList = useMemo(
    () => Object.values(takes.takes).sort((a, b) => b.updatedAt - a.updatedAt),
    [takes.takes],
  );
  const average = takeList.length
    ? (takeList.reduce((sum, t) => sum + t.rating, 0) / takeList.length)
        .toFixed(1)
        .replace(".", ",")
    : "—";

  return (
    <div className="flex flex-col gap-8">
      <section className="glow-frame rounded-2xl" aria-label="Seu perfil">
        <div className="glass-strong flex flex-col gap-5 rounded-[calc(1rem-2px)] border-0 p-5 sm:flex-row sm:items-center sm:p-6">
          <UserAvatar name={name} url={avatarUrl} className="h-20 w-20 text-lg" />
          <div className="min-w-0 flex-1">
            <UsernameEditor userId={user!.id} current={name} />
            <p className="truncate text-sm text-muted-foreground">{user!.email}</p>
            {profile && (
              <p className="mt-1 font-hud text-[10px] uppercase tracking-widest text-muted-foreground">
                Membro desde {dateFmt.format(new Date(profile.createdAt))}
              </p>
            )}
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Globe className="h-3.5 w-3.5 text-highlight" aria-hidden /> Suas opiniões aparecem no
              feed, e qualquer pessoa pode ver seu perfil e seus rankings.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Opiniões" value={takes.ready ? String(takeList.length) : "…"} />
            <Stat label="Rankings" value={rankings.data ? String(rankings.data.length) : "…"} />
            <Stat label="Nota média" value={takes.ready ? average : "…"} />
          </dl>
        </div>
      </section>

      <AchievementsSection userId={user!.id} />

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="profile-takes">
          <h2
            id="profile-takes"
            className="mb-4 flex items-center gap-2 font-display text-xl uppercase"
          >
            <Flame className="h-5 w-5 text-neon-pink" /> Minhas{" "}
            <span className="text-neon">opiniões</span>
          </h2>
          {takes.error ? (
            <ApiError
              error={takes.error}
              onRetry={takes.retry}
              title="Não deu para carregar"
              message="Suas opiniões estão guardadas, só não chegaram agora. Tente de novo."
            />
          ) : takes.loading ? (
            <ListSkeleton />
          ) : takeList.length === 0 ? (
            <EmptyBox
              text="Você ainda não deu nenhuma opinião."
              cta={
                <Button asChild variant="neon" size="sm">
                  <Link to="/" search={{ tab: "opinioes" }}>
                    <Flame /> Dar minha primeira opinião
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {takeList.map((take) => (
                <li
                  key={take.animeId}
                  className="glass animate-rise-in flex gap-3 rounded-xl p-2.5"
                >
                  <CoverImage
                    src={take.anime.image}
                    alt=""
                    className="h-20 w-14 shrink-0 rounded-md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{take.anime.title}</p>
                    <Badge
                      variant="outline"
                      className={cn("mt-1 text-[10px]", TAG_STYLES[take.tag])}
                    >
                      {take.tag}
                    </Badge>
                    {take.comment && (
                      <p className="mt-1.5 line-clamp-2 text-xs italic text-muted-foreground">
                        "{take.comment}"
                      </p>
                    )}
                  </div>
                  <RatingSeal rating={take.rating} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="profile-rankings">
          <h2
            id="profile-rankings"
            className="mb-4 flex items-center gap-2 font-display text-xl uppercase"
          >
            <Trophy className="h-5 w-5 text-gold" /> Meus{" "}
            <span className="text-neon">rankings</span>
          </h2>
          {rankings.isError ? (
            <ApiError
              error={rankings.error}
              onRetry={() => void rankings.refetch()}
              title="Não deu para carregar"
              message="Seu histórico está guardado, só não chegou agora. Tente de novo."
            />
          ) : rankings.isPending ? (
            <ListSkeleton />
          ) : rankings.data.length === 0 ? (
            <EmptyBox
              text="Você ainda não montou nenhum Top 10."
              cta={
                <Button asChild variant="neon" size="sm">
                  <Link to="/" search={{ tab: "ranking" }}>
                    <Trophy /> Montar meu primeiro Top 10
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {rankings.data.map((r) => (
                <OwnRankingItem key={r.id} ranking={r} userId={user!.id} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function UsernameEditor({ userId, current }: { userId: string; current: string }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = value.trim().slice(0, 32);
    if (!clean) return;
    setBusy(true);
    try {
      await updateUsername(userId, clean);
      await queryClient.invalidateQueries({ queryKey: cloudKeys.profile(userId) });
      setEditing(false);
      toast.success("Nome atualizado", { description: `Agora você aparece como ${clean}.` });
    } catch {
      toast.error("Não deu para salvar o nome. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <h2 className="truncate font-display text-2xl">{current}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-highlight"
          onClick={() => {
            setValue(current);
            setEditing(true);
          }}
          aria-label="Trocar meu nome"
        >
          <Pencil />
        </Button>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={32}
        autoFocus
        aria-label="Seu nome no perfil"
        className="glass h-9 max-w-xs"
      />
      <Button
        type="submit"
        size="icon"
        variant="neon"
        className="h-9 w-9"
        disabled={busy}
        aria-label="Salvar nome"
      >
        <Check />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-9 w-9"
        onClick={() => setEditing(false)}
        aria-label="Cancelar"
      >
        <X />
      </Button>
    </form>
  );
}

function OwnRankingItem({ ranking, userId }: { ranking: SavedRanking; userId: string }) {
  const queryClient = useQueryClient();

  const handleDelete = async () => {
    const key = cloudKeys.rankings(userId);
    const before = queryClient.getQueryData<SavedRanking[]>(key);
    queryClient.setQueryData<SavedRanking[]>(key, (list) =>
      list?.filter((r) => r.id !== ranking.id),
    );
    try {
      await deleteRanking(userId, ranking.id);
      void queryClient.invalidateQueries({ queryKey: feedKeys.publicRankings(userId) });
      void queryClient.invalidateQueries({ queryKey: feedKeys.achievements(userId) });
      void queryClient.invalidateQueries({ queryKey: feedKeys.champion });
      toast("Ranking apagado do histórico");
    } catch {
      queryClient.setQueryData(key, before);
      toast.error("Não deu para apagar o ranking. Tente de novo.");
    }
  };

  return <RankingHistoryItem ranking={ranking} onDelete={() => void handleDelete()} />;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl px-3 py-2">
      <dd className="font-hud text-xl font-black glow-text-cyan">{value}</dd>
      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2.5" aria-hidden>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="glass flex gap-3 rounded-xl p-2.5">
          <div className="skeleton-shimmer h-20 w-14 rounded-md" />
          <div className="flex-1 space-y-2 py-1">
            <div className="skeleton-shimmer h-4 w-2/3 rounded" />
            <div className="skeleton-shimmer h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyBox({ text, cta }: { text: string; cta: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-glass-border p-6 text-center scanlines">
      <p className="text-sm text-muted-foreground">{text}</p>
      {cta}
    </div>
  );
}
