import { useLayoutEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { english, languageUrl, rememberLanguage } from '../v2/locale';
import { anatomy, contours, drawFigure, fieldSize } from './figure';
import './welcome.css';

const copy = english ? {
  intro: 'Anatomy in motion.',
  introLine: 'Explore the human body through interactive models.',
  welcome: 'Welcome to Vitruvian.',
  detail: 'See how organs work and how diseases change them.',
  atlas: 'Open the atlas',
  telemetry: 'Telemetry',
  scroll: 'Scroll to assemble the figure',
  navigation: 'Main navigation',
} : {
  intro: 'Anatomi hareket kazanıyor.',
  introLine: 'İnsan vücudunu etkileşimli modellerle keşfedin.',
  welcome: 'Vitruvian’a hoş geldiniz.',
  detail: 'Organların nasıl çalıştığını ve hastalıklarla nasıl değiştiğini görün.',
  atlas: 'Atlası aç',
  telemetry: 'Telemetri',
  scroll: 'Figürü oluşturmak için kaydırın',
  navigation: 'Ana gezinme',
};

export default function Welcome() {
  const track = useRef<HTMLElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const greeting = useRef<HTMLHeadingElement>(null);
  const scrollControl = useRef<HTMLButtonElement>(null);
  const language = english ? 'tr' : 'en';

  useLayoutEffect(() => {
    const section = track.current!;
    const field = artwork.current!;
    const surface = canvas.current!;
    const button = scrollControl.current!;
    const draw = drawFigure(surface, field.querySelectorAll('[data-particle-path]'));
    if (!draw) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pending = 0;
    let lastProgress = -1;

    function render() {
      pending = 0;
      const bounds = section.getBoundingClientRect();
      const pinnedHeight = section.firstElementChild?.getBoundingClientRect().height ?? window.innerHeight;
      const travel = Math.max(1, bounds.height - pinnedHeight);
      const progress = preference.matches ? 1 : Math.min(1, Math.max(0, -bounds.top / travel));
      const pixels = Math.round(field.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
      if (surface.width === pixels && progress === lastProgress) return;
      if (surface.width !== pixels) surface.width = surface.height = pixels;
      lastProgress = progress;
      button.disabled = progress >= .999;
      section.style.setProperty('--welcome-progress', String(progress));
      draw!(Math.min(1, progress / .88));
    }

    function schedule() {
      if (!pending) pending = window.requestAnimationFrame(render);
    }

    section.dataset.motion = 'ready';
    render();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    preference.addEventListener('change', schedule);
    return () => {
      delete section.dataset.motion;
      section.style.removeProperty('--welcome-progress');
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      preference.removeEventListener('change', schedule);
      window.cancelAnimationFrame(pending);
    };
  }, []);

  function revealGreeting() {
    greeting.current?.focus({ preventScroll: true });
    if (track.current) {
      window.scrollTo({ top: track.current.offsetHeight - window.innerHeight, behavior: 'instant' });
    }
  }

  return <main className="welcome-track" ref={track}>
    <div className="welcome-screen">
      <header className="welcome-header">
        <div className="welcome-brand">
          <img src={import.meta.env.BASE_URL + 'vitruvian-emblem.png'} alt="" width="42" height="42" />
          <span>Vitruvian</span>
        </div>
        <nav aria-label={copy.navigation}>
          <a href="#telemetri">{copy.telemetry}</a>
          <a href={languageUrl(language)} hrefLang={language} lang={language}
            onClick={() => rememberLanguage(language)}>{english ? 'Türkçe' : 'English'}</a>
        </nav>
      </header>

      <section className="welcome-grid" aria-labelledby="welcome-heading">
        <div className="welcome-copy">
          <div className="welcome-copy-grid">
            <div className="welcome-intro">
              <p className="welcome-display">{copy.intro}</p>
              <p>{copy.introLine}</p>
            </div>
            <div className="welcome-greeting">
              <h1 className="welcome-display" id="welcome-heading" ref={greeting} tabIndex={-1}>{copy.welcome}</h1>
              <p>{copy.detail}</p>
            </div>
          </div>
          <a className="welcome-enter" href="#atlas">{copy.atlas}<ArrowUpRight size={19} aria-hidden="true" /></a>
        </div>

        <div className="welcome-art" aria-hidden="true" ref={artwork}>
          <svg viewBox="0 0 640 640" className="welcome-emblem-diagram" focusable="false">
            <g className="welcome-guides">
              <circle cx="320" cy="314" r="305" />
              <circle cx="320" cy="314" r="244" />
              <circle cx="320" cy="314" r="153" />
              <path d="M320 8V620 M14 314H626 M110 104L530 524 M110 524L530 104" />
              <path d="M44 89H89V44 M596 89H551V44 M44 539H89V584 M596 539H551V584" />
            </g>
            <g className="welcome-outline">
              {contours.map(path => <path data-particle-path d={path} key={path} />)}
            </g>
            <g className="welcome-anatomy">
              {anatomy.map(path => <path data-particle-path d={path} key={path} />)}
            </g>
          </svg>
          <canvas ref={canvas} width={fieldSize} height={fieldSize} />
        </div>
      </section>

      <div className="welcome-footer">
        <button type="button" ref={scrollControl} onClick={revealGreeting}>
          <ArrowDown size={17} aria-hidden="true" />{copy.scroll}
        </button>
      </div>
    </div>
  </main>;
}
