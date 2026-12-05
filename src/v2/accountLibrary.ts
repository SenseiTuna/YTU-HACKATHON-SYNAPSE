import type { SupabaseClient } from '@supabase/supabase-js';
import type { AssistantAnswer } from './assistantClient';
import { groupAssistantSources } from './assistantSources';

import type { ExplanationLevel } from './explanationLevel';

export type AccountSession = { id: string; client: SupabaseClient; explanationLevel?: ExplanationLevel };
export type Favorite = { kind: 'organ' | 'case'; target_id: string };
export type SavedTurn = { id: string; question: string; answer: AssistantAnswer; created_at: string };
export type NewTurn = Omit<SavedTurn, 'created_at'>;
export type ChatSession = { id: string; title: string; updated_at: string };
export type SessionTurn = { sessionId: string; newTitle: string | null; turn: NewTurn };

export function favoriteKey(favorite: Favorite) {
  return favorite.kind + '/' + favorite.target_id;
}

export async function listFavorites(account: AccountSession, signal: AbortSignal) {
  const { data, error } = await account.client.from('favorites').select('kind,target_id').eq('user_id', account.id)
    .order('created_at', { ascending: false }).abortSignal(signal);
  if (error) throw error;
  return (data ?? []) as Favorite[];
}

export async function changeFavorite(account: AccountSession, favorite: Favorite, remove: boolean) {
  const table = account.client.from('favorites');
  const { error } = remove
    ? await table.delete().eq('user_id', account.id).eq('kind', favorite.kind).eq('target_id', favorite.target_id)
    : await table.upsert({ user_id: account.id, ...favorite }, { onConflict: 'user_id,kind,target_id', ignoreDuplicates: true });
  if (error) throw error;
}

function readStoredAnswer(value: unknown): AssistantAnswer | undefined {
  if (!value || typeof value !== 'object' || !('text' in value) || typeof value.text !== 'string') return;
  const stored = value as Partial<AssistantAnswer>;
  const groups = groupAssistantSources(stored.text ?? '', stored.sources, stored.furtherReading);
  return {
    text: value.text,
    sources: groups.positions.map(({ title, url, end }) => ({ title, url, end })),
    furtherReading: groups.furtherReading,
    scene: typeof stored.scene === 'string' ? stored.scene : undefined,
    model: typeof stored.model === 'string' ? stored.model : undefined,
  };
}

export async function listHistory(account: AccountSession, before: SavedTurn | undefined, signal: AbortSignal, sessionId?: string) {
  const query = account.client.from('chat_turns').select('id,question,answer,created_at')
    .eq('user_id', account.id).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(21);
  if (sessionId) query.eq('session_id', sessionId);
  else query.is('session_id', null);
  if (before) query.or(`created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`);
  const { data, error } = await query.abortSignal(signal);
  if (error) throw error;
  const rows = (data ?? []).flatMap(row => {
    const answer = readStoredAnswer(row.answer);
    return answer ? [{ id: row.id, question: row.question, answer, created_at: row.created_at }] : [];
  });
  return { items: rows.slice(0, 20), more: rows.length > 20 };
}

export async function listChatSessions(account: AccountSession, before: ChatSession | undefined, signal: AbortSignal) {
  const query = account.client.from('chat_sessions').select('id,title,updated_at').eq('user_id', account.id)
    .order('updated_at', { ascending: false }).order('id', { ascending: false }).limit(21);
  if (before) query.or(`updated_at.lt.${before.updated_at},and(updated_at.eq.${before.updated_at},id.lt.${before.id})`);
  const { data, error } = await query.abortSignal(signal);
  if (error) throw error;
  const rows = (data ?? []) as ChatSession[];
  return { items: rows.slice(0, 20), more: rows.length > 20 };
}

export async function saveHistoryTurn(account: AccountSession, { sessionId, newTitle, turn }: SessionTurn) {
  const { error } = await account.client.rpc('save_chat_session_turn', {
    p_session_id: sessionId, p_title: newTitle, p_turn_id: turn.id,
    p_question: turn.question, p_answer: turn.answer,
  });
  if (error) throw error;
}

export async function renameChatSession(account: AccountSession, id: string, title: string) {
  const { error } = await account.client.from('chat_sessions').update({ title })
    .eq('user_id', account.id).eq('id', id).select('id').single();
  if (error) throw error;
}

export async function deleteChatSession(account: AccountSession, id: string) {
  const { error } = await account.client.from('chat_sessions').delete()
    .eq('user_id', account.id).eq('id', id);
  if (error) throw error;
}

export async function clearHistory(account: AccountSession, turnId?: string) {
  const query = account.client.from('chat_turns').delete().eq('user_id', account.id).is('session_id', null);
  const { error } = await (turnId ? query.eq('id', turnId) : query);
  if (error) throw error;
}
