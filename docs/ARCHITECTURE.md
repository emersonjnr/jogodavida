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
