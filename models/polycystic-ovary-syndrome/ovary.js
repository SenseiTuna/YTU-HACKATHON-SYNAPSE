import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {center,cycleAt,outline,stigma,tau} from './cycle.js';
import {cohort,selectedFollicle} from './follicle.js';
import {surface,tint,tissue} from './tissue.js';

const ivory=tint(0xffe0d5), coat=tint(0xe5a9ab), rim=tint(0xbb7486);
const violet=tint(0x9d5d81), outside=tint(0x6dbfc6);
const steps=232;

function capsule(group,palette,pits) {
  const rows=34;
  const cortex=surface(group,palette.material(0,{pits,vertexColors:true}),steps,rows,'ovary');
  const tones=[0xb06b81,0xd78592,0xd99392,0xe8ab9f,0xb16b72].map(tint);
  const edge=surface(group,palette.material(0,{vertexColors:true}),steps,6,'ovary');
  const shell=surface(group,palette.material(0x85e0ed,{transparent:true,shell:true,gloss:true}),steps,21);
  const back=surface(group,palette.material(0x75506c),steps,21,'ovary');
  shell.mesh.renderOrder=2;
  const [x,y]=center;
  function update(lead) {
    const gap=lead?.gap??0;
    for(let i=0;i<=steps;i++) {
      const u=i/steps;
      const theta=stigma+tau*u;
      const spread=gap*(1-2*u)**9;
      const a=theta+spread;
      const dx=Math.cos(a),dy=Math.sin(a);
      const r=outline(a,lead);
      const inner=lead ? lead.radius*(.851-.30*lead.luteal) : .00001;
      for(let j=0;j<rows;j++){
        const f=j/(rows-1), pos=inner+f*(r-inner);
        const px=x+dx*pos,py=y+dy*pos;
        const axis=Math.hypot(.65*(px+.23),1.42*(py+.09));
        const grain=Math.sin(13*py-3*px+2*Math.cos(px*6))+.6*Math.cos(py*28+4*px);
        const z=-.012+(.011*grain-.016*Math.exp(-axis*axis))*(1-f**6);
        const tone=tones[axis<.54?0:axis<.86?1:f<.84?2:f<.965?3:4];
        cortex.set(i,j,px,py,z,tone);
      }
      // Section through tunica albuginea and superficial cortex.
      const width=Math.min(.072,(r-inner)*.27);
      edge.set(i,0,x+dx*(r-width),y+dy*(r-width),-.006,violet);
      edge.set(i,1,x+dx*(r-width*.78),y+dy*(r-width*.78),.014,rim);
      edge.set(i,2,x+dx*(r-width*.47),y+dy*(r-width*.47),.026,ivory);
      edge.set(i,3,x+dx*(r-width*.07),y+dy*(r-width*.07),.031,coat);
      edge.set(i,4,x+dx*(r+.013),y+dy*(r+.013),.004,outside);
      edge.set(i,5,x+dx*r,y+dy*r,-.026,violet);
      for(let j=0;j<=20;j++) {
        const b=j*Math.PI/40;
        const k=Math.cos(b);
        const t=theta+spread*Math.max(0,1-j/4);
        const R=j>=4 ? outline(theta,lead) : outline(t,lead);
        const px=(x+R*Math.cos(t))*k;
        const py=(y+R*Math.sin(t))*k-.1*(1-k);
        const z=Math.sin(b)*1.09;
        shell.set(i,j,px,py,z);
        back.set(i,j,px,py,-z-.012);
      }
    }
    for(const grid of [cortex,edge,shell,back]) grid.finish();
  }
  return {update,glass:shell.mesh.material.uniforms.alpha};
}

