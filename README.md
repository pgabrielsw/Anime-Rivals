<p align="center">
  <img src="public/brand/logo.png" alt="Anime Rivals" width="320">
</p>

<p align="center">
  <strong>Monte seu Top 10 de animes, dê sua opinião sobre cada um e descubra quem concorda com você.</strong>
</p>

<p align="center">
  <a href="https://animerivals.pgabriel.com.br">animerivals.pgabriel.com.br</a>
</p>

---

O **Anime Rivals** é um lugar para fãs de anime trocarem opiniões. Cada pessoa monta o seu Top 10,
dá nota e opinião sobre qualquer anime do MyAnimeList e acompanha, no feed da comunidade, quem
concorda ou discorda dela.

## Funcionalidades

### Feed da comunidade
- Primeira tela do site: as opiniões mais recentes de todo mundo, atualizadas sozinhas a cada 15 segundos.
- Ordenação por **recentes**, **mais contestadas** e **mais aclamadas**.
- Botões de **concordo** e **discordo** com contagem e barra de proporção (não dá para reagir à própria opinião).
- Destaques: a **opinião mais contestada da semana** e o **nº 1 da comunidade**, o anime que mais aparece em 1º lugar nos Top 10.
- Perfil público de cada pessoa, com as opiniões, os Top 10 e a nota média.

### Opiniões
- Busca em tempo real em todo o catálogo do MyAnimeList (com os animes em alta quando a busca está vazia).
- Nota de 1 a 10, uma etiqueta (*Aclamação Imparável*, *Obra-Prima*, *Superestimado*, *Subestimado*, *Decepcionante*) e um comentário curto.
- Lista "Minhas opiniões" com ordenação, filtro por etiqueta, edição e exclusão com opção de desfazer.
- Card de imagem (1080×1350) para compartilhar a opinião, com assinatura opcional.

### Meu Top 10
Dois modos na mesma aba:
- **Do meu jeito** (padrão): busque e escolha os 10 animes que você mais gosta, reorganize, troque e salve quando quiser.
- **Modo surpresa**: 10 animes são sorteados e aparecem um de cada vez; você decide a posição sem saber o que vem depois, e não dá para mudar. Dá para escolher a origem: os mais populares, a temporada atual, ação e shounen, ou clássicos dos anos 90 e 2000.

Ao terminar, o Top 10 vai para o histórico e pode virar imagem ou texto para compartilhar.

### Conta e perfil
- Cadastro com e-mail e senha, confirmação por e-mail e recuperação de senha.
- Quem usa sem conta não perde nada: opiniões e o último Top 10 ficam no navegador e vão para a conta no primeiro login.
- Perfil com nome editável, estatísticas, histórico de Top 10 e **conquistas** com barra de progresso e aviso ao desbloquear.

### Detalhes de experiência
- Textos em português natural, mensagens de erro que explicam o que fazer e confirmações antes de ações sem volta.
- Efeitos sonoros gerados no próprio navegador (sem arquivos de áudio), com botão para silenciar.
- E-mails no visual do app: confirmação de conta, troca de e-mail e recuperação de senha.
- Ícone, imagem de prévia para redes sociais e layout responsivo.

## Tecnologias

