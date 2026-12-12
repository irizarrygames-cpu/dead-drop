-- Dead Drop mode leaderboards (Boss Rush, Daily Run, Survival, Base Defense, Weekly Challenge).
-- Run this ONCE in Supabase: SQL Editor > New query > paste all of this > Run. It is safe to run twice.
-- (setup.sql must have been run before, which it already has.)

create table if not exists public.mode_scores (
  user_id    uuid not null references auth.users (id) on delete cascade,
  mode       text not null,
  day        text not null check (day = 'all' or day ~ '^\d{4}-\d{2}-\d{2}$'),
  score      integer not null default 0 check (score between 0 and 100000),
  ms         integer not null default 0 check (ms between 0 and 86400000),
  updated_at timestamptz not null default now(),
  primary key (user_id, mode, day)
);

-- Medium boards are 'rush', 'daily', 'survival', 'defense'; Easy boards end in -easy, Hard boards end in -hard
alter table public.mode_scores drop constraint if exists mode_scores_mode_check;
alter table public.mode_scores add constraint mode_scores_mode_check check (mode in ('rush', 'daily', 'survival', 'defense', 'rush-hard', 'daily-hard', 'survival-hard', 'defense-hard', 'rush-easy', 'daily-easy', 'survival-easy', 'defense-easy', 'weekly', 'weekly-hard', 'weekly-easy'));

-- nobody touches the table directly: only through the two functions below
alter table public.mode_scores enable row level security;
revoke all on public.mode_scores from anon, authenticated;

-- save your own result, keeping only your best one
create or replace function public.submit_mode_score(p_mode text, p_day text, p_score integer, p_ms integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if p_mode like 'daily%' or p_mode like 'weekly%' then      -- races: today's day, or this week's Monday
    if p_day !~ '^\d{4}-\d{2}-\d{2}$' or abs(p_day::date - (now() at time zone 'utc')::date) > (case when p_mode like 'daily%' then 1 else 8 end) or p_ms < 1000 then return; end if;
  elsif p_day <> 'all' or p_score < 1 then return;
  end if;
  insert into public.mode_scores as s (user_id, mode, day, score, ms)
  values (auth.uid(), p_mode, p_day, p_score, p_ms)
  on conflict (user_id, mode, day) do update
    set score = excluded.score, ms = excluded.ms, updated_at = now()
    where ((s.mode like 'daily%' or s.mode like 'weekly%') and excluded.ms < s.ms)
       or (s.mode not like 'daily%' and s.mode not like 'weekly%' and (excluded.score > s.score or (excluded.score = s.score and excluded.ms < s.ms)));
end;
$$;
revoke all on function public.submit_mode_score(text, text, integer, integer) from public, anon;
grant execute on function public.submit_mode_score(text, text, integer, integer) to authenticated;

-- the board anyone can read: player names and results, nothing else
create or replace function public.mode_leaderboard(p_mode text, p_day text, lim integer default 14)
returns table (username text, score integer, ms integer)
language sql
stable
security definer
set search_path = public
as $$
  select p.username, s.score, s.ms
  from public.mode_scores s
  join public.profiles p on p.id = s.user_id
  where s.mode = p_mode and s.day = p_day
  order by case when p_mode like 'daily%' or p_mode like 'weekly%' then 0 else s.score end desc, s.ms asc, p.username
  limit least(greatest(coalesce(lim, 14), 1), 100);
$$;
revoke all on function public.mode_leaderboard(text, text, integer) from public;
grant execute on function public.mode_leaderboard(text, text, integer) to anon, authenticated;
