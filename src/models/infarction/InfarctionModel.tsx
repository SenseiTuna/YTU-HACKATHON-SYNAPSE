import { useMemo } from 'react';
import { MathUtils } from 'three';
import { buildBody, BODY_HEART_CENTER, BODY_HEART_SCALE, type Point } from '../../anatomy/geometry';
import { Artery } from './Artery';
import { Heart, lesionTarget } from './Heart';

export type ModelView = 'sequence' | 'heart' | 'artery';
export interface InfarctionProps {
  diseased: boolean;
  /** Disease sequence (0–1), independent of systole and diastole. */
  phase: number;
  /** Position in one heart beat (0–1). */
  beat: number;
  view?: ModelView;
}

const ease = (v: number, a: number, b: number) => MathUtils.smoothstep(v, a, b);
const overview: Point = [.06, .29, .08];
const sectionScale = .108;
export const anatomicalLabels = {
  lad: 'Ramus interventricularis anterior (ön interventriküler dal)',
  lumen: 'Lumen (damar iç boşluğu)',
  myocardium: 'Myocardium (kalp kası)',
};

/** Returns a heart-local target and vertical field for an anterior orthographic camera. */
export function infarctionFraming(phase: number, view: ModelView = 'sequence') {
  const chest = view === 'sequence' ? 1 - ease(phase, .012, .082) : 0;
  const detail = view === 'artery' ? 1 : view === 'heart' ? 0 :
    ease(phase, .13, .238) * (1 - ease(phase, .635, .756));
  const target = overview.map((v, i) => MathUtils.lerp(v, lesionTarget[i], detail)) as Point;
  target[1] += chest * .33;
  // Interpolate magnification logarithmically to keep the same branch in sight.
  const height = Math.exp(MathUtils.lerp(Math.log(3.28 + chest * 5.5), Math.log(.35), detail));
  return { target, height, chest, detail };
}

function Thorax({ opacity }: { opacity: number }) {
  const body = useMemo(buildBody, []);
  const offset = BODY_HEART_CENTER.map(value => -value / BODY_HEART_SCALE) as Point;
  return <group name="thorax" position={offset} scale={1 / BODY_HEART_SCALE} visible={opacity > .001}>
    <lineSegments geometry={body.contours}>
      <lineBasicMaterial vertexColors transparent opacity={opacity * .58} depthWrite={false} />
    </lineSegments>
  </group>;
}

/** Meshes only. Lighting, camera, labels and playback belong to the host. */
export function InfarctionModel({ diseased, phase, beat, view = 'sequence' }: InfarctionProps) {
  const framing = infarctionFraming(phase, view);
  // Match-cut at the lesion while the camera continues its approach.
  // Only one representation occupies the lumen on either side of the cut.
  const sectionVisible = framing.detail >= .68;
  return <group name="infarction">
    <Thorax opacity={framing.chest} />
    <group visible={!sectionVisible}><Heart {...{ diseased, phase, beat }} /></group>
    <group position={lesionTarget} scale={sectionScale} visible={sectionVisible} name="sectio-longitudinalis">
      <Artery {...{ diseased, phase, beat }} />
    </group>
  </group>;
}
