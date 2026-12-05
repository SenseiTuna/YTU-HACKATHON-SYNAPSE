import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, lazy, Suspense, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, FrontSide,
  MathUtils, OrthographicCamera, TubeGeometry, Vector3, type Group, type Mesh, type MeshBasicMaterial, type ShaderMaterial,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBody, beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE, type BeatClock } from '../anatomy/geometry';
import { getDetailedHeart } from '../anatomy/heartDetailGeometry';
import { buildThoracicVessels, shadeCardiacTissue } from './connectedHeart';
import type { CardiacCycleClock } from '../atlas/cardiacCycle';
import type { SubscribeCardiacCycle } from '../atlas/useCardiacCycle';
import { caseHeartScale } from '../atlas/cardiacCycle';
import type { HeartCaseFlow } from '../anatomy/HeartInterior';
import AnatomyFallback from '../anatomy/AnatomyFallback';
import { regions, type Pathology } from './pathologies';
import type { OrganId } from './organCatalog';
import { organColors, organFocus, organFraming, organPieces, shadeOrganSurface } from './organGeometry';
import { canvasProjection, makePickGroup, pickOrgan, positionBodyCamera, watchOrganGesture } from './scannerPicking';

const HeartInterior = lazy(() => import('../anatomy/HeartInterior'));

export interface ScanLayers {
  vessels: boolean;
  thermal: boolean;
  skeleton: boolean;
}

interface ScannerProps {
  angle: number;
  zoom: number;
  verticalPan?: number;
  focused: boolean;
  layers: ScanLayers;
  bpm: number | null;
  thermalLevel: number;
  moving: boolean;
  pathology?: Pathology;
  cycleClock: CardiacCycleClock;
  subscribeCycle?: SubscribeCardiacCycle;
  heartFlow: HeartCaseFlow;
  onFallback?: (fallback: boolean) => void;
  organMap?: boolean;
  onHoverOrgan?: (id?: OrganId) => void;
  showHeartInterior?: boolean;
  selectedOrgan?: OrganId;
  relatedOrgans?: readonly OrganId[];
  visibleOrgans?: readonly OrganId[];
  onSelectOrgan?: (id:OrganId) => void;
}

const body = buildBody(true);
const thorax = buildThoracicVessels(false);
const canvasThorax = buildThoracicVessels(true);
function scannerHeart(fallback: boolean) {
  return getDetailedHeart(fallback,false).map(part => {
    const auricle = part.color === '#f07560' || part.color === '#f47262';
    const color = auricle ? '#c67371' : part.coronary && !['#9c91d9','#a79bed'].includes(part.color) ? '#d9ab8d' : part.color;
    return { ...part, color };
  });
}
const heart = [...scannerHeart(false), ...thorax.surfaces];
const canvasHeart = [...scannerHeart(true), ...canvasThorax.surfaces];
const pickGeometry = makePickGroup(heart);
const canvasPickGeometry = makePickGroup(canvasHeart);
const detailColors = Object.fromEntries(Object.entries(organColors).map(([id,color]) =>
  [id, new Color(color).lerp(new Color('#d8fffb'),.35).getStyle()]));
function organOpacity(id: OrganId, detail: boolean, selected?: OrganId, related?: readonly OrganId[]) {
  if (id === selected) return detail ? .99 : .83;
  if (related?.includes(id)) return detail ? .86 : .61;
  if (id === 'lungs' && selected === 'heart') return detail ? .29 : .23;
  if (selected) return detail ? .20 : .09;
  return detail ? .36 : .23;
}
const stops = { mint: new Color('#38dfff'), amber: new Color('#ff8a00'), red: new Color('#ff2a4b') };

function geometryFrom(positions: number[]) {
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
}

const cloud = (() => {
  const points: number[] = [];
  for (const surface of body.surfaces) {
    const positions = surface.getAttribute('position');
    for (let index = 0; index < positions.count; index++) {
      points.push(positions.getX(index), positions.getY(index), positions.getZ(index));
    }
  }
  return geometryFrom(points);
})();

const rings = (() => {
  const lines: number[] = [];
  for (const radius of [1.5, 2.1, 2.65, 3.04, 3.45]) {
    for (let index = 0; index < 144; index++) {
      if (radius === 3.04 && index % 6 > 3) continue;
      for (const step of [index, index + 1]) {
        const angle = step * Math.PI / 72;
        lines.push(radius * Math.cos(angle), 0, radius * Math.sin(angle));
      }
    }
  }
  for (let index = 0; index < 72; index++) {
    const angle = index * Math.PI / 36;
    for (const radius of [index % 6 === 0 ? 3.18 : 3.34, 3.47]) lines.push(radius * Math.cos(angle), 0, radius * Math.sin(angle));
  }
  return geometryFrom(lines);
})();

