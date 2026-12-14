-- Dead Drop: difficulty votes on online levels. Run this once in Supabase (SQL Editor > New query > paste > Run), after levels.sql.
-- Each account gets one vote per level (EASY = 1, MEDIUM = 2, HARD = 3) and can change it. You cannot vote on your own level.
-- The game calls a level rated when 5 players picked the same difficulty. Safe to run again.

create table if not exists public.level_ratings (
  level_id uuid references public.levels (id) on delete cascade,
  user_id  uuid references auth.users (id) on delete cascade,
  rating   smallint not null check (rating between 1 and 3),
  primary key (level_id, user_id)
);
alter table public.level_ratings enable row level security;
revoke all on public.level_ratings from anon, authenticated;

create or replace function public.rate_level(lid uuid, r integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to vote'; end if;
  if r is null or r < 1 or r > 3 then raise exception 'Pick EASY, MEDIUM or HARD'; end if;
  if not exists (select 1 from levels where id = lid and published and not hidden) then raise exception 'Level not found'; end if;
  if exists (select 1 from levels where id = lid and owner = auth.uid()) then raise exception 'You cannot vote on your own level'; end if;
  insert into level_ratings (level_id, user_id, rating) values (lid, auth.uid(), r)
  on conflict (level_id, user_id) do update set rating = excluded.rating;
end $$;

create or replace function public.level_votes(ids uuid[])
returns table (id uuid, easy bigint, medium bigint, hard bigint, mine smallint)
language sql stable security definer set search_path = public as $$
  select g.level_id,
         count(*) filter (where g.rating = 1),
         count(*) filter (where g.rating = 2),
         count(*) filter (where g.rating = 3),
         max(g.rating) filter (where g.user_id = auth.uid())
  from level_ratings g
  where g.level_id = any (ids[1:60])
  group by g.level_id;
$$;

revoke all on function public.rate_level(uuid, integer), public.level_votes(uuid[]) from public;
grant execute on function public.rate_level(uuid, integer) to authenticated;
grant execute on function public.level_votes(uuid[]) to anon, authenticated;
