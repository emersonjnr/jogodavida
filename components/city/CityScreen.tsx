"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  BUILDING_TYPES,
  CITY_SIZE,
  footprintOf,
  getBuildingType,
} from "@/config/buildings";
import type { CityGameHandle, CityMode, CityTap } from "@/game/types";
import {
  addBuilding,
  moveBuilding,
  removeBuilding,
  setLevel,
  type ActionResult,
} from "@/lib/city/actions";
import { MAX_LEVEL, MIN_LEVEL } from "@/lib/city/levels";
import type { CityRepository } from "@/lib/city/repository";
import type { CityLayout, PlacedBuilding } from "@/lib/city/types";
import { t } from "@/lib/i18n";
import { newId } from "@/lib/id";

import { useCityRepository } from "./useCityRepository";

// Tela da cidade: o jogo Phaser no fundo e os controles React por cima.
// O React guarda o estado (construções, modo, seleção) e aplica as regras
// usando as funções puras de lib/city; o Phaser só desenha e avisa os toques.

export function CityScreen() {
  const state = useCityRepository();
  if (state.status === "loading") {
    return (
      <div
        className="flex flex-1 items-center justify-center"
        data-testid="city-status"
        data-state="loading"
      >
        {t("city.loading")}
      </div>
    );
  }
  return (
    <CityEditor
      repo={state.repo}
      initial={state.initial}
      fellBack={state.fellBack}
    />
  );
}

function countLabel(count: number): string {
  if (count === 0) return t("city.count.zero");
  if (count === 1) return t("city.count.one");
  return t("city.count.other", { count });
}

