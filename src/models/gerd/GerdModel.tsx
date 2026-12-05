import { MathUtils } from 'three';
import { Tract } from './Tract';
import { Contents } from './Contents';

export type ModelView = 'sequence' | 'overview' | 'mucosa';
export interface GerdProps { diseased: boolean; phase: number; view?: ModelView; erosive?: boolean }
export const anatomicalLabels = {
  oesophagus: 'Oesophagus (yemek borusu)',
  hiatus: 'Hiatus oesophageus (diyaframdaki özofagus açıklığı)',
  cardia: 'Cardia (mide girişi)',
  les: 'Sphincter oesophagi inferior (alt özofagus sfinkteri)',
  crura: 'Crura diaphragmatis (diyafram krusları)',
};
export function gerdFraming(phase: number, view: ModelView = 'sequence') {
  const approach = view === 'overview' ? 0 : MathUtils.smoothstep(phase, .015, .14);
  const detail = view === 'mucosa';
  const target: [number, number, number] = detail ? [-.24, .40, 0] :
    [MathUtils.lerp(.20, .04, approach), MathUtils.lerp(.08,.32,approach),0];
  const height = detail ? 1.82 : MathUtils.lerp(4.55,3.40,approach);
  return { target, height };
}
export function GerdModel({ diseased, phase, view = 'sequence', erosive = false }: GerdProps) {
  return <group name="gerd">
    <Tract diseased={diseased} phase={phase} mucosa={view === 'mucosa' && erosive} />
    <Contents diseased={diseased} phase={phase} />
  </group>;
}
