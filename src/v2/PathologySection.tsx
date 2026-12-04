import { useId, useLayoutEffect, useRef } from 'react';
import { caseContraction, phaseAt, phaseProgress, type CardiacCycleClock } from '../atlas/cardiacCycle.ts';
import { cases, type Phase } from '../atlas/data';
import { SectionDiagram } from '../atlas/SectionDiagram';
import type { SubscribeCardiacCycle } from '../atlas/useCardiacCycle';
import { regions, type Pathology } from './pathologies';

const shapes = {
  narrow: 'M12 53 H76 Q119 55 145 72 Q165 83 193 56 H288 V115 H195 Q165 91 146 105 Q117 114 76 115 H12 Z',
  block: 'M12 53 H288 V115 H12 Z',
  bulge: 'M12 60 H86 C122 60 115 28 151 25 C195 24 192 60 222 60 H288 V109 H222 C192 109 195 141 151 141 C115 137 122 109 86 109 H12 Z',
  pressure: 'M12 63 Q87 58 150 60 Q213 62 288 63 V107 Q212 108 150 110 Q88 108 12 107 Z',
  reflux: 'M12 55 C73 47 93 63 147 55 S224 48 288 55 V113 C224 122 191 107 147 113 S73 122 12 113 Z',
  clot: 'M12 53 Q90 48 150 54 Q213 62 288 53 V115 Q213 109 153 115 Q78 123 12 115 Z',
};

