# Arquitetura

Documento vivo: cresce a cada fase.

## Visão geral

```
Navegador (Next.js + React + Phaser)
   │
   ├── lê/escreve dados ──► Supabase (Postgres com RLS, Auth, Realtime)
   │
   └── chama rotas do servidor (Next.js) ──► APIs externas com chave secreta
                                              (brapi para cotações, Claude para o mentor)

Jobs agendados (Supabase cron + Edge Functions)
   └── todo dia: atualiza cotações e proventos ──► Postgres
```

## Princípios

1. **O app nunca toca no dinheiro do usuário.** Ele só lê ou recebe a declaração do que o usuário já tem.
2. **Chaves secretas só no servidor.** No navegador, só a chave pública do Supabase. A proteção dos dados vem do RLS.
3. **Lógica de jogo em funções puras** (`lib/scoring`, `lib/portfolio`): fáceis de testar, sem depender de tela ou banco.
4. **Fontes trocáveis por interfaces:** `MarketDataProvider` (cotações) e `PortfolioSource` (carteira).
5. **Configuração em arquivos** (`config/`): carreiras e construções não ficam escritas nas telas.

## Estado atual

- **Fase 0 (fundação):** concluída. App Next.js com o disclaimer, i18n, ferramentas de qualidade, Supabase (projeto dev na nuvem) e CI.
- **Fase 1 (cidade offline):** concluída. Rota `/cidade`.
- **Fase 2 (contas, carreiras, onboarding):** concluída. Rotas `/comecar` (onboarding), `/conta` (conta, privacidade, LGPD), `/auth/callback` (volta do link do e-mail/Google) e `/termos`.

- **Fase 3 (dados de mercado + carteira):** parte 1 concluída. Rota `/carteira`, job diário `sync-market`, espelho ativo → construção, níveis por valor, mudas por aporte.

- **Fases 4, 5 e 6:** concluídas. Rotas `/progresso`, `/amigos`, `/visitar`, `/vizinhanca` e `/mentor`.

## Dados de mercado e carteira (Fase 3)

```
brapi.dev ──(3 consultas/dia)──► Edge Function sync-market ──► assets, asset_prices
                                   ▲ pg_cron seg–sex 19:30 (BRT)
App (navegador) ──► asset_latest_prices (view) + positions/contributions (RLS: só os próprios)
     │
     ├─ lib/market-data/classify.ts   ativo → construção, carreira e variedade (café, soja…)
     ├─ lib/growth/growth.ts          valor → nível 1–10 → estágio de arte 1–5; cotas → densidade
     ├─ lib/portfolio/valuation.ts    valor, variação ponderada, lugar livre, mudas por aporte
     └─ lib/scoring/progress.ts       XP, nível da cidade, conquistas e bônus (Fase 4, derivados)
```

## Amigos (Fase 5)

O código puro que o servidor também usa fica em `supabase/functions/_shared/` (espelho ativo → setor, progressão, cidade pública). `lib/` e `config/` reexportam de lá. A Edge Function `refresh-stats` recalcula o nível do jogador logado e grava `public_profiles`, a vitrine que os amigos leem (sem R$). Telas: `/amigos` (código, convite, lista) e `/visitar?id=` (cidade só para olhar, com curtida). Dados do app: `lib/social/repository.ts`.

## Vizinhanças (Fase 5, parte 2)

`/vizinhanca` reúne o desafio coletivo do mês (`neighborhood_challenges()`, só contagens), a praça comum (cidade só de leitura com um monumento por desafio cumprido), os rankings (`lib/social/rankings.ts`) e o chat em tempo real (`lib/social/neighborhood.ts`). A moderação existe em TypeScript (`_shared/moderation.ts`) e em SQL (trigger), e um teste confere que as duas concordam.

## Cidade de exemplo e página inicial

`/demo` (`components/demo/DemoScreen.tsx`) toca a história fictícia da Ana, calculada por `lib/demo/story.ts` (pura, sem banco), na cidade só de leitura (`ReadOnlyCity`). Parâmetros: `?mes=` (mês inicial), `?auto=0` (pausada), `?ui=0` (sem painéis). A página inicial (`app/page.tsx`) usa os prints de `public/landing/`. Decisão 030.

## Mentora com IA (Fase 6)

```
/mentor (chat + lições) ──► Edge Function mentor ──► Groq (API compatível com OpenAI)
/diario "Por que, Cora?" ──┘    │  chave GROQ_API_KEY só no servidor
                                ├─ lesson: corrige o quiz (_shared/lessons.ts) → lesson_completions
                                ├─ chat: contexto AGREGADO (setor, %, variação %) + checkAnswer
                                ├─ explain: evento genérico → mentor_cache (mesma explicação para todos)
                                └─ log sem R$ (redact) → mentor_messages; limite diário por jogador
```

As regras (system prompt, contexto, checagem da resposta, ocultação de valores) ficam em `_shared/mentor.ts`; `lib/mentor/rules.ts` reexporta. As lições ficam em `_shared/lessons.ts` (`config/lessons.ts`) e funcionam offline; na nuvem quem corrige é o servidor, porque é ele que dá o XP.

## Progressão (Fase 4)

Nada de XP guardado: `lib/scoring/progress.ts` (função pura) recalcula tudo a partir das posições, aportes, proventos e histórico de preços do jogador. As regras ficam em `config/progression.ts`. A cidade mostra o selo de nível (`components/progress/LevelBadge.tsx`), o aviso de conquistas novas e os bônus de diversificação (`lib/scoring/bonus.ts`, enfeites calculados como as mudas). A tela `/progresso` explica cada ponto. As carreiras secundárias ficam em `profiles.secondary_careers`.

## Sessão do jogo (Fase 2)

`components/game/useGameSession.ts` conecta tudo de uma vez: escolhe nuvem ou navegador, garante um usuário (login anônimo) e carrega cidade (`CityRepository`) e perfil (`ProfileRepository`). A cidade manda para `/comecar` quem ainda não terminou o onboarding. O login acontece só no navegador (cliente do Supabase com PKCE), e a proteção dos dados vem do RLS.

## Cidade (Fase 1)

```
React (components/city/CityScreen.tsx)
  ├── estado: construções, modo (ver/construir/mover), seleção
  ├── regras: lib/city/actions.ts + placement.ts (funções puras, testadas)
  ├── salvar: CityRepository
  │     ├── SupabaseCityRepository → tabela city_buildings (RLS, login anônimo)
  │     └── LocalCityRepository    → localStorage (modo offline / testes e2e)
  └── desenhar: game/createCityGame.ts → CityScene (Phaser 4)
          setView(estado) ──►  desenha chão, prédios, prévia
          onTap(célula, prédio) ◄── toque/clique (arrastar = mover mapa, pinça/roda = zoom)
```

- Projeção isométrica: `lib/city/iso.ts` (grid ↔ tela, contorno do prédio para o toque).
- Arte: `game/art/pen.ts` (caixas, telhados, cilindros, cúpulas), `game/art/buildings.ts` (cada tipo × 5 níveis) e `game/art/environment.ts` (ilha, mar, barco, nuvens). Cada construção tem o próprio Graphics, ordenado por profundidade, e só é redesenhada quando muda.
- Patrimônio (simulado): `components/city/useDemoMarket.ts` + funções puras em `lib/wealth/simulate.ts`. O HUD fica em `components/city/WealthHud.tsx`.
- O Phaser é carregado com import dinâmico, só no navegador (ele precisa de `window`).
