-- Dead Drop friends: run once in Supabase (SQL Editor > New query > paste > Run), after setup.sql.
-- Players can't read the friendships table directly: everything goes through the functions below,
-- which only ever touch rows that include the signed-in player.

create table if not exists public.friendships (
  requester  uuid not null references auth.users (id) on delete cascade,
  addressee  uuid not null references auth.users (id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;

-- find a player id by name (case-insensitive)
create or replace function public.dd_player_id(friend_name text)
returns uuid language sql stable security definer set search_path = public as $$
  select id from profiles where lower(username) = lower(trim(friend_name)) limit 1;
$$;
revoke all on function public.dd_player_id(text) from public, anon, authenticated;

-- send a request (or accept theirs if they already asked you)
create or replace function public.send_friend_request(friend_name text)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); other uuid := dd_player_id(friend_name);
begin
  if me is null then raise exception 'Sign in first'; end if;
  if other is null then raise exception 'No player with that name'; end if;
  if other = me then raise exception 'That is you!'; end if;
  if exists (select 1 from friendships where requester = me and addressee = other) then return 'already'; end if;
  if exists (select 1 from friendships where requester = other and addressee = me) then
    update friendships set status = 'accepted' where requester = other and addressee = me; return 'accepted';
  end if;
  if (select count(*) from friendships where requester = me or addressee = me) >= 200 then raise exception 'Your friend list is full'; end if;
  insert into friendships (requester, addressee) values (me, other);
  return 'sent';
end $$;

-- accept or decline a request someone sent you
create or replace function public.respond_friend_request(friend_name text, accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); other uuid := dd_player_id(friend_name);
begin
  if me is null then raise exception 'Sign in first'; end if;
  if accept then update friendships set status = 'accepted' where requester = other and addressee = me and status = 'pending';
  else delete from friendships where requester = other and addressee = me and status = 'pending'; end if;
end $$;

-- remove a friend, or cancel a request you sent
create or replace function public.remove_friend(friend_name text)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); other uuid := dd_player_id(friend_name);
begin
  if me is null then raise exception 'Sign in first'; end if;
  delete from friendships where (requester = me and addressee = other) or (requester = other and addressee = me);
end $$;

-- your friends and requests (best stage is only shown for accepted friends)
create or replace function public.list_friends()
returns table (username text, status text, incoming boolean, best_stage integer)
language sql stable security definer set search_path = public as $$
  select p.username, f.status, (f.addressee = auth.uid()) as incoming,
         case when f.status = 'accepted' then p.best_stage end as best_stage
  from friendships f
  join profiles p on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() is not null and (f.requester = auth.uid() or f.addressee = auth.uid())
  order by f.status desc, p.username;
$$;

revoke all on function public.send_friend_request(text) from public, anon;
revoke all on function public.respond_friend_request(text, boolean) from public, anon;
revoke all on function public.remove_friend(text) from public, anon;
revoke all on function public.list_friends() from public, anon;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(text, boolean) to authenticated;
grant execute on function public.remove_friend(text) to authenticated;
grant execute on function public.list_friends() to authenticated;
