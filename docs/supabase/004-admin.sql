-- Dashboard Cours — administration (page « Admin » de l'app, route #/admin).
-- Same model as Paulin's other app: a table of admins (one "permanent" owner), a log of admin actions,
-- and SECURITY DEFINER functions that check public.is_admin() before reading or changing anything.
-- Run after 001, 002 and 003. Safe to run again.
-- After the first run, make the owner a permanent admin (SQL editor, once):
--   insert into public.admins (user_id, permanent) select id, true from auth.users where email = '<ton e-mail>'
--   on conflict (user_id) do update set permanent = true;

-- 1. Who is an admin. Nobody reads or writes this table directly: only through the functions below.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  permanent boolean not null default false,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now()
);
revoke all on public.admins from public, anon, authenticated;
alter table public.admins enable row level security;

-- 2. What the admins did (readable by admins only).
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin text not null,
  action text not null,
  target text
);
revoke all on public.admin_log from public, anon, authenticated;
grant select on public.admin_log to authenticated;
alter table public.admin_log enable row level security;

-- 3. Checks.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select session_user in ('postgres', 'supabase_admin')
      or coalesce(auth.role() = 'service_role', false)
      or exists (select 1 from public.admins a where a.user_id = auth.uid())
$$;

create or replace function public.is_permanent_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select session_user in ('postgres', 'supabase_admin')
      or exists (select 1 from public.admins where user_id = auth.uid() and permanent)
$$;

create or replace function public.my_admin_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('admin', public.is_admin(), 'permanent', public.is_permanent_admin())
$$;

drop policy if exists "admin: read the log" on public.admin_log;
create policy "admin: read the log" on public.admin_log for select to authenticated using ((select public.is_admin()));

-- 4. Accounts, with what each one stores (sizes only: an admin never reads someone else's data).
create or replace function public.admin_accounts()
returns table (
  id uuid, email text, created_on date, last_sign_in timestamptz, confirmed boolean, banned boolean,
  admin boolean, permanent boolean, revision bigint, schema_version integer, data_updated_at timestamptz,
  data_kb integer, versions_kept bigint, files bigint, claude_changes bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email::text, (u.created_at at time zone 'Europe/Paris')::date, u.last_sign_in_at,
    u.email_confirmed_at is not null, coalesce(u.banned_until > now(), false),
    exists (select 1 from public.admins a where a.user_id = u.id),
    coalesce((select a.permanent from public.admins a where a.user_id = u.id), false),
    d.revision, d.schema_version, d.updated_at, (octet_length(d.data::text) / 1024)::integer,
    (select count(*) from public.app_document_history h where h.user_id = u.id),
    (select count(*) from storage.objects o where o.bucket_id = 'copies' and (storage.foldername(o.name))[1] = u.id::text),
    (select count(*) from public.claude_changes c where c.user_id = u.id)
  from auth.users u
  left join public.app_documents d on d.user_id = u.id
  where public.is_admin()
  order by u.last_sign_in_at desc nulls last, u.created_at desc
$$;

-- 5. Totals for the top of the page.
create or replace function public.admin_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.is_admin() then null else jsonb_build_object(
    'accounts', (select count(*) from auth.users),
    'with_data', (select count(*) from public.app_documents),
    'active_7_days', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'saved_7_days', (select count(*) from public.app_documents where updated_at > now() - interval '7 days'),
    'data_kb', coalesce((select sum(octet_length(data::text)) / 1024 from public.app_documents), 0)::integer,
    'files', (select count(*) from storage.objects where bucket_id = 'copies'),
    'files_kb', coalesce((select sum((metadata ->> 'size')::bigint) / 1024 from storage.objects where bucket_id = 'copies'), 0)::integer,
    'database_kb', (pg_database_size(current_database()) / 1024)::integer
  ) end
$$;

-- 6. Adding an account (sign-ups stay closed in the app: only an admin adds people).
-- Creates a confirmed e-mail account with no password: the person signs in with the code sent by e-mail.
create or replace function public.admin_create_account(new_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  clean text := lower(trim(new_email));
  uid uuid := gen_random_uuid();
  who text;
begin
  if not public.is_admin() then return 'pas_admin'; end if;
  if clean !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return 'email_invalide'; end if;
  if exists (select 1 from auth.users where lower(email) = clean) then return 'existe_deja'; end if;
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', clean, '', now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
    jsonb_build_object('sub', uid::text, 'email', clean, 'email_verified', true), 'email', now(), now());
  select coalesce(email, 'base') into who from auth.users where id = me;
  insert into public.admin_log (admin, action, target) values (coalesce(who, 'base'), 'creer_compte', clean);
  return 'ok';
end
$$;

-- 7. Actions on an account. The permanent admin cannot be touched; only the permanent admin manages admins.
create or replace function public.admin_action(action text, target uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare me uuid := auth.uid(); who text; whom text; perm boolean;
begin
  if not public.is_admin() then return 'pas_admin'; end if;
  select email into whom from auth.users where id = target;
  if whom is null then return 'compte'; end if;
  if target = me then return 'soi_meme'; end if;
  select coalesce(permanent, false) into perm from public.admins where user_id = target;
  if coalesce(perm, false) then return 'permanent'; end if;
  if not public.is_permanent_admin() and exists (select 1 from public.admins where user_id = target) then
    return 'reserve_proprietaire';
  end if;
  if action = 'donner_admin' then
    if not public.is_permanent_admin() then return 'reserve_proprietaire'; end if;
    insert into public.admins (user_id, granted_by) values (target, me) on conflict (user_id) do nothing;
  elsif action = 'retirer_admin' then
    if not public.is_permanent_admin() then return 'reserve_proprietaire'; end if;
    delete from public.admins where user_id = target;
  elsif action = 'bannir' then
    update auth.users set banned_until = 'infinity' where id = target;
    delete from auth.sessions where user_id = target;
  elsif action = 'debannir' then
    update auth.users set banned_until = null where id = target;
  elsif action = 'deconnecter' then
    delete from auth.sessions where user_id = target;
  elsif action = 'supprimer' then
    delete from auth.users where id = target;
  else
    return 'action';
  end if;
  select coalesce(email, 'base') into who from auth.users where id = me;
  insert into public.admin_log (admin, action, target) values (coalesce(who, 'base'), action, whom);
  return 'ok';
end
$$;

-- 8. Rights: functions callable by signed-in users only (each one checks is_admin itself).
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_permanent_admin() from public, anon;
revoke all on function public.my_admin_status() from public, anon;
revoke all on function public.admin_accounts() from public, anon;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_create_account(text) from public, anon;
revoke all on function public.admin_action(text, uuid) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_permanent_admin() to authenticated;
grant execute on function public.my_admin_status() to authenticated;
grant execute on function public.admin_accounts() to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_create_account(text) to authenticated;
grant execute on function public.admin_action(text, uuid) to authenticated;
