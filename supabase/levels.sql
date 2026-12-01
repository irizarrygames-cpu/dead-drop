-- Dead Drop level creator: run this once in Supabase (SQL Editor > New query > paste > Run), after setup.sql.
-- Players' levels live in one table. Nobody can touch it directly: everything goes through the functions below,
-- which check who you are. Anyone (even guests) can browse + play published levels; you need an account to
-- save to the cloud, publish, like and report. 3 reports hide a level (you can un-hide it here in the dashboard).
-- To feature a level: Table Editor > levels > set "featured" to true.

create table if not exists public.levels (
  id           uuid primary key default gen_random_uuid(),
  owner        uuid not null references auth.users (id) on delete cascade,
  owner_name   text not null,
  name         text not null check (length(name) between 1 and 24),
  data         text not null check (length(data) <= 20000),
  published    boolean not null default false,
  featured     boolean not null default false,
  hidden       boolean not null default false,
  plays        integer not null default 0,
  likes        integer not null default 0,
  reports      integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists levels_owner on public.levels (owner);
create index if not exists levels_pub on public.levels (published, hidden, published_at desc);
create table if not exists public.level_likes (level_id uuid references public.levels (id) on delete cascade, user_id uuid references auth.users (id) on delete cascade, primary key (level_id, user_id));
create table if not exists public.level_reports (level_id uuid references public.levels (id) on delete cascade, user_id uuid references auth.users (id) on delete cascade, primary key (level_id, user_id));
alter table public.levels enable row level security;
alter table public.level_likes enable row level security;
alter table public.level_reports enable row level security;
revoke all on public.levels, public.level_likes, public.level_reports from anon, authenticated;

-- save a draft (new when lid is null). Published levels are locked (edit = make a copy in the game).
create or replace function public.save_level(lid uuid, lname text, ldata text)
returns uuid language plpgsql security definer set search_path = public as $$
declare uname text; nid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select username into uname from profiles where id = auth.uid();
  if uname is null then raise exception 'No profile'; end if;
  if lname is null or length(trim(lname)) < 1 or length(lname) > 24 then raise exception 'Level name must be 1-24 characters'; end if;
  if ldata is null or length(ldata) > 20000 then raise exception 'Level is too big'; end if;
  if lid is null then
    if (select count(*) from levels where owner = auth.uid()) >= 50 then raise exception 'You can keep up to 50 levels'; end if;
    insert into levels (owner, owner_name, name, data) values (auth.uid(), uname, trim(lname), ldata) returning id into nid;
    return nid;
  end if;
  update levels set name = trim(lname), data = ldata, updated_at = now() where id = lid and owner = auth.uid() and not published;
  if not found then raise exception 'Level not found (published levels cannot be changed)'; end if;
  return lid;
end $$;

create or replace function public.delete_level(lid uuid)
returns void language sql security definer set search_path = public as $$
  delete from levels where id = lid and owner = auth.uid();
$$;

create or replace function public.publish_level(lid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update levels set published = true, published_at = now() where id = lid and owner = auth.uid() and not published;
  if not found then raise exception 'Level not found'; end if;
end $$;

create or replace function public.my_levels()
returns table (id uuid, name text, data text, published boolean, plays integer, likes integer, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.name, l.data, l.published, l.plays, l.likes, l.updated_at from levels l where l.owner = auth.uid() order by l.updated_at desc limit 50;
$$;

-- browse: sort = 'new' | 'popular' | 'featured'; q = search text (level name or maker)
create or replace function public.list_levels(sort text default 'new', q text default '', lim integer default 40)
returns table (id uuid, name text, owner_name text, plays integer, likes integer, featured boolean, published_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.name, l.owner_name, l.plays, l.likes, l.featured, l.published_at
  from levels l
  where l.published and not l.hidden
    and (coalesce(q, '') = '' or l.name ilike '%' || replace(replace(q, '%', ''), '_', '') || '%' or l.owner_name ilike '%' || replace(replace(q, '%', ''), '_', '') || '%')
    and (sort <> 'featured' or l.featured)
  order by
    case when sort = 'popular' then l.likes * 3 + l.plays else 0 end desc,
    l.published_at desc
  limit least(greatest(coalesce(lim, 40), 1), 60);
$$;

create or replace function public.get_level(lid uuid)
returns table (id uuid, name text, owner_name text, data text, plays integer, likes integer)
language sql stable security definer set search_path = public as $$
  select l.id, l.name, l.owner_name, l.data, l.plays, l.likes from levels l
  where l.id = lid and ((l.published and not l.hidden) or l.owner = auth.uid());
$$;

create or replace function public.play_level(lid uuid)
returns void language sql security definer set search_path = public as $$
  update levels set plays = plays + 1 where id = lid and published and not hidden;
$$;

create or replace function public.like_level(lid uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Sign in to like levels'; end if;
  insert into level_likes (level_id, user_id) select lid, auth.uid() where exists (select 1 from levels where id = lid and published) on conflict do nothing;
  select count(*) into n from level_likes where level_id = lid;
  update levels set likes = n where id = lid;
  return n;
end $$;

create or replace function public.report_level(lid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Sign in to report levels'; end if;
  insert into level_reports (level_id, user_id) select lid, auth.uid() where exists (select 1 from levels where id = lid and published) on conflict do nothing;
  select count(*) into n from level_reports where level_id = lid;
  update levels set reports = n, hidden = (n >= 3) where id = lid;
end $$;

revoke all on function public.save_level(uuid, text, text), public.delete_level(uuid), public.publish_level(uuid), public.my_levels(),
  public.list_levels(text, text, integer), public.get_level(uuid), public.play_level(uuid), public.like_level(uuid), public.report_level(uuid) from public;
grant execute on function public.save_level(uuid, text, text), public.delete_level(uuid), public.publish_level(uuid), public.my_levels(),
  public.like_level(uuid), public.report_level(uuid) to authenticated;
grant execute on function public.list_levels(text, text, integer), public.get_level(uuid), public.play_level(uuid) to anon, authenticated;
