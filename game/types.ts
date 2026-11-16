import type { CityLayout, PlacedBuilding } from "@/lib/city/types";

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
  /** Desenhados, mas sem toque nem regras de posição (ex.: mudas de aporte). */
  extras?: PlacedBuilding[];
}

export interface CityTap {
  /** Célula do grid tocada (pode estar fora do mapa). */
  tile: { x: number; y: number };
  /** Construção tocada, considerando a altura do prédio. */
  buildingId: string | null;
}

/** Texto que sobe flutuando de uma construção (ex.: "+1,20%"). */
export interface CityPulse {
  id: string;
  text: string;
  positive: boolean;
}

export interface CityGameCallbacks {
  onReady: () => void;
  onTap: (tap: CityTap) => void;
}

export interface CityGameHandle {
  setView: (view: CityView) => void;
  pulse: (events: readonly CityPulse[]) => void;
  destroy: () => void;
}
