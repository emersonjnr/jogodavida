"use client";

import { useCallback, useEffect, useState } from "react";

import { accountFromUser, type AccountInfo } from "@/lib/auth/account";
import {
  LocalCityRepository,
  type CityRepository,
} from "@/lib/city/repository";
import { SupabaseCityRepository } from "@/lib/city/supabase-repository";
import type { PlacedBuilding } from "@/lib/city/types";
import {
  LocalProfileRepository,
  SupabaseProfileRepository,
  type ProfileRepository,
} from "@/lib/profile/repository";
import type { Profile } from "@/lib/profile/types";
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
  /** true = a nuvem falhou e caímos no modo offline. */
  fellBack: boolean;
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
    fellBack,
  };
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
    const [profile, initialBuildings] = await Promise.all([
      profileRepo.get(),
      city.list(),
    ]);
    return {
      status: "ready",
      supabase,
      account: accountFromUser(data.user),
      city,
      profileRepo,
      profile,
      initialBuildings,
      fellBack: false,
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

  return { session, reload, setProfile };
}
