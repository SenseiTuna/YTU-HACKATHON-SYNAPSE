import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import Console from './v2/Console';
import { languageUrl, useEnglishEntry } from './v2/locale';

if (useEnglishEntry()) {
  window.location.replace(languageUrl('en'));
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Console />
    </StrictMode>,
  );
}
