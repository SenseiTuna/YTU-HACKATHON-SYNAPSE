begin;

create table public.account_memberships (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'ended')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz check (ends_at is null or ends_at > starts_at)
);

create table public.account_entitlements (
  user_id uuid not null references auth.users (id) on delete cascade,
  feature_key text not null check (feature_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  starts_at timestamptz not null default now(),
  ends_at timestamptz check (ends_at is null or ends_at > starts_at),
  primary key (user_id, feature_key)
);

alter table public.account_memberships enable row level security;
alter table public.account_entitlements enable row level security;

revoke all on public.account_memberships, public.account_entitlements from public, anon, authenticated;
grant select on public.account_memberships, public.account_entitlements to authenticated;

create policy membership_read_own on public.account_memberships for select to authenticated
  using (user_id = (select auth.uid()));
create policy entitlement_read_own on public.account_entitlements for select to authenticated
  using (user_id = (select auth.uid()));

commit;
