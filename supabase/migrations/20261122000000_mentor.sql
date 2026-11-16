-- Fase 6 (decisão 029): mentora Cora com IA (Groq), lições e quiz.
--
-- Quem escreve nestas tabelas é SÓ o servidor (Edge Function `mentor`):
-- - o quiz é corrigido no servidor (ninguém ganha XP de lição sem acertar);
-- - o limite diário de perguntas é contado no servidor;
-- - o log de auditoria não pode ser apagado ou forjado pelo jogador.
-- O jogador só LÊ o que é dele.

-- ---------- lições concluídas ----------
create table public.lesson_completions (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_slug text not null check (lesson_slug ~ '^[a-z_]{1,40}$'),
  score smallint not null check (score between 0 and 10),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_slug)
);

alter table public.lesson_completions enable row level security;

create policy "lessons: see mine" on public.lesson_completions
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.lesson_completions from anon, authenticated;
grant select on public.lesson_completions to authenticated;

-- ---------- conversa com a mentora (também é o log de auditoria) ----------
-- Guardamos a pergunta e a resposta já sem valores em R$ (redact), e NUNCA o
-- contexto da carteira enviado à IA.
create table public.mentor_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  mode text not null default 'chat' check (mode in ('chat', 'explain')),
  content text not null check (char_length(content) <= 4000),
  -- a resposta da IA quebrou uma regra e foi trocada pela resposta segura
  flagged boolean not null default false,
  -- a resposta veio do cache (não gastou chamada da IA)
  cached boolean not null default false,
  model text,
  created_at timestamptz not null default now()
);

alter table public.mentor_messages enable row level security;
create index mentor_messages_user_time
  on public.mentor_messages (user_id, created_at desc);

create policy "mentor: see mine" on public.mentor_messages
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.mentor_messages from anon, authenticated;
grant select on public.mentor_messages to authenticated;

-- ---------- cache de explicações repetidas ----------
-- Explicações GENÉRICAS (ex.: "fazenda de agro cresceu ~2%"), iguais para
-- todos: não contém nada de nenhum jogador. Só o servidor lê e escreve.
create table public.mentor_cache (
  key text primary key check (char_length(key) <= 200),
  answer text not null,
  model text,
  created_at timestamptz not null default now()
);

alter table public.mentor_cache enable row level security;
revoke all on public.mentor_cache from anon, authenticated;

-- ---------- ranking de conhecimento (PROMPT 7.2) ----------
alter table public.public_profiles
  add column lessons_done integer not null default 0;
