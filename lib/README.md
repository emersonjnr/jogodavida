# lib/

Lógica do app, independente da tela.

- `i18n/`: textos traduzidos (`t("chave")`).
- `market-data/`: interface `MarketDataProvider` e o adaptador da brapi (Fase 3).
- `portfolio/`: interface `PortfolioSource` (manual → extrato → Open Finance no futuro).
- `mentor/`: chamada à API da Claude e o system prompt do mentor (Fase 6).
- `scoring/`: XP, rankings e conquistas, como **funções puras com testes** (Fase 4).
