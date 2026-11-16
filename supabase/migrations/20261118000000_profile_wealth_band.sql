-- Decisão 020: faixa de patrimônio OPCIONAL, perguntada no onboarding.
-- Guardamos só a faixa (nunca o valor exato), e só o próprio jogador a vê (RLS de profiles).

alter table public.profiles
  add column wealth_band text
  check (wealth_band in ('none', 'lt_1k', '1k_10k', '10k_100k', 'gt_100k', 'undisclosed'));

grant update (wealth_band) on public.profiles to authenticated;
