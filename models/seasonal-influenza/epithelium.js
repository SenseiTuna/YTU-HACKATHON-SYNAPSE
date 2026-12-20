import * as T from 'three';
import {add,patch,bead,mix,series,ribbon} from './mesh.js';
import {ease} from './narrative.js';

const span=2.635;
const zone=x=>1-ease(Math.abs(x-.07),.47,1.966);
const floor=(x,s)=>-.636+.062*Math.sin(2.6*x)+.192*s.swelling*zone(x);
const apex=(x,s)=>.644+.029*Math.sin(6*x)+.034*Math.cos(3.9*x)+zone(x)*s.patch*(.067*Math.sin(9.3*x)-.133);
const mucusBase=(x,s)=>1.032+.026*Math.sin(x*3.2)+zone(x)*s.patch*(-.174+.038*Math.sin(x*4.));
export function state(view,affected){
  const {time}=view;
  const patch=affected?view.patch:0,swelling=affected?view.swelling:0;
  const after=affected?Math.max(0,time-9.59):0;
  return {time,patch,swelling,after};
}

// Extended, pharynx-directed power stroke followed by a flexed return.
// The spatial phase delay produces a travelling wave across adjacent tufts.
export function tip(x,u,s,row=0){
  const d=zone(x);
  const phase=(s.time-.76*d*s.after)*8.45-2.55*x+row*.176;
  const amplitude=1-.91*d*s.patch;
  const back=Math.max(0,-Math.cos(phase));
  const angle=.51*Math.sin(phase)*amplitude+.14+.53*d*s.patch;
  const h=.506+.031*Math.sin(47*x+row);
  const curl=u*u*(1-u)*back*amplitude;
  const edge=1-.58*ease(Math.abs(x),2.27,2.60);
  return [x+edge*(u*h*Math.sin(angle)-.49*curl+.027*Math.sin(x*32)*u),
    apex(x,s)-.022+u*h*Math.cos(angle)-.142*back*u*u*amplitude-.11*d*s.patch*u,
    .223-row*.224+.028*Math.cos(x*16+5*row)];
}

// All filaments of one row share a draw call and stable topology.
function tufts(parent,mat,row){
  const bases=[];
  for(let i=0;i<118;i++){
    const x=-2.559+(i+.24*Math.sin(13*i+row))*.0435+row*.012;
    if(Math.abs(x+1.206)<.182 || Math.abs(x-1.694)<.184)continue;
    bases.push(x);
  }
  const steps=11,sides=5,verts=(steps+1)*(sides+1);
  const g=new T.BufferGeometry(),indices=[];
  const xyz=new T.BufferAttribute(new Float32Array(3*verts*bases.length),3);
  const uv=new T.BufferAttribute(new Float32Array(2*verts*bases.length),2);
  for(let i=0;i<bases.length;i++)for(let j=0;j<=steps;j++)for(let k=0;k<=sides;k++){
    const a=i*verts+j*(sides+1)+k,b=a+sides+1;
    uv.setXY(a,k/sides,j/steps);
    if(j<steps && k<sides)indices.push(a,a+1,b,b,a+1,b+1);
  }
  g.setAttribute('position',xyz);g.setAttribute('uv',uv);g.setIndex(indices);
  add(parent,mat,'cilia',g);
  return s=>{
    bases.forEach((x,i)=>{
      const pts=series(steps,u=>tip(x,u,s,row));
      pts.forEach(([px,py,pz],j)=>{
        const a=pts[Math.max(0,j-1)],b=pts[Math.min(j+1,steps)];
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
        const r=(.016-.005*j/steps)*(1-.15*row);
        for(let k=0;k<=sides;k++){
          const theta=2*Math.PI*k/sides,c=Math.cos(theta)*r/len;
          xyz.setXYZ(i*verts+j*(sides+1)+k,px-c*dy,py+c*dx,pz+r*Math.sin(theta));
        }
      });
    });
    xyz.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  };
}

