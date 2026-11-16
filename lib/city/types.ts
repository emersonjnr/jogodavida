// Tipos centrais da cidade, compartilhados entre a lógica, o jogo (Phaser) e o banco.

export interface Footprint {
  /** Largura em células, no eixo x do grid. */
  w: number;
  /** Profundidade em células, no eixo y do grid. */
  h: number;
}

export interface PlacedBuilding {
  id: string;
  /** Slug do tipo, definido em config/buildings.ts. */
  type: string;
  x: number;
  y: number;
  level: number;
}

export interface CityLayout {
  /** O mapa é um quadrado de `size` × `size` células. */
  size: number;
  buildings: PlacedBuilding[];
}
