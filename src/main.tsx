import { lazy, StrictMode, Suspense, useLayoutEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import { english, languageUrl, useEnglishEntry } from './v2/locale';

const Console = lazy(() => import('./v2/Console'));
const Welcome = lazy(() => import('./welcome/Welcome'));
const Systems = lazy(() => import('./systems/Systems'));
const welcomeTitle = document.title;

function watchLocation(update: () => void) {
  window.addEventListener('hashchange', update);
  window.addEventListener('popstate', update);
  return () => {
    window.removeEventListener('hashchange', update);
    window.removeEventListener('popstate', update);
  };
}

function currentPage() {
  if (window.location.hash.split('?')[0] === '#anatomi') return 'systems';
  const query = new URLSearchParams(window.location.search);
  return !window.location.hash && !query.has('code') && !query.has('error') && !query.has('error_code') ? 'welcome' : 'console';
}

function Entry() {
  const page = useSyncExternalStore(watchLocation, currentPage);
  useLayoutEffect(() => {
    if (page === 'welcome') document.title = welcomeTitle;
  }, [page]);
  return <Suspense fallback={<p role="status">{english ? 'Loading Vitruvian…' : 'Vitruvian yükleniyor…'}</p>}>
    {page === 'welcome' ? <Welcome /> : page === 'systems' ? <Systems /> : <Console />}
  </Suspense>;
}

if (useEnglishEntry()) {
  window.location.replace(languageUrl('en'));
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Entry />
    </StrictMode>,
  );
}
