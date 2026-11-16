import { describe, expect, it, vi } from "vitest";

import type { AppSupabaseClient } from "@/lib/supabase/client";

import { SupabaseCityRepository } from "./supabase-repository";

function fakeClient() {
  let session: object | null = null;
  const signInAnonymously = vi.fn(async () => {
    await new Promise((r) => setTimeout(r, 10));
    session = { user: { id: `u${signInAnonymously.mock.calls.length}` } };
    return { data: { session }, error: null };
  });
  const client = {
    auth: {
      getSession: async () => ({ data: { session } }),
      signInAnonymously,
    },
  };
  return { client: client as unknown as AppSupabaseClient, signInAnonymously };
}

describe("SupabaseCityRepository.ensureSession", () => {
  it("creates only ONE anonymous user when called twice at the same time", async () => {
    const { client, signInAnonymously } = fakeClient();
    await Promise.all([
      new SupabaseCityRepository(client).ensureSession(),
      new SupabaseCityRepository(client).ensureSession(),
    ]);
    expect(signInAnonymously).toHaveBeenCalledTimes(1);
    // depois, com sessão salva, não faz login de novo
    await new SupabaseCityRepository(client).ensureSession();
    expect(signInAnonymously).toHaveBeenCalledTimes(1);
  });
});
