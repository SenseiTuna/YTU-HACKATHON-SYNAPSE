import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { changeFavorite, favoriteKey, listFavorites, type AccountSession, type Favorite } from './accountLibrary';
import { organs } from './organCatalog';
import { caseGuides } from './caseGuides';
import { organRoute } from './OrganExplorer';
import { findCaseScene } from './scenePresets';

export function useFavorites(account: AccountSession | undefined) {
  const [loaded, setLoaded] = useState<{ account: AccountSession; items: Favorite[] }>();
  const [failure, setFailure] = useState<{ account: AccountSession; text: string }>();
  const [busy, setBusy] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const items = loaded?.account === account ? loaded?.items : undefined;
  const error = failure?.account === account ? failure?.text : undefined;

  useEffect(() => {
    if (!account) {
      setLoaded(undefined);
      setFailure(undefined);
      return;
    }
    const controller = new AbortController();
    void listFavorites(account, controller.signal).then(items => {
      if (!controller.signal.aborted) setLoaded({ account, items });
    }).catch(() => {
      if (!controller.signal.aborted) setFailure({ account, text: 'Favoriler yüklenemedi.' });
    });
    return () => controller.abort();
  }, [account, attempt]);

  async function toggle(favorite: Favorite) {
    if (!account || !items || busy) return;
    const key = favoriteKey(favorite);
    const remove = items.some(item => favoriteKey(item) === key);
    setBusy(key);
    setFailure(undefined);
    try {
      await changeFavorite(account, favorite, remove);
      setLoaded(previous => previous?.account !== account ? previous : { account, items: remove
        ? previous.items.filter(item => favoriteKey(item) !== key) : [favorite, ...previous.items] });
    } catch {
      setFailure({ account, text: 'Favori güncellenemedi. Tekrar dene.' });
    } finally { setBusy(undefined); }
  }

  return { items, error, busy, toggle, retry: () => { setFailure(undefined); setAttempt(value => value + 1); } };
}

export type FavoritesState = ReturnType<typeof useFavorites>;

function destination(favorite: Favorite) {
  if (favorite.kind === 'organ') {
    const organ = organs.find(organ => organ.id === favorite.target_id);
    return organ && { name: organ.name, href: organRoute(organ.id) };
  }
  const scene = findCaseScene(favorite.target_id);
  return scene && { name: caseGuides[favorite.target_id]?.title ?? scene.title, href: scene.href };
}

export function FavoriteButton({ item, title, favorites }: {
  item: Favorite; title: string; favorites: FavoritesState;
}) {
  const saved = Boolean(favorites.items?.some(favorite => favoriteKey(favorite) === favoriteKey(item)));
  const label = item.kind === 'organ' ? (saved ? 'Organ favoride' : 'Organı favoriye ekle')
    : (saved ? 'Model favoride' : 'Modeli favoriye ekle');
  return <button type="button" className="motion-button" aria-pressed={saved} aria-label={title + ' favorisi'}
    disabled={!favorites.items || Boolean(favorites.busy)} onClick={() => void favorites.toggle(item)}>
    <Star size={15} fill={saved ? 'currentColor' : 'none'} /> {label}
  </button>;
}

export function FavoriteList({ favorites, close }: { favorites: FavoritesState; close: () => void }) {
  return <section className="account-favorites" aria-labelledby="favorite-title">
    <h3 id="favorite-title">Favoriler</h3>
    {favorites.error && <p role="alert">{favorites.error}</p>}
    {!favorites.items ? favorites.error
      ? <button className="hud-button" onClick={favorites.retry}>Favorileri tekrar yükle</button>
      : <p role="status">Favoriler yükleniyor…</p>
      : favorites.items.length === 0 ? <p>Atlas ve hologramdaki organları ve modelleri yıldızla kaydedebilirsin.</p>
        : <ul>{favorites.items.map(item => {
          const target = destination(item);
          return <li key={favoriteKey(item)}>
            {target ? <a href={target.href} onClick={close}>{target.name}</a> : <span>Bu öğe artık atlasta bulunmuyor.</span>}
            <button type="button" className="icon-button" disabled={Boolean(favorites.busy)}
              aria-label={(target ? target.name + ' öğesini' : 'Öğeyi') + ' favorilerden çıkar'}
              onClick={() => void favorites.toggle(item)}><X size={15} /></button>
          </li>;
        })}</ul>}
  </section>;
}
