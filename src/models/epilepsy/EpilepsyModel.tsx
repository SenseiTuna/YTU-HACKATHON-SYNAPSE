import { Brain } from './Brain';
import { Network } from './Network';

export interface EpilepsyProps { phase: number; diseased: boolean; spread: boolean }
export type ModelView = 'sequence' | 'overview';
export const anatomicalLabels = {
  cortex: 'Cortex cerebri (beyin kabuğu)',
  temporal: 'Lobus temporalis (temporal lob)',
  focus: 'Neurona corticalia (kortikal nöronlar)',
  connection: 'Fibrae associationis (ilişkilendirme lifleri)',
  distant: 'Neurona corticalia (bağlantılı kortikal nöronlar)',
};

export function epilepsyFraming(phase: number, view: ModelView) {
  const t = view === 'sequence' ? Math.min(1, Math.max(0, (phase - .025) / .275)) : 0;
  const smooth = t * t * (3 - 2 * t);
  return {
    height: 3.3 - 1.40 * smooth,
    minWidth: 3.85 - 1.48 * smooth,
    target: [0, -.08 + .12 * smooth, .8 * smooth] as [number, number, number],
    yaw: -.25 + .235 * smooth,
    pitch: .64 - .623 * smooth,
  };
}

export function EpilepsyModel(props: EpilepsyProps) {
  return <group>
    <Brain phase={props.phase}/>
    <Network {...props}/>
</group>;
}