// Hilum and tortuous medullary branches. A small part of the vascular pedicle
// remains outside the inferior border, preserving orientation during rotation.
function vessels(group,palette,ovulatory) {
  const tree=[
    [.050,[[-1.98,-1.61],[-1.64,-1.49],[-1.38,-1.25],[-1.05,-.91],[-.96,-.53],[-.69,-.31],[-.50,-.184]]],
    [.033,[[-1.04,-.88],[-.89,-.71],[-.64,-.63],[-.49,-.48],[-.18,-.41],[.07,-.23],[.128,-.275]]],
    [.028,[[-.94,-.505],[-1.16,-.4],[-1.18,-.212],[-1.056,-.015],[-1.13,.19],[-1.26,.29]]],
    [.035,[[-.51,-.197],[-.58,-.052],[-.4,.132],[-.126,.141],[-.026,.331],[-.114,.506]]],
    [.021,[[-.52,-.14],[-.783,.08],[-.783,.26],[-.63,.36],[-.71,.49]]],
    [.018,[[-1.16,-.31],[-1.26,-.35],[-1.397,-.302]]],
    [.018,[[-.69,-.31],[-.791,-.315],[-.916,-.13],[-.80,-.08]]],
    [.017,[[-.30,.14],[-.45,.256],[-.375,.388],[-.48,.51]]],
    [.016,[[-1.09,.081],[-.933,.24],[-1.046,.457]]],
    [.016,[[-.42,-.46],[-.531,-.613],[-.44,-.74]]],
    [.014,[[-1.05,-.75],[-.87,-.77],[-.815,-.932]]],
    [.019,[[-.692,-.317],[-.308,-.162],[-.13,-.235],[.027,-.086]]],
    [.018,[[.02,-.231],[.17,-.436],[.33,-.499],[.395,-.604]]],
  ];
  if (!ovulatory) tree.push(
    [.024,[[.076,-.224],[.29,-.22],[.494,-.112],[.68,.024],[.841,.174],[1.07,.172]]],
    [.02,[[.50,-.108],[.487,.137],[.38,.22],[.508,.397]]],
    [.018,[[.309,-.203],[.482,-.31],[.56,-.486],[.788,-.56]]],
    [.013,[[.808,.15],[.794,.29],[.947,.425]]],
    [.013,[[.98,.17],[1.115,.06],[1.085,-.091],[1.262,-.347]]],
  );
  const parent=[-1,0,0,0,3,2,0,3,2,1,0,0,1,1,13,13,13,13];
  const roots=[];
  const nearest=(points,target)=>points.reduce((a,b)=>
    a.distanceToSquared(target)<b.distanceToSquared(target)?a:b);
  for (let side=0;side<2;side++){
    const banks=[];
    const parts=[];
    for(const [i,[r,path]] of tree.entries()) {
      const curve=new T.CatmullRomCurve3(path.map(([x,y],j)=>new T.Vector3(
        x+side*(r*1.97),y-side*r*1.10,.009+.007*Math.sin(j*1.7+i*.8)-.026*(j===path.length-1))));
      const n=path.length*9;
      const points=[];
      for(let j=0;j<=n;j++) {
        const v=curve.getPointAt(j/n);
        const k=j/n*path.length*4.4+i*9+side;
        points.push(v.add(new T.Vector3(Math.sin(k),.74*Math.cos(k),.19*Math.sin(2*k)).multiplyScalar(r*.75)));
      }
      // Attach after tortuosity is applied, including on the venous side.
      if(i)points[0]=nearest(banks[parent[i]],points[0]).clone();
      const branch=new T.CatmullRomCurve3(points);
      banks.push(branch.getSpacedPoints(n));
      if(!side && i)roots.push(...banks[i]);
      const geom=new T.TubeGeometry(branch,n,r*(side?1.08:.95),9,false);
      const attr=geom.attributes.position;
      for(let j=0;j<=n;j++){
        const v=branch.getPointAt(j/n);
        for(let k=0;k<10;k++){
          const index=j*10+k;
          const p=new T.Vector3().fromBufferAttribute(attr,index).lerp(v,(j/n)**2*.65);
          attr.setXYZ(index,p.x,p.y,p.z);
        }
      }
      geom.computeVertexNormals();
      parts.push(geom);
    }
    const mesh=new T.Mesh(mergeGeometries(parts),palette.material(side?0x736385:0xb0394d,{gloss:true}));
    mesh.userData.pick='ovary';
    group.add(mesh);
  }
  return corticalBranches(group,palette,roots,cycleAt(0,ovulatory).follicles,ovulatory);
}

