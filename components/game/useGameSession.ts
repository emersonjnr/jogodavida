"use client";

import { useCallback, useEffect, useState } from "react";

import { accountFromUser, type AccountInfo } from "@/lib/auth/account";
import {
  LocalCityRepository,
  type CityRepository,
} from "@/lib/city/repository";
import { SupabaseCityRepository } from "@/lib/city/supabase-repository";
import type { PlacedBuilding } from "@/lib/city/types";
import type { PricePoint } from "@/lib/journal/journal";
import { MentorRepository, type LessonDone } from "@/lib/mentor/repository";
import { PortfolioRepository } from "@/lib/portfolio/repository";
import type {
  ContributionRecord,
  DividendRecord,
  PortfolioPosition,
} from "@/lib/portfolio/types";
import {
  LocalProfileRepository,
  SupabaseProfileRepository,
  type ProfileRepository,
} from "@/lib/profile/repository";
import type { Profile } from "@/lib/profile/types";
import { NeighborhoodRepository } from "@/lib/social/neighborhood";
import { SocialRepository } from "@/lib/social/repository";
import {
  getBrowserSupabase,
  type AppSupabaseClient,
} from "@/lib/supabase/client";

// Conecta o jogo: decide onde salvar (nuvem ou navegador), garante que existe
// um usuário (login anônimo) e carrega a cidade e o perfil.
// - Com Supabase configurado: nuvem.
// - Sem configuração, com NEXT_PUBLIC_CITY_STORAGE=local ou se a nuvem falhar: navegador.

export interface ReadySession {
  status: "ready";
  supabase: AppSupabaseClient | null;
  account: AccountInfo;
  city: CityRepository;
  profileRepo: ProfileRepository;
  profile: Profile;
  initialBuildings: PlacedBuilding[];
  /** Carteira (só na nuvem; null no modo offline). */
  portfolio: PortfolioRepository | null;
  /** Amigos e vitrine pública (só na nuvem; null no modo offline). */
  social: SocialRepository | null;
  /** Vizinhança (só na nuvem; null no modo offline). */
  neighborhood: NeighborhoodRepository | null;
  /** Mentora com IA (só na nuvem; null no modo offline). */
  mentor: MentorRepository | null;
  /** Lições da Cora concluídas. */
  lessons: LessonDone[];
  positions: PortfolioPosition[];
  contributions: ContributionRecord[];
  dividends: DividendRecord[];
  /** Fechamentos dos ativos da carteira desde a posição mais antiga (até ~1 ano). */
  history: Map<string, PricePoint[]>;
  /** true = a nuvem falhou e caímos no modo offline. */
  fellBack: boolean;
  /** Quando estes dados foram carregados (muda a cada recarga). */
  loadedAt: number;
}

export type GameSession = { status: "loading" } | ReadySession;

async function connectLocal(fellBack: boolean): Promise<ReadySession> {
  const city = new LocalCityRepository(window.localStorage);
  const profileRepo = new LocalProfileRepository(window.localStorage);
  return {
    status: "ready",
    supabase: null,
    account: accountFromUser(null),
    city,
    profileRepo,
    profile: await profileRepo.get(),
    initialBuildings: await city.list(),
    portfolio: null,
    social: null,
    neighborhood: null,
    mentor: null,
    lessons: [],
    positions: [],
    contributions: [],
    dividends: [],
    history: new Map(),
    fellBack,
    loadedAt: Date.now(),
  };
}

async function loadHistory(
  portfolio: PortfolioRepository,
  positions: PortfolioPosition[],
): Promise<Map<string, PricePoint[]>> {
  const tickers = [
    ...new Set(positions.flatMap((p) => (p.ticker ? [p.ticker] : []))),
  ];
  if (tickers.length === 0) return new Map();
  // um pouco mais de um ano: o suficiente para as conquistas, sem pesar
  const since = new Date(Date.now() - 400 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return portfolio.priceHistory(tickers, since);
}

export async function connectGame(): Promise<ReadySession> {
  const supabase =
    process.env.NEXT_PUBLIC_CITY_STORAGE === "local"
      ? null
      : getBrowserSupabase();
  if (!supabase) return connectLocal(false);
  try {
    const city = new SupabaseCityRepository(supabase);
    await city.ensureSession();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw error ?? new Error("no user");
    const profileRepo = new SupabaseProfileRepository(supabase, data.user.id);
    const portfolio = new PortfolioRepository(supabase);
    const mentor = new MentorRepository(supabase, data.user.id);
    const [
      profile,
      initialBuildings,
      positions,
      contributions,
      dividends,
      lessons,
    ] = await Promise.all([
      profileRepo.get(),
      city.list(),
      portfolio.listPositions(),
      portfolio.listContributions(),
      portfolio.listDividends(),
      mentor.completedLessons().catch((e: unknown) => {
        console.error("game: lessons unavailable", e);
        return [];
      }),
    ]);
    // Histórico para a conquista "atravessou uma queda" (sem bloquear o jogo).
    const history = await loadHistory(portfolio, positions).catch((e) => {
      console.error("game: price history unavailable", e);
      return new Map<string, PricePoint[]>();
    });
    return {
      status: "ready",
      supabase,
      account: accountFromUser(data.user),
      city,
      profileRepo,
      profile,
      initialBuildings,
      portfolio,
      social: new SocialRepository(supabase, data.user.id),
      neighborhood: new NeighborhoodRepository(supabase, data.user.id),
      mentor,
      lessons,
      positions,
      contributions,
      dividends,
      history,
      fellBack: false,
      loadedAt: Date.now(),
    };
  } catch (error) {
    console.error("game: cloud unavailable, using local storage", error);
    return connectLocal(true);
  }
}

export function useGameSession() {
  const [session, setSession] = useState<GameSession>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void connectGame().then((ready) => {
      if (!cancelled) setSession(ready);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Recarrega tudo (ex.: depois de entrar em outra conta). */
  const reload = useCallback(async () => {
    setSession(await connectGame());
  }, []);

  const setProfile = useCallback((profile: Profile) => {
    setSession((s) => (s.status === "ready" ? { ...s, profile } : s));
  }, []);

  /** Marca uma lição como concluída (depois que o servidor aprovou). */
  const addLesson = useCallback((lesson: LessonDone) => {
    setSession((s) =>
      s.status === "ready" && !s.lessons.some((l) => l.slug === lesson.slug)
        ? { ...s, lessons: [...s.lessons, lesson] }
        : s,
    );
  }, []);

  return { session, reload, setProfile, addLesson };
}
