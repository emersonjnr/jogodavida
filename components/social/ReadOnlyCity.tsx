"use client";

import { useEffect, useRef, useState } from "react";

import { CITY_SIZE } from "@/config/buildings";
import { useCityTheme } from "@/lib/city/theme-preference";
import type { PlacedBuilding } from "@/lib/city/types";
import type { CityGameHandle } from "@/game/types";

/**
 * Cidade de outra pessoa, só para olhar: arrastar e dar zoom funcionam,
 * mas tocar não seleciona nem constrói nada.
 */
export function ReadOnlyCity({
  buildings,
  extras = [],
  onReady,
}: {
  buildings: PlacedBuilding[];
  /** Enfeites calculados (ex.: bônus de diversificação). */
  extras?: PlacedBuilding[];
  /** Avisa quando o jogo está pronto (e entrega o controle, ex.: para os "+x%"). */
  onReady?: (game: CityGameHandle) => void;
}) {
  const theme = useCityTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<CityGameHandle | null>(null);
  const viewRef = useRef({ buildings, extras });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    viewRef.current = { buildings, extras };
    gameRef.current?.setView({
      layout: { size: CITY_SIZE, buildings },
      mode: { kind: "view" },
      selectedId: null,
      extras,
    });
  }, [buildings, extras]);

  useEffect(() => {
    let cancelled = false;
    const parent = containerRef.current;
    if (!parent) return;
    void import("@/game/createCityGame").then(({ createCityGame }) => {
      if (cancelled) return;
      const game = createCityGame(
        parent,
        {
          onReady: () => {
            game.setView({
              layout: { size: CITY_SIZE, buildings: viewRef.current.buildings },
              mode: { kind: "view" },
              selectedId: null,
              extras: viewRef.current.extras,
            });
            setReady(true);
            onReady?.(game);
          },
          onTap: () => {},
        },
        theme,
      );
      gameRef.current = game;
    });
    return () => {
      cancelled = true;
      gameRef.current?.destroy();
      gameRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o jogo só é recriado quando o cenário muda
  }, [theme]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 touch-none select-none"
      data-testid="visit-canvas"
      data-state={ready ? "ready" : "loading"}
    />
  );
}
