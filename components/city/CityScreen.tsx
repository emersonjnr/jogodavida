"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  BUILDING_TYPES,
  CITY_SIZE,
  footprintOf,
  getBuildingType,
  isInvestment,
  levelNameKey,
} from "@/config/buildings";
import type {
  CityGameHandle,
  CityMode,
  CityPulse,
  CityTap,
} from "@/game/types";
import {
  addBuilding,
  moveBuilding,
  removeBuilding,
  setLevel,
  type ActionResult,
} from "@/lib/city/actions";
import { useCityTheme } from "@/lib/city/theme-preference";
import { MAX_LEVEL, MIN_LEVEL } from "@/lib/city/levels";
import type { CityLayout, PlacedBuilding } from "@/lib/city/types";
import { formatBRL, formatPct } from "@/lib/format";
import { t } from "@/lib/i18n";
import { newId } from "@/lib/id";
import { holdingValue } from "@/lib/wealth/simulate";
import { MAX_GROWTH_LEVEL } from "@/config/growth";
import {
  artStage,
  densityForQuantity,
  levelForValue,
  progressToNextLevel,
} from "@/lib/growth/growth";
import type { PortfolioPosition } from "@/lib/portfolio/types";
import {
  dayChange,
  positionValue,
  seedlingExtras,
  summarize,
} from "@/lib/portfolio/valuation";

import { getCareer, unlockedBuildingSlugs } from "@/config/careers";
import { currentQuest, nextTip } from "@/config/mentor";
import type { MessageKey } from "@/locales/pt-BR";

import { bonusExtras } from "@/lib/scoring/bonus";
import { progressFor } from "@/lib/scoring/session";

import { AvatarView } from "../game/AvatarView";
import { AchievementToast } from "../progress/AchievementToast";
import { LevelBadge } from "../progress/LevelBadge";
import { MentorBubble, OwlIcon } from "../game/Mentor";
import { useGameSession, type ReadySession } from "../game/useGameSession";
import { BuildingIcon } from "./BuildingIcon";
import { ThemePicker } from "./ThemePicker";
import { useDemoMarket } from "./useDemoMarket";
import { WealthHud } from "./WealthHud";

// Tela da cidade: o jogo Phaser no fundo e os controles React por cima.
// O React guarda o estado (construções, modo, seleção) e aplica as regras
// usando as funções puras de lib/city; o Phaser só desenha e avisa os toques.

export function CityScreen() {
  const { session } = useGameSession();
  const router = useRouter();
  const needsOnboarding =
    session.status === "ready" && !session.profile.onboardingCompletedAt;

  // Quem ainda não fez o onboarding vai para /comecar.
  useEffect(() => {
    if (needsOnboarding) router.replace("/comecar");
  }, [needsOnboarding, router]);

  if (session.status === "loading" || needsOnboarding) {
    return (
      <div
        className="flex flex-1 items-center justify-center bg-sky-400 font-bold text-white"
        data-testid="city-status"
        data-state="loading"
      >
        {t("city.loading")}
      </div>
    );
  }
  // O Next 16 reaproveita esta tela ao voltar de outra página e a sessão é recarregada.
  // A `key` faz o editor recomeçar com os dados novos (ex.: investimentos recém-adicionados).
  return <CityEditor key={session.loadedAt} session={session} />;
}

/** Construção ligada a um investimento: nível, variedade e densidade vêm da carteira. */
function decorate(
  b: PlacedBuilding,
  positions: ReadonlyMap<string, PortfolioPosition>,
): PlacedBuilding {
  const p = b.positionId ? positions.get(b.positionId) : undefined;
  if (!p) return b;
  return {
    ...b,
    level: artStage(levelForValue(positionValue(p))),
    variety: p.mirror.variety,
    density: p.kind === "market" ? densityForQuantity(p.quantity ?? 0) : 1,
  };
}

function countLabel(count: number): string {
  if (count === 0) return t("city.count.zero");
  if (count === 1) return t("city.count.one");
  return t("city.count.other", { count });
}

const BUTTON =
  "rounded-xl px-3 py-2 text-sm font-bold shadow-sm active:translate-y-px disabled:opacity-40";