const arc = (() => {
  const lines: number[] = [];
  for (let index = 0; index < 46; index++) {
    for (const radius of [2.71, 3.38]) {
      for (const step of [index, index + 1]) {
        const angle = step * Math.PI / 125;
        lines.push(radius * Math.cos(angle), 0, radius * Math.sin(angle));
      }
    }
  }
  return geometryFrom(lines);
})();

const pulmonaryRisk = (() => {
  const route = new CatmullRomCurve3([
    [-0.36,-4.13,0.04], [-0.34,-3.06,0.047], [-0.24,-2.01,-0.22],
    [-0.17,-1.0,-0.4], [-0.24,0.05,-0.04], [-0.09,-0.24,0.3],
    [0.02,0.41,0.22], [-0.38,0.62,-0.14], [-0.82,0.48,-0.25],
  ].map(([x, y, z]) => new Vector3(x, y, z)));
  const points = route.getSpacedPoints(84);
  const dashes: TubeGeometry[] = [];
  for (let index = 0; index < points.length - 2; index += 4) {
    dashes.push(new TubeGeometry(new CatmullRomCurve3(points.slice(index, index + 3)), 3, .021, 5, false));
  }
  const result = mergeGeometries(dashes);
  for (const dash of dashes) dash.dispose();
  return result;
})();

const thermalVertex = [
  'uniform vec3 focus;',
  'uniform float radius;',
  'uniform float level;',
  'uniform float pulse;',
  'uniform float pointSize;',
  'uniform float heartWindow;',
  'varying float heat;',
  'varying float wireVisibility;',
  'void main() {',
  '  vec3 delta = (position - focus) * vec3(1.0, 0.80, 0.82);',
  '  float distanceFromFocus = length(delta) / radius;',
  '  heat = exp(-distanceFromFocus * distanceFromFocus * 2.0) * level * pulse;',
  '  vec2 chest = (position.xy - vec2(.13,.27)) / vec2(.82,1.15);',
  '  wireVisibility = mix(1.0, smoothstep(.90,1.14,length(chest)), heartWindow);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '  gl_PointSize = pointSize + 1.5 * heat;',
  '}',
].join('\n');

function thermalFragment(points: boolean) {
  return [
    'uniform vec3 cool;',
    'uniform vec3 amber;',
    'uniform vec3 red;',
    'uniform float opacity;',
    'varying float heat;',
    'varying float wireVisibility;',
    'void main() {',
    points ? '  if (length(gl_PointCoord - vec2(0.5)) > 0.49) discard;' : '',
    '  vec3 tint = mix(cool, amber, smoothstep(0.07, 0.54, heat));',
    '  tint = mix(tint, red, smoothstep(0.54, 0.96, heat));',
    '  gl_FragColor = vec4(tint, wireVisibility * min(1.0, opacity + heat * 0.48));',
    '  #include <colorspace_fragment>',
    '}',
  ].join('\n');
}

const pointFragment = thermalFragment(true);
const lineFragment = thermalFragment(false);

