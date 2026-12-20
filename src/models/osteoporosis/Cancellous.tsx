import { useMemo } from 'react';
import { BufferGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { marrowBounds } from './VertebralBody';
import { route, trabecularGeometry } from './trabeculae.ts';

const geometryCache = new Map<boolean,BufferGeometry>();

export function Cancellous({diseased,phase,monochrome,visibility}:{diseased:boolean;phase:number;monochrome:boolean;visibility:number}) {
  const geometry = useMemo(() => {
    if (!geometryCache.has(diseased)) geometryCache.set(diseased,trabecularGeometry(diseased,76,true,marrowBounds));
    return geometryCache.get(diseased)!;
  },[diseased]);
  const cursor = Math.min(1, Math.max(0,(phase-.31)/.21));
  const reached = Math.min(cursor,diseased ? .32 : 1);
  const cursorUniform = useMemo(()=>({value:new Vector3()}),[]);
  const strength = useMemo(()=>({value:0}),[]);
  route.getPoint(reached,cursorUniform.value);
  strength.value=phase>.31 && phase<.55 ? 1 : 0;
  const shader = useMemo<MeshStandardMaterial['onBeforeCompile']>(() => program => {
    program.uniforms.routeCursor=cursorUniform;
    program.uniforms.routeStrength=strength;
    program.vertexShader='varying vec3 localTissue;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localTissue = position;');
    program.fragmentShader='uniform vec3 routeCursor; uniform float routeStrength; varying vec3 localTissue;\n'+program.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n float glow = routeStrength * (1.0 - smoothstep(0.04,0.13,distance(localTissue,routeCursor))); diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.99),glow*.68);');
  },[cursorUniform,strength]);
  if (visibility < .01) return null;
  return <group name="vertebral-body-trabecular-section">
    <mesh geometry={geometry} dispose={null}>
      <meshStandardMaterial onBeforeCompile={shader} vertexColors color={monochrome?'#e3e3e3':'#e6dbbb'} roughness={.86}
        transparent={visibility<.98} opacity={visibility}/>
    </mesh>
  </group>;
}
