import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useAuth, useProfile } from "@/hooks/use-auth";
import { UserAvatar } from "./UserAvatar";

/** Header control: "Entrar / Cadastrar" for visitors, avatar menu when signed in. */
export function AuthMenu() {
  const { ready } = useAuth();
  const { user, name, avatarUrl } = useProfile();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  if (!ready) return <div className="skeleton-shimmer h-9 w-28 rounded-full" aria-hidden />;

  if (!user) {
    return (
      <Button asChild variant="hot" size="sm" className="rounded-full">
        <Link to="/auth">
          <LogIn /> <span className="hidden sm:inline">Entrar / Cadastrar</span>
          <span className="sm:hidden">Entrar</span>
        </Link>
      </Button>
    );
  }

  const handleSignOut = async () => {
    await signOut(queryClient);
    toast("Você saiu da conta", { description: "Até a próxima rodada!" });
    void navigate({ to: "/", search: {}, replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="glass flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Menu da conta de ${name}`}
        >
          <UserAvatar name={name} url={avatarUrl} className="h-8 w-8" />
          <span className="hidden max-w-[10rem] truncate text-sm font-bold sm:inline">{name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="glass-strong w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate font-bold">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/" search={{ tab: "perfil" }}>
            <UserRound /> Meu Perfil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => void handleSignOut()}
          className="text-neon-pink focus:text-neon-pink"
        >
          <LogOut /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
