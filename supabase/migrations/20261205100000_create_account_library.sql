begin;

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('organ', 'case')),
  target_id text not null check (target_id ~ '^[a-z0-9-]{1,64}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, target_id)
);

create table public.chat_turns (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 1200),
  answer jsonb not null check (
    jsonb_typeof(answer) = 'object'
    and jsonb_typeof(answer -> 'text') is not distinct from 'string'
    and octet_length(answer::text) <= 65536
  ),
  created_at timestamptz not null default now()
);

create index chat_turns_user_timeline_idx on public.chat_turns (user_id, created_at desc, id desc);

alter table public.favorites enable row level security;
alter table public.chat_turns enable row level security;

revoke all on public.favorites, public.chat_turns from public, anon, authenticated;
grant select, delete on public.favorites, public.chat_turns to authenticated;
grant insert (user_id, kind, target_id) on public.favorites to authenticated;
grant insert (id, user_id, question, answer) on public.chat_turns to authenticated;

create policy favorites_read_own on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy favorites_add_own on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy favorites_remove_own on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy chat_turns_read_own on public.chat_turns for select to authenticated
  using (user_id = (select auth.uid()));
create policy chat_turns_add_own on public.chat_turns for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy chat_turns_remove_own on public.chat_turns for delete to authenticated
  using (user_id = (select auth.uid()));

commit;
