-- Fase 3 (parte 2): proventos declarados pelo jogador (dividendos, JCP,
-- rendimentos de FII, juros). Viram "colheitas" na cidade e entradas no diário.
-- Dados automáticos de proventos exigem plano pago da brapi (decisão 023).

create table public.dividends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position_id uuid not null references public.positions (id) on delete cascade,
  received_on date not null default current_date,
  amount numeric(20, 2) not null check (amount > 0),
  kind text not null default 'dividend' check (kind in ('dividend', 'jcp', 'rent', 'interest')),
  created_at timestamptz not null default now()
);

create index dividends_user_id_idx on public.dividends (user_id);

alter table public.dividends enable row level security;

create policy "own dividends: all" on public.dividends
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.positions p
      where p.id = position_id and p.user_id = (select auth.uid())
    )
  );

revoke all on public.dividends from anon, authenticated;
grant select, insert, update, delete on public.dividends to authenticated;
