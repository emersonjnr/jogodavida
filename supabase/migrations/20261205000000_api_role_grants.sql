-- Permissões explícitas para os papéis da API.
--
-- Projetos Supabase criados a partir do fim de 2026 não dão mais SELECT/INSERT/
-- UPDATE automático nas tabelas novas do schema public para anon, authenticated
-- e service_role. O projeto antigo dava, e o app dependia disso em dois pontos:
--   1. as Edge Functions (sync-market, refresh-stats, mentor) usam o service_role;
--   2. o chat do bairro insere em neighborhood_messages, cujo id usa uma sequência.
-- O acesso de anon/authenticated às tabelas continua só pelos GRANTs de cada
-- migration e pelas políticas de RLS.

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges for role postgres in schema public grant all on tables to service_role;
alter default privileges for role postgres in schema public grant all on sequences to service_role;
alter default privileges for role postgres in schema public grant execute on functions to service_role;

grant usage on all sequences in schema public to authenticated;
alter default privileges for role postgres in schema public grant usage on sequences to authenticated;
