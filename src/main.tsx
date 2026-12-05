import { lazy, StrictMode, Suspense, useLayoutEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import { english, languageUrl, useEnglishEntry } from './v2/locale';

const Console = lazy(() => import('./v2/Console'));
const Welcome = lazy(() => import('./welcome/Welcome'));
const welcomeTitle = document.title;
const consoleTitle = 'Vitruvian v2.4 | Dolaşım Telemetrisi';

function watchLocation(update: () => void) {
  window.addEventListener('hashchange', update);
  window.addEventListener('popstate', update);
  return () => {
    window.removeEventListener('hashchange', update);
    window.removeEventListener('popstate', update);
  };
}

function isWelcome() {
  const query = new URLSearchParams(window.location.search);
  return !window.location.hash && !query.has('code') && !query.has('error') && !query.has('error_code');
}

function Entry() {
  const welcome = useSyncExternalStore(watchLocation, isWelcome);
  useLayoutEffect(() => {
    document.title = welcome ? welcomeTitle : consoleTitle;
  }, [welcome]);
  return <Suspense fallback={<p role="status">{english ? 'Loading Vitruvian…' : 'Vitruvian yükleniyor…'}</p>}>
    {welcome ? <Welcome /> : <Console />}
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
