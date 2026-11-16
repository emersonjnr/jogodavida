# game/

Motor do jogo (Phaser 3), que entra na **Fase 1**: grid isométrico, câmera, sprites e animações.

- `scenes/`: cenas do Phaser (ex.: a cena da cidade).
- `systems/`: regras visuais (crescimento das construções, eventos, colheitas).

A lógica de negócio (quanto uma construção cresce, XP etc.) **não** fica aqui: ela fica em `lib/` como funções puras e testadas. O jogo só desenha o resultado.
