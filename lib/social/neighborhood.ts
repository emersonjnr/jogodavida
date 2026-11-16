import type { AppSupabaseClient } from "@/lib/supabase/client";

import {
  PUBLIC_COLUMNS,
  publicProfileFromRow,
  type PublicProfile,
} from "./repository";

// Vizinhança (Fase 5, parte 2): grupo de até 30 pessoas, com chat moderado,
// rankings e o desafio coletivo do mês. Tudo protegido pelo RLS do banco.

export interface Neighborhood {
  id: string;
  name: string;
  inviteCode: string;
}

export interface ChatMessage {
  id: number;
  userId: string;
  body: string;
  createdAt: string;
  /** Escondida por denúncias (só o autor ainda a vê). */
  hidden: boolean;
}

export interface Challenge {
  month: string;
  contributions: number;
  goal: number;
  done: boolean;
}

export type NeighborhoodErrorCode =
  | "already_member"
  | "invalid_code"
  | "neighborhood_full"
  | "invalid_name"
  | "message_empty"
  | "message_too_long"
  | "message_offensive"
  | "message_promotion"
  | "message_rate_limit"
  | "unknown";

const KNOWN: readonly NeighborhoodErrorCode[] = [
  "already_member",
  "invalid_code",
  "neighborhood_full",
  "invalid_name",
  "message_empty",
  "message_too_long",
  "message_offensive",
  "message_promotion",
  "message_rate_limit",
];

export class NeighborhoodError extends Error {
  constructor(readonly code: NeighborhoodErrorCode) {
    super(code);
  }
}

function fail(error: { message: string }): never {
  throw new NeighborhoodError(
    KNOWN.find((k) => error.message.includes(k)) ?? "unknown",
  );
}

type MessageRow = {
  id: number;
  user_id: string;
  body: string;
  created_at: string;
  hidden: boolean;
};

const toMessage = (m: MessageRow): ChatMessage => ({
  id: m.id,
  userId: m.user_id,
  body: m.body,
  createdAt: m.created_at,
  hidden: m.hidden,
});

export type ReportReason = "promotion" | "offensive" | "spam" | "other";

export class NeighborhoodRepository {
  constructor(
    private readonly supabase: AppSupabaseClient,
    readonly userId: string,
  ) {}

  async mine(): Promise<Neighborhood | null> {
    const { data, error } = await this.supabase
      .from("neighborhoods")
      .select("id, name, invite_code")
      .maybeSingle();
    if (error) throw error;
    return data
      ? { id: data.id, name: data.name, inviteCode: data.invite_code }
      : null;
  }

  async create(name: string): Promise<void> {
    const { error } = await this.supabase.rpc("create_neighborhood", {
      hood_name: name,
    });
    if (error) fail(error);
  }

  async join(code: string): Promise<void> {
    const { error } = await this.supabase.rpc("join_neighborhood", {
      code: code.trim(),
    });
    if (error) fail(error);
  }

  async leave(): Promise<void> {
    const { error } = await this.supabase.rpc("leave_neighborhood");
    if (error) fail(error);
  }

  /** Vitrines dos vizinhos (inclusive a minha). */
  async members(): Promise<{ count: number; profiles: PublicProfile[] }> {
    const { data, error } = await this.supabase
      .from("neighborhood_members")
      .select("user_id");
    if (error) throw error;
    const ids = (data ?? []).map((m) => m.user_id);
    if (ids.length === 0) return { count: 0, profiles: [] };
    const res = await this.supabase
      .from("public_profiles")
      .select(PUBLIC_COLUMNS)
      .in("user_id", ids);
    if (res.error) throw res.error;
    return {
      count: ids.length,
      profiles: (res.data ?? []).map(publicProfileFromRow),
    };
  }

  async messages(limit = 60): Promise<ChatMessage[]> {
    const { data, error } = await this.supabase
      .from("neighborhood_messages")
      .select("id, user_id, body, created_at, hidden")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map(toMessage).reverse();
  }

  async send(neighborhoodId: string, body: string): Promise<ChatMessage> {
    const { data, error } = await this.supabase
      .from("neighborhood_messages")
      .insert({ neighborhood_id: neighborhoodId, user_id: this.userId, body })
      .select("id, user_id, body, created_at, hidden")
      .single();
    if (error) fail(error);
    return toMessage(data);
  }

  async report(messageId: number, reason: ReportReason): Promise<void> {
    const { error } = await this.supabase
      .from("message_reports")
      .insert({ message_id: messageId, reporter_id: this.userId, reason });
    // 23505 = já denunciou: tudo bem
    if (error && error.code !== "23505") throw error;
  }

  async myReports(): Promise<Set<number>> {
    const { data, error } = await this.supabase
      .from("message_reports")
      .select("message_id");
    if (error) throw error;
    return new Set((data ?? []).map((r) => r.message_id));
  }

  async challenges(): Promise<Challenge[]> {
    const { data, error } = await this.supabase.rpc("neighborhood_challenges");
    if (error) throw error;
    return (data ?? []).map((c) => ({
      month: c.month,
      contributions: c.contributions,
      goal: c.goal,
      done: c.done,
    }));
  }

  /** Mensagens novas em tempo real. Devolve a função que desliga. */
  subscribe(
    neighborhoodId: string,
    onMessage: (m: ChatMessage) => void,
  ): () => void {
    const channel = this.supabase
      .channel(`hood-${neighborhoodId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "neighborhood_messages",
          filter: `neighborhood_id=eq.${neighborhoodId}`,
        },
        (payload) => onMessage(toMessage(payload.new as MessageRow)),
      )
      .subscribe();
    return () => {
      void this.supabase.removeChannel(channel);
    };
  }
}
