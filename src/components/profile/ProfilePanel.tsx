import { useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Crown, Flame, LogIn, Pencil, Trash2, Trophy, X } from "lucide-react";
import { toast } from "sonner";

import { ApiError, NeonSpinner } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { RatingSeal } from "@/components/hottakes/RatingSeal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { useHotTakes } from "@/hooks/use-hot-takes";
import { cloudKeys, deleteRanking, fetchRankings, updateUsername } from "@/lib/cloud";
import type { SavedRanking } from "@/lib/cloud-records";
import { TAG_STYLES } from "@/lib/hot-takes";
import { RANKING_FILTERS } from "@/lib/jikan";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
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
          Crie uma conta para guardar suas opiniões polêmicas e o histórico de todos os seus
          rankings às cegas — em qualquer aparelho.
        </p>
        <Button asChild variant="hot" size="lg">
          <Link to="/auth">
            <LogIn /> Entrar / Cadastrar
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
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Opiniões" value={takes.ready ? String(takeList.length) : "…"} />
            <Stat label="Rankings" value={rankings.data ? String(rankings.data.length) : "…"} />
            <Stat label="Nota média" value={takes.ready ? average : "…"} />
          </dl>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="profile-takes">
          <h2
            id="profile-takes"
            className="mb-4 flex items-center gap-2 font-display text-xl uppercase"
          >
            <Flame className="h-5 w-5 text-neon-pink" /> Minhas{" "}
            <span className="text-neon">Opiniões</span>
          </h2>
          {takes.error ? (
            <ApiError
              error={takes.error}
              onRetry={takes.retry}
              title="Não deu para carregar"
              message="Suas opiniões estão seguras na nuvem, mas não chegaram agora. Tente de novo."
            />
          ) : takes.loading ? (
            <ListSkeleton />
          ) : takeList.length === 0 ? (
            <EmptyBox
              text="Você ainda não soltou nenhuma opinião."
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
            <Trophy className="h-5 w-5 text-gold" /> Histórico de{" "}
            <span className="text-neon">Rankings</span>
          </h2>
          {rankings.isError ? (
            <ApiError
              error={rankings.error}
              onRetry={() => void rankings.refetch()}
              title="Não deu para carregar"
              message="Seu histórico está guardado, mas não chegou agora. Tente de novo."
            />
          ) : rankings.isPending ? (
            <ListSkeleton />
          ) : rankings.data.length === 0 ? (
            <EmptyBox
              text="Nenhuma rodada completa ainda."
              cta={
                <Button asChild variant="neon" size="sm">
                  <Link to="/" search={{}}>
                    <Trophy /> Jogar o Ranking às Cegas
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {rankings.data.map((r) => (
                <RankingHistoryItem key={r.id} ranking={r} userId={user!.id} />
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
      toast.success("Nome atualizado");
    } catch {
      toast.error("Não deu para salvar o nome");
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
          aria-label="Editar nome de usuário"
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
        aria-label="Nome de usuário"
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

function RankingHistoryItem({ ranking, userId }: { ranking: SavedRanking; userId: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const champion = ranking.slots[0]!;

  const handleDelete = async () => {
    const key = cloudKeys.rankings(userId);
    const before = queryClient.getQueryData<SavedRanking[]>(key);
    queryClient.setQueryData<SavedRanking[]>(key, (list) =>
      list?.filter((r) => r.id !== ranking.id),
    );
    try {
      await deleteRanking(userId, ranking.id);
      toast("Ranking removido do histórico");
    } catch {
      queryClient.setQueryData(key, before);
      toast.error("Não deu para excluir o ranking");
    }
  };

  return (
    <li className="glass animate-rise-in overflow-hidden rounded-xl">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-center gap-3 p-2.5">
          <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <div className="relative shrink-0">
              <CoverImage
                src={champion.image}
                alt=""
                className="h-20 w-14 rounded-md ring-2 ring-gold"
              />
              <Crown className="absolute -right-1.5 -top-2 h-4 w-4 text-gold drop-shadow-[0_0_6px_var(--gold)]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-hud text-[10px] uppercase tracking-widest text-gold">Campeão</p>
              <p className="truncate font-bold">{champion.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ranking.filter ? RANKING_FILTERS[ranking.filter].label : "Ranking às Cegas"} ·{" "}
                {dateTimeFmt.format(new Date(ranking.createdAt))}
              </p>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-180",
              )}
              aria-label={open ? "Esconder Top 10" : "Ver Top 10"}
            />
          </CollapsibleTrigger>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
            onClick={() => void handleDelete()}
            aria-label={`Excluir ranking com ${champion.title} em 1º`}
          >
            <Trash2 />
          </Button>
        </div>
        <CollapsibleContent>
          <ol className="grid gap-1.5 border-t border-glass-border p-2.5 sm:grid-cols-2">
            {ranking.slots.map((anime, i) => (
              <li
                key={`${anime.id}-${i}`}
                className="flex items-center gap-2 rounded-lg bg-background/40 p-1.5"
              >
                <span
                  className={cn(
                    "w-7 text-center font-hud text-sm font-black",
                    i === 0 ? "glow-text-gold" : i < 3 ? "glow-text-cyan" : "glow-text-purple",
                  )}
                >
                  {(i + 1).toString().padStart(2, "0")}
                </span>
                <CoverImage src={anime.image} alt="" className="h-9 w-6 shrink-0 rounded" />
                <span className="min-w-0 truncate text-sm">{anime.title}</span>
              </li>
            ))}
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </li>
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
