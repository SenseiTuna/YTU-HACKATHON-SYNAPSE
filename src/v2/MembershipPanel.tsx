import { useEffect, useState } from 'react';
import type { AccountSession } from './accountLibrary';
import { formatLocale } from './locale';

type Membership = { status: 'active' | 'ended'; starts_at: string; ends_at: string | null };
const formatDate = new Intl.DateTimeFormat(formatLocale, { dateStyle: 'medium' });

export function MembershipPanel({ account }: { account: AccountSession }) {
  const { id, client } = account;
  const [membership, setMembership] = useState<Membership | null>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    void client.from('account_memberships').select('status,starts_at,ends_at').eq('user_id', id)
      .abortSignal(request.signal).maybeSingle().then(({ data, error }) => {
        if (request.signal.aborted) return;
        if (error) { setError(true); return; }
        setMembership(data as Membership | null);
      });
    return () => request.abort();
  }, [id, client, attempt]);

  const now = Date.now();
  const active = membership?.status === 'active' && new Date(membership.starts_at).getTime() <= now &&
    (!membership.ends_at || new Date(membership.ends_at).getTime() > now);
  return <section className="account-favorites" aria-labelledby="membership-title">
    <h3 id="membership-title">Üyelik</h3>
    {error ? <>
      <p role="alert">Üyelik bilgisi yüklenemedi.</p>
      <button className="motion-button" type="button" onClick={() => { setError(false); setAttempt(value => value + 1); }}>Tekrar dene</button>
    </> : membership === undefined ? <p role="status">Üyelik yükleniyor…</p>
      : <><p>{active ? 'Üyelik etkin' : 'Açık erişim'}</p>
        {active && membership.ends_at && <p>{'Bitiş tarihi '}{formatDate.format(new Date(membership.ends_at))}</p>}
        <p>Vitruvian şu anda ücretsiz kullanılabilir.</p></>}
  </section>;
}
