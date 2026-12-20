import * as T from 'three';
import {V,PI,sin,cos,tau,patch} from './tissue.js';
import {serosa} from './pelvis.js';
import {ovarianPoint} from './adnexa.js';

// All footprint coordinates are parametric coordinates on the posterior
// peritoneum. The focus stays superficial and never traverses the myometrium.
export const focusSite=(a=0,b=0,h=0)=>{
  const p=serosa(.436+a*.051,-.145+b*.132);
  p.x+=h;
  return p;
};
const edge=a=>1+.093*sin(3*a)+.096*cos(5*a+1.1)+.053*sin(9*a);
const spots=[
  [0,.18,.41,.14],[-.534,.27,.297,.088],[.457,-.32,.321,.111],
  [.569,.373,.242,.075],[-.343,-.493,.246,.072],[-.889,-.151,.124,.049],
  [.09,-.71,.162,.064],[.839,-.122,.112,.045],
];

export function makeFocus({kit,targets},ovary,variant){
  const {put}=kit;
  const attachments=[];
  targets.lesion=focusSite(0,.68,.103);
  targets.flare=focusSite(1.14,0,.056);
  targets.adhesion=new V();
  const opt={target:'lesion',grain:1.17};
  const plaque=put('Superficial peritoneal focus',patch(75,32,(u,v)=>{
    const a=tau*u;
    const r=v*edge(a);
    return focusSite(r*cos(a),r*sin(a),.004+(.054+.015*sin(a*5)*v+.006*cos(v*34))*(1-v*v));
  }),0x602139,opt);
  const nodules=spots.map(([a,b,width,h],i)=>{
    const center=focusSite(a,b,.029);
    const shell=patch(32,13,(u,v)=>{
      const r=width*edge(tau*u+i)*v;
      return focusSite(a+r*cos(tau*u),b+r*sin(tau*u),.011+h*Math.sqrt(1-v*v)).sub(center);
    });
    const m=put('Peritoneal vesicle',shell,[0x5f1328,0xb5353e,0x7a1426,0xac3233][i%4],
      {...opt,shine:.88});
    m.position.copy(center);
    return m;
  });

  const edema=put('Local peritoneal reaction',patch(72,28,(u,v)=>{
    const a=tau*u,r=(.84+.532*v)*edge(a);
    return focusSite(r*cos(a),r*sin(a)*.85,.005+.066*sin(PI*v)*(.81+.17*sin(4*a)));
  }),0xf36346,{...opt,target:'flare',alpha:.75,order:4});
  const vessels=[];
  for(let j=0;j<11;j++){
    const a=tau*j/11;
    const g=patch(26,4,(u,v)=>{
      const r=1.02+u*(.52+.315*sin(a*5));
      const angle=a+.12*sin(8*u+j)+.067*(v-.5)*(1-u);
      return focusSite(r*cos(angle),r*sin(angle)*.61,.019+.013*sin(PI*v));
    });
    vessels.push(put('Perilesional hyperaemia',g,0xc6383e,{target:'flare',alpha:.86,order:3}));
  }
  // Filmy adhesions share an attachment line with the peritoneum and a
  // second line on the moving cortex. Leave windows between the bands.
  const anchors=[[-.85,.309,.814,.102],[.43,.381,.702,.096],[1.04,.444,.571,.064]];
  const ends=[];
  for(const [height,u,v,width] of anchors){
    const base=y=>focusSite(height+.65*(y-.5),.415+.26*(y-.5));
    const end=y=>ovarianPoint(u+width*(y-.5),v+.094*(y-.5));
    const startBank=[],endBank=[];
    for(let i=0;i<=16;i++){startBank.push(base(i/16));endBank.push(end(i/16));}
    const surface=(s,y)=>{
      const i=Math.round(y*16);
      const p=startBank[i].clone().lerp(endBank[i].clone().add(ovary.position),s);
      const free=sin(s*PI);
      p.z+=free*(.083+.014*sin(21*y+2*s+height));
      p.x+=free*.052;
      p.y-=free*(.037+.044*y);
      return p;
    };
    const veil=put('Filmy adhesion',patch(22,16,surface),0xffdfaf,
      {target:'adhesion',alpha:.84,order:7,shine:.7,silk:.74});
    const cords=[0,.25,.6875,1].map(y=>{
      const section=(s,w)=>{
        const p=surface(s,y);
        const r=(.004+.004*(y===0||y===1))*(.62+cos(PI*s)**2);
        return p.add(new V(r*cos(w*tau),-r*cos(w*tau),r*sin(w*tau)));
      };
      const band=put('Fibrous strand',patch(22,6,section),0xffedcc,
        {target:'adhesion',alpha:.94,order:8,shine:.65});
      return {band,section};
    });
    ends.push({surface,base,end});
    attachments.push(value=>{
      veil.visible=value>0;
      veil.material.uniforms.alpha.value=value*.83;
      if(value)veil.geometry.redraw(surface);
      for(const {band,section} of cords){
        band.visible=value>0;
        band.material.uniforms.alpha.value=value*.94;
        if(value)band.geometry.redraw(section);
      }
    });
  }
  function update(flare,adhesion){
    plaque.visible=edema.visible=!!variant;
    for(const n of nodules){
      n.visible=!!variant;
      n.scale.set(1+.4*flare,1+.093*flare,1+.074*flare);
      n.material.uniforms.fire.value=.12*flare;
    }
    edema.material.uniforms.alpha.value=.15+.71*flare;
    edema.material.uniforms.fire.value=.64*flare;
    for(const v of vessels){
      v.visible=!!variant;
      v.material.uniforms.alpha.value=.14+.83*flare;
    }
    for(const f of attachments)f(variant?adhesion:0);
    targets.adhesion.copy(ends[1].surface(.56,.5));
  }
  return {update,ends};
}