// Cut arterioles approach each theca from the medullary side. The antrum
// and granulosa remain free of vessels. A precomputed attachment on the
// parent and a polar attachment on the follicle survive growth and atresia.
function corticalBranches(group,palette,roots,samples,ovulatory) {
  const rows=7, steps=30;
  const networks=samples.concat(ovulatory?[[...center,.2]]:[]).map(([x,y],i)=>{
    const lead=i===samples.length;
    const root=roots.reduce((best,p)=>{
      const d=(p.x-x)**2+(p.y-y)**2;
      return d<best.d?{p,d}:best;
    },{d:Infinity}).p;
    const start=Math.atan2(root.y-y,root.x-x);
    const grid=surface(group,palette.material(0xa3384e),steps,rows);
    const grid2=surface(group,palette.material(0x9d3942),steps,rows);
    const updateBranch=(g,sign,r,phase)=>{
      for(let j=0;j<=steps;j++){
        const s=j/steps, w=Math.max(0,(s-.40)/.60);
        const reach=lead?(sign>0?2.80:1.69):1.21+.29*Math.cos(i*7+sign);
        const a=start+sign*reach*w;
        const skin=lead?1+.011*Math.cos(a*11):.968+.028*Math.cos(2*(a-i*2.4-.73));
        const k=Math.min(1,s/.4), turn=.017*Math.sin(k*Math.PI)*Math.sin(11*k+3*i);
        const dist=r*skin+.003;
        const px=root.x+(x+dist*Math.cos(a)-root.x)*k-turn*Math.sin(a);
        const py=root.y+(y+dist*Math.sin(a)-root.y)*k+turn*Math.cos(a);
        const pz=root.z*(1-k)+k*(.013+.003*Math.sin(a*19)+r*(lead?.028+.022*phase:.055));
        const size=(lead?.010:.0065)*(1-.8*w);
        const tangent=a+(w>0?Math.PI/2:0);
        for(let m=0;m<rows;m++){
          const theta=tau*m/(rows-1);
          g.set(j,m,px-size*Math.sin(tangent)*Math.cos(theta),
            py+size*Math.cos(tangent)*Math.cos(theta),pz+size*Math.sin(theta));
        }
      }
      g.finish();
    };
    return (follicles,dominant)=>{
      const r=lead?dominant.radius:follicles[i][2];
      for(const [g,k] of [[grid,-1],[grid2,1]])updateBranch(g,k,r,dominant?.luteal??0);
    };
  });
  return (follicles,lead)=>networks.forEach(draw=>draw(follicles,lead));
}

export function ovary(ovulatory=true) {
  const palette=tissue();
  const group=new T.Group(), section=new T.Group();
  group.add(section);
  section.rotation.set(-.21,-.13,-.029);
  const targets=Object.fromEntries(['ovary','follicles','dominant','oocyte','luteum'].map(k=>[k,new T.Vector3()]));
  const pits=cycleAt(0,ovulatory).follicles.map(()=>new T.Vector3());
  const outer=capsule(section,palette,pits);
  const branches=vessels(section,palette,ovulatory);
  const small=cohort(section,palette,pits.length);
  const selected=ovulatory?selectedFollicle(section,palette):null;
  let last;
  function update({view,glass,mono}) {
    outer.glass.value=glass*.52;
    palette.mono.value=Number(mono);
    if (last===view.t) return;
    const {follicles,lead,magnification}=cycleAt(view.t,ovulatory);
    if (last===undefined||lead) outer.update(lead);
    last=view.t;
    section.scale.setScalar(magnification);
    follicles.forEach(([x,y,r],i)=>pits[i].set(x,y,r*.753+.014));
    small(follicles);
    branches(follicles,lead);
    targets.ovary.set(-.56,.44,0);
    targets.follicles.set(follicles[2][0],follicles[2][1],0);
    if (lead) {
      palette.leadPosition.value.set(...center,lead.radius*.931);
      const cell=selected(lead);
      targets.dominant.set(center[0],center[1]-.25*lead.radius,0);
      targets.oocyte.set(cell.x,cell.y,cell.z);
      targets.luteum.set(center[0]+.51*lead.radius,center[1]-.21*lead.radius,.11);
    } else {
      const [x,y]=follicles[14];
      for(const key of ['dominant','oocyte','luteum'])targets[key].set(x,y,0);
    }
    for(const v of Object.values(targets))v.applyEuler(section.rotation).multiplyScalar(magnification);
  }
  return {group,targets,update};
}
