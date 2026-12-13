# Blind Rank Anime Opinions

Crie a estrutura front-end de uma aplicação web de ranking e opiniões de animes chamada "Anime Hot Takes & Blind Ranking". 

A aplicação deve ter duas funcionalidades principais navegáveis por abas superiores (Tabs):

1. MODO BLIND RANKING:

- Um jogo de ranqueamento às cegas com 10 posições numeradas (1º ao 10º lugar), inicialmente vazias.

- Uma área central de "Próximo Anime" que sorteia ou puxa sequencialmente um anime de uma lista local (mock data com pelo menos 15 animes famosos, contento título, imagem de capa e gênero).

- Botões ou sistema de clique nos slots (1 a 10) para alocar o anime atual na posição escolhida. Uma vez alocado, aquele slot fica ocupado e não pode ser alterado até terminar a rodada.

- Quando o usuário alocar o anime em um slot, o próximo anime da fila é exibido automaticamente.

- Quando todos os 10 slots forem preenchidos, exiba um modal ou tela de conclusão com o ranking final completo e um botão de "Reiniciar Jogo".

2. MODO HOT TAKES (Opiniões Polêmicas):

- Uma lista/grid de cards de animes populares.

- Cada card deve permitir que o usuário:

  a) Atribua uma nota de 1 a 10.

  b) Selecione uma tag de opinião rápida (opções: "Aclamação Imparável", "Superestimado", "Subestimado", "Obra-Prima", "Decepcionante").

  c) Adicione um comentário curto com a sua justificativa ("Hot Take").

- Um painel de "Meus Hot Takes" que exibe todas as avaliações salvas pelo usuário no LocalStorage.

Requisitos Técnicos Iniciais:

- Use Tailwind CSS e componentes do Shadcn UI (Card, Button, Tabs, Dialog, Badge, Select, Input).

- Mantenha todo o estado no front-end (React state / LocalStorage), sem necessidade de banco de dados ou backend neste momento.

- Garanta que a interface seja limpa, funcional e responsiva para desktop e mobile.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a7f3b881-480f-4913-b55e-d77c393b2244).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
