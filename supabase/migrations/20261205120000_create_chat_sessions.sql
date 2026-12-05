begin;

create table public.chat_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

alter table public.chat_turns add column session_id uuid,
  add constraint chat_turns_session_owner_fk foreign key (session_id, user_id)
    references public.chat_sessions (id, user_id) on delete cascade;

create index chat_sessions_owner_timeline_idx on public.chat_sessions (user_id, updated_at desc, id desc);
create index chat_turns_session_timeline_idx on public.chat_turns (session_id, user_id, created_at desc, id desc);

alter table public.chat_sessions enable row level security;
revoke all on public.chat_sessions from public, anon, authenticated;
grant select, delete on public.chat_sessions to authenticated;
grant insert (id, user_id, title) on public.chat_sessions to authenticated;
grant update (title, updated_at) on public.chat_sessions to authenticated;
grant insert (session_id) on public.chat_turns to authenticated;

create policy chat_sessions_read_own on public.chat_sessions for select to authenticated
  using (user_id = (select auth.uid()));
create policy chat_sessions_add_own on public.chat_sessions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy chat_sessions_update_own on public.chat_sessions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy chat_sessions_remove_own on public.chat_sessions for delete to authenticated
  using (user_id = (select auth.uid()));

-- A session is created only when its first answer is saved. A failed turn
-- rolls back the session, and a retry uses the original turn and session IDs.
create function public.save_chat_session_turn(
  p_session_id uuid, p_title text, p_turn_id uuid, p_question text, p_answer jsonb
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null or p_session_id is null then
    raise exception 'An authenticated session is required' using errcode = '42501';
  end if;
  if p_title is not null then
    insert into public.chat_sessions (id, user_id, title)
      values (p_session_id, owner_id, p_title) on conflict (id) do nothing;
  end if;
  insert into public.chat_turns (id, user_id, session_id, question, answer)
    values (p_turn_id, owner_id, p_session_id, p_question, p_answer) on conflict (id) do nothing;
  update public.chat_sessions set updated_at = now() where id = p_session_id and user_id = owner_id;
end;
$$;

revoke all on function public.save_chat_session_turn(uuid, text, uuid, text, jsonb) from public, anon;
grant execute on function public.save_chat_session_turn(uuid, text, uuid, text, jsonb) to authenticated;

commit;
