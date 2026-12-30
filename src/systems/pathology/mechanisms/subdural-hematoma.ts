import * as T from 'three';
import type { Mechanism } from './types.ts';
import { flex } from './shared/g02.ts';
import { ease, Fibres, pigment, rand, step, v, type P } from './shared/g03.ts';

// Coronal cut through both lateral ventricles and the septum pellucidum.
// BodyParts3D, millimetres. +X is the patient's left, +Z anterior.
const mid=-.66, cy=1642, cut=-14.33, keys=[0,.25,.5,.75,1];
const {sin,cos,hypot,abs,exp}=Math;
const bell=(d:number)=>exp(-d*d);
const xyz=(a:number,r:number,z:number):P=>[mid+r*sin(a),cy+r*cos(a),z];

// Smooth envelope fitted above the gyral crowns of FJ1732–1842. It bridges
// sulci rather than following the pia into them. No pre-existing open
// subdural cavity. Both membranes initially meet at this interface.
function roof(a:number,z:number){
  const d= -z+cut;
  return 68.8+.108*d-.0045*d*d+ease(0,1.51,Math.abs(a))*(2.7+.00118*d*d)+.92*ease(1.53,2.01,Math.abs(a));
}

// Radial thickness under the fixed dura. Begin at the parasagittal tear
// and spread laterally on the left only. Each profile tapers at both margins.
function depth(a:number,z:number,t:number){
  if(!t||a<=.061||a>=2.12)return 0;
  const i=Math.round(t*4);
  const end=[0,.34,1.23,1.89,2.12][i],u=(a-.061)/(end-.061);
  if(u>=1)return 0;
  const d=Math.max(0,cut-z-1.8)/[1,10,31,51,65][i];
  const edge=4*u*(1-u)-d*d;
  if(edge<=0)return 0;
  return [0,3.7,7.1,12.7,17.8][i]*edge**1.12*(.985+.015*sin(13*a+z*.28));
}

// One displacement field for every intracranial surface, including the
// vessels. Deep translation falls off before the fixed skull and falx.
// The cortical bank moves with the arachnoid, while the medial wall of
// the left lateral ventricle moves less than its outer wall.
function warp(x:number,y:number,z:number,t:number):P{
  const dx=x-mid,dy=y-cy,a=Math.atan2(dx,dy),r=hypot(dx,dy);
  const gap=roof(a,z)-r;
  const thickness=depth(a,z,t);
  // As extra-axial blood accumulates it first displaces some of the CSF
  // overlying the gyri. Move sulcal depths less than the crowns.
  const efface=Math.min(thickness*.48,Math.max(0,gap-1)*.66)*ease(0,11,thickness);
  const pressure=(thickness-efface*(1-ease(7,26,gap)))*(1-ease(4,50,gap));
  const pull=t===.25?.065*bell((a-.31)/.48)*bell((z+21)/22)*ease(28,61,r):0;
  const central=(t===1?8.35:t===.75?3.1:0)*bell((z+20)/39)*bell((y-1644)/25);
  const move=central*(1-ease(21,62,r))*(.91+.94*ease(-.5,15,dx));
  return [mid+(r-pressure)*sin(a+pull)-move,cy+(r-pressure)*cos(a+pull),z];
}

