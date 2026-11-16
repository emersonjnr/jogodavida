# Patrimônio City

Jogo web (city-builder isométrico) em que a sua cidade cresce de acordo com os investimentos reais que você faz **na sua própria corretora**. O app nunca recebe nem movimenta dinheiro.

> Este jogo é educativo e não constitui recomendação de investimento. Rentabilidade passada não garante rentabilidade futura. Investimentos envolvem risco de perda.

A especificação completa está em [docs/PROMPT.md](docs/PROMPT.md), e as decisões técnicas em [docs/DECISIONS.md](docs/DECISIONS.md).

## Pré-requisitos

- **Node.js 24** (veja `.nvmrc`)
- **Docker Desktop** aberto, necessário só para o banco local (Supabase)

## Primeiros passos

```bash
npm install                 # instala as dependências
cp .env.example .env.local  # cria seu arquivo de variáveis (no PowerShell: copy .env.example .env.local)
npm run dev                 # abre o app em http://localhost:3000
```

## Banco de dados local (Supabase)

```bash
npm run db:start    # sobe Postgres, Auth etc. no Docker (a 1ª vez baixa as imagens e demora)
npm run db:status   # mostra as URLs e chaves: copie para o .env.local
npm run db:reset    # recria o banco do zero aplicando supabase/migrations
npm run db:stop     # desliga
```

O painel do banco (Supabase Studio) fica em http://127.0.0.1:54323 enquanto ele estiver ligado.

## Comandos de qualidade

| Comando             | O que faz                                       |
| ------------------- | ----------------------------------------------- |
| `npm run typecheck` | Confere os tipos do TypeScript                  |
| `npm run lint`      | Procura erros e más práticas no código (ESLint) |
| `npm run format`    | Formata o código automaticamente (Prettier)     |
| `npm test`          | Roda os testes unitários (Vitest)               |
| `npm run test:e2e`  | Roda os testes no navegador (Playwright)        |
| `npm run build`     | Gera a versão de produção                       |

Antes de rodar o `test:e2e` pela primeira vez, instale o navegador de teste com `npx playwright install chromium`.

A cada `git commit`, o **Husky** roda o lint e o formatador só nos arquivos alterados. No GitHub, o **CI** (`.github/workflows/ci.yml`) roda typecheck, lint, formatação, testes e build a cada push.

## Estrutura

```
app/          rotas e páginas (Next.js App Router)
components/   componentes React reutilizáveis
config/       configuração do jogo (nome, carreiras, construções…)
game/         motor do jogo (Phaser), a partir da Fase 1
lib/          lógica: i18n, dados de mercado, carteira, mentor, pontuação
locales/      textos da interface por idioma
supabase/     config do banco, migrations e edge functions
tests/        setup dos testes e testes e2e
docs/         especificação, arquitetura e decisões
```
