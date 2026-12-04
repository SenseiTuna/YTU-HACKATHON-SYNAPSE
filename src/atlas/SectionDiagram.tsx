import { useId, useLayoutEffect, useRef } from 'react';
import { caseContraction, phaseProgress, type CardiacCycleClock } from './cardiacCycle.ts';
import { getValveStates, phaseLabels, type AtlasCase, type Flow, type Phase, type Valve } from './data';
import type { SubscribeCardiacCycle } from './useCardiacCycle';

const leftHeartInletAndAorta = `
  M 89,48 L 111,54
  C 131,39 168,39 187,52 C 204,64 206,83 196,99
  C 191,107 191,113 193,120 C 208,119 219,110 223,94
  L 228,66 C 233,42 252,27 274,25 L 294,25 L 294,45 L 276,45
  C 261,46 251,56 249,71 L 248,93
`;

const leftHeartInletClosure = `
  C 133,110 127,103 118,99 C 107,93 100,80 101,69
  L 85,63 Z
`;

const relaxedChamber = [
  [247, 119, 240, 142, 226, 167], [211, 194, 191, 214, 174, 219],
  [151, 209, 125, 189, 116, 166], [109, 149, 113, 133, 125, 120],
];

const contractedChamber = [
  [247, 119, 236, 140, 220, 160], [206, 181, 189, 201, 174, 205],
  [157, 198, 133, 183, 124, 162], [117, 145, 118, 133, 125, 120],
];

const relaxedWall = [
  [119, 133], [108, 156, 129, 203, 173, 225],
  [196, 217, 221, 192, 235, 163], [243, 146, 249, 127, 251, 108],
];

const contractedWall = [
  [122, 133], [115, 154, 136, 193, 173, 211],
  [195, 205, 217, 182, 230, 156], [239, 143, 247, 127, 251, 108],
];

function interpolatePath(relaxed: number[][], contracted: number[][], contraction: number) {
  return relaxed.map((segment, index) => {
    const coordinates = segment.map((start, axis) => (start + (contracted[index][axis] - start) * contraction).toFixed(2));
    const command = segment.length === 2 ? 'M' : 'C';
    return `${command} ${coordinates.join(' ')}`;
  }).join(' ');
}

function ventricleShape(contraction: number) {
  return {
    chamber: leftHeartInletAndAorta + interpolatePath(relaxedChamber, contractedChamber, contraction) + leftHeartInletClosure,
    wall: interpolatePath(relaxedWall, contractedWall, contraction),
  };
}

const initialVentricle = ventricleShape(0);

const valvePaths = {
  mitral: {
    neutral: 'M 126,112 L 132,112 M 188,112 L 194,112',
    open: 'M 126,112 Q 140,117 145,135 M 194,112 Q 179,116 174,135',
    closed: 'M 126,112 Q 141,105 160,112 Q 178,105 194,112',
    leak: 'M 126,112 Q 138,105 153,110 M 194,112 Q 180,105 166,110',
    narrow: '',
  },
  aortic: {
    neutral: 'M 222,96 L 225,95 M 245,92 L 248,91',
    open: 'M 222,96 Q 225,93 226,84 M 248,91 Q 245,89 247,80',
    closed: 'M 222,96 Q 230,91 234,94 Q 243,88 248,91',
    leak: '',
    narrow: 'M 222,96 Q 228,92 231,85 M 248,91 Q 243,89 239,84',
  },
};

const flowPaths: Record<Flow, string> = {
  'atrium-to-ventricle': 'M 147,70 C 154,87 158,103 159,117 C 160,134 160,151 156,170',
  'ventricle-to-aorta': 'M 181,184 C 209,161 231,130 235,99 C 240,73 242,49 279,35',
  'ventricle-to-atrium': 'M 145,164 C 142,141 149,123 159,113 C 166,103 169,92 172,77',
};

const landmarks = [
  { label: 'Sol kulakçık', x: 10, y: 90, leader: 'M 81,87 H 110 L 121,83' },
  { label: 'Mitral kapak', x: 10, y: 124, leader: 'M 86,121 H 108 L 124,113', valve: 'mitral' },
  { label: 'Sol karıncık', x: 10, y: 175, leader: 'M 83,172 H 115 L 128,166' },
  { label: 'Aort', x: 316, y: 37, leader: 'M 309,34 H 286' },
  { label: 'Aort kapağı', x: 272, y: 93, leader: 'M 265,90 H 253 L 248,92', valve: 'aortic' },
] as const;

interface SectionDiagramProps {
  item: AtlasCase;
  focusValves: Valve[];
  phase: Phase;
  revealed: boolean;
  clock: CardiacCycleClock;
  subscribeCycle: SubscribeCardiacCycle;
}

const particles = [
  { offset: 0, radius: 4.1 },
  { offset: 0.14, radius: 3.15 },
  { offset: 0.27, radius: 2.3 },
];

