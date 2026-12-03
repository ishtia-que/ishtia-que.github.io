begin;

-- Pin the admin to the existing, confirmed account's UUID.
create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public;
create table if not exists portfolio_private.admin_account (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
revoke all on portfolio_private.admin_account from public, anon, authenticated;

do $$
declare owner_id uuid;
begin
  select id into strict owner_id from auth.users
  where lower(email) = 'zisandue@gmail.com' and email_confirmed_at is not null;
  insert into portfolio_private.admin_account (singleton, user_id)
  values (true, owner_id)
  on conflict (singleton) do update set user_id = excluded.user_id;
end $$;

create or replace function portfolio_private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from portfolio_private.admin_account where user_id = auth.uid()) $$;
revoke all on function portfolio_private.is_admin() from public;
grant usage on schema portfolio_private to authenticated;
grant execute on function portfolio_private.is_admin() to authenticated;

create table if not exists public.portfolio_content (
  id text primary key,
  kind text not null,
  position integer not null default 0,
  published boolean not null default false,
  content jsonb not null default '{}'::jsonb
);
alter table public.portfolio_content enable row level security;
revoke all on public.portfolio_content from public, anon, authenticated;
grant select on public.portfolio_content to anon, authenticated;
grant insert, update, delete on public.portfolio_content to authenticated;

drop policy if exists portfolio_read_published on public.portfolio_content;
create policy portfolio_read_published on public.portfolio_content
for select to anon, authenticated using (published);
drop policy if exists portfolio_admin on public.portfolio_content;
create policy portfolio_admin on public.portfolio_content
for all to authenticated using ((select portfolio_private.is_admin()))
with check ((select portfolio_private.is_admin()));

commit;
