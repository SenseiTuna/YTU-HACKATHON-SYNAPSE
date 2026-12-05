begin;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100),
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  language text not null default 'tr' check (language in ('tr', 'en')),
  theme text not null default 'system' check (theme in ('system', 'dark', 'light')),
  explanation_level text not null default 'standard'
    check (explanation_level in ('plain', 'standard', 'clinical'))
);

alter table public.profiles enable row level security;

revoke all on public.profiles from public, anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant update (display_name, username, language, theme, explanation_level)
  on public.profiles to authenticated;

create policy profiles_read_own
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));

create policy profiles_create_own
  on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy profiles_update_own
  on public.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
