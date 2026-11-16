-- Vizinhança sem ninguém deixa de existir, não importa como o último membro
-- saiu (botão "sair" ou conta excluída). O chat vai junto (on delete cascade).
-- Também tira do público a função de moderação (é usada só pelo banco e pelos testes).

create or replace function public.cleanup_empty_neighborhood()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.neighborhood_members where neighborhood_id = old.neighborhood_id
  ) then
    delete from public.neighborhoods where id = old.neighborhood_id;
  end if;
  return old;
end;
$$;

create trigger cleanup_empty_neighborhood
  after delete on public.neighborhood_members
  for each row execute function public.cleanup_empty_neighborhood();

create or replace function public.leave_neighborhood()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.neighborhood_members where user_id = auth.uid();
$$;

revoke all on function public.moderation_problem(text) from public, anon;
grant execute on function public.moderation_problem(text) to authenticated;