function SectionFlow({ flow, phase, clock, subscribeCycle, narrow, markerId }: {
  flow: Flow;
  phase: Phase;
  clock: CardiacCycleClock;
  subscribeCycle: SubscribeCardiacCycle;
  narrow: boolean;
  markerId: string;
}) {
  const trace = useRef<SVGPathElement>(null);
  const particleGroup = useRef<SVGGElement>(null);
  const backward = flow === 'ventricle-to-atrium';

  useLayoutEffect(() => {
    const route = trace.current;
    const group = particleGroup.current;
    if (!route || !group) return;
    const dots = Array.from(group.querySelectorAll('circle'));
    let length = route.getTotalLength();

    const draw = (position: number) => {
      if (!length) length = route.getTotalLength();
      if (!length) return;

      const progress = phaseProgress(position, phase);
      for (const [index, dot] of dots.entries()) {
        const along = progress - particles[index].offset;
        const visible = along >= 0;
        dot.style.visibility = visible ? 'visible' : 'hidden';
        if (!visible) continue;

        const point = route.getPointAtLength(length * (0.04 + along * 0.90));
        dot.setAttribute('cx', point.x.toFixed(2));
        dot.setAttribute('cy', point.y.toFixed(2));
      }
    };

    draw(clock.position);
    return subscribeCycle(draw);
  }, [clock, phase, subscribeCycle]);

  return (
    <g>
      <path
        ref={trace}
        d={flowPaths[flow]}
        className={backward ? 'atlas-flow atlas-flow-back' : 'atlas-flow'}
        data-narrow={narrow}
        markerEnd={`url(#${markerId})`}
      />
      <g ref={particleGroup} className="atlas-flow-particles" data-backward={backward} aria-hidden="true">
        {particles.map(({ offset, radius }) => (
          <circle className="atlas-flow-particle" key={offset} r={narrow ? radius * 0.8 : radius} />
        ))}
      </g>
    </g>
  );
}

export function SectionDiagram({ item, focusValves, phase, revealed, clock, subscribeCycle }: SectionDiagramProps) {
  const id = useId();
  const diagram = useRef<SVGSVGElement>(null);
  const chamber = useRef<SVGPathElement>(null);
  const ventricleWall = useRef<SVGPathElement>(null);
  const valves = getValveStates(item, phase, revealed);
  const flows = revealed ? item.flows[phase] : [];
  const hasBackflow = flows.includes('ventricle-to-atrium');
  const diagramLabel = revealed
    ? `${item.name}, ${phaseLabels[phase]}. ${item.phaseFindings[phase]}`
    : `${item.name}, ${phaseLabels[phase]}. Akış yönü gizli.`;

  useLayoutEffect(() => {
    const svg = diagram.current;
    const chamberPath = chamber.current;
    const wallPath = ventricleWall.current;
    if (!svg || !chamberPath || !wallPath) return;

    const update = (position: number) => {
      const shape = ventricleShape(caseContraction(position));
      chamberPath.setAttribute('d', shape.chamber);
      wallPath.setAttribute('d', shape.wall);
      svg.dataset.cyclePosition = position.toFixed(5);
    };

    update(clock.position);
    return subscribeCycle(update);
  }, [clock, subscribeCycle]);

  return (
    <div className="atlas-diagram">
      <div className="atlas-diagram-head">
        <h3>{item.name}</h3>
        <span>Şematik kesit</span>
      </div>
      <svg ref={diagram} viewBox="0 0 366 234" role="img" aria-label={diagramLabel}>
        <defs>
          <path ref={chamber} id={`${id}-chambers`} d={initialVentricle.chamber} />
          <linearGradient id={`${id}-lumen`} x1="0" y1="0" x2="1" y2="1">
            <stop className="atlas-lumen-inlet" offset="0" />
            <stop className="atlas-lumen-outlet" offset="1" />
          </linearGradient>
          <marker id={`${id}-forward`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M 1,0 L 10,5 L 1,10 L 3,5 Z" className="atlas-marker-forward" />
          </marker>
          <marker id={`${id}-back`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M 1,0 L 10,5 L 1,10 L 3,5 Z" className="atlas-marker-back" />
          </marker>
        </defs>
        <use href={`#${id}-chambers`} className="atlas-heart-wall" />
        <path ref={ventricleWall} className="atlas-ventricular-wall" d={initialVentricle.wall} />
        <use href={`#${id}-chambers`} className="atlas-heart-lumen" fill={`url(#${id}-lumen)`} />
        <path className="atlas-wall-detail" d="M 119,152 C 130,146 136,152 138,161 M 133,178 C 144,174 146,181 148,187 M 194,187 C 197,178 203,176 209,177" />

        <g className="atlas-valve" data-valve="mitral" data-state={valves.mitral} data-focused={focusValves.includes('mitral')}>
          <ellipse className="atlas-valve-ring" cx="160" cy="112" rx="37" ry="10" />
          <path className="atlas-valve-leaves" d={valvePaths.mitral[valves.mitral]} />
        </g>
        <g className="atlas-valve" data-valve="aortic" data-state={valves.aortic} data-focused={focusValves.includes('aortic')}>
          <ellipse className="atlas-valve-ring" cx="235" cy="94" rx="16" ry="7" transform="rotate(-10 235 94)" />
          <path className="atlas-valve-leaves" d={valvePaths.aortic[valves.aortic]} />
        </g>

        {landmarks.map((landmark) => (
          <g key={landmark.label} className="atlas-landmark" data-focused={'valve' in landmark && focusValves.includes(landmark.valve)}>
            <path d={landmark.leader} />
            <text x={landmark.x} y={landmark.y}>{landmark.label}</text>
          </g>
        ))}

        {flows.map((flow) => (
          <SectionFlow
            key={flow}
            flow={flow}
            phase={phase}
            clock={clock}
            subscribeCycle={subscribeCycle}
            narrow={flow === 'ventricle-to-aorta' && valves.aortic === 'narrow'}
            markerId={`${id}-${flow === 'ventricle-to-atrium' ? 'back' : 'forward'}`}
          />
        ))}
      </svg>
      <div className="atlas-diagram-foot" aria-hidden={!revealed}>
        {revealed && <span><i className="atlas-key-forward" />İleri akış</span>}
        {hasBackflow && <span><i className="atlas-key-back" />Geri kaçış</span>}
      </div>
    </div>
  );
}
