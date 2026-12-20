import * as T from 'three';
import {V,PI,TAU,cos,sin,patch,tube} from './surface.js';
import {smooth} from './narrative.js';
import {lumen} from './section.js';

const gold=0xffba22,teal=0x9cffe9;
const bright={light:.88,shine:.47,rough:.12};
const wave=t=>t-Math.floor(t);
const lerp=(a,b,t)=>a+(b-a)*t;

// Original folded chain, carrier and sugar pictograms. Their shapes are
// deliberately different from those of the anatomical surfaces.
function chain(parent,kit,color=gold){
  const g=new T.Group();
  parent.add(g);
  const knots=[[-.122,.038,0],[-.051,-.027,.018],[.027,.028,0],[.112,-.027,.018]];
  kit.put(g,'Bilirubin',tube(knots,.029,14,6),color,'bilirubin',bright);
  for(const p of knots)kit.oval(g,'Bilirubin fold',p,[.049,.047,.045],color,'bilirubin',bright);
  return g;
}
function carrier(parent,kit){
  const g=new T.Group();
  parent.add(g);
  for(const [i,[x,y,a]] of [[-.149,.029,.43],[.002,.132,-.23],[.157,.027,-.58]].entries()){
    const c=kit.oval(g,'Albumin domain',[x,y,0],[.105,.157,.093],i===1?0x658ef7:0x58bfff,
      'albumin',{light:.25,shine:.59,rough:.47});
    c.rotation.z=a;
  }
  return g;
}
function sugar(parent,kit,side){
  const g=new T.Group();
  parent.add(g);
  kit.put(g,'Glucuronide ring',new T.TorusGeometry(.092,.026,8,6),teal,'enzyme',bright);
  kit.put(g,'Glucuronide linkage',tube([[0,side*.068,0],[0,side*.133,0]],.014,5),teal,'enzyme',bright);
  return g;
}
const reaction=new V(.455,-.303,.273);

// A single tracer is followed through both fields. Blood transport and
// uptake are matched. Only the intracellular wait and release times differ.
export function route(t,affected){
  const carried=smooth(t,.287,.444);
  const uptake=smooth(t,.445,.555);
  const release=affected?.756:.614,arrival=affected?.856:.697;
  const exit=smooth(t,release,arrival);
  const bile=smooth(t,arrival,.978);
  const fx=lerp(-1.53,.214,carried);
  const fy=1.26-.315*carried+.114*sin(PI*carried);
  const x=lerp(fx,reaction.x,smooth(t,.486,.555))+.327*exit-2.22*bile;
  const y=lerp(lerp(fy,reaction.y,uptake),lumen(x),exit);
  return {x,y,z:.371-.318*exit,carried,uptake,exit};
}

