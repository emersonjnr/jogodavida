-- Fase 5, parte 2 (decisão 028): vizinhanças, chat moderado, rankings e
-- desafios coletivos.
--
-- Regras de privacidade (PROMPT 7.4): vizinhos veem a vitrine (public_profiles,
-- sem R$) uns dos outros, as mensagens do chat e o TOTAL de aportes do mês da
-- vizinhança (contagem, nunca valores). Nada além disso.

create extension if not exists unaccent with schema extensions;

-- ---------- vitrine: dados para os rankings da temporada ----------
alter table public.public_profiles
  add column current_streak integer not null default 0,
  add column season text,
  add column season_xp_start integer not null default 0;

-- ---------- vizinhanças ----------
create table public.neighborhoods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 40),
  invite_code text not null unique
    default upper(substr(md5(gen_random_uuid()::text), 1, 12)),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Cada jogador participa de no máximo UMA vizinhança.
create table public.neighborhood_members (
  neighborhood_id uuid not null references public.neighborhoods (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (neighborhood_id, user_id)
);

alter table public.neighborhoods enable row level security;
alter table public.neighborhood_members enable row level security;

create or replace function public.my_neighborhood()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select neighborhood_id from public.neighborhood_members
  where user_id = auth.uid();
$$;

create or replace function public.is_my_neighbor(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.neighborhood_members m
    where m.user_id = other
      and m.neighborhood_id = public.my_neighborhood()
  );
$$;

revoke all on function public.my_neighborhood() from public, anon;
revoke all on function public.is_my_neighbor(uuid) from public, anon;
grant execute on function public.my_neighborhood() to authenticated;
grant execute on function public.is_my_neighbor(uuid) to authenticated;

create policy "neighborhood: members see it" on public.neighborhoods
  for select to authenticated
  using (id = public.my_neighborhood());

create policy "members: see my neighbors" on public.neighborhood_members
  for select to authenticated
  using (neighborhood_id = public.my_neighborhood());

revoke all on public.neighborhoods from anon, authenticated;
revoke all on public.neighborhood_members from anon, authenticated;
grant select on public.neighborhoods to authenticated;
grant select on public.neighborhood_members to authenticated;

-- A vitrine passa a ser visível também para os vizinhos.
drop policy "public profile: me and my friends" on public.public_profiles;
create policy "public profile: me, friends and neighbors" on public.public_profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_my_friend(user_id)
    or public.is_my_neighbor(user_id)
  );

