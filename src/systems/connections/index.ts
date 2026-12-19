import { CylinderGeometry, Mesh, Quaternion, ShaderMaterial, Vector3, type Vector4 } from 'three';
import type { Aspect } from '../practicals.ts';
import cardiac from './cardiac.ts';
import neural from './neural.ts';
import pelvic from './pelvic.ts';
import visceral from './visceral.ts';

export const connections=[...cardiac,...neural,...visceral,...pelvic] as const;
export type Connection=typeof connections[number];
export const connectionView:Record<Connection['id'],Aspect>={
  'right-coronary-origin':'right',
  'left-optic-nerve-chiasm':'superior',
  'left-optic-tract-lgn':'superior',
  'right-optic-tract-lgn':'superior',
  'hepatic-confluence':'left',
  'right-ureter-bladder':'right',
};

// A shared outflow only makes sense when both contributing veins are present.
export function members(link:Connection):string[] {
  return link.id==='hepatic-confluence' ? [link.from,'HRAF0697',link.to] : [link.from,link.to];
}
export function visibleConnections(ids:Pick<Set<string>,'has'>) {
  return connections.filter(link=>members(link).every(id=>ids.has(id)));
}
export const linkParts=new Set(connections.flatMap(members));

export function endpoints(link:Connection) {
  return link.path.map(([x,y,z])=>new Vector3(x,y,z));
}

export function linkGeometry(link:Connection) {
  const [a,b]=endpoints(link);
  const axis=b.clone().sub(a);
  const shape=new CylinderGeometry(link.path[1][3],link.path[0][3],axis.length(),32,1,false);
  shape.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()));
  shape.translate(...a.lerp(b,.5).toArray());
  return shape;
}

// The cyan guides indicate a relationship only. The single reconstructed
// nerve segment is warm and carries a thin cyan band to identify the overlay.
export function connectionMesh(link:Connection,plane:Vector4) {
  const material=new ShaderMaterial({
    uniforms:{clipAt:{value:plane},guide:{value:link.kind==='guide'}},
    vertexShader:`
      varying vec3 point,normalView;
      varying float along;
      void main(){
        point=position;
        normalView=normalMatrix*normal;
        along=uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 point,normalView;
      varying float along;
      uniform vec4 clipAt;
      uniform bool guide;
      void main(){
        if(dot(clipAt.xyz,point)>clipAt.w)discard;
        vec3 n=normalize(normalView);
        vec3 teal=vec3(.04,.78,.68);
        float band=1.-smoothstep(.015,.035,abs(along-.5));
        vec3 tint=guide?teal:mix(vec3(.97,.73,.45),teal,band);
        float light=.62+.4*max(0.,dot(n,normalize(vec3(.15,.52,.88))));
        gl_FragColor=vec4(tint*light+.17*pow(1.-abs(n.z),2.),1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new Mesh(linkGeometry(link),material);
  mesh.name='connection:'+link.id;
  mesh.visible=false;
  return mesh;
}