// Clip real cortical, white matter and deep surfaces once. Weld duplicated
// seam positions only on the cut face; the original folds retain their
// shading. Contours of separate gyri and ventricles are never bridged.
function anatomyCut(root:T.Group,name:string,parts:T.Mesh[],tone:number){
  const pos:number[]=[],indices:number[]=[],shades:number[]=[],colours:number[]=[];
  // Separate coplanar cut faces by a few hundredths of a millimetre.
  // Fluid takes precedence where segmented caudate and ventricle overlap.
  const offset=name==='Septum'?.14:name==='Ventricles'?.11:name==='Deep structures'?.075:name==='White matter'?.04:0;
  const tint=new T.Color(tone),face=tint.clone().lerp(new T.Color(0xf3d4b3),.095);
  const add=(x:number,y:number,z:number,s:number,inside=false)=>{
    const c=inside?face:tint;
    const k=inside ? .96+.035*sin(2*x+sin(y))+.022*sin(y*.8-3*x) : 1;
    pos.push(x,y,z+offset*ease(cut-1,cut,z));shades.push(s);colours.push(c.r*k,c.g*k,c.b*k);
    return shades.length-1;
  };
  for(const part of parts){
    const g=part.geometry,ix=g.index!,p=g.attributes.position,shade=g.attributes.shade;
    const vertices=new Map<number,number>(),edge=new Map<string,number>();
    const plane:T.Vector2[]=[],links:number[][]=[],side:number[]=[];
    const z=(i:number)=>p.getZ(i)*1000;
    function cross(i:number,j:number){
      const q=(cut-z(i))/(z(j)-z(i));
      const x=T.MathUtils.lerp(p.getX(i),p.getX(j),q)*1000;
      const y=T.MathUtils.lerp(p.getY(i),p.getY(j),q)*1000;
      const key=x.toFixed(6)+','+y.toFixed(6);
      let k=edge.get(key);
      if(k===undefined){
        k=plane.length;edge.set(key,k);plane.push(new T.Vector2(x,y));links.push([]);
        side.push(add(x,y,cut,T.MathUtils.lerp(shade.getX(i),shade.getX(j),q)));
      }
      return k;
    }
    const polygon:number[]=[];
    for(let i=0;i<ix.count;i+=3){
      polygon.length=0;
      let start=-1;
      for(let j=0;j<3;j++){
        const u=ix.getX(i+j),w=ix.getX(i+(j+1)%3);
        if(z(u)<=cut){
          let id=vertices.get(u);
          if(id===undefined){
            id=add(1000*p.getX(u),1000*p.getY(u),z(u),shade.getX(u));vertices.set(u,id);
          }
          polygon.push(id);
        }
        if((z(u)>cut)===(z(w)>cut))continue;
        const h=cross(u,w);polygon.push(side[h]);
        if(start<0)start=h;
        else if(h!==start){links[start].push(h);links[h].push(start)}
      }
      for(let j=2;j<polygon.length;j++)indices.push(polygon[0],polygon[j-1],polygon[j]);
    }
    const seen=new Set<number>();
    for(let first=0;first<links.length;first++){
      if(seen.has(first))continue;
      let cur=first,last=-1;
      const loop:T.Vector2[]=[];
      while(cur!==undefined&&!seen.has(cur)){
        loop.push(plane[cur]);seen.add(cur);
        const next=links[cur][0]===last?links[cur][1]:links[cur][0];
        last=cur;cur=next;
      }
      if(cur!==first||loop.length<3)continue;
      // Refine only long chords, keeping the small structures inexpensive.
      const cache=new Map<number,number>();
      function triangle(a:number,b:number,c:number){
        const d=(u:number,w:number)=>hypot(pos[3*u]-pos[3*w],pos[3*u+1]-pos[3*w+1]);
        const l=d(a,b),m=d(b,c),n=d(c,a);
        if(Math.max(l,m,n)<4.4){indices.push(a,b,c);return}
        if(m>l&&m>=n){triangle(b,c,a);return}
        if(n>l&&n>m){triangle(c,a,b);return}
        const key=Math.min(a,b)*100000+Math.max(a,b);
        let h=cache.get(key);
        if(h===undefined){
          h=add((pos[3*a]+pos[3*b])/2,(pos[3*a+1]+pos[3*b+1])/2,cut,.977,true);cache.set(key,h);
        }
        triangle(a,h,c);triangle(h,b,c);
      }
      const base=loop.map(q=>add(q.x,q.y,cut,.91,true));
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(loop,[]))triangle(base[a],base[b],base[c]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('restPosition',new T.Float32BufferAttribute(pos.map(x=>x/1000),3));
  g.setAttribute('shade',new T.Float32BufferAttribute(shades,1));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mat=parts[0].material as T.MeshStandardMaterial;
  mat.vertexColors=true;mat.color.setHex(0xffffff);
  const m=new T.Mesh(g,mat);m.name=name;root.add(m);
  return flex(m,keys,warp);
}

// A single indexed grid for each membrane or cut margin. Vertex pigment
// remains attached to the tissue as the viewer scrubs back and forth.
function sheet(root:T.Group,name:string,tone:number,alpha:number,n:number,m:number,
    fn:(i:number,j:number)=>P){
  const g=new T.BufferGeometry(),pos:number[]=[],c:number[]=[],ix:number[]=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i;
    pos.push(...fn(i,j));
    const d=.925+.095*rand(k+12)+.05*sin(i*.8+2*sin(j*.54));
    c.push(d,d,d);
    if(i&&j)ix.push(k-n-2,k-1,k,k,k-n-1,k-n-2);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(ix);g.computeVertexNormals();
  const mat=pigment(tone,alpha);
  mat.vertexColors=true;mat.side=T.DoubleSide;mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);mesh.name=name;root.add(mesh);
  return mesh;
}

function membranes(root:T.Group){
  // The calvaria is removed. The outer opaque dural lip and thin veil
  // remain fixed. The arachnoid margin follows the displaced cortex.
  const angle=(i:number)=>(i/168-.5)*4.32;
  const rim=(inner:boolean)=>sheet(root,inner?'Arachnoid edge':'Dural edge',
    inner?0xbbdcd9:0xe9cba7,1,168,3,(i,j)=>{
      const a=angle(i),r=roof(a,cut)+(inner?-.46+.15*j:.05+.42*j);
      return xyz(a,r,cut+.09*sin(j*1.04));
    });
  rim(false);
  const border=rim(true);
  const csf=sheet(root,'Subarachnoid fluid at cut',0x82a6b2,.32,168,4,(i,j)=>{
    const a=angle(i),r=roof(a,cut)-.39-2.3*j;
    return xyz(a,r,cut-.18);
  });
  const dura=sheet(root,'Dura',0xf1d8b6,.13,168,44,(i,j)=>{
    const a=angle(i),z=cut-j*1.52;
    return xyz(a,roof(a,z)+.65,z);
  });
  dura.renderOrder=3;dura.material.roughness=.72;
  const veil=sheet(root,'Arachnoid',0x9cc6cb,.085,168,44,(i,j)=>{
    const a=angle(i),z=cut-j*1.52;
    return xyz(a,roof(a,z)-.26,z);
  });
  veil.material.roughness=.67;
  const inner=[border,veil,csf].map(m=>flex(m,keys,(x,y,z,t)=>{
    const a=Math.atan2(x-mid,y-cy);
    return xyz(a,hypot(x-mid,y-cy)-depth(a,z,t),z);
  }));
  const sinus=sheet(root,'Superior sagittal sinus',0x535e86,1,3,53,(i,j)=>{
    const z=cut-j*1.25;
    const [dx,dy]=[[-3.6,1.24],[3.6,1.24],[0,-4.5],[-3.6,1.24]][i];
    return [mid+dx,cy+roof(0,z)+dy,z];
  });
  sinus.material.roughness=.59;
  const idx=Array.from(sinus.geometry.index!.array);
  idx.push(0,2,1,212,213,214);sinus.geometry.setIndex(idx);
  const falx=sheet(root,'Falx cerebri',0xe5c7ac,.86,28,9,(i,j)=>{
    const z=cut-i*2.26;
    return [mid+.08*sin(i*.6+j*.28),cy+roof(0,z)-3.7-j*3.08,z];
  });
  const bow=flex(falx,keys,(x,y,z,t)=>[x-(t===1?2.4:t===.75?.54:0)*(1-ease(1669,1702,y)),y,z]);
  return (t:number)=>{for(const tick of inner)tick(t);bow(t)};
}

// The outer surface of the crescent
// stays on the dura and only the inner wall and coronal face grow inwards.
function collection(root:T.Group){
  const n=112,m=41;
  const clot=sheet(root,'Subdural blood',0xffffff,1,n,2*m+1,(i,j)=>{
    const a=.061+(2.12-.061)*i/n,z=cut-Math.abs(j<=m?m-j:j-m-1)*1.64;
    return xyz(a,roof(a,z)+(j<=m?.035:-.005),z);
  });
  const g=clot.geometry,attr=g.attributes.position,colour=new T.BufferAttribute(new Float32Array(attr.count*4),4);
  const weights=keys.map(()=>new Float32Array(attr.count));
  for(let k=0;k<attr.count;k++){
    const a=Math.atan2(attr.getX(k)-mid,attr.getY(k)-cy),z=attr.getZ(k);
    const i=k%(n+1),j=Math.floor(k/(n+1));
    const mottled=.5+.21*sin(i*.29+2*sin(j*.6))+.18*sin(.39*j+.73*i)+.11*rand(k);
    const c=new T.Color(0x78172a).lerp(new T.Color(0xcd4238),mottled);
    if(j===m||j===m+1)c.setHex(j===m?0x932132:0xbc3b37).multiplyScalar(.99+.065*sin(i*.74+j*.14));
    colour.setXYZW(k,c.r,c.g,c.b,0);
    for(let l=1;l<keys.length;l++)weights[l][k]=depth(a,z,keys[l]);
  }
  g.setAttribute('color',colour);
  clot.material.alphaTest=.04;clot.material.roughness=.62;
  const move=flex(clot,keys,(x,y,z,t)=>{
    const a=Math.atan2(x-mid,y-cy),r=hypot(x-mid,y-cy);
    return xyz(a,r-(r<roof(a,z)?depth(a,z,t):0),z);
  });
  return (t:number)=>{
    move(t);clot.visible=t>0;
    const i=Math.min(3,Math.floor(4*t)),f=4*t-i;
    for(let k=0;k<attr.count;k++)colour.setW(k,Math.min(1,4*T.MathUtils.lerp(weights[i][k],weights[i+1][k],f)));
    colour.needsUpdate=true;
  };
}

function veins(root:T.Group){
  const bed=new Fibres();
  const point=(a:number,z:number,h=-1.04)=>v(...xyz(a,roof(a,z)+h,z));
  // Follow the actual crowns, not a concentric arc floating over the brain.
  // Interpolate across sulci. Every tributary starts on its parent curve.
  // Radial depths below the envelope in mm, pre-sampled by ray intersection
  // on the clipped FJ cortex. Each row contains nine trunk landmarks and
  // five three-point tributaries. Limit depth across deep sulci to 3.4 mm.
  const offsets=[
    [1.979,1.383,3.4,3.208,2.37,1.31,3.4,2.773,3.4,1.373,3.4,2.734,3.4,3.4,3.32,2.822,1.07,1.027,2.832,3.184,2.349,0.996,2.148,2.116],
    [3.4,2.476,2.037,2.947,2.781,3.008,3.13,3.227,3.4,1.95,2.582,2.526,1.531,3.4,2.238,2.868,3.4,3.4,2.207,2.964,1.126,3.4,3.4,3.4],
    [3.4,2.092,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,2.381,2.783,2.914,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4],
    [1.91,2.047,3.4,3.235,3.4,0.95,1.613,3.4,2.066,3.4,2.228,2.943,3.4,3.4,3.4,3.348,0.95,0.95,3.4,2.365,2.082,2.655,2.314,2.226],
    [2.734,2.292,1.441,2.886,3.4,3.058,2.752,3.047,3.4,1.796,3.4,3.4,1.599,3.4,1.939,2.629,3.4,3.4,3.4,2.318,1.627,3.053,3.4,3.4],
    [3.4,1.988,3.059,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,2.542,2.701,2.802,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4,3.4],
  ];
  // Keep the first two points at the dural entry, with an exposed bridge.
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const row=offsets[j+(s===1?3:0)];
    const torn=j===0&&s===1,z=torn?-17.8:-21-17*j;
    const nodes=[torn?point(.164,z,-.08):point(s*.023,z,.05),
      point(s*(torn?.25:.15),z-1.4,-.5)];
    for(let k=0;k<9;k++){
      const a=.32+.137*k;
      nodes.push(point(s*a,z-4-2.2*k-1.8*sin(k*1.57+s*1.4*j),-row[k]));
    }
    bed.add(nodes,torn?1.54:1.08,.25,44,9);
    const parent=new T.CatmullRomCurve3(nodes);
    for(let i=0;i<5;i++){
      const start=parent.getPointAt(.26+i*.124);
      const a=Math.atan2(start.x-mid,start.y-cy),k=i%2?1:-1;
      const end=Math.min(cut-1.1,start.z+7.2*k);
      const path=[start,point(a+.055*s,start.z+(end-start.z)*.53,-row[9+i*3]),
        point(a+.15*s,end-.65,-row[10+i*3]),point(a+.21*s,end,-row[11+i*3])];
      bed.add(path,.47,.12,12,6);
    }
  }
  const tree=bed.mesh(root,pigment(0x535882));tree.name='Cortical veins';
  const follow=flex(tree,keys,warp);
  const anchor=new Fibres().add([point(.164,-17.8,-.08),point(.122,-17.8,.02),
    point(.074,-18.6,.07),point(.025,-19,-.11)],1.55,1.76,14,12).mesh(root,pigment(0x51547c));
  anchor.name='Bridging vein at dural sinus';
  const recoil=flex(anchor,keys,(x,y,z)=>[x-4.8*ease(1.4,10.6,x),y,z-.7*ease(1.4,10.6,x)]);
  return (t:number)=>{follow(t);recoil(t)};
}

