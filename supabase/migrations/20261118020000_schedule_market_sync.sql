-- Agenda a sincronização diária do mercado (Edge Function sync-market).
-- Roda de segunda a sexta às 22:30 UTC (19:30 em Brasília), depois do pregão.
--
-- A URL do projeto e a senha do cron NÃO ficam aqui: estão no Vault do banco
-- (secrets "project_url" e "cron_secret"), criados uma vez fora das migrations.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'sync-market-daily',
  '30 22 * * 1-5',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/sync-market',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