| Área | Ferramentas |
| --- | --- |
| Front-end | React 19, TypeScript, TanStack Start, TanStack Router, TanStack Query |
| Interface | Tailwind CSS 4, Radix UI (componentes no estilo shadcn/ui), Lucide |
| Back-end | Supabase (Auth + Postgres com Row Level Security), server functions do TanStack Start |
| Dados de anime | API compatível com a Jikan v4 ([Tenrai](https://tenrai.org)), com dados do MyAnimeList |
| E-mail | Resend (recuperação de senha) e modelos próprios no Supabase Auth |
| Imagens | html2canvas-pro (cards de compartilhamento), canvas-confetti |
| Testes | Vitest + Testing Library |
| Deploy | Vercel (build com Nitro; também gera Cloudflare Workers fora da Vercel) |

## Como funciona por dentro

- **Regras como funções puras.** Montar o Top 10, ordenar o feed, calcular conquistas e destaques ficam em `src/lib/` e são cobertos por testes, sem depender de tela ou rede.
- **API com limite de requisições.** Todas as chamadas de anime passam por `src/lib/jikan.ts`: fila com intervalo entre pedidos, novas tentativas com espera crescente para erros 429/5xx, tempo limite e cache pelo TanStack Query.
- **Dados públicos sem exposição.** As tabelas só podem ser lidas pelo próprio dono (RLS). Tudo o que é público (feed, perfis, rankings e o nº 1 da comunidade) sai de *views* que mostram só as colunas publicadas e o total de votos, nunca quem votou.
- **Visitante e conta no mesmo caminho.** `useHotTakes` escolhe entre navegador e nuvem, e `CloudSync` leva os dados do visitante para a conta após o login.
- **Recuperação de senha pelo Resend.** O servidor gera o link com `auth.admin.generateLink` e envia pelo domínio do app, sempre respondendo da mesma forma para não revelar se o e-mail tem conta.

```
src/
  components/
    feed/       Feed, cards, destaques e perfil público
    hottakes/   Busca de animes e formulário de opinião
    topten/     Aba Top 10: modo "Do meu jeito", resultado e salvamento
    blind/      Modo surpresa
    profile/    Perfil, conquistas e histórico
    share/      Cards de imagem para compartilhar
    auth/       Menu da conta, sincronização e campos de senha
  lib/          Regras puras, cliente da API de anime, acesso ao Supabase, e-mails
  routes/       Páginas: / (abas), /auth, /reset-password
  test/         Testes das regras
supabase/
  migrations/   Schema completo do banco (tabelas, RLS, views e funções)
  templates/    Modelos de e-mail do Supabase Auth em português
public/brand/   Logo, ícones e imagem de prévia
```

## Rodando localmente

Requisitos: Node.js 20.19+ (ou 22+) e [Bun](https://bun.sh) (ou npm).

```sh
git clone <url-do-repositorio>
cd blind-rank-anime-opinions
bun install
cp .env.example .env   # preencha com os dados do seu projeto Supabase
bun run dev            # http://localhost:8080
```

### Variáveis de ambiente

| Variável | Onde é usada |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Navegador (chave pública do Supabase) |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Servidor (SSR) |
| `SUPABASE_SERVICE_ROLE_KEY` | Servidor: gerar o link de recuperação de senha. **Nunca exponha no navegador.** |
| `RESEND_API_KEY` | Servidor: envio do e-mail de recuperação |
| `RESEND_FROM_EMAIL` | Opcional: remetente (padrão `Anime Rivals <no-reply@pgabriel.com.br>`) |

### Configurando o Supabase

1. Crie um projeto vazio e rode, em ordem, os arquivos de `supabase/migrations/` no SQL Editor.
2. Em **Authentication → URL Configuration**, defina o *Site URL* como o endereço público do app e adicione `/reset-password` às URLs de redirecionamento.
3. Cole os modelos de e-mail de `supabase/templates/` (o [README da pasta](supabase/templates/README.md) explica cada um).

### Scripts

| Comando | O que faz |
| --- | --- |
| `bun run dev` | Servidor de desenvolvimento |
| `bun run build` | Build de produção (na Vercel: `.vercel/output/`; fora dela: Worker da Cloudflare em `.output/`) |
| `bun run preview` | Visualiza o build localmente |
| `bun run test` | Roda os testes |
| `bun run lint` | ESLint |
| `bun run format` | Prettier |

## Deploy

### Vercel (produção)

O site está publicado na Vercel. Ao rodar o build lá, o Nitro detecta o ambiente e gera
`.vercel/output`, que a Vercel publica sozinha — não é preciso configurar pasta de saída.

1. Importe o repositório na Vercel (o comando de build padrão, `bun run build`, já serve).
2. Em **Settings → Environment Variables**, cadastre todas as variáveis da tabela acima.
3. Aponte o domínio para o projeto em **Settings → Domains**.

### Cloudflare Workers (alternativa)

Fora da Vercel, o build gera um Worker da Cloudflare em `.output/`. Com o
[Wrangler](https://developers.cloudflare.com/workers/wrangler/) autenticado:

```sh
bun run build
npx wrangler deploy
```

As variáveis de servidor ficam nos *secrets* do Worker (`npx wrangler secret put NOME`).

## Autor

Desenvolvido por **Pablo Gabriel** — [LinkedIn](https://www.linkedin.com/in/pgabrielsw)

Dados de anime do [MyAnimeList](https://myanimelist.net), via [Tenrai](https://tenrai.org).

## Licença

Distribuído sob a [Licença MIT](LICENSE). Veja o arquivo [LICENSE](LICENSE) para os termos completos.