-- ---------- moderação (mesma regra de supabase/functions/_shared/moderation.ts) ----------
create or replace function public.moderation_problem(body text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  plain text := lower(extensions.unaccent(btrim(coalesce(body, ''))));
  roots text[] := array[
    'porra', 'caralh', 'merda', 'foder', 'fodas', 'fodid', 'puta', 'putinh',
    'viad', 'arromb', 'otari', 'idiota', 'imbecil', 'babaca', 'vagabund',
    'desgracad', 'cuzao', 'buceta', 'piroca'
  ];
begin
  if char_length(plain) = 0 then
    return 'empty';
  end if;
  if char_length(btrim(body)) > 300 then
    return 'too_long';
  end if;
  if exists (
    select 1
    from unnest(regexp_split_to_array(plain, '[^a-z0-9]+')) as w(word),
         unnest(roots) as r(root)
    where w.word like r.root || '%'
  ) then
    return 'offensive';
  end if;
  if plain ~ '\m[a-z]{4}[0-9]{1,2}\M'
     and plain ~ '\m(compr\w*|vend\w*|invist\w*|investe\w*|aplic\w*|bot[ae]\w*|coloc\w*|enche\w*|zer[ae]\w*)\M' then
    return 'promotion';
  end if;
  return null;
end;
$$;

-- ---------- criar, entrar e sair ----------
create or replace function public.create_neighborhood(hood_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  problem text := public.moderation_problem(hood_name);
  created uuid;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if public.my_neighborhood() is not null then raise exception 'already_member'; end if;
  if problem is not null or char_length(btrim(hood_name)) not between 3 and 40 then
    raise exception 'invalid_name';
  end if;
  insert into public.neighborhoods (name, created_by)
    values (btrim(hood_name), me) returning id into created;
  insert into public.neighborhood_members (neighborhood_id, user_id)
    values (created, me);
  return created;
end;
$$;

create or replace function public.join_neighborhood(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  target uuid;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if public.my_neighborhood() is not null then raise exception 'already_member'; end if;
  select id into target from public.neighborhoods
    where invite_code = upper(btrim(code));
  if target is null then raise exception 'invalid_code'; end if;
  -- trava a vizinhança para dois jogadores não ocuparem a última vaga juntos
  perform 1 from public.neighborhoods where id = target for update;
  if (select count(*) from public.neighborhood_members where neighborhood_id = target) >= 30 then
    raise exception 'neighborhood_full';
  end if;
  insert into public.neighborhood_members (neighborhood_id, user_id)
    values (target, me);
  return target;
end;
$$;

create or replace function public.leave_neighborhood()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hood uuid := public.my_neighborhood();
begin
  if hood is null then return; end if;
  delete from public.neighborhood_members where user_id = auth.uid();
  -- vizinhança vazia deixa de existir (com o chat junto)
  if not exists (select 1 from public.neighborhood_members where neighborhood_id = hood) then
    delete from public.neighborhoods where id = hood;
  end if;
end;
$$;

revoke all on function public.create_neighborhood(text) from public, anon;
revoke all on function public.join_neighborhood(text) from public, anon;
revoke all on function public.leave_neighborhood() from public, anon;
grant execute on function public.create_neighborhood(text) to authenticated;
grant execute on function public.join_neighborhood(text) to authenticated;
grant execute on function public.leave_neighborhood() to authenticated;

-- ---------- chat ----------
create table public.neighborhood_messages (
  id bigint generated always as identity primary key,
  neighborhood_id uuid not null references public.neighborhoods (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index neighborhood_messages_feed
  on public.neighborhood_messages (neighborhood_id, created_at desc);
create index neighborhood_messages_author
  on public.neighborhood_messages (user_id, created_at desc);

alter table public.neighborhood_messages enable row level security;

create or replace function public.moderate_neighborhood_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  problem text := public.moderation_problem(new.body);
begin
  if problem is not null then
    raise exception 'message_%', problem;
  end if;
  new.body := btrim(new.body);
  new.hidden := false;
  new.created_at := now();
  -- limite de envio: 1 mensagem a cada 3 segundos e 200 por dia
  if exists (
    select 1 from public.neighborhood_messages
    where user_id = new.user_id and created_at > now() - interval '3 seconds'
  ) or (
    select count(*) from public.neighborhood_messages
    where user_id = new.user_id and created_at > now() - interval '1 day'
  ) >= 200 then
    raise exception 'message_rate_limit';
  end if;
  return new;
end;
$$;

create trigger moderate_neighborhood_message
  before insert on public.neighborhood_messages
  for each row execute function public.moderate_neighborhood_message();

create policy "chat: neighbors read" on public.neighborhood_messages
  for select to authenticated
  using (
    neighborhood_id = public.my_neighborhood()
    and (not hidden or user_id = (select auth.uid()))
  );

create policy "chat: neighbors write as themselves" on public.neighborhood_messages
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and neighborhood_id = public.my_neighborhood()
  );

revoke all on public.neighborhood_messages from anon, authenticated;
grant select on public.neighborhood_messages to authenticated;
grant insert (neighborhood_id, user_id, body) on public.neighborhood_messages to authenticated;

-- ---------- denúncias: 3 denúncias escondem a mensagem ----------
create table public.message_reports (
  message_id bigint not null references public.neighborhood_messages (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('promotion', 'offensive', 'spam', 'other')),
  created_at timestamptz not null default now(),
  primary key (message_id, reporter_id)
);

alter table public.message_reports enable row level security;

create or replace function public.can_report(message bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.neighborhood_messages m
    where m.id = message
      and m.neighborhood_id = public.my_neighborhood()
      and m.user_id <> auth.uid()
  );
$$;

revoke all on function public.can_report(bigint) from public, anon;
grant execute on function public.can_report(bigint) to authenticated;

create policy "reports: neighbors report others" on public.message_reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and public.can_report(message_id));

create policy "reports: see mine" on public.message_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));

revoke all on public.message_reports from anon, authenticated;
grant select, insert on public.message_reports to authenticated;

create or replace function public.hide_reported_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.message_reports where message_id = new.message_id) >= 3 then
    update public.neighborhood_messages set hidden = true where id = new.message_id;
  end if;
  return new;
end;
$$;

create trigger hide_reported_message
  after insert on public.message_reports
  for each row execute function public.hide_reported_message();

-- chat em tempo real (o Realtime respeita o RLS acima)
alter publication supabase_realtime add table public.neighborhood_messages;

-- ---------- desafio coletivo do mês ----------
-- "Juntos, N aportes este mês": conta os APORTES (quantidade, nunca valores)
-- dos membros atuais. Meta = 2 por membro, no mínimo 5. Cada mês cumprido
-- vira um monumento na praça da vizinhança.
create or replace function public.neighborhood_challenges()
returns table (month text, contributions integer, goal integer, done boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with hood as (
    select n.id, n.created_at,
      (select count(*) from public.neighborhood_members m where m.neighborhood_id = n.id) as members
    from public.neighborhoods n
    where n.id = public.my_neighborhood()
  ),
  months as (
    select to_char(d, 'YYYY-MM') as month
    from hood,
      generate_series(
        date_trunc('month', greatest(hood.created_at, now() - interval '11 months')),
        date_trunc('month', now()),
        interval '1 month'
      ) as d
  ),
  counts as (
    select to_char(c.contributed_on, 'YYYY-MM') as month, count(*)::integer as n
    from public.contributions c
    join public.neighborhood_members m on m.user_id = c.user_id
    where m.neighborhood_id = public.my_neighborhood()
    group by 1
  )
  select months.month,
    coalesce(counts.n, 0),
    greatest(5, 2 * hood.members)::integer,
    coalesce(counts.n, 0) >= greatest(5, 2 * hood.members)
  from months
  cross join hood
  left join counts using (month)
  order by months.month;
$$;

revoke all on function public.neighborhood_challenges() from public, anon;
grant execute on function public.neighborhood_challenges() to authenticated;

-- ---------- job diário: recalcula a vitrine de todos (rankings em dia) ----------
select cron.schedule(
  'refresh-stats-daily',
  '30 23 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/refresh-stats',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
