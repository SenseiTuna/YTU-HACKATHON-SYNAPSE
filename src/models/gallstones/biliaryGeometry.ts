import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, MathUtils, Vector3 } from 'three';

type Node = [number, number, number];
export type Point = [number, number, number];
export interface Duct { path: CatmullRomCurve3; radii: number[] }
function duct(nodes: Node[]): Duct {
  return { path: new CatmullRomCurve3(nodes.map(([x,y]) => new Vector3(x,y,0))), radii: nodes.map(n => n[2]) };
}
const hilum: Node = [.31,1.06,.096], junction: Node = [.26,.09,.105], neck: Node = [-.87,.72,.078];
export const right = duct([[-1.47,1.64,.043],[-1.01,1.39,.059],[-.63,1.38,.068],[-.22,1.20,.084],hilum]);
export const left = duct([[1.37,1.61,.045],[1.13,1.39,.059],[.72,1.39,.078],hilum]);
export const hepatic = duct([hilum,[.34,.81,.095],[.31,.44,.101],junction]);
export const sac = duct([[-1.50,-.09,.081],[-1.44,.005,.224],[-1.36,.19,.265],[-1.24,.40,.22],[-1.11,.57,.16],[-.99,.71,.109],neck]);
export const cystic = duct([neck,[-.70,.73,.081],[-.58,.62,.080],[-.52,.49,.08],[-.36,.42,.081],[-.13,.34,.084],junction]);
export const common = duct([junction,[.23,-.25,.103],[.12,-.48,.101],[-.05,-.69,.091],[-.28,-.88,.086],[-.48,-1.02,.081]]);
const small = [
  duct([[-1.15,1.90,.026],[-.92,1.63,.041],[-.63,1.38,.066]]),
  duct([[-.42,1.91,.032],[-.31,1.55,.055],[-.22,1.20,.067]]),
  duct([[.79,1.89,.032],[.76,1.64,.048],[.72,1.39,.064]]),
];
export const bowel = duct([[.39,-.53,.164],[-.23,-.53,.165],[-.58,-.64,.18],[-.67,-.94,.187],[-.66,-1.32,.195],[-.47,-1.63,.194],[.02,-1.74,.18],[.64,-1.69,.168],[1.06,-1.50,.161]]);

interface Vertex { x:number; y:number; outer:number; inner:number }
// Sections are the union of swept radial profiles. All three openings at
// a junction share one lumen and one cut edge; there are no intersecting caps.
function section(parts:Duct[], bounds:[number,number,number,number], grid:number) {
  const circles = parts.flatMap(({path,radii}) => {
    const steps=Math.ceil(path.getLength()/.019);
    return Array.from({length:steps+1},(_,i)=>{
      const t=i/steps, p=path.getPoint(t), k=t*(radii.length-1), j=Math.min(radii.length-2,Math.floor(k));
      const radius=radii[j]+(radii[j+1]-radii[j])*(k-j);
      return {x:p.x,y:p.y,r:radius};
    });
  });
  const [xmin,xmax,ymin,ymax]=bounds, nx=Math.ceil((xmax-xmin)/grid),ny=Math.ceil((ymax-ymin)/grid);
  const vertices:Vertex[]=Array.from({length:(nx+1)*(ny+1)},(_,i)=>({x:xmin+i%(nx+1)*grid,y:ymin+Math.floor(i/(nx+1))*grid,outer:-.01,inner:-.01}));
  for(const {x,y,r} of circles) {
    const inner=r-Math.min(.018,r*.17);
    for(let j=Math.max(0,Math.floor((y-r-ymin)/grid)-1);j<=Math.min(ny,Math.ceil((y+r-ymin)/grid)+1);j++)
      for(let i=Math.max(0,Math.floor((x-r-xmin)/grid)-1);i<=Math.min(nx,Math.ceil((x+r-xmin)/grid)+1);i++){
        const v=vertices[j*(nx+1)+i],d=(v.x-x)**2+(v.y-y)**2;
        v.outer=Math.max(v.outer,r*r-d);v.inner=Math.max(v.inner,inner*inner-d);
      }
  }
  function clip(poly:Vertex[],key:'inner'|'outer',sign:number){
    const out:Vertex[]=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],fa=a[key]*sign,fb=b[key]*sign;
      if(fa>=0)out.push(a);
      if((fa>=0)!==(fb>=0)){
        const t=fa/(fa-fb),mix=(v:number,w:number)=>v+(w-v)*t;
        out.push({x:mix(a.x,b.x),y:mix(a.y,b.y),inner:mix(a.inner,b.inner),outer:mix(a.outer,b.outer),[key]:0});
      }
    }
    return out;
  }
  const arrays:number[][]=[[],[],[],[]];
  function add(poly:Vertex[],kind:number) {
    for(let i=1;i+1<poly.length;i++)for(const v of [poly[0],poly[i],poly[i+1]]){
      const z=kind===2?0:Math.sqrt(Math.max(0,kind===1?v.inner:v.outer))*(kind===3?1:-1);
      arrays[kind].push(v.x,v.y,z);
    }
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const a=j*(nx+1)+i,b=a+nx+1;
    for(const tri of [[vertices[a],vertices[a+1],vertices[b+1]],[vertices[a],vertices[b+1],vertices[b]]]){
      const outer=clip(tri,'outer',1);if(!outer.length)continue;
      add(outer,0);add(clip(tri,'inner',1),1);add(clip(outer,'inner',-1),2);add(outer,3);
    }
  }
  return arrays.map(arr=>{const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(arr,3));g.computeVertexNormals();return g;});
}
export const tree = section([right,left,hepatic,sac,cystic,common,...small],[-1.86,1.47,-1.16,2.06],.029);
export const gut = section([bowel],[-.97,1.27,-2.01,-.27],.029);

// The common bile duct passes behind D1 and enters the medial wall of D2.
// Lift D1 off the duct and fade only this window so the stone remains visible.
for (const [layer, geometry] of gut.entries()) {
  const points = geometry.getAttribute('position');
  const rgba = new Float32Array(points.count * 4).fill(1);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i);
    const raised = MathUtils.smoothstep(x, -.53, -.18) * MathUtils.smoothstep(y, -.98, -.71);
    points.setZ(i, points.getZ(i) + .35 * raised);
    const window = raised * (1 - MathUtils.smoothstep(x, .31, .5));
    rgba[4*i+3] = 1 - window * (layer === 2 ? .48 : .87);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(rgba, 4));
  geometry.computeVertexNormals();
}
export const cysticStone=cystic.path.getPointAt(.46);
export const commonStone=common.path.getPointAt(.44);

// Asymmetric subcostal wedge, with a thick right lobe, a slender left
// lobe and an oblique inferior border over the gallbladder bed.
export const liver=(()=>{
  const points:number[]=[],indices:number[]=[];
  for(let j=0;j<=44;j++)for(let i=0;i<=80;i++){
    const lat=-Math.PI/2+Math.PI*j/44,lon=2*Math.PI*i/80;
    const x=Math.cos(lat)*Math.cos(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon);
    const taper=1-.39*(x+1)/2,notch=.14*Math.exp(-((x-.12)**2)/.016);
    points.push(2.15*x-.12,1.28+(y<0?1.20:.94)*y*taper+.14*x+notch*Math.max(0,-y),-.85+.55*z*taper+.07*y);
    if(i<80&&j<44){const n=j*81+i;indices.push(n,n+1,n+82,n,n+82,n+81);}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g;
})();
