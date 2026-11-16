"use client";

import { useEffect, useState } from "react";

import {
  LocalCityRepository,
  type CityRepository,
} from "@/lib/city/repository";
import { SupabaseCityRepository } from "@/lib/city/supabase-repository";
import type { PlacedBuilding } from "@/lib/city/types";
import { getBrowserSupabase } from "@/lib/supabase/client";

// Escolhe onde a cidade será salva e carrega as construções.
// - Com Supabase configurado: nuvem (login anônimo).
// - Sem configuração, com NEXT_PUBLIC_CITY_STORAGE=local ou se a nuvem falhar: navegador.

export type RepositoryState =
  | { status: "loading" }
  | {
      status: "ready";
      repo: CityRepository;
      initial: PlacedBuilding[];
      fellBack: boolean;
    };

async function connect(): Promise<
  Extract<RepositoryState, { status: "ready" }>
> {
  const local = new LocalCityRepository(window.localStorage);
  const supabase =
    process.env.NEXT_PUBLIC_CITY_STORAGE === "local"
      ? null
      : getBrowserSupabase();
  if (!supabase) {
    return {
      status: "ready",
      repo: local,
      initial: await local.list(),
      fellBack: false,
    };
  }
  try {
    const cloud = new SupabaseCityRepository(supabase);
    await cloud.ensureSession();
    return {
      status: "ready",
      repo: cloud,
      initial: await cloud.list(),
      fellBack: false,
    };
  } catch (error) {
    console.error(
      "city: cloud storage unavailable, using local storage",
      error,
    );
    return {
      status: "ready",
      repo: local,
      initial: await local.list(),
      fellBack: true,
    };
  }
}

export function useCityRepository(): RepositoryState {
  const [state, setState] = useState<RepositoryState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void connect().then((ready) => {
      if (!cancelled) setState(ready);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
