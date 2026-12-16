-- Dead Drop RANKED (Bronze to Legend). Run this ONCE in Supabase: SQL Editor > New query > paste all of this > Run. Safe to run twice.
-- The game works without it (your rank then only lives on your device), but the leaderboard and server-checked points need it.
-- The server works out the points itself from the stage + kills the game reports, caps a run at +60 / -30,
-- allows one run every 15 seconds per player, and soft-resets everyone to 70% at the start of each month.

create table if not exists public.ranks (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  username   text,
  rp         integer not null default 0 check (rp between 0 and 9999),
  season     integer not null default 0,
  runs       integer not null default 0,
  last_run   timestamptz not null default now() - interval '1 day'
);
alter table public.ranks enable row level security;
revoke all on public.ranks from anon, authenticated;

create or replace function public.rank_level(p_rp integer) returns integer
language sql immutable as $$
  select coalesce(max(i), 1) from unnest(array[0,100,200,300,450,600,800,1000,1200,1450,1700,1950,2250,2550,2850,3300,3900,4600,5400]) with ordinality as t(at, i) where p_rp >= at;
$$;

create or replace function public.rank_season() returns integer
language sql stable as $$ select (extract(year from (now() at time zone 'utc'))::int * 100 + extract(month from (now() at time zone 'utc'))::int); $$;

create or replace function public.my_rank() returns json
language plpgsql security definer set search_path = public as $$
declare r public.ranks; s integer := public.rank_season();
begin
  if auth.uid() is null then return json_build_object('rp', 0, 'season', s); end if;
  select * into r from public.ranks where user_id = auth.uid();
  if not found then return json_build_object('rp', 0, 'season', s); end if;
  if r.season <> s then
    update public.ranks set rp = round(rp * 0.7), season = s, runs = 0 where user_id = auth.uid() returning * into r;
  end if;
  return json_build_object('rp', r.rp, 'season', r.season);
end $$;

create or replace function public.submit_rank(p_stage integer, p_kills integer, p_diff integer) returns json
language plpgsql security definer set search_path = public as $$
declare r public.ranks; s integer := public.rank_season(); lv integer; d integer; nm text;
begin
  if auth.uid() is null then return json_build_object('rp', 0, 'season', s); end if;
  if p_stage is null or p_stage < 1 or p_stage > 1000 or p_kills is null or p_kills < 0 or p_kills > 200000 then raise exception 'bad run'; end if;
  select username into nm from public.profiles where id = auth.uid();
  insert into public.ranks (user_id, username) values (auth.uid(), nm) on conflict (user_id) do nothing;
  select * into r from public.ranks where user_id = auth.uid() for update;
  if r.season <> s then r.rp := round(r.rp * 0.7); r.season := s; r.runs := 0; end if;
  if r.last_run > now() - interval '15 seconds' then return json_build_object('rp', r.rp, 'season', r.season); end if;
  lv := public.rank_level(r.rp);
  d := round(15 * (p_stage - (3 + (lv - 1) * 1.5)) + least(10, p_kills / 50.0));
  if p_diff = 2 then d := case when d > 0 then round(d * 1.25) else round(d * 0.8) end; end if;
  d := greatest(-30, least(60, d));
  update public.ranks set rp = greatest(0, least(9999, r.rp + d)), season = r.season, runs = r.runs + 1, last_run = now(), username = coalesce(nm, username)
   where user_id = auth.uid() returning * into r;
  return json_build_object('rp', r.rp, 'season', r.season, 'delta', d);
end $$;

create or replace function public.rank_board(lim integer default 100) returns table (username text, rp integer)
language sql stable security definer set search_path = public as $$
  select coalesce(username, '?') as username, rp from public.ranks where season = public.rank_season() and rp > 0 order by rp desc, last_run asc limit least(coalesce(lim, 100), 100);
$$;

revoke all on function public.my_rank(), public.submit_rank(integer, integer, integer), public.rank_board(integer) from public;
grant execute on function public.my_rank(), public.submit_rank(integer, integer, integer), public.rank_board(integer) to anon, authenticated;
