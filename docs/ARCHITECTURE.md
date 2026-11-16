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
