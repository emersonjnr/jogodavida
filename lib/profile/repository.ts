import type { AppSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

import { WEALTH_BANDS, type WealthBand } from "@/config/growth";

import { DEFAULT_AVATAR, sanitizeAvatar } from "./avatar";
import type { Profile, ProfilePatch } from "./types";

// Onde o perfil é guardado: Supabase (tabela profiles) ou o navegador (modo offline).

export interface ProfileRepository {
  get(): Promise<Profile>;
  update(patch: ProfilePatch): Promise<Profile>;
}

/** Erro "conhecido", com uma chave de mensagem para mostrar ao jogador. */
export class ProfileError extends Error {
  constructor(readonly code: "username_taken" | "unknown") {
    super(code);
  }
}

export const EMPTY_PROFILE: Profile = {
  username: null,
  avatar: DEFAULT_AVATAR,
  mainCareer: null,
  wealthBand: null,
  privacyShowValues: false,
  termsAcceptedAt: null,
  onboardingCompletedAt: null,
  level: 1,
  xp: 0,
};

export const PROFILE_STORAGE_KEY = "patrimonio-city:profile:v1";

export class LocalProfileRepository implements ProfileRepository {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem">) {}

  async get(): Promise<Profile> {
    try {
      const raw = this.storage.getItem(PROFILE_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Partial<Profile>) : {};
      return {
        ...EMPTY_PROFILE,
        ...parsed,
        avatar: sanitizeAvatar(parsed.avatar),
        wealthBand: toWealthBand(parsed.wealthBand),
        // Nível e XP não vêm do navegador (no modo offline não há progresso).
        level: 1,
        xp: 0,
      };
    } catch {
      return EMPTY_PROFILE;
    }
  }

  async update(patch: ProfilePatch): Promise<Profile> {
    const next = { ...(await this.get()), ...patch };
    this.storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    return next;
  }
}

type Row = {
  username: string | null;
  avatar: unknown;
  main_career_id: string | null;
  wealth_band: string | null;
  privacy_show_values: boolean;
  terms_accepted_at: string | null;
  onboarding_completed_at: string | null;
  level: number;
  xp: number;
};

const COLUMNS =
  "username, avatar, main_career_id, wealth_band, privacy_show_values, terms_accepted_at, onboarding_completed_at, level, xp";

export function toWealthBand(value: unknown): WealthBand | null {
  return WEALTH_BANDS.includes(value as WealthBand)
    ? (value as WealthBand)
    : null;
}

function fromRow(row: Row): Profile {
  return {
    username: row.username,
    avatar: sanitizeAvatar(row.avatar),
    mainCareer: row.main_career_id,
    wealthBand: toWealthBand(row.wealth_band),
    privacyShowValues: row.privacy_show_values,
    termsAcceptedAt: row.terms_accepted_at,
    onboardingCompletedAt: row.onboarding_completed_at,
    level: row.level,
    xp: row.xp,
  };
}

export class SupabaseProfileRepository implements ProfileRepository {
  constructor(
    private readonly supabase: AppSupabaseClient,
    private readonly userId: string,
  ) {}

  async get(): Promise<Profile> {
    const { data, error } = await this.supabase
      .from("profiles")
      .select(COLUMNS)
      .eq("id", this.userId)
      .maybeSingle();
    if (error) throw error;
    return data ? fromRow(data) : EMPTY_PROFILE;
  }

  async update(patch: ProfilePatch): Promise<Profile> {
    const row: Database["public"]["Tables"]["profiles"]["Update"] = {};
    if (patch.username !== undefined) row.username = patch.username;
    if (patch.avatar !== undefined) row.avatar = { ...patch.avatar };
    if (patch.mainCareer !== undefined) row.main_career_id = patch.mainCareer;
    if (patch.wealthBand !== undefined) row.wealth_band = patch.wealthBand;
    if (patch.privacyShowValues !== undefined)
      row.privacy_show_values = patch.privacyShowValues;
    if (patch.termsAcceptedAt !== undefined)
      row.terms_accepted_at = patch.termsAcceptedAt;
    if (patch.onboardingCompletedAt !== undefined) {
      row.onboarding_completed_at = patch.onboardingCompletedAt;
    }
    const { data, error } = await this.supabase
      .from("profiles")
      .update(row)
      .eq("id", this.userId)
      .select(COLUMNS)
      .single();
    if (error) {
      // 23505 = valor repetido numa coluna única (nome já usado).
      if (error.code === "23505") throw new ProfileError("username_taken");
      throw error;
    }
    return fromRow(data);
  }
}
