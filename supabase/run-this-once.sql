-- ===========================================================================
-- DEAD DROP: protection + auto-cleanup for the online levels.  RUN THIS ONCE.
-- Supabase dashboard -> SQL Editor -> New query -> paste ALL of this -> Run.
-- It is safe to run again later (it replaces itself, it never deletes players' data by running).
-- ===========================================================================

-- 1) Bot protection: at most 20 NEW levels per player per hour
create or replace function public.limit_new_levels() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.levels where owner = new.owner and updated_at > now() - interval '1 hour') >= 20 then
    raise exception 'Slow down: too many new levels this hour';
  end if;
  return new;
end $$;
drop trigger if exists levels_new_limit on public.levels;
create trigger levels_new_limit before insert on public.levels for each row execute function public.limit_new_levels();

-- 2) Limits per player when publishing: at most 5 per hour, and at most 25 published levels in total
create or replace function public.limit_publish() returns trigger language plpgsql as $$
begin
  if new.published and not old.published then
    if (select count(*) from public.levels where owner = new.owner and published_at > now() - interval '1 hour') >= 5 then
      raise exception 'Slow down: you can publish 5 levels per hour';
    end if;
    if (select count(*) from public.levels where owner = new.owner and published) >= 25 then
      raise exception 'You can have up to 25 published levels. Delete an old one first.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists levels_publish_limit on public.levels;
create trigger levels_publish_limit before update on public.levels for each row execute function public.limit_publish();

-- 3) Keep browsing fast even with a huge number of levels
create index if not exists levels_pop on public.levels (published, hidden, likes desc, plays desc);
create index if not exists levels_owner_pub on public.levels (owner, published);

-- 4) Auto-cleanup of junk (never touches featured levels):
--    * published levels with 0 plays and 0 likes after 90 days
--    * levels hidden by reports, 30 days after publishing
--    * drafts nobody touched for 180 days
create or replace function public.cleanup_levels() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.levels where published and not featured and plays = 0 and likes = 0 and published_at < now() - interval '90 days';
  delete from public.levels where hidden and not featured and published_at < now() - interval '30 days';
  delete from public.levels where not published and updated_at < now() - interval '180 days';
end $$;

-- 5) Run the cleanup by itself every Sunday at 04:00 (needs the pg_cron extension; if it cannot be switched on, skip: the rest still works)
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('dead-drop-cleanup', '0 4 * * 0', 'select public.cleanup_levels()');
exception when others then
  raise notice 'pg_cron is not available here (%). Turn it on in Database -> Extensions, then run this file again.', sqlerrm;
end $$;