export const mechanism:Mechanism={
  title:['Akut subdural hematom','Acute subdural haematoma'],
  kind:'change',atlas:true,eye:[.26,.49,1],center:[mid,1651,-37],size:[161,146],
  note:[
    'Erişkin beyninin koronal kesitinde olası bir seyir. Kafatası kaldırıldı. Zarlar, venler ve kan birikimi atlas yüzeylerine göre modellenmiştir. Süre, kalınlık ve yer değiştirme temsilîdir.',
    'One possible course in a coronal cut of an adult brain. The skull is removed. Membranes, veins and blood are modelled against atlas surfaces. Timing, thickness and displacement are illustrative.',
  ],
  sources:[
    ['MSD Manual Professional · Traumatic brain injury','https://www.msdmanuals.com/professional/injuries-poisoning/traumatic-brain-injury-tbi/traumatic-brain-injury-tbi'],
    ['Parasagittal bridging veins · Surgical anatomy','https://pmc.ncbi.nlm.nih.gov/articles/PMC10238814/'],
    ['Imaging for the diagnosis and management of traumatic brain injury','https://pmc.ncbi.nlm.nih.gov/articles/PMC3026928/'],
  ],
  steps:[
    step(0,[7.948016,1711.64434,-16.576885],'Sağlam köprü veni','Intact bridging vein',
      'Sol beyin yüzeyindeki venler kanı bir köprü veniyle üst sagittal sinüse taşır. Bu bölgede dura ve araknoid birbirine yaslanır.',
      'Veins on the left cerebral surface drain through a bridging vein into the superior sagittal sinus. Here the dura and arachnoid lie against one another.'),
    step(.25,[12.8,1707.7,-14.33],'Köprü veni yırtılır','The bridging vein tears',
      'Travmada beyin kafatasına göre aniden hareket edebilir. Bu örnekte gerilen köprü veni sinüse yakın bir noktada yırtılır ve kan sızmaya başlar.',
      'During trauma the brain may move abruptly relative to the skull. In this example the stretched vein tears near the sinus and begins to bleed.'),
    step(.5,[36,1696,-14.33],'Kan yüzey boyunca yayılır','Blood spreads over the convexity',
      'Kan dura ile araknoid sınırındaki dokuyu ayırarak hilal biçiminde birikir. Korteksin oluklarına girmez ve burada orta hattaki falksı aşmaz.',
      'Blood separates tissue at the dural–arachnoid interface, forming a crescent. It stays out of the cortical sulci and, here, does not cross the midline falx.'),
    step(.75,[46,1665,-14.33],'Sol yarımküre bası altında','Left hemisphere compression',
      'Genişleyen hematom, altındaki kıvrımları yassılaştırır. Sol yarımküre içeri doğru itilir ve aynı taraftaki lateral ventrikül daralmaya başlar.',
      'The expanding haematoma flattens the underlying gyri. It pushes the left hemisphere inwards and begins to narrow the left lateral ventricle.'),
    step(1,[-7.9,1647,-14.19],'Orta hat sağa kayabilir','The midline may shift right',
      'Bu örnekte bası arttıkça lateral ventriküller arasındaki septum hastanın sağına kayar. Üstte sinüsün dura içindeki konumu sabit kalır.',
      'With greater mass effect, the septum between the lateral ventricles shifts towards the patient’s right in this example. The sinus above stays anchored in the dura.'),
  ],
  build(root,parts){
    const ticks:Array<(t:number)=>void>=[];
    const groups=new Map<string,T.Mesh[]>();
    for(const [id,m] of parts){
      const n=Number(id.slice(2));
      if(n>3000)continue;
      const key=[1767,1814,1730].includes(n)?'Ventricles':n===1832?'Septum':
        [1742,1758,1806,1750,1751,1756,1804].includes(n)?'White matter':
        [1754,1802,1757,1805,1776,1823,1782,1827,1759,1807,1770,1817].includes(n)?'Deep structures':'Cortex';
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key)!.push(m);
    }
    for(const [key,meshes] of groups){
      const tone=key==='Cortex'?0xd59380:key==='White matter'?0xf1d2a7:
        key==='Ventricles'?0x326477:key==='Septum'?0xe9bb9a:0xb77e72;
      ticks.push(anatomyCut(root,key,meshes,tone));
    }
    ticks.push(membranes(root),veins(root),collection(root));
    return progress=>{
      const i=Math.min(3,Math.floor(progress*4));
      const t=(i+ease(0,1,progress*4-i))/4;
      for(const update of ticks)update(t);
    };
  },
};
