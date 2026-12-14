# Templates de e-mail do Supabase Auth (pt-BR)

Desde que o projeto passou para um Supabase próprio, os e-mails de **confirmação de conta**
e **troca de e-mail** saem do Supabase Auth — e, sem configuração, chegam com o template padrão
em inglês ("Confirm your signup"). Estes arquivos trazem as versões em português, no visual do app.

| Template no painel     | Arquivo             | Assunto                                            |
| ---------------------- | ------------------- | -------------------------------------------------- |
| Confirm signup         | `confirmation.html` | Confirme seu e-mail para entrar no Anime Rivals    |
| Change email address   | `email_change.html` | Confirme seu novo e-mail no Anime Rivals           |
| Reset password         | `recovery.html`     | Seu link para redefinir a senha do Anime Rivals    |

O `recovery.html` só é usado se um dia o app voltar a chamar `resetPasswordForEmail`. Hoje a
recuperação sai pelo Resend (`src/lib/password-reset-email.server.ts`), com o mesmo texto e visual.

## Logo

O topo de cada e-mail carrega `{{ .SiteURL }}/brand/email-logo.png`, que fica em `public/brand/`.
Para a imagem aparecer, o **Site URL** do Supabase (Authentication → URL Configuration) precisa
ser o endereço público do app, e não `localhost`. Se o e-mail estiver bloqueando imagens, o leitor
vê o texto alternativo "Anime Rivals".

## Como aplicar

1. Supabase Dashboard → **Authentication → Emails → Templates**.
2. Para cada template da tabela, cole o assunto e o conteúdo do arquivo correspondente e salve.
3. Mande um cadastro de teste para conferir.

Alternativa via CLI: declarar `[auth.email.template.confirmation]` etc. no `supabase/config.toml`
com `subject` e `content_path` e rodar `supabase config push`. Atenção: o push envia **toda** a
seção `[auth]` do arquivo — confira `site_url` e as URLs de redirecionamento antes, para não
sobrescrever o que está no painel com valores padrão.

## Dica de entrega

O SMTP padrão do Supabase tem limite baixo de envios por hora e costuma cair no spam. Em
**Authentication → Emails → SMTP Settings** dá para usar o próprio Resend
(`smtp.resend.com`, porta 465, usuário `resend`, senha = API key) com o remetente
`no-reply@pgabriel.com.br` — assim todos os e-mails do app saem do mesmo domínio verificado.
