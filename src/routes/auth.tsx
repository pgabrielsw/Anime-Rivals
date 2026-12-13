import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Flame, Loader2, MailCheck, Trophy, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { requestPasswordReset } from "@/lib/auth-email.functions";
import {
  validateAuth,
  type AuthField,
  type AuthMode,
} from "@/lib/auth-validation";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Anime Rivals" },
      {
        name: "description",
        content:
          "Entre no Anime Rivals com e-mail e senha para publicar opiniões no feed, reagir e guardar seus rankings às cegas.",
      },
      { property: "og:title", content: "Entrar no Anime Rivals" },
      {
        property: "og:description",
        content: "Crie sua conta com e-mail e senha e dispute com a comunidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const PERKS = [
  { icon: Users, text: "Publique suas opiniões no Feed da Comunidade" },
  { icon: Flame, text: "Concorde ou discorde das tretas dos outros" },
  { icon: Trophy, text: "Guarde o histórico dos seus rankings às cegas" },
] as const;

const FIELD_ERRORS: Record<AuthField, string> = {
  email: "Digite um e-mail válido.",
  username: "Escolha um nome de usuário com até 32 caracteres.",
  password: "A senha deve ter pelo menos 6 caracteres.",
  confirmPassword: "As senhas não coincidem.",
};

function authErrorMessage(error: { code?: string | undefined; message: string }) {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos. Confira e tente de novo.";
    case "email_not_confirmed":
      return "Confirme seu e-mail antes de entrar. Acesse o link que enviamos para você.";
    case "user_already_exists":
      return "Este e-mail já tem uma conta. Entre com sua senha.";
    case "over_email_send_rate_limit":
      return "Muitas tentativas em pouco tempo. Aguarde um pouco e tente de novo.";
    case "weak_password":
      return "Escolha uma senha mais forte, com pelo menos 6 caracteres.";
    default:
      return "Não foi possível continuar agora. Tente de novo.";
  }
}

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (ready && user) void navigate({ to: "/", search: {}, replace: true });
  }, [ready, user, navigate]);

  const changeMode = (next: AuthMode) => {
    setMode(next);
    setFeedback(null);
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validateAuth({ mode, email, username, password, confirmPassword });
    if (invalid) {
      setFeedback({ kind: "error", text: FIELD_ERRORS[invalid] });
      return;
    }

    setBusy(true);
    setFeedback(null);
    const cleanEmail = email.trim();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          setFeedback({ kind: "error", text: authErrorMessage(error) });
          return;
        }
        toast.success("Bem-vindo de volta! 🔥");
        void navigate({ to: "/", search: {}, replace: true });
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { username: username.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          setFeedback({ kind: "error", text: authErrorMessage(error) });
          return;
        }
        if (!data.session) {
          setFeedback({
            kind: "success",
            text: `Conta criada! Enviamos um link de confirmação para ${cleanEmail}. Confirme o e-mail antes de entrar.`,
          });
          return;
        }
        toast.success("Conta criada. Bem-vindo! 🔥");
        void navigate({ to: "/", search: {}, replace: true });
        return;
      }

      // O envio NÃO usa resetPasswordForEmail: no Lovable Cloud (plano
      // gratuito) o SMTP padrão do Auth só entrega para endereços da equipe.
      // A server function gera o link com generateLink e entrega via Resend.
      try {
        await requestPasswordReset({ data: { email: cleanEmail } });
      } catch (resetError) {
        console.error("[auth] falha ao solicitar recuperação de senha:", resetError);
      }
      setFeedback({
        kind: "success",
        text: `Se houver uma conta para ${cleanEmail}, enviaremos um link para redefinir a senha.`,
      });
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "signup" ? "Criar conta" : mode === "forgot" ? "Recuperar senha" : "Entrar";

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
            <p className="mt-2 text-sm text-muted-foreground">
              Use seu e-mail e senha para entrar ou criar sua conta.
            </p>

            <ul className="mt-6 space-y-2.5">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="glass flex items-center gap-3 rounded-xl p-3 text-sm">
                  <Icon className="h-5 w-5 shrink-0 text-highlight" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>

            {feedback?.kind === "success" ? (
              <div className="mt-6 rounded-xl border border-tag-acclaim/40 bg-tag-acclaim/10 p-5 text-center">
                <MailCheck className="mx-auto h-9 w-9 text-tag-acclaim" aria-hidden />
                <h2 className="mt-3 font-display text-xl uppercase">Verifique seu e-mail</h2>
                <p className="mt-2 text-sm text-muted-foreground">{feedback.text}</p>
                <Button
                  type="button"
                  variant="neon"
                  className="mt-5 w-full"
                  onClick={() => changeMode("login")}
                >
                  Voltar para entrar
                </Button>
              </div>
            ) : (
              <>
                <div className="glass mt-6 grid grid-cols-2 gap-1 rounded-xl p-1" role="group" aria-label="Acesso à conta">
                  {(["login", "signup"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={mode === item}
                      onClick={() => changeMode(item)}
                      className={cn(
                        "rounded-lg px-3 py-2 font-hud text-xs font-bold uppercase transition-colors",
                        mode === item
                          ? "bg-neon text-primary-foreground shadow-neon"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item === "login" ? "Entrar" : "Cadastrar"}
                    </button>
                  ))}
                </div>

                <form className="mt-5 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
                  <div className="space-y-2">
                    <Label htmlFor="auth-email">E-mail</Label>
                    <Input
                      id="auth-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="voce@exemplo.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      disabled={busy}
                      required
                    />
                  </div>

                  {mode === "signup" && (
                    <div className="space-y-2">
                      <Label htmlFor="auth-username">Nome de usuário</Label>
                      <Input
                        id="auth-username"
                        autoComplete="username"
                        placeholder="Como você quer ser chamado"
                        maxLength={32}
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        disabled={busy}
                        required
                      />
                    </div>
                  )}

                  {mode !== "forgot" && (
                    <div className="space-y-2">
                      <Label htmlFor="auth-password">Senha</Label>
                      <Input
                        id="auth-password"
                        type="password"
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        placeholder={mode === "signup" ? "Mínimo de 6 caracteres" : "Sua senha"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={busy}
                        required
                      />
                    </div>
                  )}

                  {mode === "signup" && (
                    <div className="space-y-2">
                      <Label htmlFor="auth-confirm-password">Confirme a senha</Label>
                      <Input
                        id="auth-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Digite a senha novamente"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        disabled={busy}
                        required
                      />
                    </div>
                  )}

                  {feedback?.kind === "error" && (
                    <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                      {feedback.text}
                    </p>
                  )}

                  <Button type="submit" variant="hot" size="lg" className="w-full" disabled={busy}>
                    {busy && <Loader2 className="animate-spin" />}
                    {busy ? "Aguarde…" : mode === "forgot" ? "Enviar link de recuperação" : title}
                  </Button>
                </form>

                <div className="mt-4 text-center text-sm">
                  {mode === "login" && (
                    <button
                      type="button"
                      className="text-highlight hover:underline"
                      onClick={() => changeMode("forgot")}
                    >
                      Esqueci minha senha
                    </button>
                  )}
                  {mode === "forgot" && (
                    <button
                      type="button"
                      className="text-highlight hover:underline"
                      onClick={() => changeMode("login")}
                    >
                      Voltar para entrar
                    </button>
                  )}
                  {mode === "signup" && (
                    <p className="text-xs text-muted-foreground">
                      Seu nome de usuário aparece no seu perfil público.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
