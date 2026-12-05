import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Shape, Vector3 } from 'three';

export type Point=[number,number,number];
export const curve=(points:Point[])=>new CatmullRomCurve3(points.map(p=>new Vector3(...p)),false,'centripetal');
export const ease=(a:number,b:number,t:number)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q)};
export const cx=-.57, cy=.12;
export const inlet=curve([[-2.86,1.03,-.05],[-2.25,.93,.03],[-1.84,.50,.06],[-1.54,.26,.06],[-1.23,.26,.09]]);
export const outlet=curve([[-1.25,-.08,.08],[-1.61,-.04,.04],[-1.94,-.20,.02],[-1.87,-.93,-.10],[-1.20,-1.52,-.10],[-.43,-1.63,.06],[.23,-1.44,.12],[.90,-1.49,.04],[1.43,-1.80,-.05],[2.02,-1.74,-.02],[2.87,-1.70,-.11]]);
export const tubule=curve([[.45,.12,0],[.79,.15,0],[1.26,.55,.05],[1.81,.62,.12],[2.12,.18,.03],[1.90,-.26,0],[1.22,-.39,-.05],[.85,-.70,-.08],[1.01,-1.04,-.08],[1.65,-1.16,-.03],[2.29,-1.03,.02],[2.77,-1.21,.1]]);
export const plexus=curve([[-1.87,-.93,-.10],[-1.26,-1.23,-.14],[-.59,-1.27,-.24],[.07,-1.03,-.22],[.48,-1.12,-.16],[.84,-1.39,-.15],[1.53,-1.49,-.18],[2.22,-1.38,-.16],[2.61,-1.48,-.15],[2.87,-1.70,-.11]]);
export const loops=Array.from({length:4},(_,k)=>{
 const p:Point[]=[[-1.23,.26,.09]];
 for(let j=0;j<=18;j++){
  const u=j/18,a=.83*Math.PI + u*2.18*Math.PI;
  const r=.68-.075*k+.085*Math.sin(4*a+k);
  p.push([cx+r*Math.cos(a),cy+(.65+.05*Math.sin(3*a))*Math.sin(a)*Math.cos(k*.86)+.27*Math.cos(2*a+.55*k),r*Math.sin(a)*Math.sin(k*.86)+.09*Math.cos(3*a+k)]);
 }
 p.push([-1.25,-.08,.08]);return curve(p);
});
export function filterPath(k:number){
 const source=loops[k].getPointAt(.52);
 const pt=(v:Vector3):Point=>[v.x,v.y,v.z];
 return curve([pt(source),[source.x+.08,source.y+.06,source.z+.13],[cx+.52,.72,.36],[cx+.77,.61,.33],[cx+.86,.40,.26],[.27,.23,.10],[.36,.137,.035],pt(tubule.getPointAt(0))]);
}
export const filters=loops.map((_,i)=>filterPath(i));
export function sheet(nx:number,ny:number,point:(u:number,v:number)=>Vector3){
 const pos:number[]=[],idx:number[]=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){pos.push(...point(i/nx,j/ny).toArray());if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,b,b+1,a+1)}}
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export const capsule=sheet(52,28,(u,v)=>{
 const a=-1.37+2.74*u,b=Math.PI*v;
 return new Vector3(cx+Math.sin(a)*1.03,cy+Math.cos(a)*Math.cos(b),-.94*Math.cos(a)*Math.sin(b));
});
export const lips=[1,-1].map(sign=>curve(Array.from({length:36},(_,i):Point=>{const a=-1.37+2.74*i/35;return [cx+1.03*Math.sin(a),cy+sign*Math.cos(a),0]})));
export function ductPoint(u:number,theta:number){
 const center=tubule.getPointAt(u),t=tubule.getTangentAt(u);
 return center.add(new Vector3(-t.y,t.x,0).normalize().multiplyScalar(.202*Math.cos(theta))).add(new Vector3(0,0,-.202*Math.sin(theta)));
}
export const ductWall=sheet(92,18,(u,v)=>ductPoint(u,Math.PI*v));
export const ductLips=[0,Math.PI].map(theta=>curve(Array.from({length:75},(_,i)=>ductPoint(i/74,theta).toArray() as Point)));
export function bean(){
 const s=new Shape();s.moveTo(.54,1.75);s.bezierCurveTo(-.28,2.47,-1.52,1.72,-1.59,.42);s.bezierCurveTo(-1.89,-1.04,-1.14,-2.22,-.24,-2.16);s.bezierCurveTo(.69,-2.14,1.14,-1.28,.72,-.70);s.bezierCurveTo(.36,-.38,-.03,-.15,.24,.30);s.bezierCurveTo(.51,.72,1.27,1.18,.54,1.75);return s;
}
