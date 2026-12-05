import { useEffect, useRef, useState } from 'react';
import { formatLocale } from './locale';
import { deleteChatSession, listChatSessions, listHistory, renameChatSession, type AccountSession, type ChatSession, type SavedTurn } from './accountLibrary';

const date = new Intl.DateTimeFormat(formatLocale, { dateStyle: 'medium', timeStyle: 'short' });

export function ConversationSessions({ account, onOpen, onDelete, onRename, showLegacy }: {
  account: AccountSession;
  onOpen: (session: ChatSession, items: SavedTurn[], more: boolean) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  showLegacy: () => void;
}) {
  const [items, setItems] = useState<ChatSession[]>();
  const [more, setMore] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<{ id: string; title: string }>();
  const request = useRef<AbortController | null>(null);

  async function run(action: (signal: AbortSignal) => Promise<void>, errorText: string) {
    if (request.current) return;
    const work = new AbortController();
    request.current = work;
    setPending(true);
    setError('');
    try { await action(work.signal); }
    catch { if (!work.signal.aborted) setError(errorText); }
    finally {
      if (request.current === work) request.current = null;
      if (!work.signal.aborted) setPending(false);
    }
  }

  function load(before?: ChatSession) {
    return run(async signal => {
      const result = await listChatSessions(account, before, signal);
      if (signal.aborted) return;
      setItems(previous => before ? [...(previous ?? []), ...result.items] : result.items);
      setMore(result.more);
    }, 'Kayıtlı sohbetler yüklenemedi.');
  }

  useEffect(() => {
    void load();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [account]);

  function resume(session: ChatSession) {
    return run(async signal => {
      const result = await listHistory(account, undefined, signal, session.id);
      if (!signal.aborted) onOpen(session, result.items, result.more);
    }, 'Sohbet açılamadı.');
  }

  function rename(id: string, title: string) {
    return run(async signal => {
      await renameChatSession(account, id, title);
      if (signal.aborted) return;
      setItems(previous => previous?.map(item => item.id === id ? { ...item, title } : item));
      onRename(id, title);
      setEditing(undefined);
    }, 'Sohbet adı değiştirilemedi.');
  }

  function remove(id: string) {
    if (!window.confirm('Bu sohbet tüm mesajlarıyla silinsin mi?')) return;
    return run(async signal => {
      await deleteChatSession(account, id);
      if (signal.aborted) return;
      setItems(previous => previous?.filter(item => item.id !== id));
      onDelete(id);
    }, 'Sohbet silinemedi.');
  }

  return <section className="assistant-history" aria-label="Kayıtlı sohbetler" aria-busy={pending}>
    <button type="button" className="motion-button" onClick={showLegacy}>Eski sohbet kayıtları</button>
    {error && <p role="alert">{error}</p>}
    {!items && (pending ? <p role="status">Sohbetler yükleniyor…</p>
      : <button type="button" className="motion-button" onClick={() => void load()}>Tekrar yükle</button>)}
    {items?.length === 0 && !more && <p>Kayıtlı sohbet yok. Kaydetmeyi açtığında yeni yanıtlar burada görünür.</p>}
    <div className="assistant-history-list">
      {items?.map(session => <article key={session.id} className="assistant-turn">
        <strong>{session.title}</strong>
        <time dateTime={session.updated_at}>{date.format(new Date(session.updated_at))}</time>
        {editing?.id === session.id ? <form className="assistant-form" onSubmit={event => {
          event.preventDefault();
          if (editing.title.trim()) void rename(session.id, editing.title.trim());
        }}>
          <label>Sohbet adı<input required value={editing.title} maxLength={80} disabled={pending}
            onChange={event => setEditing({ id: session.id, title: event.currentTarget.value })} /></label>
          <div className="assistant-history-meta">
            <button type="submit" className="motion-button" disabled={pending || !editing.title.trim()}>Sohbet adını kaydet</button>
            <button type="button" className="motion-button" disabled={pending} onClick={() => setEditing(undefined)}>Vazgeç</button>
          </div>
        </form> : <div className="assistant-history-meta">
          <button type="button" className="motion-button" disabled={pending} onClick={() => void resume(session)}>Sohbete devam et</button>
          <button type="button" className="motion-button" disabled={pending}
            onClick={() => setEditing({ id: session.id, title: session.title })}>Yeniden adlandır</button>
          <button type="button" className="motion-button" disabled={pending} onClick={() => void remove(session.id)}>Sohbeti sil</button>
        </div>}
      </article>)}
    </div>
    {more && <button type="button" className="motion-button" disabled={pending}
      onClick={() => void load(items?.at(-1))}>Daha eski sohbetler</button>}
  </section>;
}