function CityEditor({
  repo,
  initial,
  fellBack,
}: {
  repo: CityRepository;
  initial: PlacedBuilding[];
  fellBack: boolean;
}) {
  const [layout, setLayout] = useState<CityLayout>({
    size: CITY_SIZE,
    buildings: initial,
  });
  const [mode, setMode] = useState<CityMode>({ kind: "view" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState<string | null>(
    fellBack ? t("city.offlineFallback") : null,
  );
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [gameReady, setGameReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<CityGameHandle | null>(null);
  const tapRef = useRef<(tap: CityTap) => void>(() => {});
  // Fila de gravação: uma operação por vez, na ordem em que aconteceram.
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const selected = layout.buildings.find((b) => b.id === selectedId) ?? null;

  const persist = useCallback((op: () => Promise<void>) => {
    setPending((n) => n + 1);
    saveQueue.current = saveQueue.current
      .then(op)
      .then(() => setSaveError(false))
      .catch((error: unknown) => {
        console.error("city: save failed", error);
        setSaveError(true);
      })
      .finally(() => setPending((n) => n - 1));
  }, []);

  /** Aplica o resultado de uma ação: mostra o erro ou atualiza a tela e salva. */
  const apply = useCallback(
    (result: ActionResult, save: (layout: CityLayout) => Promise<void>) => {
      if (!result.ok) {
        setMessage(t(`city.error.${result.reason}`));
        return false;
      }
      setLayout(result.layout);
      persist(() => save(result.layout));
      return true;
    },
    [persist],
  );

  // O que acontece ao tocar no mapa depende do modo atual.
  useEffect(() => {
    tapRef.current = ({ tile, buildingId }) => {
      if (mode.kind === "build") {
        const building: PlacedBuilding = {
          id: newId(),
          type: mode.type,
          x: tile.x,
          y: tile.y,
          level: MIN_LEVEL,
        };
        if (
          apply(addBuilding(layout, footprintOf, building), () =>
            repo.save(building),
          )
        ) {
          setMode({ kind: "view" });
          setSelectedId(building.id);
        }
        return;
      }
      if (mode.kind === "move") {
        const result = moveBuilding(
          layout,
          footprintOf,
          mode.id,
          tile.x,
          tile.y,
        );
        if (
          apply(result, () =>
            result.ok && result.changed
              ? repo.save(result.changed)
              : Promise.resolve(),
          )
        ) {
          setMode({ kind: "view" });
        }
        return;
      }
      setSelectedId(buildingId);
      setConfirmRemove(false);
    };
  }, [apply, layout, mode, repo]);

  // Cria o jogo Phaser uma única vez (import dinâmico: só no navegador).
  useEffect(() => {
    let cancelled = false;
    const parent = containerRef.current;
    if (!parent) return;
    void import("@/game/createCityGame").then(({ createCityGame }) => {
      if (cancelled) return;
      gameRef.current = createCityGame(parent, {
        onReady: () => setGameReady(true),
        onTap: (tap) => tapRef.current(tap),
      });
    });
    return () => {
      cancelled = true;
      gameRef.current?.destroy();
      gameRef.current = null;
    };
  }, []);

  // Sempre que o estado muda, manda o jogo redesenhar.
  useEffect(() => {
    if (gameReady) gameRef.current?.setView({ layout, mode, selectedId });
  }, [gameReady, layout, mode, selectedId]);

  // Mensagens somem sozinhas depois de alguns segundos.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  const changeLevel = (delta: number) => {
    if (!selected) return;
    const result = setLevel(layout, selected.id, selected.level + delta);
    apply(result, () =>
      result.ok && result.changed
        ? repo.save(result.changed)
        : Promise.resolve(),
    );
  };

  const remove = () => {
    if (!selected) return;
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    const id = selected.id;
    if (apply(removeBuilding(layout, id), () => repo.remove(id))) {
      setSelectedId(null);
      setConfirmRemove(false);
    }
  };

  const storageLabel =
    repo.kind === "cloud" ? t("city.storage.cloud") : t("city.storage.local");
  const statusText = saveError
    ? t("city.saveError")
    : pending > 0
      ? t("city.saving")
      : storageLabel;

  return (
    <div
      className="relative flex-1 overflow-hidden"
      style={{ minHeight: "60vh" }}
    >
      <div
        ref={containerRef}
        className="absolute inset-0 touch-none select-none"
        data-testid="city-canvas"
        aria-label={t("city.hint.pan")}
      />

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
        {/* Topo: título, contagem e estado de gravação */}
        <div className="flex flex-col items-start gap-2">
          <div
            className="pointer-events-auto rounded-2xl bg-white/90 px-3 py-2 text-sm text-gray-800 shadow"
            data-testid="city-status"
            data-state={gameReady ? "ready" : "loading"}
          >
            <span className="font-bold">{t("city.title")}</span>
            {" · "}
            <span data-testid="city-count">
              {countLabel(layout.buildings.length)}
            </span>
            <div
              className={`text-xs ${saveError ? "text-red-600" : "text-gray-500"}`}
              aria-live="polite"
            >
              {statusText}
            </div>
          </div>
          {message && (
            <div
              role="status"
              className="pointer-events-auto rounded-xl bg-gray-900/85 px-3 py-2 text-sm text-white"
            >
              {message}
            </div>
          )}
        </div>

        {/* Base: paleta, dica do modo atual ou painel da construção selecionada */}
        <div className="pointer-events-auto mx-auto w-full max-w-xl rounded-2xl bg-white/95 p-3 text-gray-800 shadow-lg">
          {mode.kind !== "view" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">
                {mode.kind === "build"
                  ? t("city.hint.build", {
                      name: t(getBuildingType(mode.type).nameKey),
                    })
                  : t("city.hint.move")}
              </span>
              <button
                type="button"
                className="rounded-xl bg-gray-200 px-3 py-2 text-sm font-semibold"
                onClick={() => setMode({ kind: "view" })}
              >
                {t("city.cancel")}
              </button>
            </div>
          ) : selected ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <span className="font-bold">
                  {t(getBuildingType(selected.type).nameKey)}
                </span>
                <span className="text-sm" data-testid="selected-level">
                  {t("city.selected.level", {
                    level: selected.level,
                    max: MAX_LEVEL,
                  })}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-xl bg-amber-100 px-3 py-2 text-sm font-semibold disabled:opacity-40"
                  onClick={() => changeLevel(-1)}
                  disabled={selected.level <= MIN_LEVEL}
                >
                  {t("city.selected.levelDown")}
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-amber-100 px-3 py-2 text-sm font-semibold disabled:opacity-40"
                  onClick={() => changeLevel(1)}
                  disabled={selected.level >= MAX_LEVEL}
                >
                  {t("city.selected.levelUp")}
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-sky-100 px-3 py-2 text-sm font-semibold"
                  onClick={() => setMode({ kind: "move", id: selected.id })}
                >
                  {t("city.selected.move")}
                </button>
                <button
                  type="button"
                  className={`rounded-xl px-3 py-2 text-sm font-semibold ${confirmRemove ? "bg-red-600 text-white" : "bg-red-100"}`}
                  onClick={remove}
                >
                  {confirmRemove
                    ? t("city.selected.confirmRemove")
                    : t("city.selected.remove")}
                </button>
                <button
                  type="button"
                  className="ml-auto rounded-xl bg-gray-200 px-3 py-2 text-sm font-semibold"
                  onClick={() => {
                    setSelectedId(null);
                    setConfirmRemove(false);
                  }}
                >
                  {t("city.selected.close")}
                </button>
              </div>
              <p className="text-xs text-gray-500">
                {t("city.selected.testMode")}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                {t("city.palette")}
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {BUILDING_TYPES.map((type) => (
                  <button
                    key={type.slug}
                    type="button"
                    className="flex shrink-0 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2 text-sm font-semibold"
                    onClick={() => setMode({ kind: "build", type: type.slug })}
                  >
                    <span
                      aria-hidden
                      className="inline-block size-4 rounded"
                      style={{
                        backgroundColor: `#${type.color.toString(16).padStart(6, "0")}`,
                      }}
                    />
                    {t(type.nameKey)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
