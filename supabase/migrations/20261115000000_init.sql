-- Fase 0: migration inicial, só para validar o fluxo de migrations.
-- As tabelas de verdade (profiles, positions, ...) chegam nas próximas fases, sempre com RLS.

-- Tabela pequena que registra qual fase do schema está aplicada.
create table if not exists public.app_meta (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- Row Level Security ligado desde o primeiro dia: sem nenhuma policy, ninguém
-- usando a chave pública (anon) ou logado consegue ler ou escrever nesta tabela.
alter table public.app_meta enable row level security;

insert into public.app_meta (key, value) values ('schema_phase', '0')
on conflict (key) do update set value = excluded.value, updated_at = now();
