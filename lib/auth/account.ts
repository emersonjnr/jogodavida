import type { AuthError, User } from "@supabase/supabase-js";

import type { AppSupabaseClient } from "@/lib/supabase/client";
import type { MessageKey } from "@/locales/pt-BR";

// Conta do jogador. Login SEM SENHA: o Supabase manda um link (ou código) por e-mail.
//
// - Jogador anônimo que quer "salvar o progresso": ligamos um e-mail à MESMA
//   conta (updateUser). A cidade continua, porque o id do usuário não muda.
// - Jogador que já tem conta em outro aparelho: entra com signInWithOtp.

export type AccountKind = "local" | "anonymous" | "registered";

export interface AccountInfo {
  kind: AccountKind;
  email: string | null;
  providers: string[];
}

export function accountFromUser(user: User | null): AccountInfo {
  if (!user) return { kind: "local", email: null, providers: [] };
  const providers = (user.identities ?? []).map((i) => i.provider);
  if (user.is_anonymous || !user.email) {
    return { kind: "anonymous", email: null, providers };
  }
  return { kind: "registered", email: user.email, providers };
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Para onde o link do e-mail leva de volta (página que conclui o login). */
export function callbackUrl(): string {
  return `${window.location.origin}/auth/callback`;
}

/** Traduz erros do Supabase Auth em mensagens para o jogador. */
export function authErrorKey(
  error: AuthError | Error | null | undefined,
): MessageKey {
  const code = error && "code" in error ? String(error.code ?? "") : "";
  if (code === "email_exists" || code === "user_already_exists")
    return "account.error.emailExists";
  if (code.includes("rate_limit")) return "account.error.rateLimit";
  if (code === "otp_expired" || code === "invalid_credentials")
    return "account.error.code";
  if (code === "validation_failed" || code === "email_address_invalid")
    return "account.error.email";
  return "account.error.generic";
}

/** Liga um e-mail à conta anônima atual (a cidade é mantida). */
export async function saveProgressWithEmail(
  supabase: AppSupabaseClient,
  email: string,
) {
  return supabase.auth.updateUser(
    { email },
    { emailRedirectTo: callbackUrl() },
  );
}

/** Entra numa conta que já existe (ou cria uma nova) com link por e-mail. */
export async function signInWithEmail(
  supabase: AppSupabaseClient,
  email: string,
) {
  return supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true },
  });
}

/** Confirma o código de 8 dígitos (quando o e-mail personalizado estiver ativo). */
export async function verifyEmailCode(
  supabase: AppSupabaseClient,
  email: string,
  token: string,
  type: "email" | "email_change",
) {
  return supabase.auth.verifyOtp({ email, token: token.trim(), type });
}

/** Google: liga à conta anônima atual, ou entra direto se já houver conta registrada. */
export async function continueWithGoogle(
  supabase: AppSupabaseClient,
  account: AccountInfo,
) {
  const options = { redirectTo: callbackUrl() };
  if (account.kind === "anonymous") {
    return supabase.auth.linkIdentity({ provider: "google", options });
  }
  return supabase.auth.signInWithOAuth({ provider: "google", options });
}

/** O botão do Google só aparece depois de configurado (docs/DECISIONS.md, 017). */
export function googleEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_GOOGLE === "on";
}
