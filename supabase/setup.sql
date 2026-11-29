-- Dead Drop accounts: run this once in Supabase (SQL Editor > New query > paste > Run).
-- It creates the profiles table, locks it so each player can only see and change their own row,
-- and adds a function that lets a signed-in player delete their own account.

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text unique not null check (username ~ '^[A-Za-z0-9_]{3,16}$'),
  best_stage  integer not null default 0 check (best_stage >= 0),
  total_kills integer not null default 0 check (total_kills >= 0),
  runs        integer not null default 0 check (runs >= 0),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "read own profile" on public.profiles;
drop policy if exists "create own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "create own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- "Delete account" button in the game calls this. It removes the sign-in; the profile row goes with it (on delete cascade).
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = public
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