function Scanner({ angle, zoom, verticalPan, focused, layers, bpm, thermalLevel, moving, pathology, cycleClock, subscribeCycle, heartFlow, selectedOrgan, relatedOrgans, visibleOrgans, onSelectOrgan, onHoverOrgan, organMap, showHeartInterior }: ScannerProps) {
  const { camera, size, invalidate, gl } = useThree();
  const platform = useRef<Group>(null);
  const heartbeat = useRef<Group>(null);
  const riskPulse = useRef<Mesh>(null);
  const riskMaterial = useRef<MeshBasicMaterial>(null);
  const thermalMaterials = useRef<(ShaderMaterial | null)[]>([]);
  const time = useRef(0);
  const pulsePhase = useRef(0);
  const hasHeartFocus = focused && (selectedOrgan ? selectedOrgan === 'heart' : !pathology || pathology.category === 0);
  const cutaway = hasHeartFocus && (showHeartInterior ?? !organMap);
  const heartDimmed = Boolean(selectedOrgan && selectedOrgan !== 'heart' && !relatedOrgans?.includes('heart'));
  const neutral = Boolean(onSelectOrgan && !selectedOrgan);
  const focus = selectedOrgan ? organFocus[selectedOrgan] : pathology ? regions[pathology.region].point : BODY_HEART_CENTER;
  const attachMaterial = (index: number) => (material: ShaderMaterial | null) => { thermalMaterials.current[index] = material; };
  const uniforms = useMemo(() => [0.21, 0.31, 0.65, 0.42].map((opacity) => ({
    cool: { value: stops.mint }, amber: { value: stops.amber }, red: { value: stops.red },
    focus: { value: new Vector3() }, radius: { value: 1 }, level: { value: 0 },
    opacity: { value: opacity }, pulse: { value: 1 }, pointSize: { value: 2 }, heartWindow: { value: 0 },
  })), []);
  useEffect(() => subscribeCycle?.(() => invalidate()), [subscribeCycle, invalidate]);
  // Uniforms change in useFrame. In reduced-motion mode schedule a frame for each user change.
  useEffect(() => {
    invalidate();
  }, [invalidate,layers.thermal,layers.vessels,layers.skeleton,thermalLevel,selectedOrgan,visibleOrgans,relatedOrgans,organMap,showHeartInterior,pathology,bpm,neutral]);

  useEffect(() => {
    positionBodyCamera(camera as OrthographicCamera, size.width, size.height, {angle,zoom,verticalPan,focused,focus,framing:selectedOrgan && organFraming[selectedOrgan]});
    invalidate();
  }, [angle, camera, focus, focused, invalidate, selectedOrgan, size.height, size.width, zoom, verticalPan]);
  const pickAt = useEffectEvent((x:number,y:number)=>{
    if(!onSelectOrgan)return;
    pickGeometry.rotation.y=MathUtils.degToRad(angle);
    for(const mesh of pickGeometry.children) if(mesh.userData.organ==='heart' && heartbeat.current)mesh.scale.copy(heartbeat.current.scale);
    return pickOrgan(pickGeometry,camera as OrthographicCamera,x,y,visibleOrgans);
  });
  const select = useEffectEvent((id:OrganId)=>onSelectOrgan?.(id));
  const hover = useEffectEvent((id?:OrganId)=>onHoverOrgan?.(id));
  useEffect(() => watchOrganGesture(gl.domElement,pickAt,select,hover),[gl]);

  useFrame((_, delta) => {
    if (moving && !document.hidden) {
      const step = Math.min(delta, .08);
      time.current += step;
      if (bpm) pulsePhase.current = (pulsePhase.current + step * bpm / 60) % 1;
    }
    const phase = pathology ? cycleClock.position : pulsePhase.current;
    const scale = pathology ? caseHeartScale(phase) : bpm ? beatScale(phase) : [1, 1, 1];
    thorax.pose(scale);
    heartbeat.current?.scale.set(scale[0] * BODY_HEART_SCALE, scale[1] * BODY_HEART_SCALE, scale[2] * BODY_HEART_SCALE);
    if (platform.current) platform.current.rotation.y = time.current * 0.20;
    if (riskPulse.current) riskPulse.current.visible = !moving || cycleClock.position < 0.66;
    if (riskMaterial.current) riskMaterial.current.opacity = moving ? .46 + .52 * Math.sin(Math.PI * phase) ** 2 : .92;

    const [x, y, z] = !pathology && thermalLevel > .7 ? [0, -3.11, .02] : focus;
    for (const [index, material] of thermalMaterials.current.entries()) {
      if (!material) continue;
      const shader = material.uniforms;
      shader.focus.value.set(x, y, z);
      shader.radius.value = pathology?.region === 'arterial' ? 4.5 : pathology ? .88 : thermalLevel > .7 ? 2.9 : 1.7;
      shader.level.value = layers.thermal ? pathology ? 1.21 : thermalLevel : 0;
      shader.heartWindow.value = organMap && hasHeartFocus ? 1 : 0;
      shader.pulse.value = .84 + .26 * Math.pow(Math.sin(Math.PI * phase), 2);
      shader.opacity.value = focused ? .060 : ([0.21, 0.31, 0.65, 0.42][index] * (organMap ? .3 : 1));
      if (neutral && index >= 2) shader.opacity.value = .12;
      if (organMap || neutral) shader.level.value=0;
    }
  });

  const riskVisible = layers.thermal && pathology?.id === 'dvt';
  return (
    <>
      {onSelectOrgan && <>
        <ambientLight intensity={.55}/>
        <directionalLight position={[-3,5,7]} intensity={1.65}/>
        <directionalLight position={[4,1,-2]} color="#a5b8ff" intensity={.85}/>
      </>}
      {!focused && (
        <group position={[0, -7.65, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[3.5, 120]} />
            <meshBasicMaterial color="#06404d" opacity={0.32} transparent depthWrite={false} />
          </mesh>
          <lineSegments geometry={rings}><lineBasicMaterial color="#28a6bf" transparent opacity={0.65} /></lineSegments>
          <group ref={platform}>
            <lineSegments geometry={arc}><lineBasicMaterial color="#75f6ff" transparent opacity={0.88} /></lineSegments>
          </group>
        </group>
      )}
      <group rotation={[0, MathUtils.degToRad(angle), 0]}>
        {onSelectOrgan && <>
          {organPieces.filter(({id})=>!visibleOrgans || visibleOrgans.includes(id) || (id==='lungs' && hasHeartFocus && organMap)).map(({id,geometry,detail})=>
            <mesh key={id+detail} geometry={geometry} dispose={null}>
              <meshPhongMaterial onBeforeCompile={detail || id==='brain' ? undefined : shadeOrganSurface}
                vertexColors={id==='brain'} color={detail ? detailColors[id] : organColors[id]} emissive={organColors[id]}
                emissiveIntensity={selectedOrgan===id ? .12 : .06} specular="#425663" shininess={22}
                opacity={organOpacity(id,detail,selectedOrgan,relatedOrgans)} transparent={id!=='brain' || selectedOrgan!==id}
                depthWrite={id==='brain' && selectedOrgan===id} side={id==='brain' ? FrontSide : DoubleSide}/>
            </mesh>)}
        </>}
        <points geometry={cloud}>
          <shaderMaterial ref={attachMaterial(1)} uniforms={uniforms[1]} vertexShader={thermalVertex} fragmentShader={pointFragment} transparent depthWrite={false} />
        </points>
        <lineSegments geometry={body.wire}>
          <shaderMaterial ref={attachMaterial(0)} uniforms={uniforms[0]} vertexShader={thermalVertex} fragmentShader={lineFragment} transparent depthWrite={false} />
        </lineSegments>
        {layers.skeleton && !(organMap && hasHeartFocus) && <lineSegments geometry={body.contours}><lineBasicMaterial color="#9dc6e6" transparent opacity={organMap || hasHeartFocus ? .14 : .43} depthWrite={false} /></lineSegments>}
        {layers.vessels && <>
          <lineSegments geometry={body.arteries}><shaderMaterial ref={attachMaterial(2)} uniforms={uniforms[2]} vertexShader={thermalVertex} fragmentShader={lineFragment} transparent depthWrite={false} /></lineSegments>
          <lineSegments geometry={body.veins}><shaderMaterial ref={attachMaterial(3)} uniforms={uniforms[3]} vertexShader={thermalVertex} fragmentShader={lineFragment} transparent depthWrite={false} /></lineSegments>
        </>}
        {(!visibleOrgans || visibleOrgans.includes('heart')) && (onSelectOrgan || layers.vessels || hasHeartFocus) && <group ref={heartbeat} position={BODY_HEART_CENTER} scale={BODY_HEART_SCALE}>
          {heart.map(({ geometry, coronary, color }, index) => <mesh key={index} geometry={geometry} dispose={null}>
            {organMap || Boolean(onSelectOrgan) ? <meshPhongMaterial color={color} onBeforeCompile={geometry.name || coronary ? undefined : shadeCardiacTissue}
              vertexColors={Boolean(geometry.getAttribute('color'))} emissive="#361823" emissiveIntensity={.11} specular="#705153" shininess={24}
              opacity={neutral ? (coronary ? .36 : .23) : heartDimmed ? .12 : cutaway ? (geometry.name ? .69 : coronary ? .45 : .13) : 1}
              transparent={neutral || heartDimmed || Boolean(cutaway)} depthWrite={!neutral && !heartDimmed && (!cutaway || Boolean(geometry.name))} /> :
            <meshBasicMaterial color={coronary && pathology?.region === 'coronary' && layers.thermal ? '#ff8742' : coronary ? '#c5fff8' : '#1594b4'}
              opacity={coronary ? .85 : hasHeartFocus ? .13 : .22} transparent depthWrite={false} />}
          </mesh>)}
          {cutaway && <Suspense fallback={null}><HeartInterior heartCase={pathology ? heartFlow : undefined} cycleClock={pathology ? cycleClock : undefined} /></Suspense>}
        </group>}
        {riskVisible && <>
          <mesh geometry={pulmonaryRisk} renderOrder={9}>
            <meshBasicMaterial ref={riskMaterial} color="#ffb158" transparent depthTest={false} depthWrite={false} />
          </mesh>
          <mesh ref={riskPulse} position={[-.82,.48,-.25]} renderOrder={10}>
            <sphereGeometry args={[.10, 12, 8]} /><meshBasicMaterial color="#ff7839" transparent depthTest={false} depthWrite={false} />
          </mesh>
        </>}
      </group>
    </>
  );
}

class ScanBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function FallbackView(props: ScannerProps) {
  const beat = useRef<BeatClock>({ phase: 0, previousTime: null, previousBpm: null });
  const [canvas,setCanvas]=useState<HTMLCanvasElement|null>(null);
  const {selectedOrgan,relatedOrgans,visibleOrgans,angle,zoom,focused}=props;
  const focus=selectedOrgan ? organFocus[selectedOrgan] : props.pathology ? regions[props.pathology.region].point : BODY_HEART_CENTER;
  const cameraSettings={angle,zoom,verticalPan:props.verticalPan,focused,focus,framing:selectedOrgan && organFraming[selectedOrgan]};
  const pickAt=useEffectEvent((x:number,y:number)=>{
    if(!props.onSelectOrgan || !canvas)return;
    const camera=new OrthographicCamera(-1,1,1,-1,.1,75);
    const rect=canvas.getBoundingClientRect();
    positionBodyCamera(camera,rect.width,rect.height,cameraSettings);
    canvasPickGeometry.rotation.y=MathUtils.degToRad(angle);
    const scale=beatScale(beat.current.phase);
    canvasThorax.pose(scale);
    for(const mesh of canvasPickGeometry.children) if(mesh.userData.organ==='heart')mesh.scale.set(scale[0]*BODY_HEART_SCALE,scale[1]*BODY_HEART_SCALE,scale[2]*BODY_HEART_SCALE);
    return pickOrgan(canvasPickGeometry,camera,x,y,visibleOrgans);
  });
  const select=useEffectEvent((id:OrganId)=>props.onSelectOrgan?.(id));
  const hover=useEffectEvent((id?:OrganId)=>props.onHoverOrgan?.(id));
  useEffect(()=>canvas ? watchOrganGesture(canvas,pickAt,select,hover) : undefined,[canvas]);
  useEffect(() => props.onFallback?.(true), [props.onFallback]);
  const heartWindow=Boolean(focused && selectedOrgan==='heart');
  const surfaces=useMemo(()=>organPieces.filter(({id})=>!visibleOrgans||visibleOrgans.includes(id)||(id==='lungs'&&heartWindow)).map(({id,geometry,detail})=>({
    geometry,color:detail ? detailColors[id] : organColors[id],opacity:organOpacity(id,detail,selectedOrgan,relatedOrgans),
  })),[visibleOrgans,selectedOrgan,relatedOrgans,heartWindow]);
  return <AnatomyFallback {...props} body={body} heart={canvasHeart} view="body" poseVessels={canvasThorax.pose} heartWindow={heartWindow}
    neutralOrgans={Boolean(props.onSelectOrgan && !selectedOrgan)}
    onCanvas={setCanvas} bodyProjection={(w,h)=>canvasProjection(w,h,cameraSettings)}
    showHeart={!visibleOrgans || visibleOrgans.includes('heart')} heartFocus={focused && (!selectedOrgan || selectedOrgan==='heart') && (props.showHeartInterior ?? !props.organMap)}
    heartDimmed={Boolean(selectedOrgan && selectedOrgan!=='heart' && !relatedOrgans?.includes('heart'))} organSurfaces={props.onSelectOrgan ? surfaces : undefined}
    organLayerKey={[props.organMap,focused,selectedOrgan,visibleOrgans?.join(','),relatedOrgans?.join(','),props.verticalPan].join('/')}
    visible={[]} azimuth={props.angle} animated={props.moving} beat={beat.current} heartCaseFlow={props.pathology ? props.heartFlow : undefined}
    onMark={() => {}} />;
}

export default function ScannerScene(props: ScannerProps) {
  const alternative = <FallbackView {...props} />;
  if (typeof window.WebGL2RenderingContext === 'undefined') return alternative;
  return <ScanBoundary fallback={alternative}>
    <Canvas orthographic dpr={[1, 1.5]} frameloop={props.moving ? 'always' : 'demand'} gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0, 19], near: .1, far: 75 }}>
      <Scanner {...props} />
    </Canvas>
  </ScanBoundary>;
}
