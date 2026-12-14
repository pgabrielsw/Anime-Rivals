import { describe, expect, it } from "vitest";

import { buildPasswordResetEmail } from "@/lib/password-reset-email.server";

const ACTION_LINK =
  "https://example.supabase.co/auth/v1/verify?token=abc123&type=recovery&redirect_to=https://animerivals.pgabriel.com.br/reset-password";

describe("buildPasswordResetEmail", () => {
  it("monta assunto, destinatário e remetente padrão de marca", () => {
    const message = buildPasswordResetEmail({ to: "jogador@exemplo.com", actionLink: ACTION_LINK });

    expect(message.to).toBe("jogador@exemplo.com");
    expect(message.from).toBe("Anime Rivals <no-reply@pgabriel.com.br>");
    expect(message.subject).toContain("redefinir a senha");
    expect(message.subject).toContain("Anime Rivals");
  });

  it("aceita remetente alternativo via configuração", () => {
    const message = buildPasswordResetEmail({
      to: "jogador@exemplo.com",
      actionLink: ACTION_LINK,
      from: "Anime Rivals <noreply@notify.pgabriel.com.br>",
    });

    expect(message.from).toBe("Anime Rivals <noreply@notify.pgabriel.com.br>");
  });

  it("inclui o link de recuperação no texto puro, sem escape", () => {
    const message = buildPasswordResetEmail({ to: "jogador@exemplo.com", actionLink: ACTION_LINK });

    expect(message.text).toContain(ACTION_LINK);
    expect(message.text).toContain("ignorar este e-mail");
  });

  it("inclui o link escapado no HTML (botão e fallback)", () => {
    const message = buildPasswordResetEmail({ to: "jogador@exemplo.com", actionLink: ACTION_LINK });

    expect(message.html).toContain("type=recovery&amp;redirect_to=");
    expect(message.html).not.toContain("type=recovery&redirect_to=");
    expect(message.html).toContain("Redefinir minha senha");
  });

  it("usa o logo hospedado no próprio site quando recebe a origem", () => {
    const message = buildPasswordResetEmail({
      to: "jogador@exemplo.com",
      actionLink: ACTION_LINK,
      assetsOrigin: "https://animerivals.pgabriel.com.br",
    });

    expect(message.html).toContain(
      'src="https://animerivals.pgabriel.com.br/brand/email-logo.png"',
    );
    expect(message.html).toContain('alt="Anime Rivals"');
  });

  it("escapa o e-mail do destinatário no HTML", () => {
    const message = buildPasswordResetEmail({ to: "<x>@exemplo.com", actionLink: ACTION_LINK });

    expect(message.html).toContain("&lt;x&gt;@exemplo.com");
    expect(message.html).not.toContain("<x>@exemplo.com");
  });
});
