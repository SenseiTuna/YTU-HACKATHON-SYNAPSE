import { createClient, type User } from '@supabase/supabase-js';
import { UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { FavoriteList, type FavoritesState } from './Favorites';
import type { AccountSession } from './accountLibrary';
import { appLanguage, languageUrl, rememberLanguage, siteHome } from './locale';
import { MembershipPanel } from './MembershipPanel';
import { ExplanationLevelSelect } from './ExplanationLevelSelect';
import { readExplanationLevel, type ExplanationLevel } from './explanationLevel';
import './account.css';

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { flowType: 'pkce', skipAutoInitialize: true },
});
const returnUrl = siteHome().href;
const callback = new URLSearchParams(window.location.search);
const hasCallback = callback.has('code') || callback.has('error');
type Mode = 'login' | 'register' | 'forgot' | 'recover';
type Theme = 'system' | 'light' | 'dark';
type Profile = { display_name: string; username: string | null; theme: Theme; language: 'tr' | 'en'; explanation_level: ExplanationLevel };
const defaultProfile: Profile = { display_name: '', username: null, theme: 'system', language: appLanguage, explanation_level: 'standard' };
const profileColumns = 'display_name,username,theme,language,explanation_level';
const titles = {
  login: 'Giriş yap', register: 'Kayıt ol', forgot: 'Şifremi unuttum', recover: 'Yeni şifre belirle',
};

const authErrors: Partial<Record<string, string>> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  email_not_confirmed: 'Giriş yapmak için önce e-posta adresini doğrula.',
  weak_password: 'Daha güçlü bir şifre belirle.',
  over_email_send_rate_limit: 'Yeni bir e-posta istemeden önce biraz bekle.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.',
  email_address_not_authorized: 'Bu proje şu anda yalnızca ekip adreslerine doğrulama e-postası gönderebiliyor.',
};

const isLightTheme = (theme: Theme) => theme === 'system'
  ? !matchMedia('(prefers-color-scheme: dark)').matches : theme === 'light';

function ProfileForm({ user, setLightTheme, onLevelSaved }: {
  user: User; setLightTheme: (light: boolean) => void; onLevelSaved: (level: ExplanationLevel) => void;
}) {
  const [profile, setProfile] = useState<Profile>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [languageChanged, setLanguageChanged] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void supabase.from('profiles').select(profileColumns).eq('user_id', user.id)
      .abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) { setError('Profil yüklenemedi.'); return; }
        const saved = data ? { ...data, explanation_level: readExplanationLevel(data.explanation_level) } as Profile : defaultProfile;
        setProfile(saved);
        setHasProfile(Boolean(data));
        if (data) setLightTheme(isLightTheme(saved.theme));
      });
    return () => controller.abort();
  }, [user.id, setLightTheme, attempt]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const next = { ...profile, display_name: profile.display_name.trim(), username: profile.username?.trim() || null };
      const profiles = supabase.from('profiles');
      const { error } = hasProfile
        ? await profiles.update(next).eq('user_id', user.id)
        : await profiles.insert({ user_id: user.id, ...next });
      if (error) {
        setError(error.code === '23505'
          ? 'Bu kullanıcı adı kullanılıyor veya profil başka bir sekmede oluşturuldu.'
          : 'Profil kaydedilemedi.');
        return;
      }
      setHasProfile(true);
      setProfile(next);
      onLevelSaved(next.explanation_level);
      setLightTheme(isLightTheme(next.theme));
      setNotice('Profil kaydedildi.');
      if (languageChanged && next.language !== appLanguage) {
        rememberLanguage(next.language);
        window.location.assign(languageUrl(next.language));
      }
    } catch { setError('Bağlantı kurulamadı. Tekrar dene.'); }
    finally { setBusy(false); }
  }

  return <>
    <p className="account-email">{user.email}</p>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!profile ? error
      ? <button className="hud-button" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Tekrar dene</button>
      : <p role="status">Profil yükleniyor…</p>
      : <form onSubmit={save} className="account-form">
        <fieldset disabled={busy}>
          <label>Ad ve soyad<input autoComplete="name" maxLength={100} value={profile.display_name}
            onChange={event => setProfile({ ...profile, display_name: event.target.value })} /></label>
          <label>Kullanıcı adı<input autoComplete="username" pattern="[a-z0-9_]{3,24}" maxLength={24}
            aria-describedby="account-username-help" value={profile.username ?? ''}
            onChange={event => setProfile({ ...profile, username: event.target.value.toLowerCase() })} />
            <small id="account-username-help">3–24 küçük harf, rakam veya alt çizgi.</small></label>
          <label>Tema<select value={profile.theme}
            onChange={event => setProfile({ ...profile, theme: event.target.value as Theme })}>
            <option value="system">Cihaz teması</option><option value="dark">Koyu</option><option value="light">Açık</option>
          </select></label>
          <label>Dil<select value={profile.language}
            onChange={event => {
              setLanguageChanged(true);
              setProfile({ ...profile, language: event.target.value as Profile['language'] });
            }}>
            <option value="tr" lang="tr">Türkçe</option><option value="en" lang="en">English</option>
          </select></label>
          <ExplanationLevelSelect value={profile.explanation_level} onChange={explanation_level => setProfile({ ...profile, explanation_level })} />
          <button className="hud-button primary">{busy ? 'Kaydediliyor…' : 'Profili kaydet'}</button>
        </fieldset>
      </form>}
  </>;
}