function CrossSection({ pathology, phase, clock, subscribe }: {
  pathology: Pathology; phase: Phase; clock: CardiacCycleClock; subscribe: SubscribeCardiacCycle;
}) {
  const id = useId();
  const image = useRef<SVGSVGElement>(null);
  const heart = useRef<SVGGElement>(null);
  const mechanism = pathology.mechanism;
  const heartCase = mechanism === 'pump' || mechanism === 'rhythm' || mechanism === 'shunt';
  const reverse = mechanism === 'reflux';
  const obstructed = mechanism === 'block';
  const forwardLine = heartCase ? (phase === 'pumping' ? 'M187 101 Q219 53 251 42' : 'M188 51 Q202 77 181 108')
    : obstructed ? 'M20 77 H128' : mechanism === 'clot' ? 'M20 79 Q112 72 150 62 Q177 61 198 78 H276'
      : mechanism === 'narrow' ? 'M20 78 Q105 76 153 82 Q188 81 215 77 H276' : 'M20 77 Q124 80 155 87 Q203 74 276 77';
  const secondaryLine = heartCase ? 'M193 102 Q151 91 106 100' : 'M277 99 Q209 102 165 96 Q111 102 41 102';

  useLayoutEffect(() => {
    const svg = image.current;
    if (!svg) return;
    const dots = [...svg.querySelectorAll<SVGCircleElement>('circle[data-path]')].map((dot, index) => {
      const path = svg.querySelector<SVGPathElement>('[data-route="' + dot.dataset.path + '"]')!;
      return { dot, offset: index % 3 * .19, path, length: path.getTotalLength() };
    });
    const update = (position: number) => {
      const phase = phaseAt(position);
      const local = phaseProgress(position, phase);
      const contraction = caseContraction(position);
      const factor = mechanism === 'pump' ? .12 : .24;
      if (heart.current) heart.current.setAttribute('transform', 'translate(150 85) scale(' + (1 - contraction * factor) + ' ' + (1 - contraction * factor * .72) + ') translate(-150 -85)');
      for (const { dot, offset, path, length } of dots) {
        const speed = mechanism === 'pressure' ? 1.2 : mechanism === 'clot' || mechanism === 'pump' ? .55 : 1;
        const point = path.getPointAtLength(((local * speed + offset) % 1) * length);
        dot.setAttribute('cx', String(point.x));
        dot.setAttribute('cy', String(point.y));
      }
    };
    update(clock.position);
    return subscribe(update);
  }, [clock, mechanism, subscribe]);

  return <svg ref={image} className="mechanism-svg" viewBox="0 0 300 165" role="img" aria-label={pathology.name + ' şematik kesiti'}>
    <defs>
      <marker id={id + 'f'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" className="cut-blue" /></marker>
      <marker id={id + 'b'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" className="cut-warm" /></marker>
    </defs>
    {heartCase ? <g ref={heart}>
      <path className="cut-wall" d="M144 52 C120 17 82 28 72 54 C53 109 110 143 157 150 C190 126 228 96 232 61 C236 34 197 26 183 34 Q158 37 144 52Z" />
      <path className="cut-septum" d={mechanism === 'shunt' ? 'M144 53 Q148 74 150 86 M154 112 Q159 131 157 150' : 'M144 53 Q148 100 157 150'} />
      <path className="cut-wall" d="M195 36 Q217 35 229 24 H258 V41 Q234 39 224 55" />
      {mechanism === 'rhythm' && <path className="cut-hot-line" d="M31 50 H52 L60 37 L69 67 L77 44 H96 L103 36 L109 51 H124" />}
    </g> : <>
      <path className="cut-wall" d={shapes[mechanism as keyof typeof shapes]} />
      {mechanism === 'narrow' && <path className="cut-lesion" d="M75 55 H193 Q170 84 149 77 Q112 56 75 55Z" />}
      {obstructed && <path className="cut-lesion" d="M133 53 Q147 46 162 54 L170 67 Q154 84 169 101 L162 115 H130 Q133 100 124 87 Q133 70 133 53Z" />}
      {mechanism === 'clot' && <path className="cut-lesion" d="M130 114 Q127 96 138 88 Q148 88 155 74 Q169 72 176 91 Q180 106 193 112Z" />}
      {mechanism === 'bulge' && <path className="cut-hot-line" d="M127 70 C151 41 187 60 174 77 Q168 87 161 75" />}
      {mechanism === 'pressure' && <path className="cut-hot-line" d="M46 60V40 M96 60V40 M145 60V40 M194 60V40 M244 60V40 M46 109V130 M96 109V130 M145 109V130 M194 109V130 M244 109V130" />}
      {reverse && <path className="cut-hot-line" d="M137 55 Q155 63 153 81 M136 113 Q153 107 155 95" />}
    </>}
    <path data-route="forward" className="cut-track" d={forwardLine} markerEnd={'url(#' + id + 'f)'} />
    {(reverse || (mechanism === 'shunt' && phase === 'pumping')) &&
      <path data-route="secondary" className="cut-hot-line" d={secondaryLine} markerEnd={'url(#' + id + 'b)'} />}
    {[0, 1, 2].map((index) => <circle key={index} data-path="forward" r={index === 0 ? 3 : 2.1} className="cut-blue" />)}
    {(reverse || (mechanism === 'shunt' && phase === 'pumping')) &&
      [0, 1, 2].map((index) => <circle key={index} data-path="secondary" r={2.5} className="cut-warm" />)}
  </svg>;
}

const captions = {
  narrow: 'Daralan lümen', block: 'Akış kesintisi', pump: 'Zayıflayan kasılma', rhythm: 'Değişken dolum aralığı',
  valve: 'Kapak ve odacıklar', shunt: 'Karıncıklar arası geçiş', pressure: 'Arter duvarına binen yük',
  bulge: 'Damar duvarı genişlemesi', reflux: 'Venöz geri kaçış', clot: 'Lümen içi pıhtı',
};

export function PathologySection({ pathology, phase, clock, subscribe }: {
  pathology: Pathology; phase: Phase; clock: CardiacCycleClock; subscribe: SubscribeCardiacCycle;
}) {
  const valve = cases.find(({ id }) => id === pathology.id);
  return <div className="mechanism" data-mechanism={pathology.mechanism}>
    <div className="module-caption"><span>{regions[pathology.region].name}</span><span>{captions[pathology.mechanism]}</span></div>
    {valve
      ? <SectionDiagram item={valve} focusValves={valve.focusValves} phase={phase} revealed clock={clock} subscribeCycle={subscribe} />
      : <CrossSection key={pathology.id + phase} pathology={pathology} phase={phase} clock={clock} subscribe={subscribe} />}
  </div>;
}
