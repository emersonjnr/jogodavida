# Licenças de assets

Toda arte, som ou fonte de terceiros usada no jogo precisa estar listada aqui (PROMPT.md, seção 3, regra 9).
Nada de personagens, nomes, arte ou som de outros jogos.

| Asset        | Autor / fonte                               | Licença                   | Link                                     | Onde é usado              |
| ------------ | ------------------------------------------- | ------------------------- | ---------------------------------------- | ------------------------- |
| Fonte Nunito | Vernon Adams e colaboradores (Google Fonts) | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Nunito | Texto de toda a interface |

## Arte própria

Toda a arte do jogo (construções, plantações, árvores, ruas, ilha, mar, barco, nuvens, os cenários Cidade grande, Fazenda e Deserto, e os ícones da paleta) é **desenhada por código** neste repositório, sem imagens de terceiros:

- `game/art/` (Phaser): formas isométricas montadas com a "caneta" `IsoPen`.
- `components/city/BuildingIcon.tsx`: ícones SVG feitos à mão.

O estilo segue o gênero de "construtor de cidade isométrico", mas não copia personagens, nomes, arte ou layout de nenhum jogo existente.
