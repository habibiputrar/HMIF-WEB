-- 002 Akun internal dan RBAC.
-- Password dikelola Supabase Auth; tabel ini hanya memetakan username -> auth.users.
-- Kontrak: 05-portal/01-auth-dan-rbac.md

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete restrict,
  person_id uuid references public.people (id) on delete restrict,
  period_id uuid references public.cabinet_periods (id) on delete restrict,
  username text not null
    check (username = lower(username))
    check (username ~ '^[a-z0-9]+([._-][a-z0-9]+)*@[a-z0-9]+(-[a-z0-9]+)*\.hmif$'),
  status text not null default 'active' check (status in ('active', 'inactive', 'suspended')),
  must_change_password boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.accounts is
  'Akun internal. Username bukan alamat email. Akun sistem (Super Admin) boleh tanpa person/period.';
comment on column public.accounts.username is 'Format nama@kabinet.hmif, huruf kecil, unik global.';

create unique index accounts_username_key on public.accounts (lower(username));

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  name text not null,
  -- Hanya role yang diizinkan boleh diberikan tanpa scope periode (mis. super_admin).
  allow_global boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z]+(_[a-z]+)*\.[a-z]+(_[a-z]+)*$'),
  description text not null,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  primary key (role_id, permission_id)
);

create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts (id) on delete restrict,
  role_id uuid not null references public.roles (id) on delete restrict,
  period_id uuid references public.cabinet_periods (id) on delete restrict,
  unit_id uuid,
  membership_id uuid,
  -- Null hanya untuk grant bootstrap sistem (Super Admin pertama via script server).
  granted_by uuid references public.accounts (id) on delete restrict,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references public.accounts (id) on delete restrict,
  revoke_reason text,
  constraint role_assignments_unit_needs_period check (unit_id is null or period_id is not null),
  constraint role_assignments_membership_needs_period check (membership_id is null or period_id is not null),
  constraint role_assignments_unit_period_fk
    foreign key (unit_id, period_id) references public.org_units (id, period_id) on delete restrict,
  constraint role_assignments_membership_period_fk
    foreign key (membership_id, period_id) references public.memberships (id, period_id) on delete restrict,
  constraint role_assignments_no_self_grant check (granted_by is null or granted_by <> account_id),
  constraint role_assignments_revoke_consistent check (revoked_by is null or revoked_at is not null)
);
comment on table public.role_assignments is
  'Grant role dengan scope periode/unit. Scope global hanya untuk role allow_global.';

-- Scope global hanya untuk role yang di-allowlist.
create or replace function public.check_role_assignment_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_allow_global boolean;
begin
  select r.allow_global into v_allow_global from public.roles r where r.id = new.role_id;
  if new.period_id is null and not coalesce(v_allow_global, false) then
    raise exception 'Role ini wajib memiliki scope periode'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger role_assignments_scope_check
  before insert or update of role_id, period_id on public.role_assignments
  for each row execute function public.check_role_assignment_scope();

create trigger accounts_updated_at before update on public.accounts
  for each row execute function public.set_updated_at();
create trigger roles_updated_at before update on public.roles
  for each row execute function public.set_updated_at();