function cellRow(parent,m,row){
  const pitch=span*2/11;
  const contacts=patch(parent,m.matrix,'cilia',92,13);
  const apical=patch(parent,m.alternate,'cilia',92,11);
  const cells=Array.from({length:11},(_,i)=>{
    const x=-span+(i+.5)*pitch;
    const goblet=i===3||i===9;
    const z=-.072-row*.513;
    const shape=patch(parent,goblet?m.goblet:i%2?m.alternate:m.cell,'cilia',17,28);
    const nucleus=bead(parent,m.nucleus,'cilia',[x,0,z+.243],[.119,.203,.091]);
    const spot=bead(parent,m.nucleolus,'cilia',[x,0,z+.327],[.036,.049,.019]);
    const granules=goblet?series(13,(_,j)=>{
      const r=.036+.031*Math.sin(j*12)**2;
      return bead(parent,m.lip,'mucus',[0,0,0],[r,r,r]);
    }):[];
    const slope=.043*Math.sin(i*1.7+row);
    const cap=bead(parent,goblet?m.goblet:m.alternate,'cilia',[x,0,z],[pitch*.496,.051,.268]);
    return s=>{
      const y0=floor(x,s),h=apex(x,s)-y0;
      shape((u,v)=>{
        const a=v*Math.PI*2,c=Math.cos(a);
        const round=.961+.055*Math.sin(Math.PI*u)-.083*(1-ease(u,0,.14));
        const width=goblet?.676+.398*ease(u,.23,.74):1+.071*Math.sin(i+u*5.4);
        const offset=slope*Math.sin(Math.PI*u);
        const xx=x+offset+pitch*.535*width*round*Math.sign(c)*Math.abs(c)**.66;
        const y=mix(floor(xx,s),apex(xx,s),u);
        return [xx,y+.014*Math.sin(Math.PI*u),z+.281*round*Math.sin(a)];
      });
      const t=goblet?.229:.386+.134*Math.sin(4.39*i+row);
      cap.position.y=apex(x,s)-.004;
      cap.rotation.z=Math.atan2(apex(x+.181,s)-apex(x-.181,s),.362);
      const y=y0+t*h;
      nucleus.position.set(x+slope*.84,y,z+.24);
      nucleus.rotation.z=slope*3.9;
      spot.position.set(x+slope*.84-.017,y+.053,z+.334);
      for(const [j,f] of granules.entries())f.position.set(x+.134*Math.cos(j*2.4),
        y0+h*(.531+.383*(j/14)),z+.244+.033*Math.sin(7*j));
    };
  });
  return s=>{
    contacts((u,v)=>{
      const x=mix(-span,span,u);
      return [x,mix(floor(x,s),apex(x,s),v),-.042-.513*row];
    });
    apical((u,v)=>{
      const x=mix(-span,span,u);
      return [x,apex(x,s)-.004,.172-.513*row-v*.521];
    });
    cells.forEach(update=>update(s));
  };
}

function lamina(parent,m){
  const block=patch(parent,m.stroma,'lamina',80,22);
  const roof=patch(parent,m.membrane,'lamina',80,12);
  const margin=ribbon(parent,m.membrane,'lamina',80,.043);
  const ends=[-span,span].map(x=>({x,shape:patch(parent,m.stroma,'lamina',12,12)}));
  const seeds=series(10,(_,i)=>{
    const x=-2.395+i*.479+.021*Math.sin(i*3);
    const body=bead(parent,m.basal,'cilia',[x,0,.23],[.16,.154,.095]);
    const core=bead(parent,m.nucleus,'cilia',[x,0,.299],[.091,.076,.048]);
    body.rotation.z=i*.4;
    return {x,body,core};
  });
  const fibres=series(12,(_,i)=>ribbon(parent,m.collagen,'lamina',96,.006+.004*(i%3)));
  const channels=series(2,(_,i)=>{
    const width=i===0?.08:i===1?.061:.044;
    const shape=patch(parent,i===1?m.venule:m.capillary,'lamina',80,14);
    const points=series(10,()=>bead(parent,m.blood,'lamina',[0,0,.41],[.047,.025,.011]));
    return {shape,points,width,i};
  });
  const resident=series(17,(_,i)=>{
    const x=-2.42+4.827*((i*.618)%1);
    const size=.039+.029*Math.sin(i*3.3)**2;
    const p=bead(parent,m.nucleus,'lamina',[x,0,.36],[size*1.34,size,.037]);
    p.rotation.z=i*12.3;
    return p;
  });
  return s=>{
    const at=(x,v)=>mix(-1.83+.047*Math.cos(x*3.4),floor(x,s)-.033,v);
    block((u,v)=>[mix(-span,span,u),at(mix(-span,span,u),v),.312+.012*Math.sin(9*u+5*v)]);
    roof((u,v)=>[mix(-span,span,u),floor(mix(-span,span,u),s),.344-1.077*v]);
    for(const {x,shape} of ends)shape((u,v)=>[x,at(x,v),.315-1.04*u]);
    margin(series(80,t=>{
      const x=mix(-span,span,t);
      return [x,floor(x,s),.331];
    }));
    seeds.forEach(({x,body,core})=>{
      body.position.y=floor(x,s)+.112;
      core.position.y=body.position.y-.005;
    });
    fibres.forEach((draw,i)=>draw(series(96,t=>{
      const x=mix(-span,span,t),y=at(x,.112+.782*i/12);
      return [x,y+.068*Math.sin(i*.76+x*(4.53+.46*Math.cos(i))+.51*Math.sin(x*4))
        +.019*Math.cos(15*x+i)+.009*Math.sin(26*x+i),.343];
    })));
    channels.forEach(({shape,width,i,points})=>{
      function vessel(x){
        const y=at(x,.276+.238*i)+.115*Math.sin(2.37*x+i*1.62)+.064*Math.sin(4.15*x+i);
        const r=width*(1+.16*Math.sin(6*x+i)+1.018*zone(x)*s.swelling);
        return [y,r];
      }
      shape((u,v)=>{
        const x=mix(-span,span,u),[y,r]=vessel(x);
        return [x,y+r*Math.cos(v*Math.PI),.368+.041*i+r*Math.sin(v*Math.PI)];
      });
      points.forEach((q,j)=>{
        const x=mix(-span,span,((j/11+s.time*(i===1?-.181:.13)+7.3+i*.143)%1));
        const [y,r]=vessel(x);
        q.position.set(x,y+.014*Math.cos(j),.368+.041*i+r-.002);
        q.visible=Math.abs(x)<span-.054;
        q.rotation.z=.36*Math.cos(x*2.37+i);
      });
    });
    resident.forEach((q,i)=>q.position.y=at(q.position.x,.127+.739*((i*.373)%1)));
  };
}

