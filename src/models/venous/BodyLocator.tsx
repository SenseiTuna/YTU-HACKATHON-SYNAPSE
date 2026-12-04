import { CatmullRomCurve3, DoubleSide, Vector3 } from 'three';
import { buildBody, type Point } from '../../anatomy/geometry';

const body = buildBody();
type Focus = 'pump' | 'ankle';

// Model coordinates before turning the patient to show the posterior view.
const landmarks: Record<Focus, Point> = {
  pump: [0.46, -5.34, -0.26],
  ankle: [0.54, -7.12, -0.20],
};

const vein = new CatmullRomCurve3([
  new Vector3(0.53, -7.30, -0.18),
  new Vector3(...landmarks.ankle),
  new Vector3(0.52, -6.75, -0.21),
  new Vector3(0.50, -6.32, -0.26),
  new Vector3(0.48, -5.84, -0.30),
  new Vector3(...landmarks.pump),
  new Vector3(0.44, -5.06, -0.18),
  new Vector3(0.43, -4.76, -0.15),
]);

export function BodyLocator({ focus }: { focus: Focus }) {
  return (
    <group rotation={[0, Math.PI, 0]}>
      {body.surfaces.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry}>
          <meshMatcapMaterial color="#72999e" transparent opacity={0.31} depthWrite={false} />
        </mesh>
      ))}
      <lineSegments geometry={body.wire} renderOrder={1}>
        <lineBasicMaterial color="#91adae" transparent opacity={0.18} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={body.contours} renderOrder={2}>
        <lineBasicMaterial color="#a6c8ca" transparent opacity={0.32} depthWrite={false} />
      </lineSegments>
      <mesh renderOrder={3}>
        <tubeGeometry args={[vein, 48, 0.057, 10, false]} />
        <meshBasicMaterial color="#41d2c1" transparent depthTest={false} depthWrite={false} />
      </mesh>
      {(['pump', 'ankle'] as const).map((region) => {
        const active = region === focus;
        const color = active ? '#ffc778' : '#73ddcc';
        return (
          <group key={region} position={landmarks[region]}>
            <mesh renderOrder={4}>
              <sphereGeometry args={[active ? 0.11 : 0.083, 16, 12]} />
              <meshBasicMaterial color={color} transparent depthTest={false} depthWrite={false} />
            </mesh>
            <mesh renderOrder={5}>
              <ringGeometry args={active ? [0.30, 0.36, 64] : [0.18, 0.22, 48]} />
              <meshBasicMaterial color={color} transparent opacity={active ? 1 : 0.85} side={DoubleSide} depthTest={false} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
