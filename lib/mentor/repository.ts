import type { AppSupabaseClient } from "@/lib/supabase/client";

import type { ExplainEvent } from "./rules";

// Fala com a Edge Function `mentor` (a chave da IA fica só no servidor).

export type MentorErrorCode =
  | "empty"
  | "too_long"
  | "offensive"
  | "limit"
  | "busy"
  | "unavailable"
  | "unknown";

const KNOWN: readonly MentorErrorCode[] = [
  "empty",
  "too_long",
  "offensive",
  "limit",
  "busy",
  "unavailable",
];

export class MentorError extends Error {
  constructor(readonly code: MentorErrorCode) {
    super(code);
  }
}

export interface MentorMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface LessonResult {
  score: number;
  total: number;
  passed: boolean;
  /** Gabarito, para mostrar a explicação de cada pergunta. */
  answers: number[];
}

export interface LessonDone {
  slug: string;
  date: string;
  score: number;
}

/** Erro da função → código conhecido (lê o corpo JSON da resposta). */
async function codeOf(error: unknown): Promise<MentorErrorCode> {
  const context = (error as { context?: unknown }).context;
  if (context instanceof Response) {
    try {
      const body = (await context.clone().json()) as { error?: string };
      const code = KNOWN.find((k) => k === body.error);
      if (code) return code;
    } catch {
      // corpo não é JSON
    }
  }
  return "unknown";
}

export class MentorRepository {
  constructor(
    private readonly supabase: AppSupabaseClient,
    readonly userId: string,
  ) {}

  private async call<T>(body: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.supabase.functions.invoke("mentor", {
      body,
    });
    if (error) throw new MentorError(await codeOf(error));
    return data as T;
  }

  async ask(
    question: string,
  ): Promise<{ answer: string; used: number; limit: number }> {
    return this.call({ mode: "chat", question });
  }

  async explain(event: ExplainEvent): Promise<string> {
    const { answer } = await this.call<{ answer: string }>({
      mode: "explain",
      event,
    });
    return answer;
  }

  async submitLesson(slug: string, answers: number[]): Promise<LessonResult> {
    return this.call({ mode: "lesson", slug, answers });
  }

  async completedLessons(): Promise<LessonDone[]> {
    const { data, error } = await this.supabase
      .from("lesson_completions")
      .select("lesson_slug, completed_at, score");
    if (error) throw error;
    return (data ?? []).map((l) => ({
      slug: l.lesson_slug,
      date: l.completed_at.slice(0, 10),
      score: l.score,
    }));
  }

  /** Últimas mensagens do chat (mais antigas primeiro). */
  async history(limit = 30): Promise<MentorMessage[]> {
    const { data, error } = await this.supabase
      .from("mentor_messages")
      .select("id, role, content, created_at")
      .eq("mode", "chat")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? [])
      .map((m) => ({
        id: m.id,
        role: m.role as MentorMessage["role"],
        content: m.content,
        createdAt: m.created_at,
      }))
      .reverse();
  }

  /** Chamadas à IA usadas hoje (o cache não conta). */
  async usedToday(): Promise<number> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const { count, error } = await this.supabase
      .from("mentor_messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "assistant")
      .eq("cached", false)
      .gte("created_at", start.toISOString());
    if (error) throw error;
    return count ?? 0;
  }
}
