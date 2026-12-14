import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Flame, Loader2, MailCheck, Trophy, Users } from "lucide-react";
import { toast } from "sonner";

import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { requestPasswordReset } from "@/lib/auth-email.functions";
import { validateAuth, type AuthField, type AuthMode } from "@/lib/auth-validation";
import { cn } from "@/lib/utils";

/** `?modo=criar` / `?modo=recuperar` open the page straight in that mode (e.g. from an expired reset link). */
const MODE_PARAM = { entrar: "login", criar: "signup", recuperar: "forgot" } as const;
type ModeParam = keyof typeof MODE_PARAM;

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { modo?: ModeParam } => {
    const modo = search["modo"];
    return typeof modo === "string" && modo in MODE_PARAM && modo !== "entrar"
      ? { modo: modo as ModeParam }
      : {};
  },
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Anime Rivals" },
      {
        name: "description",
        content:
          "Entre no Anime Rivals para publicar suas opiniões no feed, reagir às dos outros e guardar seus Top 10.",
      },
      { property: "og:title", content: "Entrar no Anime Rivals" },
      {
        property: "og:description",
        content: "Crie sua conta e venha discutir anime com a comunidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const PERKS = [
  { icon: Users, text: "Publique suas opiniões no feed da comunidade" },
  { icon: Flame, text: "Concorde ou discorde das opiniões de outros fãs" },
  { icon: Trophy, text: "Guarde todos os Top 10 que você montar" },
] as const;

const SUBTITLE: Record<AuthMode, string> = {
  login: "Que bom te ver de novo. Entre para continuar de onde parou.",
  signup: "Leva menos de um minuto. Suas opiniões e rankings ficam salvos na conta.",
  forgot:
    "Sem problema. Digite o e-mail da sua conta e você recebe um link para criar uma senha nova.",
};

const SUBMIT_LABEL: Record<AuthMode, { idle: string; busy: string }> = {
  login: { idle: "Entrar", busy: "Entrando…" },
  signup: { idle: "Criar conta", busy: "Criando sua conta…" },
  forgot: { idle: "Enviar link", busy: "Enviando…" },
};

type Feedback =
  | { kind: "error"; text: string; field?: AuthField; resendTo?: string }
  | { kind: "success"; title: string; text: string };

function fieldError(field: AuthField, mode: AuthMode, username: string): string {
  switch (field) {
    case "email":
      return "Esse e-mail não parece certo. Dá uma conferida?";
    case "username":
      return username.trim()
        ? "Esse nome ficou grande demais — use até 32 caracteres."
        : "Escolha um nome para aparecer no seu perfil.";
    case "password":
      return mode === "signup"
        ? "A senha precisa ter pelo menos 6 caracteres."
        : "Digite sua senha.";
    case "confirmPassword":
      return "As duas senhas não estão iguais.";
  }
}