// Trace only the last fraction of a second of travel. The taper collapses
// at rest, so there is never a continuous line from blood to bile.
function trail(parent,affected){
  const count=18;
  const geometry=new T.PlaneGeometry(1,1,count,1);
  const position=geometry.attributes.position;
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{color:{value:new T.Color()}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 color;
      varying vec2 st;
      void main(){
        gl_FragColor=vec4(color,st.x*(1.-abs(st.y-.5))*.81);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,mat);
  mesh.name='Tracer history';
  mesh.renderOrder=6;
  mesh.frustumCulled=false;
  parent.add(mesh);
  return (t,mono)=>{
    mesh.visible=t>.284&&t<.99;
    if(!mesh.visible)return;
    mat.uniforms.color.value.set(mono?0xffffff:t>.59?teal:gold);
    const at=i=>route(t-.045*(1-i/count),affected);
    for(let i=0;i<=count;i++){
      const p=at(i),a=at(i-1),b=at(i+1);
      const dx=b.x-a.x,dy=b.y-a.y;
      const r=.044*(i/count)/Math.max(.008,Math.hypot(dx,dy));
      position.setXYZ(i,p.x-r*dy,p.y+r*dx,p.z-.01);
      position.setXYZ(i+count+1,p.x+r*dy,p.y-r*dx,p.z-.01);
    }
    position.needsUpdate=true;
  };
}

function traveller(parent,kit,affected){
  const trace=trail(parent,affected);
  const albumin=carrier(parent,kit);
  const pigment=new T.Group();
  parent.add(pigment);
  chain(pigment,kit);
  const sugars=[sugar(pigment,kit,1),sugar(pigment,kit,-1)];
  const protein=new T.Group();
  parent.add(protein);
  protein.position.copy(reaction);
  protein.position.z=-.052;
  for(let i=0;i<4;i++){
    const a=PI*i/2+.3;
    kit.oval(protein,'UGT1A1 • active site',[.249*cos(a),.217*sin(a),0],
      [.102,.134,.1],0x9277d7,'enzyme',{shine:.6}).rotation.z=a;
  }
  const state={albumin,pigment,sugars,protein};
  function update(t,mono){
    trace(t,mono);
    const {x,y,z,carried,uptake,exit}=route(t,affected);
    const release=smooth(t,.432,.507);
    const depart=smooth(t,.448,.614);
    const ax=lerp(-1.53,.214,carried)+depart*3.63;
    const ay=1.315-.315*carried+.114*sin(PI*carried)+.371*depart;
    albumin.position.set(ax,ay,.231);
    albumin.scale.setScalar(1.12*smooth(t,.217,.287)*(1-smooth(t,.581,.614)));
    albumin.visible=t>.217&&t<.613;
    // Free pigment crosses a fenestra at x=.214. The protein stays in plasma.
    pigment.position.set(x,y,z);
    pigment.visible=t>.251;
    pigment.scale.setScalar(smooth(t,.251,.284)*(1.25+.46*uptake-.74*exit));
    const tangent=Math.atan((lumen(x+.01)-lumen(x-.01))/.02);
    pigment.rotation.z=-.27*sin(PI*carried)-.18*sin(PI*release)+(PI*.5+tangent)*exit;
    for(const [j,hex] of sugars.entries()){
      const start=affected?.658+j*.042:.545+j*.025;
      const join=smooth(t,start,start+(affected?.05:.038));
      const sign=j?1:-1;
      hex.visible=t>start;
      hex.position.set(sign*.079,sign*(.175+.131*(1-join)),.01);
      hex.scale.setScalar(smooth(t,start,start+.015));
    }
    protein.rotation.z=.54*smooth(t,.544,.68);
    state.exit=exit;
    state.uptake=uptake;
    state.bound=t>=.285&&t<.445;
  }
  return {state,update};
}

export function transport(group,kit,affected){
  const {put,oval}=kit;
  const specimen=traveller(group,kit,affected);
  // A sessile Kupffer cell takes up the example erythrocyte.
  const macrophage=patch(58,28,(u,v)=>{
    const a=TAU*u,b=PI*v;
    const r=sin(b)*(1+.078*sin(7*a+2*b)+.054*sin(13*a+4*b)+.044*cos(21*b));
    return [-2.049+.629*cos(a)*r,1.245+.494*sin(a)*r,-.065+.498*cos(b)];
  });
  put(group,'Kupffer cell',macrophage,0xa96075,'erythrocyte',{rough:1.51,shine:.51});
  oval(group,'Kupffer cell nucleus',[-2.258,1.078,.344],[.228,.138,.107],0x624171,'erythrocyte');
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    const pts=[.76,.98,1.16].map((r,j)=>[-2.049+.594*cos(a+.066*j)*r,
      1.245+.439*sin(a+.036*j)*r,.174-.088*j]);
    put(group,'Macrophage process',tube(pts,.033,9),0xbd7683,'erythrocyte');
  }
  const disk=patch(43,27,(u,v)=>{
    const a=TAU*u,b=PI*v,r=sin(b);
    return [.343*r*cos(a),.343*r*sin(a),cos(b)*(.061+.162*r*r)];
  });
  const blood=Array.from({length:7},()=>put(group,'Erythrocyte',disk,0xd3424b,'erythrocyte',{shine:.57}));
  const swallowed=put(group,'Erythrophagocytosis',disk,0xf65a55,'erythrocyte',{shine:.64});
  const heme=put(group,'Haem ring',new T.TorusGeometry(.146,.037,8,8),0xff8f50,'heme',bright);
  const iron=oval(group,'Haem centre',[0,0,0],[.054,.054,.05],0xda8264,'heme');
  const biliverdin=chain(group,kit,0x9fe99a);
  const cargo=Array.from({length:16},(_,i)=>{
    const complex=carrier(group,kit);
    const attached=chain(complex,kit);
    attached.position.set(0,-.049,.087);
    attached.scale.setScalar(1.22);
    return {complex,attached,index:i};
  });
  const outputs=Array.from({length:5},()=>{
    const g=chain(group,kit);
    for(const s of [-1,1]){
      const hex=sugar(g,kit,s);
      hex.position.set(-s*.079,-s*.175,0);
    }
    g.rotation.z=PI*.5;
    return g;
  });
  function update(view){
    const {t,load,maturation}=view;
    // Additional turnovers in the newborn repeat the production sequence
    // without sending more than one highlighted tracer through the cell.
    const extra=affected&&t>.295;
    const event=extra?t-(t<.473?.174:.351):t;
    const engulf=smooth(event,.122,.213);
    swallowed.position.set(-1.597-.398*engulf,1.853-.445*engulf,.458);
    swallowed.rotation.set(.54-.48*engulf,-.44+.62*engulf,.28);
    swallowed.scale.setScalar((extra?.859*smooth(event,.121,.14):1.086)*(1-smooth(event,.168,.219)));
    swallowed.visible=event<.219;
    heme.position.set(-1.993,1.393,.486);
    iron.position.copy(heme.position);
    heme.visible=iron.visible=event>.186&&event<.249;
    heme.scale.setScalar(smooth(event,.186,.218)*(1-smooth(event,.237,.249)));
    biliverdin.visible=event>.229&&event<.274;
    biliverdin.position.set(-1.993+.463*smooth(event,.231,.27),1.39-.13*smooth(event,.231,.27),.462);
    biliverdin.scale.setScalar(smooth(event,.229,.249)*(1-smooth(event,.259,.274)));
    specimen.update(t,view.mono);
    blood.forEach((cell,i)=>{
      const x=-4.26+8.52*wave((i+.188*cos(2.418*i))/7+.793*t+.233);
      const behind=1-smooth(Math.abs(x+2.04),.35,.91);
      cell.position.set(x,1.736+.096*sin(3*x+i)+.063*behind,-.104+.168*cos(i+x)-.314*behind);
      cell.rotation.set(.861+.327*sin(2*x+i),.548*cos(i+x),.41*sin(x+i));
      cell.scale.setScalar(1-smooth(Math.abs(x),3.83,4.26));
    });
    // Each rising complex is still albumin-bound. Their population represents
    // a pool, not a measured concentration or a count of individual molecules.
    cargo.forEach(({complex,attached,index:i})=>{
      const row=i%2;
      const x=-4.14+8.28*wave(.137+(i+.073*cos(11*i))/16+.79*t);
      const height=1.016+.363*row+.057*sin(3*x+i);
      const available=affected?smooth(load,i*.048,i*.048+.21):0;
      const base=(i%6===0||affected&&i===9)?.879:0;
      const handoff=extra&&event>.256&&event<.337&&i===(t<.473?13:11);
      const clearance=handoff?smooth(event,.256,.283):
        smooth(x,-1.52,-1.247)+(1-smooth(x,-2.927,-2.67));
      const near=specimen.state.albumin;
      const room=near.visible?smooth(Math.hypot(x-near.position.x,height-near.position.y),.19,.53):1;
      const size=Math.max(base,.899*available)*clearance*room*(1-smooth(Math.abs(x),3.81,4.14));
      complex.visible=size>.012;
      complex.position.set(x,height,-.086+.095*sin(4*x+i));
      if(handoff){
        complex.position.y-=.12*(1-smooth(event,.278,.337));
        complex.position.z+=.422*(1-smooth(event,.278,.337));
      }
      attached.visible=!handoff||event>.266;
      complex.scale.setScalar(size);
      complex.rotation.z=.121*sin(4*x+i);
    });
    outputs.forEach((g,i)=>{
      const x=4.2-8.4*wave(.033+i/5+1.266*t);
      const strength=!affected||i%2===0?1:maturation;
      const lead=specimen.state.pigment.position;
      const room=smooth(Math.hypot(x-lead.x,lumen(x)-lead.y),.27,.612);
      g.scale.setScalar(.698*strength*room*(1-smooth(Math.abs(x),3.83,4.2)));
      g.visible=g.scale.x>.016;
      g.position.set(x,lumen(x),-.072);
    });
  }
  return {update,...specimen.state,state:specimen.state,swallowed,heme,cargo,outputs,action:reaction};
}
