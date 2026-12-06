-- Dead Drop: limits so bots cannot flood the database. Run this ONCE in the Supabase SQL editor (safe to run again).

-- 1) at most 20 new levels per player per hour
create or replace function public.limit_new_levels() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.levels where owner = new.owner and updated_at > now() - interval '1 hour') >= 20 then
    raise exception 'Slow down: too many new levels this hour';
  end if;
  return new;
end $$;
drop trigger if exists levels_new_limit on public.levels;
create trigger levels_new_limit before insert on public.levels for each row execute function public.limit_new_levels();

-- 2) at most 5 published levels per player per hour
create or replace function public.limit_publish() returns trigger language plpgsql as $$
begin
  if new.published and not old.published then
    if (select count(*) from public.levels where owner = new.owner and published_at > now() - interval '1 hour') >= 5 then
      raise exception 'Slow down: you can publish 5 levels per hour';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists levels_publish_limit on public.levels;
create trigger levels_publish_limit before update on public.levels for each row execute function public.limit_publish();

-- 3) sign-ups: turn on Supabase's own limits in the dashboard: Authentication -> Rate Limits
--    (sign-ups and sign-ins per hour per IP). Nothing to run for that.