export default function AccountPanel({ setLightTheme, setAccount, favorites }: {
  setLightTheme: (light: boolean) => void;
  setAccount: Dispatch<SetStateAction<AccountSession | undefined>>;
  favorites: FavoritesState;
}) {
  const [open, setOpen] = useState(hasCallback);
  const [user, setUser] = useState<User | null>();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      const id = session?.user.id;
      setAccount(previous => id && previous?.id !== id ? { id, client: supabase } : id ? previous : undefined);
      if (event === 'PASSWORD_RECOVERY') {
        setOpen(true);
        setMode('recover');
        setError('');
      }
      if (event === 'INITIAL_SESSION' && hasCallback && !session) {
        setError('Bağlantı kullanılamadı. E-postayı istediğin tarayıcıda aç veya yeni bağlantı iste.');
      }
    });
    void supabase.auth.initialize();
    return () => subscription.unsubscribe();
  }, [setAccount]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void supabase.from('profiles').select('explanation_level').eq('user_id', userId)
      .abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (controller.signal.aborted || error) return;
        setAccount(previous => previous?.id === userId && previous.explanationLevel === undefined
          ? { ...previous, explanationLevel: readExplanationLevel(data?.explanation_level) }
          : previous);
      });
    return () => controller.abort();
  }, [userId, setAccount]);

  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, [open]);

  function changeMode(next: Mode) {
    setMode(next);
    setPassword('');
    setError('');
    setNotice('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const address = email.trim();
      const result = mode === 'register'
        ? await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: returnUrl } })
        : mode === 'forgot'
          ? await supabase.auth.resetPasswordForEmail(address, { redirectTo: returnUrl })
          : mode === 'recover'
            ? await supabase.auth.updateUser({ password })
            : await supabase.auth.signInWithPassword({ email: address, password });
      if (result.error) {
        setError(authErrors[result.error.code ?? ''] ?? 'İşlem tamamlanamadı. Biraz sonra tekrar dene.');
        return;
      }
      setPassword('');
      if (mode === 'register') {
        setMode('login');
        setNotice('Doğrulama bağlantısı için e-posta kutunu kontrol et.');
      } else if (mode === 'forgot') {
        setNotice('Bu e-posta ile kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderilir.');
      } else if (mode === 'recover') {
        setMode('login');
        setNotice('Şifren güncellendi.');
      }
    } catch {
      setError('Bağlantı kurulamadı. Tekrar dene.');
    } finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true);
    setError('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) { setError('Oturum kapatılamadı. Tekrar dene.'); return; }
      changeMode('login');
      setEmail('');
    } catch { setError('Bağlantı kurulamadı. Tekrar dene.'); }
    finally { setBusy(false); }
  }

  const showProfile = user && mode !== 'recover';
  return <>
    <button className="icon-button" aria-label={user ? 'Profilim' : 'Hesap'} title={user ? 'Profilim' : 'Hesap'}
      onClick={() => setOpen(true)}><UserRound size={17} /></button>
    {open && <dialog ref={dialog} className="hud-dialog account-dialog" aria-labelledby="account-title"
      onCancel={event => { event.preventDefault(); setOpen(false); }}>
      <div className="panel-strip">
        <strong id="account-title">{showProfile ? 'Profilim' : titles[mode]}</strong>
        <button type="button" className="icon-button" aria-label="Hesabı kapat" onClick={() => setOpen(false)}><X size={17} /></button>
      </div>
      <div className="account-body">
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {user === undefined ? <p role="status">Oturum kontrol ediliyor…</p> : showProfile ? <>
          <ProfileForm key={user.id} user={user} setLightTheme={setLightTheme} onLevelSaved={explanationLevel =>
            setAccount(previous => previous?.id === user.id ? { ...previous, explanationLevel } : previous)} />
          <MembershipPanel key={'membership/' + user.id} account={{ id: user.id, client: supabase }} />
          <FavoriteList favorites={favorites} close={() => setOpen(false)} />
          <button type="button" className="hud-button" disabled={busy} onClick={() => void signOut()}>Çıkış yap</button>
        </> : <form onSubmit={submit} className="account-form">
          <fieldset disabled={busy}>
            {mode !== 'recover' && <label>E-posta<input type="email" autoComplete="email" value={email} required
              onChange={event => setEmail(event.target.value)} /></label>}
            {mode !== 'forgot' && <label>{mode === 'recover' ? 'Yeni şifre' : 'Şifre'}<input type="password" required
              minLength={mode === 'login' ? undefined : 8} maxLength={72}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password}
              onChange={event => setPassword(event.target.value)} /></label>}
            <button className="hud-button primary">{busy ? 'İşleniyor…' : mode === 'forgot' ? 'Sıfırlama bağlantısı gönder' : titles[mode]}</button>
            {mode === 'login' ? <div className="account-actions">
              <button type="button" className="hud-button" onClick={() => changeMode('register')}>Kayıt ol</button>
              <button type="button" className="hud-button" onClick={() => changeMode('forgot')}>Şifremi unuttum</button>
            </div> : mode !== 'recover' && <button type="button" className="hud-button" onClick={() => changeMode('login')}>Girişe dön</button>}
          </fieldset>
        </form>}
      </div>
    </dialog>}
  </>;
}
