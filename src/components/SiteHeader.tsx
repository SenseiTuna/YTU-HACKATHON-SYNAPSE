import { Activity, BookOpen, CircleHelp, Layers3 } from 'lucide-react';

export type Screen = 'pulse' | 'atlas';

export function Brand() {
  return (
    <span className="brand">
      <img width="38" height="38" src="./favicon.svg" alt="" />
      <span>Vitruvian</span>
    </span>
  );
}

export function SiteHeader({ screen, openGuide }: { screen: Screen; openGuide: () => void }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="home-link" href="#nabiz" aria-label="Vitruvian ana sayfa"><Brand /></a>
        <nav className="main-nav" aria-label="Çalışma alanları">
          <a href="#nabiz" aria-current={screen === 'pulse' ? 'page' : undefined}>
            <Activity size={18} />Benim Nabzım
          </a>
          <a href="#atlas" aria-current={screen === 'atlas' ? 'page' : undefined}>
            <Layers3 size={18} />Hastalık Atlası
          </a>
        </nav>
        <button className="guide-button" onClick={openGuide} aria-label="Görüntüleme rehberi">
          <BookOpen className="guide-book" size={18} />
          <CircleHelp className="guide-help" size={21} />
          <span>Görüntüleme rehberi</span>
        </button>
      </div>
    </header>
  );
}
