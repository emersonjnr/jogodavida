import type { AchievementId } from "@/config/progression";
import type { PlacedBuilding } from "@/lib/city/types";
import { sanitizeAvatar, type Avatar } from "@/lib/profile/avatar";
import type { AppSupabaseClient } from "@/lib/supabase/client";

// Amigos, vitrine pública e curtidas (Fase 5). Tudo passa pelo RLS: o banco só
// entrega a vitrine de quem é amigo, e a vitrine nunca tem valores em R$.

export interface PublicProfile {
  userId: string;
  username: string;
  avatar: Avatar;
  mainCareer: string | null;
  level: number;
  sectors: string[];
  longestStreak: number;
  /** Meses seguidos aportando, até agora. */
  currentStreak: number;
  /** XP ganho na temporada (mês) atual. */
  seasonXp: number;
  /** Lições da Cora concluídas (ranking de conhecimento). */
  lessonsDone: number;
  achievements: { id: AchievementId; unlockedOn: string }[];
  city: PlacedBuilding[];
  updatedAt: string;
}

export type FriendError =
  "invalid_code" | "own_code" | "too_many_friends" | "unknown";

export class SocialError extends Error {
  constructor(readonly code: FriendError) {
    super(code);
  }
}

type Row = {
  user_id: string;
  username: string | null;
  avatar: unknown;
  main_career_id: string | null;
  level: number;
  sectors: string[];
  longest_streak: number;
  current_streak: number;
  season: string | null;
  season_xp_start: number;
  xp: number;
  lessons_done: number;
  achievements: unknown;
  city: unknown;
  updated_at: string;
};

function toCity(raw: unknown, owner: string): PlacedBuilding[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((b: Record<string, unknown>, i) =>
    typeof b.type === "string" &&
    typeof b.x === "number" &&
    typeof b.y === "number"
      ? [
          {
            id: `${owner}-${i}`,
            type: b.type,
            x: b.x,
            y: b.y,
            level: typeof b.level === "number" ? b.level : 1,
            variety: typeof b.variety === "string" ? b.variety : undefined,
          },
        ]
      : [],
  );
}

export function publicProfileFromRow(row: Row): PublicProfile {
  return {
    userId: row.user_id,
    username: row.username ?? "?",
    avatar: sanitizeAvatar(row.avatar),
    mainCareer: row.main_career_id,
    level: row.level,
    sectors: row.sectors ?? [],
    longestStreak: row.longest_streak,
    currentStreak: row.current_streak,
    // Só vale se a vitrine já foi recalculada neste mês.
    seasonXp:
      row.season === new Date().toLocaleDateString("en-CA").slice(0, 7)
        ? Math.max(0, row.xp - row.season_xp_start)
        : 0,
    lessonsDone: row.lessons_done,
    achievements: Array.isArray(row.achievements)
      ? (row.achievements as PublicProfile["achievements"])
      : [],
    city: toCity(row.city, row.user_id),
    updatedAt: row.updated_at,
  };
}

export const PUBLIC_COLUMNS =
  "user_id, username, avatar, main_career_id, level, xp, sectors, longest_streak, current_streak, season, season_xp_start, lessons_done, achievements, city, updated_at";
const COLUMNS = PUBLIC_COLUMNS;

export class SocialRepository {
  constructor(
    private readonly supabase: AppSupabaseClient,
    private readonly userId: string,
  ) {}

  /** Pede ao servidor para recalcular o nível e publicar a vitrine. */
  async refreshMyShowcase(): Promise<void> {
    const { error } = await this.supabase.functions.invoke("refresh-stats", {
      body: {},
    });
    if (error) throw error;
  }

  async myFriendCode(): Promise<string> {
    const { data, error } = await this.supabase
      .from("profiles")
      .select("friend_code")
      .eq("id", this.userId)
      .single();
    if (error) throw error;
    return data.friend_code;
  }

  async addFriend(code: string): Promise<string> {
    const { data, error } = await this.supabase.rpc("add_friend", {
      code: code.trim(),
    });
    if (error) {
      const known = ["invalid_code", "own_code", "too_many_friends"] as const;
      const hit = known.find((k) => error.message.includes(k));
      throw new SocialError(hit ?? "unknown");
    }
    return data;
  }

  /** Ids dos amigos (a amizade é guardada uma vez por par). */
  async friendIds(): Promise<string[]> {
    const { data, error } = await this.supabase
      .from("friendships")
      .select("user_a, user_b");
    if (error) throw error;
    return (data ?? []).map((f) =>
      f.user_a === this.userId ? f.user_b : f.user_a,
    );
  }

  /** Vitrines dos amigos (quem ainda não abriu o jogo depois da Fase 5 fica de fora). */
  async friends(): Promise<{ ids: string[]; profiles: PublicProfile[] }> {
    const ids = await this.friendIds();
    if (ids.length === 0) return { ids, profiles: [] };
    const { data, error } = await this.supabase
      .from("public_profiles")
      .select(COLUMNS)
      .in("user_id", ids)
      .order("username");
    if (error) throw error;
    return { ids, profiles: (data ?? []).map(publicProfileFromRow) };
  }

  async showcase(userId: string): Promise<PublicProfile | null> {
    const { data, error } = await this.supabase
      .from("public_profiles")
      .select(COLUMNS)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data ? publicProfileFromRow(data) : null;
  }

  /** Minha própria vitrine (para eu aparecer nos rankings). */
  async mine(): Promise<PublicProfile | null> {
    return this.showcase(this.userId);
  }

  async removeFriend(friendId: string): Promise<void> {
    const [a, b] = [this.userId, friendId].sort();
    const { error } = await this.supabase
      .from("friendships")
      .delete()
      .eq("user_a", a!)
      .eq("user_b", b!);
    if (error) throw error;
  }

  async like(friendId: string): Promise<void> {
    const { error } = await this.supabase
      .from("city_likes")
      .insert({ from_user: this.userId, to_user: friendId });
    // 23505 = já curtiu hoje: tudo bem
    if (error && error.code !== "23505") throw error;
  }

  async likedToday(friendId: string, today: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("city_likes")
      .select("liked_on")
      .eq("from_user", this.userId)
      .eq("to_user", friendId)
      .eq("liked_on", today);
    if (error) throw error;
    return (data ?? []).length > 0;
  }

  /** Curtidas que a minha cidade recebeu (total e hoje). */
  async likesReceived(
    today: string,
  ): Promise<{ total: number; today: number }> {
    const { data, error } = await this.supabase
      .from("city_likes")
      .select("liked_on")
      .eq("to_user", this.userId);
    if (error) throw error;
    const rows = data ?? [];
    return {
      total: rows.length,
      today: rows.filter((r) => r.liked_on === today).length,
    };
  }
}
