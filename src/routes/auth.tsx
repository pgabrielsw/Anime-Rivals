import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, LogIn, MailCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import "@lovable.dev/cloud-auth-js/styles.css";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Anime Rivals" },
      {
        name: "description",
        content:
          "Entre no Anime Rivals para guardar suas opiniões polêmicas e o histórico dos seus rankings às cegas.",
      },
      { property: "og:title", content: "Entrar no Anime Rivals" },
      { property: "og:description", content: "Guarde suas opiniões e rankings de anime na nuvem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function friendlyAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Email ou senha incorretos.";
  if (m.includes("email not confirmed"))
    return "Confirme seu email antes de entrar — veja sua caixa de entrada.";
  if (m.includes("already registered")) return "Esse email já tem conta. Tente entrar.";
  if (m.includes("not allowed") || (m.includes("invalid") && m.includes("email")))
    return "Esse email não parece válido. Use um endereço real que receba mensagens.";
  if (m.includes("password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("rate")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return "Algo deu errado. Tente de novo.";
}

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<{ kind: "confirm" | "reset"; email: string } | null>(null);

  // Already signed in (or just finished Google/Lovable sign-in): back to the app.
  useEffect(() => {
    if (ready && user) void navigate({ to: "/", search: {}, replace: true });
  }, [ready, user, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Bem-vindo de volta! 🔥");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: username.trim().slice(0, 32) },
          },
        });
        if (error) throw error;
        if (!data.session) setSentTo({ kind: "confirm", email });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSentTo({ kind: "reset", email });
      }
    } catch (err) {
      toast.error(friendlyAuthError(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  const handleSocial = async (provider: "google" | "lovable") => {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Não deu para entrar agora. Tente de novo.");
      return;
    }
    if (result.redirected) return;
    toast.success("Bem-vindo! 🔥");
    void navigate({ to: "/", search: {}, replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          search={{}}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-highlight"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao app
        </Link>
        <div className="glow-frame rounded-2xl">
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-6 sm:p-8">
            <p className="font-hud text-[10px] font-bold uppercase tracking-[0.35em] glow-text-cyan">
              アニメ // Player select
            </p>
            <h1 className="mt-2 font-display text-3xl uppercase">
              <span className="text-neon">Anime</span> Rivals
            </h1>

            {sentTo ? (
              <div className="animate-rise-in mt-6 flex flex-col items-center gap-3 text-center">
                <MailCheck className="h-12 w-12 text-highlight drop-shadow-[0_0_10px_var(--neon-cyan)]" />
                <p className="font-bold">Confira seu email</p>
                <p className="text-sm text-muted-foreground">
                  {sentTo.kind === "confirm"
                    ? `Mandamos um link de confirmação para ${sentTo.email}. Clique nele para ativar sua conta.`
                    : `Mandamos um link para ${sentTo.email} criar uma nova senha.`}
                </p>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSentTo(null);
                    setMode("signin");
                  }}
                >
                  Voltar para entrar
                </Button>
              </div>
            ) : (
              <>
                {mode !== "forgot" && (
                  <div className="glass mt-6 grid grid-cols-2 gap-1 rounded-xl p-1" role="tablist">
                    {(["signin", "signup"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={mode === m}
                        onClick={() => setMode(m)}
                        className={cn(
                          "rounded-lg py-2 font-hud text-xs font-bold uppercase transition-all",
                          mode === m
                            ? "bg-neon text-primary-foreground shadow-neon"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {m === "signin" ? "Entrar" : "Cadastrar"}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
                  {mode === "forgot" && (
                    <p className="text-sm text-muted-foreground">
                      Digite seu email e enviaremos um link para criar uma nova senha.
                    </p>
                  )}
                  {mode === "signup" && (
                    <div className="grid gap-1.5">
                      <Label htmlFor="username">Nome de usuário</Label>
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        maxLength={32}
                        required
                        placeholder="ex: SenpaiDasTretas"
                        className="glass"
                      />
                    </div>
                  )}
                  <div className="grid gap-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="glass"
                    />
                  </div>
                  {mode !== "forgot" && (
                    <div className="grid gap-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password">Senha</Label>
                        {mode === "signin" && (
                          <button
                            type="button"
                            onClick={() => setMode("forgot")}
                            className="text-xs text-highlight hover:underline"
                          >
                            Esqueci minha senha
                          </button>
                        )}
                      </div>
                      <Input
                        id="password"
                        type="password"
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="glass"
                      />
                    </div>
                  )}
                  <Button type="submit" variant="hot" size="lg" disabled={busy} className="w-full">
                    {busy ? (
                      <Loader2 className="animate-spin" />
                    ) : mode === "signup" ? (
                      <UserPlus />
                    ) : (
                      <LogIn />
                    )}
                    {mode === "signin"
                      ? "Entrar"
                      : mode === "signup"
                        ? "Criar conta"
                        : "Enviar link"}
                  </Button>
                  {mode === "forgot" && (
                    <Button type="button" variant="ghost" onClick={() => setMode("signin")}>
                      Voltar para entrar
                    </Button>
                  )}
                </form>

                {mode !== "forgot" && (
                  <>
                    <div className="my-5 flex items-center gap-3 text-xs uppercase text-muted-foreground">
                      <span className="h-px flex-1 bg-glass-border" /> ou{" "}
                      <span className="h-px flex-1 bg-glass-border" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        type="button"
                        variant="neon"
                        className="w-full"
                        onClick={() => void handleSocial("google")}
                      >
                        <GoogleMark /> Continuar com Google
                      </Button>
                      <button
                        type="button"
                        className="lovable-auth-button w-full"
                        onClick={() => void handleSocial("lovable")}
                      >
                        Continue with Lovable
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4">
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95S8.78 6.28 12 6.28c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.72 14.55 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.98 0-.6-.07-1.06-.15-1.52z"
      />
    </svg>
  );
}
