-- Dead Drop extras: run this once in Supabase (SQL Editor > New query > paste > Run), after setup.sql.
-- 1) The coin bank + skins are saved on the player's own profile row (the existing "own row only" rules cover them).
-- 2) A public leaderboard: anyone can read the top names, best stage and kills (nothing else).

alter table public.profiles add column if not exists wallet integer not null default 0;
alter table public.profiles add column if not exists skins  text    not null default 'rook';
alter table public.profiles add column if not exists skin   text    not null default 'rook';
alter table public.profiles drop constraint if exists profiles_wallet_ok;
alter table public.profiles add constraint profiles_wallet_ok check (wallet >= 0 and wallet <= 100000000);
alter table public.profiles drop constraint if exists profiles_skins_ok;
alter table public.profiles add constraint profiles_skins_ok check (length(skins) <= 400 and length(skin) <= 24);

create or replace function public.leaderboard(lim integer default 50)
returns table (username text, best_stage integer, total_kills integer)
language sql
stable
security definer
set search_path = public
as $$
  select p.username, p.best_stage, p.total_kills
  from public.profiles p
  where p.best_stage > 0
  order by p.best_stage desc, p.total_kills desc, p.username
  limit least(greatest(coalesce(lim, 50), 1), 100);
$$;
revoke all on function public.leaderboard(integer) from public;
grant execute on function public.leaderboard(integer) to anon, authenticated;
