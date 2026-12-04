import { BODY_HEART_CENTER, BODY_HEART_SCALE, buildBody, buildHeartBase } from '../../anatomy/geometry';

const body = buildBody();
const heart = buildHeartBase(false);

const palette = {
  body: '#347f81',
  wire: '#8aafae',
  landmarks: '#b7d3ca',
  myocardium: '#bc83cc',
  vessels: '#b09bde',
  keyLight: '#e2d4ff',
  fillLight: '#8effe5',
};

export default function BodyLocator() {
  return (
    <>
      <ambientLight intensity={1.3} />
      <directionalLight position={[2, 4, 6]} intensity={2.2} color={palette.keyLight} />
      <directionalLight position={[-5, 0, -2]} intensity={1.4} color={palette.fillLight} />

      <group>
        {body.surfaces.map((geometry) => (
          <mesh key={geometry.uuid} geometry={geometry}>
            <meshStandardMaterial color={palette.body} transparent opacity={0.13} depthWrite={false} roughness={0.8} />
          </mesh>
        ))}
        <lineSegments geometry={body.wire} renderOrder={1}>
          <lineBasicMaterial color={palette.wire} vertexColors transparent opacity={0.39} depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={body.contours} renderOrder={2}>
          <lineBasicMaterial color={palette.landmarks} vertexColors transparent opacity={0.47} depthWrite={false} />
        </lineSegments>

        <group position={BODY_HEART_CENTER} scale={BODY_HEART_SCALE}>
          {heart.map(({ geometry }, index) => (
            <mesh key={geometry.uuid} geometry={geometry}>
              <meshStandardMaterial
                color={index < 5 ? palette.myocardium : palette.vessels}
                roughness={0.42}
              />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}
