import * as Phaser from "phaser";

import { type CityTheme, DEFAULT_THEME, THEME_BACKGROUND } from "./art/themes";
import { CityScene } from "./scenes/CityScene";
import type { CityGameCallbacks, CityGameHandle } from "./types";

// Cria o jogo Phaser dentro de um elemento da página.
// Este arquivo só é carregado no navegador (import dinâmico), porque o Phaser
// precisa de `window` e não funciona na renderização do servidor.

export function createCityGame(
  parent: HTMLElement,
  callbacks: CityGameCallbacks,
  theme: CityTheme = DEFAULT_THEME,
): CityGameHandle {
  // Usa a mesma fonte da página (Nunito) nos textos do jogo.
  const fontFamily = getComputedStyle(parent).fontFamily || "sans-serif";
  const scene = new CityScene(callbacks, fontFamily, theme);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: `#${THEME_BACKGROUND[theme].toString(16).padStart(6, "0")}`,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth,
      height: parent.clientHeight,
    },
    // Nitidez em telas de alta densidade (celulares).
    render: { antialias: true },
    banner: false,
    scene: [scene],
  });

  return {
    setView: (view) => scene.setView(view),
    pulse: (events) => scene.pulse(events),
    destroy: () => game.destroy(true),
  };
}