function authErrorMessage(error: { code?: string | undefined; message: string }) {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou senha não conferem. Tente de novo ou redefina a senha.";
    case "email_not_confirmed":
      return "Falta só confirmar seu e-mail. Abra o link enviado quando você criou a conta.";
    case "user_already_exists":
      return "Já existe uma conta com esse e-mail. É só entrar com sua senha.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Espere um minutinho e tente de novo.";
    case "weak_password":
      return "Essa senha é fácil de adivinhar. Tente uma mais forte, com pelo menos 6 caracteres.";
    default:
      return "Algo deu errado no site. Tente de novo em instantes.";
  }
}

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const { modo } = Route.useSearch();
  const [mode, setMode] = useState<AuthMode>(modo ? MODE_PARAM[modo] : "login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const fieldRefs = useRef<Partial<Record<AuthField, HTMLInputElement | null>>>({});

  useEffect(() => {
    if (ready && user) void navigate({ to: "/", search: {}, replace: true });
  }, [ready, user, navigate]);

  const changeMode = (next: AuthMode) => {
    setMode(next);
    setFeedback(null);
    setPassword("");
    setConfirmPassword("");
  };

  const invalidField = feedback?.kind === "error" ? feedback.field : undefined;
  const fieldProps = (field: AuthField) => ({
    ref: (el: HTMLInputElement | null) => {
      fieldRefs.current[field] = el;
    },
    "aria-invalid": invalidField === field || undefined,
    "aria-describedby": invalidField === field ? "auth-error" : undefined,
    disabled: busy,
  });

  const handleResend = async (to: string) => {
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: to,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) toast.error(authErrorMessage(error));
      else
        toast.success("E-mail reenviado", { description: `Confira a caixa de entrada de ${to}.` });
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validateAuth({ mode, email, username, password, confirmPassword });
    if (invalid) {
      setFeedback({ kind: "error", text: fieldError(invalid, mode, username), field: invalid });
      fieldRefs.current[invalid]?.focus();
      return;
    }

    setBusy(true);
    setFeedback(null);
    const cleanEmail = email.trim();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          setFeedback({
            kind: "error",
            text: authErrorMessage(error),
            ...(error.code === "email_not_confirmed" ? { resendTo: cleanEmail } : {}),
          });
          return;
        }
        toast.success("Que bom te ver de novo!");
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
          setFeedback({
            kind: "error",
            text: authErrorMessage(error),
            ...(error.code === "user_already_exists" ? { field: "email" as const } : {}),
          });
          return;
        }
        if (!data.session) {
          setFeedback({
            kind: "success",
            title: "Falta só confirmar",
            text: `Um link de confirmação foi enviado para ${cleanEmail}. Abra o e-mail, clique em confirmar e pronto — sua conta está ativa. Não chegou? Olhe a caixa de spam.`,
          });
          return;
        }
        toast.success("Conta criada!", { description: "Bora montar seu primeiro Top 10?" });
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
        title: "Confira seu e-mail",
        text: `Se existir uma conta com ${cleanEmail}, o link para criar uma senha nova chega em instantes. Ele vale por pouco tempo, então use logo. Não chegou? Olhe a caixa de spam.`,
      });
    } finally {
      setBusy(false);
    }
  };

  const submit = SUBMIT_LABEL[mode];

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          search={{}}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-highlight"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar para o app
        </Link>
        <div className="glow-frame rounded-2xl">
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-6 sm:p-8">
            <h1>
              <img
                src="/brand/logo-horizontal.png"
                alt="Anime Rivals"
                width={681}
                height={160}
                className="h-12 w-auto"
              />
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{SUBTITLE[mode]}</p>

            {mode === "signup" && (
              <ul className="mt-6 space-y-2.5">
                {PERKS.map(({ icon: Icon, text }) => (
                  <li key={text} className="glass flex items-center gap-3 rounded-xl p-3 text-sm">
                    <Icon className="h-5 w-5 shrink-0 text-highlight" aria-hidden />
                    {text}
                  </li>
                ))}
              </ul>
            )}

            {feedback?.kind === "success" ? (
              <div
                role="status"
                className="mt-6 rounded-xl border border-tag-acclaim/40 bg-tag-acclaim/10 p-5 text-center"
              >
                <MailCheck className="mx-auto h-9 w-9 text-tag-acclaim" aria-hidden />
                <h2 className="mt-3 font-display text-xl uppercase">{feedback.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{feedback.text}</p>
                <Button
                  type="button"
                  variant="neon"
                  className="mt-5 w-full"
                  onClick={() => changeMode("login")}
                >
                  Ir para o login
                </Button>
              </div>
            ) : (
              <>
                {mode !== "forgot" && (
                  <div
                    className="glass mt-6 grid grid-cols-2 gap-1 rounded-xl p-1"
                    role="group"
                    aria-label="Entrar ou criar conta"
                  >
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
                        {item === "login" ? "Entrar" : "Criar conta"}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  className="mt-5 space-y-4"
                  noValidate
                  onSubmit={(event) => void handleSubmit(event)}
                >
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
                      {...fieldProps("email")}
                    />
                  </div>

                  {mode === "signup" && (
                    <div className="space-y-2">
                      <Label htmlFor="auth-username">Nome no perfil</Label>
                      <Input
                        id="auth-username"
                        autoComplete="nickname"
                        placeholder="Como a comunidade vai te ver"
                        maxLength={32}
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        {...fieldProps("username")}
                      />
                      <p className="text-xs text-muted-foreground">
                        Aparece nas suas opiniões e no seu perfil. Dá para trocar depois.
                      </p>
                    </div>
                  )}

                  {mode !== "forgot" && (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <Label htmlFor="auth-password">Senha</Label>
                        {mode === "login" && (
                          <button
                            type="button"
                            className="text-xs text-highlight hover:underline"
                            onClick={() => changeMode("forgot")}
                          >
                            Esqueceu a senha?
                          </button>
                        )}
                      </div>
                      <PasswordInput
                        id="auth-password"
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        placeholder={mode === "signup" ? "Pelo menos 6 caracteres" : "Sua senha"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        {...fieldProps("password")}
                      />
                    </div>
                  )}

                  {mode === "signup" && (
                    <div className="space-y-2">
                      <Label htmlFor="auth-confirm-password">Repita a senha</Label>
                      <PasswordInput
                        id="auth-confirm-password"
                        autoComplete="new-password"
                        placeholder="Só para garantir"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        {...fieldProps("confirmPassword")}
                      />
                    </div>
                  )}

                  {feedback?.kind === "error" && (
                    <div
                      id="auth-error"
                      role="alert"
                      className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                    >
                      <p>{feedback.text}</p>
                      {feedback.resendTo && (
                        <button
                          type="button"
                          disabled={resending}
                          onClick={() => void handleResend(feedback.resendTo!)}
                          className="mt-2 inline-flex items-center gap-1.5 font-bold text-highlight hover:underline disabled:opacity-60"
                        >
                          {resending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Reenviar e-mail de confirmação
                        </button>
                      )}
                    </div>
                  )}

                  <Button type="submit" variant="hot" size="lg" className="w-full" disabled={busy}>
                    {busy && <Loader2 className="animate-spin" />}
                    {busy ? submit.busy : submit.idle}
                  </Button>
                </form>

                {mode === "forgot" && (
                  <div className="mt-4 text-center text-sm">
                    <button
                      type="button"
                      className="text-highlight hover:underline"
                      onClick={() => changeMode("login")}
                    >
                      Lembrei a senha, quero entrar
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
