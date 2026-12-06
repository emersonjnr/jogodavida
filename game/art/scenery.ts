import type * as Phaser from "phaser";

import { createEnvironment, type Environment } from "./environment";
import { createThemedEnvironment } from "./themed-environment";
import type { CityTheme } from "./themes";

/** Desenha o cenário escolhido em volta da cidade. */
export function createScenery(
  scene: Phaser.Scene,
  size: number,
  theme: CityTheme,
): Environment {
  return theme === "ilha"
    ? createEnvironment(scene, size)
    : createThemedEnvironment(scene, size, theme);
}
