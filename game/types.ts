import type { CityLayout } from "@/lib/city/types";

// "Contrato" entre a interface React e o jogo Phaser.
// O React decide o que mostrar (CityView); o Phaser desenha e avisa os toques (CityGameCallbacks).

export type CityMode =
  | { kind: "view" }
  | { kind: "build"; type: string }
  | { kind: "move"; id: string };

export interface CityView {
  layout: CityLayout;
  mode: CityMode;
  selectedId: string | null;
}

export interface CityTap {
  /** Célula do grid tocada (pode estar fora do mapa). */
  tile: { x: number; y: number };
  /** Construção tocada, considerando a altura do prédio. */
  buildingId: string | null;
}

export interface CityGameCallbacks {
  onReady: () => void;
  onTap: (tap: CityTap) => void;
}

export interface CityGameHandle {
  setView: (view: CityView) => void;
  destroy: () => void;
}
