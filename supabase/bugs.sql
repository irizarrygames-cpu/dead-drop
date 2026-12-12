-- Dead Drop bug reports (the REPORT A BUG button).
-- Run this ONCE in Supabase: SQL Editor > New query > paste all of this > Run. It is safe to run twice.
-- Read the reports in Supabase: Table Editor > bug_reports.

create table if not exists public.bug_reports (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  username   text,
  message    text not null check (char_length(message) between 5 and 800),
  info       text check (char_length(info) <= 200)
);

-- nobody can read or write the table directly; only you, in the dashboard
alter table public.bug_reports enable row level security;
revoke all on public.bug_reports from anon, authenticated;

create or replace function public.report_bug(p_msg text, p_info text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_msg is null or char_length(p_msg) < 5 then return; end if;
  -- a simple flood guard: at most 100 reports an hour from everyone together
  if (select count(*) from public.bug_reports where created_at > now() - interval '1 hour') >= 100 then return; end if;
  insert into public.bug_reports (username, message, info)
  values ((select username from public.profiles where id = auth.uid()), left(p_msg, 800), left(coalesce(p_info, ''), 200));
end;
$$;
revoke all on function public.report_bug(text, text) from public;
grant execute on function public.report_bug(text, text) to anon, authenticated;
