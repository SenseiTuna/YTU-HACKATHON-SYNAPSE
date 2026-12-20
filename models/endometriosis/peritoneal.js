import * as T from 'three';
import {V,PI,sin,cos,tau,patch,strand,spline} from './tissue.js';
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
  [0,.18,.41,.077],[-.534,.27,.297,.058],[.457,-.32,.321,.067],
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
    return focusSite(r*cos(a),r*sin(a),.004+(.028+.014*sin(a*5)*v+.006*cos(v*34))*(1-v*v));
  }),0x602139,opt);
  const nodules=spots.map(([a,b,width,h],i)=>{
    const center=focusSite(a,b,.029);
    const shell=patch(32,13,(u,v)=>{
      const r=width*edge(tau*u+i)*v;
      return focusSite(a+r*cos(tau*u),b+r*sin(tau*u),.007+h*(1-v*v)**.72*(1+.21*v*sin(tau*u*4+i))).sub(center);
    });
    const m=put('Peritoneal vesicle',shell,[0x351e32,0xb5353e,0x522632,0x942d34][i%4],
      {...opt,shine:.88});
    m.position.copy(center);
    m.userData.rest=center.x;
    return m;
  });

  const edema=put('Local peritoneal reaction',patch(72,28,(u,v)=>{
    const a=tau*u,r=(.84+.532*v)*edge(a);
    return focusSite(r*cos(a),r*sin(a)*.85,.005+.066*sin(PI*v)*(.81+.17*sin(4*a)));
  }),0xce644e,{...opt,target:'flare',alpha:.75,order:4});
  // Contracted pale stroma, satellite haemorrhagic points and serous
  // vesicles are coexisting appearances, not sequential stages.
  if(variant){
    for(let j=0;j<14;j++){
      const theta=j*2.4, reach=.29+.26*cos(4*j);
      const fold=patch(20,8,(s,v)=>{
        const a=theta+.15*s+.022*sin(9*s+j)+.068*(v-.5)*(1-s);
        const r=(.78+(.37+reach)*s)*edge(theta);
        return focusSite(r*cos(a),.69*r*sin(a),.003+.021*sin(v*PI)*sin(PI*s));
      });
      put('Peritoneal puckering',fold,0xd6a68d,
        {...opt,alpha:.84,order:5,grain:1.4,silk:.4});
    }
    for(const [a,b,r,ink] of [[1.46,-.49,.21,0x712b32],[1.31,-.73,.084,0x401e30],
      [-1.22,-.38,.183,0xb2342b],[-1.48,-.31,.126,0x5e2738],[.85,.68,.144,0xffdaba],
      [.68,.81,.08,0xffdaba],[-.64,-.95,.104,0xbb3f38]]){
      const shell=patch(20,10,(u,v)=>{
        const q=r*edge(u*tau)*v;
        return focusSite(a+q*cos(u*tau),b+q*sin(u*tau),
          .002+r*(ink===0xffdaba?.173:.089)*Math.sqrt(1-v*v));
      });
      put('Satellite vesicle',shell,ink,
        {...opt,shine:.84,alpha:ink===0xffdaba?.61:.93,order:5});
    }
  }
  // Branches are sampled in peritoneal coordinates. Keep the anterior cut
  // edge free. Each daughter originates exactly on its parent's course.
  const vessels=[];
  function arteriole(path,r){
    const line=spline(Array.from({length:21},(_,i)=>path(i/20).toArray()));
    vessels.push(put('Perilesional hyperaemia',strand(line,t=>r*(1-.73*t),27,6),
      0x992b37,{target:'flare',alpha:.84,order:5}));
  }
  if(variant)for(const sign of [-1,1]){
    for(let j=0;j<3;j++){
      const route=(t,branch=0)=>focusSite(sign*(2.2-1.46*t+.063*sin(t*11+j+sign)
        +(.21+.19*cos(j*7+sign))*(1-t)),
        -.82+.64*j+.091*sin(3*j+sign)+.14*t+.104*sin(t*(7+j)+3*j+sign)+branch,
        -.011+.019*T.MathUtils.smoothstep(t,0,.18));
      arteriole(t=>route(t),.0046);
      for(let k=0;k<3;k++){
        const root=.22+.21*k+.038*cos(k+5*j);
        arteriole(t=>route(root+.32*t,(k===1?-.27:.194)*t+.038*sin(12*t+j)-.038*sin(j)),.0028);
      }
    }
  }
  // Filmy adhesions share an attachment line with the peritoneum and a
  // second line on the moving cortex. Leave windows between the bands.
  const anchors=[[-.85,.309,.814,.102],[.43,.381,.702,.096],[1.04,.444,.571,.064]];
  const ends=[];
  for(const [height,u,v,width] of anchors){
    const base=y=>focusSite(height+.78*(y-.5),.415+.33*(y-.5),.007);
    const end=y=>ovarianPoint(u+width*(y-.5),v+.094*(y-.5));
    const startBank=[],endBank=[];
    for(let i=0;i<=16;i++){startBank.push(base(i/16));endBank.push(end(i/16));}
    const surface=(s,y)=>{
      const v=.5+(y-.5)*(1-.56*sin(PI*s));
      const i=Math.min(15,Math.floor(16*v));
      const sample=bank=>bank[i].clone().lerp(bank[i+1],16*v-i);
      const p=sample(startBank).lerp(sample(endBank).add(ovary.position),s);
      const free=sin(s*PI);
      p.z+=free*(.055+.009*sin(21*y+3*s+height)+.012*cos(8*s+height));
      p.x+=free*.052;
      p.y-=free*(.037+.044*y);
      return p;
    };
    const veil=put('Filmy adhesion',patch(22,16,surface),0xddae91,
      {target:'adhesion',alpha:.84,order:7,shine:.7,silk:.74});
    const cords=[0,.17,.36,.64,.79,1].map(y=>{
      const section=(s,w)=>{
        const p=surface(s,y);
        const r=(.0018+.0017*(y===0||y===1))*(.62+cos(PI*s)**2);
        return p.add(new V(r*cos(w*tau),-r*cos(w*tau),r*sin(w*tau)));
      };
      const band=put('Fibrous strand',patch(22,6,section),0xf9d2ac,
        {target:'adhesion',alpha:.94,order:8,shine:.65});
      return {band,section};
    });
    ends.push({surface,base,end});
    attachments.push(value=>{
      veil.visible=value>0;
      veil.material.uniforms.alpha.value=value*.63;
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
      // Raise the dome while leaving its edge on the serosa.
      n.scale.set(1+.30*flare,1,1);
      n.position.x=n.userData.rest+.022*.30*flare;
      n.material.uniforms.fire.value=.12*flare;
    }
    edema.material.uniforms.alpha.value=.09+.42*flare;
    edema.material.uniforms.fire.value= .35*flare;
    for(const v of vessels){
      v.visible=!!variant;
      v.material.uniforms.alpha.value=.14+.83*flare;
    }
    for(const f of attachments)f(variant?adhesion:0);
    targets.adhesion.copy(ends[1].surface(.56,.5));
  }
  return {update,ends};
}
