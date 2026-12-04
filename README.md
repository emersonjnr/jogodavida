# Patrimônio City

**Um city-builder isométrico em que a sua cidade cresce de acordo com os investimentos reais que você faz na sua própria corretora.** Cada ativo vira uma construção, a cotação real faz o prédio crescer ou encolher, e os proventos viram colheitas e aluguéis. O objetivo é criar o hábito de investir com constância, não "ficar rico rápido".

O app **nunca recebe nem movimenta dinheiro**: o jogador declara a carteira ou importa o extrato da B3/corretora.

> Este jogo é educativo e não constitui recomendação de investimento. Rentabilidade passada não garante rentabilidade futura. Investimentos envolvem risco de perda.

🔗 **No ar:** [patrimonio-city.vercel.app](https://patrimonio-city.vercel.app) · veja a [cidade de exemplo](https://patrimonio-city.vercel.app/demo), com a história fictícia de uma investidora ao longo de 24 meses.

> **Status:** fases 0 a 6 do plano concluídas, com CI verde. O banco é o projeto de desenvolvimento do Supabase (só dados de teste).

## O que já existe

- **Cidade isométrica** em Phaser 4: construir, mover, arrastar o mapa, zoom com pinça ou roda do mouse, cenário vivo.
- **Carteira**: ações, FIIs, ETFs, Fiagros, Tesouro e CDB declarados à mão ou **importados do extrato** (.xlsx/.csv, lido no próprio navegador). Cada ativo vira uma construção ligada à sua categoria (uma plantação para um Fiagro, um prédio comercial para um FII…).
- **Dados de mercado reais**: uma Edge Function agendada (pg_cron) busca cotações e proventos na brapi.dev todo dia útil. O valor define o nível do prédio; cada aporte planta uma muda.
- **Diário da cidade**: o que cresceu, o que caiu, as colheitas e o porquê.
- **Progressão**: XP, nível da cidade, conquistas e bônus de diversificação, todos **recalculados a partir dos dados** por funções puras (nada de XP guardado que possa ficar inconsistente).
- **Multiplayer**: amigos, visita à cidade dos outros (sem mostrar valores em R$), vizinhanças com chat moderado em tempo real, rankings justos e desafio coletivo do mês.
- **Mentora Cora (IA)**: chat e lições com quiz corrigido no servidor. A IA recebe só **contexto agregado** (setor, %, variação), nunca valores em reais, e tem limite diário por jogador.
- **Conta e LGPD**: login anônimo que vira conta com e-mail/Google, exportar e excluir os dados.

## Engenharia

|                 |                                                                                                                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stack**       | Next.js 16 (App Router) · React 19 · TypeScript no modo mais estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) · Tailwind 4 · Phaser 4                                                                                                                          |
| **Backend**     | Supabase: Postgres com RLS, Auth, Realtime, Edge Functions (Deno) e pg_cron                                                                                                                                                                                                      |
| **Arquitetura** | Lógica de jogo em funções puras e testáveis (`lib/scoring`, `lib/portfolio`, `lib/growth`); código compartilhado entre app e Edge Functions em `supabase/functions/_shared`; fontes trocáveis por interfaces (`MarketDataProvider`, `PortfolioSource`, pronta para Open Finance) |
| **Privacidade** | Chaves secretas só no servidor; vitrine pública calculada no servidor sem valores em R$; moderação do chat implementada em TypeScript e em SQL, com um teste que garante que as duas concordam                                                                                   |
| **Testes**      | Vitest (unidade), testes de RLS contra o banco real e Playwright (e2e com tela de celular primeiro)                                                                                                                                                                              |
| **Qualidade**   | ESLint, Prettier, Husky + lint-staged e GitHub Actions (tipos, lint, formatação, testes, build e e2e)                                                                                                                                                                            |
| **Decisões**    | Registradas em [docs/DECISIONS.md](docs/DECISIONS.md); arquitetura em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); especificação original em [docs/PROMPT.md](docs/PROMPT.md)                                                                                                   |

## Pré-requisitos

- **Node.js 24** (veja `.nvmrc`)
- Conta gratuita em **supabase.com**, para o banco de desenvolvimento (não precisa de Docker)

## Primeiros passos

```bash
npm install                 # instala as dependências
cp .env.example .env.local  # cria seu arquivo de variáveis (no PowerShell: copy .env.example .env.local)
npm run dev                 # abre o app em http://localhost:3000
```

## Banco de dados (Supabase na nuvem, projeto de desenvolvimento)

Não usamos Docker. O banco de desenvolvimento é um projeto gratuito em supabase.com (`patrimonio-city-dev`). Coloque nele **somente dados de teste**.

Configuração, uma única vez por computador:

```bash
npx supabase login                            # abre o navegador para autorizar o CLI
npx supabase link --project-ref SEU_PROJECT_REF   # pede a senha do banco
```

O `project-ref` é o código que aparece na URL do painel: `supabase.com/dashboard/project/<project-ref>`.

No dia a dia:

```bash
npm run db:new -- nome_da_mudanca   # cria um arquivo novo em supabase/migrations
npm run db:push                     # aplica as migrations novas no projeto dev
npm run db:migrations               # lista quais migrations já foram aplicadas
npm run db:types                    # regenera lib/supabase/database.types.ts a partir do banco
```

A URL e a chave pública (publishable) ficam em **Project Settings → API Keys** no painel. Copie para o `.env.local`.

## Comandos de qualidade

| Comando             | O que faz                                       |
| ------------------- | ----------------------------------------------- |
| `npm run typecheck` | Confere os tipos do TypeScript                  |
| `npm run lint`      | Procura erros e más práticas no código (ESLint) |
| `npm run format`    | Formata o código automaticamente (Prettier)     |
| `npm test`          | Roda os testes unitários (Vitest)               |
| `npm run test:e2e`  | Roda os testes no navegador (Playwright)        |
| `npm run test:rls`  | Testa a privacidade (RLS) no banco dev real     |
| `npm run build`     | Gera a versão de produção                       |

Antes de rodar o `test:e2e` pela primeira vez, instale o navegador de teste com `npx playwright install chromium`.

A cada `git commit`, o **Husky** roda o lint e o formatador só nos arquivos alterados. No GitHub, o **CI** (`.github/workflows/ci.yml`) roda typecheck, lint, formatação, testes e build a cada push.

## O que já dá para fazer

- `http://localhost:3000/cidade`: a cidade isométrica. Escolha uma construção na paleta e toque no chão. Arraste para mover o mapa e use a pinça ou a roda do mouse para dar zoom. Toque num prédio para subir ou baixar o nível (modo teste), mover ou remover.
- `http://localhost:3000/comecar`: onboarding (termos → avatar e nome → carreira → mentora Cora).
- `http://localhost:3000/carteira`: declare seus investimentos (ações, FIIs, ETFs, Fiagros, Tesouro/CDB). Cada um vira uma construção na cidade, e o nível vem do valor. Também dá para **importar o extrato** da B3 ou da corretora (.xlsx/.csv) e registrar proventos.
- `http://localhost:3000/diario`: o diário da cidade, com o que cresceu, o que caiu, as mudas e as colheitas, e por quê.
- `http://localhost:3000/conta`: salvar o progresso com e-mail, entrar em outro aparelho, privacidade, baixar ou excluir os dados.
- Com o `.env.local` preenchido, tudo é salvo no Supabase (login anônimo, que pode virar conta com e-mail). Sem ele, fica salvo no navegador.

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
