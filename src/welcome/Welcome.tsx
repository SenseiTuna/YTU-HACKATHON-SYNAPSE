import { useLayoutEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { english, languageUrl, rememberLanguage } from '../v2/locale';
import { anatomy, contours, drawFigure, fieldSize } from './figure';
import './welcome.css';

const copy = english ? {
  intro: 'Anatomy and pathology atlas',
  introLine: 'Explore organs and disease mechanisms in 3D.',
  welcome: 'Welcome to Vitruvian.',
  detail: 'See how organs work and how diseases change them.',
  atlas: 'Open the atlas',
  telemetry: 'Telemetry',
  scroll: 'Scroll to assemble the figure',
  navigation: 'Main navigation',
} : {
  intro: 'Anatomi ve patoloji atlası',
  introLine: 'Organları ve hastalık mekanizmalarını üç boyutlu inceleyin.',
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
  const diagram = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const greeting = useRef<HTMLHeadingElement>(null);
  const scrollControl = useRef<HTMLButtonElement>(null);
  const language = english ? 'tr' : 'en';

  useLayoutEffect(() => {
    const section = track.current!;
    const field = artwork.current!;
    const figure = diagram.current!;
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
      const fieldBounds = field.getBoundingClientRect();
      const figureBounds = figure.getBoundingClientRect();
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(fieldBounds.width * density);
      const height = Math.round(fieldBounds.height * density);
      if (!width || !height) return;
      if (surface.width === width && surface.height === height && progress === lastProgress) return;
      if (surface.width !== width) surface.width = width;
      if (surface.height !== height) surface.height = height;
      lastProgress = progress;
      button.disabled = progress >= .999;
      section.style.setProperty('--welcome-progress', String(progress));
      draw!(Math.min(1, progress / .9), {
        width: fieldBounds.width, height: fieldBounds.height,
        figureX: figureBounds.left - fieldBounds.left,
        figureY: figureBounds.top - fieldBounds.top,
        figureSize: figureBounds.width,
      });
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
    const section = track.current;
    if (section?.firstElementChild) {
      const height = section.firstElementChild.getBoundingClientRect().height;
      window.scrollTo({ top: section.offsetHeight - height, behavior: 'instant' });
    }
  }

  return <main className="welcome-track" ref={track}>
    <div className="welcome-screen">
      <div className="welcome-art" aria-hidden="true" ref={artwork}>
        <canvas ref={canvas} width={fieldSize} height={fieldSize} />
        <svg ref={diagram} viewBox="0 0 640 640" className="welcome-emblem-diagram" focusable="false">
          <g className="welcome-guides">
            <circle cx="320" cy="314" r="305" />
            <circle cx="320" cy="314" r="244" />
            <path d="M320 8V620 M14 314H626 M313 70H327 M313 558H327 M76 307V321 M564 307V321" />
          </g>
          <g className="welcome-outline">
            {contours.map(path => <path data-particle-path d={path} key={path} />)}
          </g>
          <g className="welcome-anatomy">
            {anatomy.map(path => <path data-particle-path d={path} key={path} />)}
          </g>
        </svg>
      </div>
      <header className="welcome-header">
        <div className="welcome-brand">
          <img src={import.meta.env.BASE_URL + 'vitruvian-emblem-96.webp'} alt="" width="42" height="42" />
          <span>Vitruvian</span>
        </div>
        <nav aria-label={copy.navigation}>
          <a href="#anatomi">{english ? '3D Anatomy' : '3B Anatomi'}</a>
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

      </section>

      <div className="welcome-footer">
        <button type="button" ref={scrollControl} onClick={revealGreeting}>
          <ArrowDown size={17} aria-hidden="true" />{copy.scroll}
        </button>
      </div>
    </div>
  </main>;
}