function CityEditor({ session }: { session: ReadySession }) {
  const { city: repo, initialBuildings: initial, fellBack, profile } = session;
  const positionsById = useMemo(
    () => new Map(session.positions.map((p) => [p.id, p])),
    [session.positions],
  );
  const hasPortfolio = session.positions.length > 0;
  const summary = summarize(session.positions);
  const unlocked = unlockedBuildingSlugs(
    profile.mainCareer,
    profile.secondaryCareers,
  );
  // Progressão (Fase 4): recalculada a partir dos dados do jogador.
  const progress = useMemo(
    () =>
      progressFor({
        positions: session.positions,
        contributions: session.contributions,
        dividends: session.dividends,
        accountCreatedAt: profile.createdAt,
        history: session.history,
        lessons: session.lessons,
      }),
    [session, profile.createdAt],
  );
  const career = getCareer(profile.mainCareer);
  const [tip, setTip] = useState<MessageKey | null>(null);
  const [questHidden, setQuestHidden] = useState(false);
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

  const theme = useCityTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<CityGameHandle | null>(null);
  const tapRef = useRef<(tap: CityTap) => void>(() => {});
  // Fila de gravação: uma operação por vez, na ordem em que aconteceram.
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const onPulse = useCallback(
    (events: CityPulse[]) => gameRef.current?.pulse(events),
    [],
  );
  // Sem carteira, o contador usa a simulação; com carteira, os valores reais.
  const market = useDemoMarket(layout.buildings, onPulse, !hasPortfolio);
  const displayLayout = useMemo<CityLayout>(
    () => ({
      ...layout,
      buildings: layout.buildings.map((b) => decorate(b, positionsById)),
    }),
    [layout, positionsById],
  );
  const extras = useMemo(() => {
    const seedlings = seedlingExtras(
      session.contributions,
      layout,
      footprintOf,
    );
    return [
      ...seedlings,
      ...bonusExtras(progress.bonuses, layout, seedlings, footprintOf),
    ];
  }, [session.contributions, layout, progress.bonuses]);

  const selected = layout.buildings.find((b) => b.id === selectedId) ?? null;
  const quest = currentQuest(
    layout.buildings.map((b) => b.type),
    career?.buildings ?? [],
  );
  const questText =
    quest === "build_vault"
      ? t("mentor.quest.build_vault")
      : quest === "build_career" && career?.buildings[0]
        ? t("mentor.quest.build_career", {
            building: t(getBuildingType(career.buildings[0]).nameKey),
            career: t(career.nameKey),
          })
        : null;
  const mentorText = tip
    ? t(tip)
    : !questHidden && mode.kind === "view" && !selected
      ? questText
      : null;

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
          // Ruas e árvores: continua no modo construir para colocar várias seguidas.
          if (isInvestment(mode.type)) {
            setMode({ kind: "view" });
            setSelectedId(building.id);
          }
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

  // Fase 5: pede ao servidor para recalcular o nível e publicar a vitrine
  // que os amigos veem (uma vez a cada carga da cidade, sem travar o jogo).
  useEffect(() => {
    if (!session.social || !profile.onboardingCompletedAt) return;
    session.social
      .refreshMyShowcase()
      .catch((e: unknown) => console.error("social: refresh failed", e));
  }, [session.social, profile.onboardingCompletedAt]);

  // Última versão do que o jogo deve mostrar (usada quando um jogo novo fica pronto).
  const viewRef = useRef({ layout: displayLayout, mode, selectedId, extras });
  const pulsedRef = useRef(false);
  useEffect(() => {
    viewRef.current = { layout: displayLayout, mode, selectedId, extras };
  });

  // Cria o jogo Phaser (import dinâmico: só no navegador).
  // Atenção: o Next 16 "guarda" a tela ao navegar para outra página e a reaproveita
  // na volta. Nesse caso o estado do React continua, mas o jogo é destruído e
  // recriado. Por isso: (1) o jogo novo recebe a cidade assim que fica pronto;
  // (2) ao destruir, marcamos o jogo como "não pronto".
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
            game.setView(viewRef.current);
            setGameReady(true);
          },
          onTap: (tap) => tapRef.current(tap),
        },
        theme,
      );
      gameRef.current = game;
    });
    return () => {
      cancelled = true;
      gameRef.current?.destroy();
      gameRef.current = null;
      setGameReady(false);
      pulsedRef.current = false;
    };
    // trocar o cenário recria o jogo (a cidade volta assim que ele fica pronto)
  }, [theme]);

  // Sempre que o estado muda, manda o jogo redesenhar.
  useEffect(() => {
    if (gameReady)
      gameRef.current?.setView({
        layout: displayLayout,
        mode,
        selectedId,
        extras,
      });
  }, [gameReady, displayLayout, mode, selectedId, extras]);

  // Ao abrir a cidade, cada investimento mostra a variação do último pregão (uma vez).
  useEffect(() => {
    if (!gameReady || !hasPortfolio || pulsedRef.current) return;
    pulsedRef.current = true;
    const pulses = displayLayout.buildings.flatMap((b) => {
      const p = b.positionId ? positionsById.get(b.positionId) : undefined;
      if (!p || p.kind !== "market" || p.changePct === null) return [];
      const change = dayChange(p);
      return [{ id: b.id, text: formatPct(change), positive: change >= 0 }];
    });
    // Colheitas: proventos recebidos nos últimos 30 dias sobem da construção.
    const recent = new Date(Date.now() - 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const harvestByPosition = new Map<string, number>();
    for (const d of session.dividends) {
      if (d.date >= recent)
        harvestByPosition.set(
          d.positionId,
          (harvestByPosition.get(d.positionId) ?? 0) + d.amount,
        );
    }
    const harvests = displayLayout.buildings.flatMap((b) => {
      const amount = b.positionId
        ? harvestByPosition.get(b.positionId)
        : undefined;
      return amount
        ? [
            {
              id: b.id,
              text: t("journal.harvestPulse", { amount: formatBRL(amount) }),
              positive: true,
            },
          ]
        : [];
    });
    const harvestTimer = setTimeout(
      () => gameRef.current?.pulse(harvests),
      2600,
    );
    const timer = setTimeout(() => gameRef.current?.pulse(pulses), 700);
    return () => {
      clearTimeout(timer);
      clearTimeout(harvestTimer);
    };
  }, [
    gameReady,
    hasPortfolio,
    displayLayout,
    positionsById,
    session.dividends,
  ]);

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
      className="relative flex-1 overflow-hidden bg-sky-400"
      style={{ minHeight: "70vh" }}
    >
      <div
        ref={containerRef}
        className="absolute inset-0 touch-none select-none"
        data-testid="city-canvas"
        aria-label={t("city.hint.pan")}
      />

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
        {/* Topo: cidade e estado de gravação à esquerda, patrimônio à direita */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-2">
            <div className="flex flex-col items-start gap-2 sm:flex-row">
              <div className="flex items-center gap-2">
                <Link
                  href="/conta"
                  aria-label={t("account.title")}
                  className="pointer-events-auto rounded-full border-2 border-white bg-sky-100 shadow-lg"
                  data-testid="account-link"
                >
                  <AvatarView avatar={profile.avatar} size={44} />
                </Link>
                <Link
                  href="/carteira"
                  className="pointer-events-auto rounded-full border-2 border-white bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white shadow-lg"
                  data-testid="portfolio-link"
                >
                  {t("portfolio.open")}
                </Link>
                <Link
                  href="/diario"
                  className="pointer-events-auto rounded-full border-2 border-white bg-amber-400 px-3 py-2 text-xs font-extrabold text-amber-950 shadow-lg"
                  data-testid="journal-link"
                >
                  {t("journal.open")}
                </Link>
              </div>
              <div
                className="pointer-events-auto max-w-[42vw] rounded-2xl border-2 border-white/70 bg-white/90 px-3 py-1.5 text-xs text-gray-800 shadow-lg sm:max-w-none sm:text-sm"
                data-testid="city-status"
                data-state={gameReady ? "ready" : "loading"}
              >
                <span className="font-extrabold">{t("city.title")}</span>
                {" · "}
                <span data-testid="city-count">
                  {countLabel(layout.buildings.length)}
                </span>
                <div
                  className={`truncate text-[11px] ${saveError ? "text-red-600" : "text-gray-500"}`}
                  aria-live="polite"
                >
                  {statusText}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LevelBadge progress={progress} />
              <Link
                href="/mentor"
                className="pointer-events-auto rounded-full border-2 border-white bg-amber-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg"
                data-testid="mentor-link"
              >
                {t("mentor.page.short")}
              </Link>
              {session.social && (
                <Link
                  href="/amigos"
                  className="pointer-events-auto rounded-full border-2 border-white bg-sky-600 px-3 py-2 text-xs font-extrabold text-white shadow-lg"
                  data-testid="friends-link"
                >
                  {t("friends.open")}
                </Link>
              )}
              <ThemePicker theme={theme} />
              {session.neighborhood && (
                <Link
                  href="/vizinhanca"
                  className="pointer-events-auto rounded-full border-2 border-white bg-orange-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg"
                  data-testid="hood-link"
                >
                  {t("hood.open")}
                </Link>
              )}
            </div>
            <AchievementToast achievements={progress.achievements} />
            {message && (
              <div
                role="status"
                className="pointer-events-auto rounded-xl bg-gray-900/85 px-3 py-2 text-sm text-white"
              >
                {message}
              </div>
            )}
          </div>
          <WealthHud
            total={hasPortfolio ? summary.total : market.total}
            lastChange={hasPortfolio ? summary.dayChange : market.lastChange}
            real={hasPortfolio}
          />
        </div>

        <div className="pointer-events-none mx-auto flex w-full max-w-2xl flex-col gap-2">
          <div className="pointer-events-auto flex items-end gap-2">
            {mentorText ? (
              <div className="max-w-md flex-1">
                <MentorBubble
                  text={mentorText}
                  onClose={() => {
                    setTip(null);
                    setQuestHidden(true);
                  }}
                  {...(tip
                    ? {
                        actionLabel: t("mentor.next"),
                        onAction: () => setTip(nextTip(tip)),
                      }
                    : {})}
                />
              </div>
            ) : (
              <button
                type="button"
                aria-label={t("mentor.open")}
                title={t("mentor.open")}
                onClick={() => setTip(nextTip(null))}
                className="rounded-full bg-white/90 p-1 shadow-lg active:translate-y-px"
              >
                <OwlIcon size={44} />
              </button>
            )}
          </div>
          {/* Base: paleta, dica do modo atual ou painel da construção selecionada */}
          <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-3xl border-2 border-white/80 bg-white/95 p-3 text-gray-800 shadow-2xl">
            {mode.kind !== "view" ? (
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {mode.kind === "build" && <BuildingIcon slug={mode.type} />}
                  {mode.kind === "build"
                    ? t("city.hint.build", {
                        name: t(getBuildingType(mode.type).nameKey),
                      })
                    : t("city.hint.move")}
                </span>
                <button
                  type="button"
                  className={`${BUTTON} bg-gray-200`}
                  onClick={() => setMode({ kind: "view" })}
                >
                  {t("city.cancel")}
                </button>
              </div>
            ) : selected ? (
              <SelectedPanel
                building={selected}
                position={
                  selected.positionId
                    ? (positionsById.get(selected.positionId) ?? null)
                    : null
                }
                factor={market.factors.get(selected.id) ?? 1}
                change={market.changes.get(selected.id) ?? 0}
                confirmRemove={confirmRemove}
                onLevel={changeLevel}
                onMove={() => setMode({ kind: "move", id: selected.id })}
                onRemove={remove}
                onClose={() => {
                  setSelectedId(null);
                  setConfirmRemove(false);
                }}
              />
            ) : (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-extrabold tracking-wide text-gray-500 uppercase">
                  {t("city.palette")}
                </span>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {BUILDING_TYPES.filter((type) =>
                    unlocked.includes(type.slug),
                  ).map((type) => (
                    <button
                      key={type.slug}
                      type="button"
                      className="flex shrink-0 items-center gap-2 rounded-2xl border-2 border-gray-100 bg-gradient-to-b from-white to-gray-100 py-1.5 pr-3 pl-1.5 text-left shadow-sm hover:border-emerald-300 active:translate-y-px"
                      onClick={() =>
                        setMode({ kind: "build", type: type.slug })
                      }
                    >
                      <BuildingIcon slug={type.slug} />
                      <span className="flex flex-col leading-tight">
                        <span className="text-sm font-bold">
                          {t(type.nameKey)}
                        </span>
                        <span className="text-[11px] text-gray-500">
                          {t(type.careerKey)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectedPanel({
  building,
  position,
  factor,
  change,
  confirmRemove,
  onLevel,
  onMove,
  onRemove,
  onClose,
}: {
  building: PlacedBuilding;
  position: PortfolioPosition | null;
  factor: number;
  change: number;
  confirmRemove: boolean;
  onLevel: (delta: number) => void;
  onMove: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const type = getBuildingType(building.type);
  if (position) {
    return (
      <LinkedPanel
        building={building}
        position={position}
        onMove={onMove}
        onClose={onClose}
      />
    );
  }
  const invest = type.kind === "investment";
  const levelKey = levelNameKey(building.type, building.level);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <BuildingIcon slug={building.type} />
        <div className="flex flex-1 flex-col leading-tight">
          <span className="font-extrabold">
            {t(type.nameKey)}
            {levelKey && (
              <span className="font-semibold text-gray-500">
                {" "}
                · {t(levelKey)}
              </span>
            )}
          </span>
          {invest && (
            <span className="text-xs text-gray-600">
              {t("city.selected.value", {
                value: formatBRL(holdingValue(building, factor)),
              })}{" "}
              <span className={change >= 0 ? "text-green-700" : "text-red-600"}>
                ({t("city.selected.change", { change: formatPct(change) })})
              </span>
            </span>
          )}
        </div>
        {invest && (
          <span
            className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800"
            data-testid="selected-level"
          >
            {t("city.selected.level", {
              level: building.level,
              max: MAX_LEVEL,
            })}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {invest && (
          <>
            <button
              type="button"
              className={`${BUTTON} bg-amber-100`}
              onClick={() => onLevel(-1)}
              disabled={building.level <= MIN_LEVEL}
            >
              {t("city.selected.levelDown")}
            </button>
            <button
              type="button"
              className={`${BUTTON} bg-amber-300`}
              onClick={() => onLevel(1)}
              disabled={building.level >= MAX_LEVEL}
            >
              {t("city.selected.levelUp")}
            </button>
          </>
        )}
        <button
          type="button"
          className={`${BUTTON} bg-sky-100`}
          onClick={onMove}
        >
          {t("city.selected.move")}
        </button>
        <button
          type="button"
          className={`${BUTTON} ${confirmRemove ? "bg-red-600 text-white" : "bg-red-100"}`}
          onClick={onRemove}
        >
          {confirmRemove
            ? t("city.selected.confirmRemove")
            : t("city.selected.remove")}
        </button>
        <button
          type="button"
          className={`${BUTTON} ml-auto bg-gray-200`}
          onClick={onClose}
        >
          {t("city.selected.close")}
        </button>
      </div>
      {invest && (
        <p className="text-xs text-gray-500">{t("city.selected.testMode")}</p>
      )}
    </div>
  );
}

function LinkedPanel({
  building,
  position,
  onMove,
  onClose,
}: {
  building: PlacedBuilding;
  position: PortfolioPosition;
  onMove: () => void;
  onClose: () => void;
}) {
  const type = getBuildingType(building.type);
  const value = positionValue(position);
  const level = levelForValue(value);
  const levelKey = levelNameKey(building.type, artStage(level));
  const change = dayChange(position);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <BuildingIcon slug={building.type} />
        <div className="flex flex-1 flex-col leading-tight">
          <span className="font-extrabold">
            {t(type.nameKey)}
            {levelKey && (
              <span className="font-semibold text-gray-500">
                {" "}
                · {t(levelKey)}
              </span>
            )}
          </span>
          <span className="text-xs text-gray-600">
            {t("city.selected.linked", {
              name: position.ticker
                ? `${position.ticker} · ${position.name}`
                : position.name,
            })}
          </span>
          <span className="text-xs text-gray-600">
            {t("city.selected.realValue", { value: formatBRL(value) })}
            {position.kind === "market" && (
              <span className={change >= 0 ? "text-green-700" : "text-red-600"}>
                {" "}
                ({formatPct(change)})
              </span>
            )}
          </span>
        </div>
        <span
          className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800"
          data-testid="selected-level"
        >
          {t("city.selected.growthLevel", { level, max: MAX_GROWTH_LEVEL })}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-emerald-500"
          style={{ width: `${progressToNextLevel(value) * 100}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`${BUTTON} bg-sky-100`}
          onClick={onMove}
        >
          {t("city.selected.move")}
        </button>
        <Link href="/carteira" className={`${BUTTON} bg-emerald-100`}>
          {t("portfolio.open")}
        </Link>
        <button
          type="button"
          className={`${BUTTON} ml-auto bg-gray-200`}
          onClick={onClose}
        >
          {t("city.selected.close")}
        </button>
      </div>
      <p className="text-xs text-gray-500">{t("city.selected.linkedHint")}</p>
    </div>
  );
}