// Monotone travel towards the pharynx. The profile compresses around
// the affected zone. It slows tracers without reversing their direction.
export function tracer(i,s){
  const u=((s.time-.32*s.after)*.19+i*.61803399)%1;
  return {u,x:mix(-span,span,u)+s.patch*.455*Math.sin(Math.PI*2*u)};
}

function mucus(parent,m){
  const gel=patch(parent,m.film,'mucus',96,14);
  const shallow=patch(parent,m.water,'cilia',96,10);
  const top=patch(parent,m.film,'mucus',96,16);
  const edge=ribbon(parent,m.lip,'mucus',96,.021);
  const flecks=series(23,(_,i)=>{
    const size=.043+.028*Math.cos(i*9.7)**2;
    return bead(parent,i%3===0?m.fleck:m.lip,'mucus',[0,0,.407],[size*1.35,size*.583,size*.74]);
  });
  return s=>{
    function line(x){
      const y=mucusBase(x,s),ripple=.031*Math.sin(4.6*x-4*s.time)+.014*Math.cos(x*7-6*s.time);
      return [y,y+.288+zone(x)*s.patch*.162+ripple];
    }
    gel((u,v)=>{
      const x=mix(-span,span,u),[y,h]=line(x);
      return [x,mix(y,h,v),.369+.034*Math.sin(Math.PI*v)];
    });
    shallow((u,v)=>{
      const x=mix(-span,span,u);
      return [x,mix(apex(x,s),line(x)[0],v),-.583];
    });
    top((u,v)=>{
      const x=mix(-span,span,u);
      return [x,line(x)[1]+.023*Math.sin(Math.PI*v),.369-v*1.16];
    });
    edge(series(96,u=>{
      const x=mix(-span,span,u);return [x,line(x)[1],.37];
    }));
    flecks.forEach((p,i)=>{
      const {u,x}=tracer(i,s);
      const [y,h]=line(x);
      p.position.set(x,mix(y,h,.5+.275*Math.sin(i*7)),.421-.013*(i%3));
      p.visible=u>.013&&u<.987;
    });
  };
}

export function epithelium(parent,m,affected){
  const update=[lamina(parent,m),cellRow(parent,m,0),cellRow(parent,m,1),
    tufts(parent,m.tuft,0),tufts(parent,m.back,1),tufts(parent,m.back,2),mucus(parent,m)];
  return view=>{
    const s=state(view,affected);
    update.forEach(draw=>draw(s));
    return {
      cilia:tip(.407,.65,s),mucus:[-.731,mucusBase(-.731,s)+.195,.44],
      surface:tip(.013,.8,s),lamina:[.092,floor(.092,s)-.547,.536],
      response:[.165,floor(.165,s)-.287,.526],mucosa:[-.36,.878,.31],
    };
  };
}
