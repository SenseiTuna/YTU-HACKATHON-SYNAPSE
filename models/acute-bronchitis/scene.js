import * as THREE from 'three';

const TAU=Math.PI*2;
const clamp=THREE.MathUtils.clamp, mix=THREE.MathUtils.lerp;
const ease=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b);
const fract=x=>x-Math.floor(x);
const V=p=>new THREE.Vector3(...p);
const palette={
  adventitia:'#637d88',cartilage:'#91b0aa',cut:'#7f91a0',submucosa:'#81788e',
  stroma:'#786f85',mucosa:'#bc9eaf',epithelium:'#a7aaa6',nucleus:'#616780',
  cilia:'#bdd5c6',mucus:'#8ddbc0',meniscus:'#c5e8d6',air:'#c4dfea',
  distal:'#728990',sac:'#859fa5',sacLip:'#bdcfc4',sacInterior:'#405861',
  vessel:'#bd858c',guide:'#839e9d',duct:'#c3aa9a',gland:'#c79c91',muscle:'#b08487',
  goblet:'#83b5a5',granule:'#c4dcc1',
  bronchiolarLining:'#998497',smallWall:'#849998',smallMuscle:'#a4868a',venule:'#7786a1',
};
function mat(color,extras={}){
  return new THREE.MeshStandardMaterial({color,roughness:.69,metalness:.025,side:THREE.DoubleSide,...extras});
}
function mesh(parent,geo,m){
  const o=new THREE.Mesh(geo,m);parent.add(o);return o;
}
function group(parent,name){
  const g=new THREE.Group();g.name=name;parent.add(g);return g;
}
function tube(parent,path,radius,m,segments=26){
  const c=new THREE.CatmullRomCurve3(path.map(V),false,'centripetal');
  return mesh(parent,new THREE.TubeGeometry(c,segments,radius,7,false),m);
}
function ball(parent,geometry,m,p,scale){
  const o=mesh(parent,geometry,m);o.position.set(...p);o.scale.set(...scale);return o;
}
function surface(cols,rows,point){
  const positions=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    positions.push(...point(i/cols,j/rows));
    if(i<cols&&j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      indices.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
function morph(o,change){
  const g=o.geometry,p=g.getAttribute('position'),d=[];
  for(let i=0;i<p.count;i++)d.push(...change(p.getX(i),p.getY(i),p.getZ(i)));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new THREE.Float32BufferAttribute(d,3)];
  o.updateMorphTargets();return o;
}
const left=-3.0,right=.92;
const ax=x=>(x-left)/(right-left);
const axisY=x=>.68-.22*ax(x)+.115*Math.sin(ax(x)*Math.PI);
const outerR=x=>mix(.68,.425,ax(x))+.017*Math.sin(ax(x)*Math.PI*3);
// Edema is highlighted in the segmental bronchus, not in the distal acinus.
const inflammationAt=x=>(.79+.19*Math.cos(1.47*(x+.65))+.047*Math.cos(5*x+.7))*(1-ease(x,.48,right));
const innerR=(x,swelling)=>outerR(x)-.142-.153*inflammationAt(x)*swelling;
const floorAt=(x,s)=>axisY(x)-.991*innerR(x,s);
const ceilingAt=(x,s)=>axisY(x)+.991*innerR(x,s);
const backStart=Math.PI-.105,backEnd=TAU+.105;
function radial(x,a,r){return [x,axisY(x)+r*Math.cos(a),r*Math.sin(a)];}
function radialShift(x,y,z){
  const a=Math.atan2(z,y-axisY(x)),dr=-.153*inflammationAt(x);
  return [0,dr*Math.cos(a),dr*Math.sin(a)];
}

function makeBronchus(root,m,bead,anchors) {
  const g=group(root,'Segmental bronchus · longitudinal cut');
  const edematous=[];
  const shell=mesh(g,surface(80,36,(u,v)=>{
    const x=mix(left,right,u);return radial(x,mix(backStart,backEnd,v),outerR(x));
  }),m.adventitia);
  const lining=mesh(g,surface(80,40,(u,v)=>{
    const x=mix(left,right,u),a=mix(backStart,backEnd,v);
    return radial(x,a,innerR(x,0)+.010*Math.cos(11*a+.23*x)*(1-ease(x,.72,right)));
  }),m.mucosa);
  edematous.push(morph(lining,radialShift));
  // The fixed cartilage islands and outer wall frame the swollen soft layer.
  for(const a of [backStart,backEnd]){
    const edge=mesh(g,surface(88,12,(u,v)=>{
      const x=mix(left,right,u);return radial(x,a,mix(outerR(x),innerR(x,0),v));
    }),m.submucosa);
    edematous.push(morph(edge,(x,y,z)=>{
      const r=Math.hypot(y-axisY(x),z),f=clamp((outerR(x)-r)/.142,0,1);
      return radialShift(x,y,z).map(d=>d*f);
    }));
    // Fixed hyaline plates are staggered, with glands in the intervening
    // submucosa. Neither extends beyond the last bronchial bifurcation.
    const sign=a===backStart?-1:1;
    const cutAt=(x,d,z=.092)=>[x,axisY(x)+sign*(outerR(x)-d),z];
    for(let i=0;i<9;i++){
      const x=mix(left+.163,right-.25,i/8)+.036*Math.sin(3.27*i+sign);
      const half=.151-.049*ax(x)+.015*Math.cos(i*4+sign);
      const plate=surface(24,18,(u,v)=>{
        const xx=x+half*Math.cos(Math.PI*u);
        const radius=.035*Math.sin(Math.PI*u)**.48*(1+.11*Math.sin(10*u+i));
        return cutAt(xx,.036+.006*Math.sin(5*u+i)+radius*Math.cos(TAU*v),.062+.040*Math.sin(TAU*v));
      });
      mesh(g,plate,m.cartilage);
      const distal=x+half+.035;
      if(i%2===0&&i<8){
        const duct=Array.from({length:11},(_,k)=>{
          const f=k/10;
          return cutAt(distal+.034*f+.014*Math.sin(TAU*f),.074+.068*f,.103);
        });
        edematous.push(morph(tube(g,duct,.008,m.duct,14),(x,y)=>{
          const f=clamp((outerR(x)-Math.abs(y-axisY(x))-.072)/.070,0,1);
          return [0,-sign*.153*inflammationAt(x)*f,0];
        }));
        for(let k=0;k<5;k++){
          const a=k*TAU/5;
          ball(g,bead,m.gland,cutAt(distal+.032*Math.cos(a),.069+.021*Math.sin(a),.103),[.021,.017,.012]);
        }
      }
    }
    for(const [d,r,material,shift] of [[.094,.014,m.muscle,.25],[.124,.009,m.basement,.93],[.142,.012,m.epithelium,1]]){
      const path=Array.from({length:79},(_,i)=>{
        const x=mix(left,right,i/78);
        return cutAt(x,d+(d<.1?.006*Math.sin(18*x):0),.095);
      });
      edematous.push(morph(tube(g,path,r,material,78),x=>[0,-sign*.153*shift*inflammationAt(x),0]));
    }
  }
  for(const x of [left,right]){
    const collar=mesh(g,surface(48,10,(u,v)=>radial(x,mix(backStart,backEnd,u),mix(innerR(x,0),outerR(x),v))),m.cut);
    edematous.push(morph(collar,(px,y,z)=>{
      const fraction=clamp((outerR(x)-Math.hypot(y-axisY(x),z))/.142,0,1);
      return radialShift(px,y,z).map(d=>d*fraction);
    }));
  }
  // Lamina propria and its small vessels are exposed on the cut face.
  for(let i=0;i<4;i++){
    const x=-2.89+i*.93;
    const capillary=Array.from({length:30},(_,k)=>{
      const xx=x+.835*k/29;
      return [xx,axisY(xx)-outerR(xx)+.111+.005*Math.sin(11*k/29),.114];
    });
    edematous.push(morph(tube(g,capillary,.007,m.vessel,35),x=>[0,.084*inflammationAt(x),0]));
  }
  anchors.set('bronchus',{g,p:[-1.75,axisY(-1.75)+outerR(-1.75),.085]});
  anchors.set('mucosa',{g,p:[-.91,floorAt(-.91,0)-.057,.10],dy:.095});
  return {g,shell,edematous};
}

// From the last plate to the acinus, dimensions and generations are
// compressed. A continuous sagittal lumen divides at each carina.
function makeAcinus(parent,m,bead,anchors){
  const g=group(parent,'Patent distal bronchioles and alveolar air spaces');
  // Each station defines x, centre height, outer and inner radius.
  function branch(stations,muscular,ports=[]){
    const interpolate=u=>{
      const t=u*(stations.length-1),i=Math.min(Math.floor(t),stations.length-2);
      const a=stations[i],b=stations[i+1],f=t-i;
      return a.map((val,j)=>{
        const m0=(b[j]-(stations[i-1]||a)[j])*.5,m1=((stations[i+2]||b)[j]-val)*.5;
        return mix(val,b[j],ease(f,0,1))+f*(1-f)*(m0*(1-f)-m1*f);
      });
    };
    const point=(u,v,f)=>{
      const [x,y,outer,inner]=interpolate(u);
      const r=mix(outer,inner,f),a=mix(backStart,backEnd,v);
      return [x,y+r*Math.cos(a),r*Math.sin(a)];
    };
    const n=ports.length?146:stations.length*9;
    mesh(g,surface(n,24,(u,v)=>point(u,v,0)),m.distal);
    mesh(g,surface(n,24,(u,v)=>point(u,v,1)),muscular?(stations[0][0]===right?m.bronchiolarLining:m.distal):m.sacInterior);
    for(const v of [0,1]){
      // Leave openings in both the septal edge and the epithelium.
      const side=v===1?1:-1;
      let start=0;
      for(let i=0;i<=n;i++){
        const x=interpolate(i/n)[0];
        if(!ports.some(p=>p.dir===side&&Math.abs(x-p.x)<p.r*.56)&&i<n)continue;
        if(i>start+1){
          const at=(u,t)=>point(mix(start,i,u)/n,v,t);
          mesh(g,surface(i-start,8,at),m.smallWall);
          for(const [f,r,material] of [[.93,.007,m.sacLip],[.36,.008,m.smallMuscle]]){
            if(f<.5&&!muscular)continue;
            const p=Array.from({length:i-start+1},(_,j)=>at(j/(i-start),f));
            tube(g,p,r,material,i-start);
          }
        }
        start=i+1;
      }
    }
    return interpolate;
  }
  const y=axisY(right),r=outerR(right);
  branch([[right,y,r,innerR(right,0)],[1.08,.444,.335,.242],[1.23,.45,.258,.199],[1.39,.46,.213,.17]],true);
  branch([[1.39,.566,.107,.079],[1.55,.613,.111,.08],[1.76,.753,.103,.077],[1.923,.806,.092,.065]],true);
  branch([[1.39,.354,.107,.079],[1.561,.326,.109,.083],[1.762,.229,.096,.071],[1.915,.178,.084,.059]],true);
  // A thin-walled side diverticulum interrupts the bronchiolar lining;
  // repeated recesses along the duct replace the continuous muscular wall.
  const ducts=[
    [[1.923,.852,.046,.034],[2.02,.929,.058,.042],[2.24,1.03,.076,.065],[2.51,1.076,.084,.072],[2.82,1.052,.099,.083]],
    [[1.923,.76,.046,.034],[2.06,.672,.06,.045],[2.29,.599,.071,.056],[2.54,.599,.077,.064],[2.86,.577,.085,.073]],
    [[1.915,.178,.084,.059],[2.04,.158,.073,.054],[2.29,.089,.078,.064],[2.554,.09,.083,.072],[2.839,.127,.094,.08]]
  ];
  const ports=[];
  for(const [u,r] of [[.297,.068],[.53,.087],[.749,.114],[.945,.102]]){
    for(const dir of [-1,1])ports.push({u:u+(dir<0?.025:0),r,dir});
  }
  let k=0;
  function alveolus(x,y,r,dir,tilt=0){
    // The open mouth faces the duct. A second cut exposes the thin septum
    // and the concave far wall, with the capillary on the tissue side.
    const shell=group(g,'alveolar recess');
    shell.position.set(x,y,.016);
    shell.rotation.z=tilt;
    const seed=++k;
    const point=(u,v,h)=>{
      const a=mix(-.96,Math.PI+.96,u),b=.5*Math.PI*v;
      const z=Math.sin(b),scallop=1+.055*Math.sin(5*a+seed)+.028*Math.cos(3*a-.7*seed);
      const d=(r*scallop-h)*Math.cos(b);
      const neck=.73*r+(.82+.156*Math.sin(b))*d*Math.sin(a);
      return [d*Math.cos(a),dir*neck,.023-(r-.68*h)*z];
    };
    // The concave lining turns into the far wall without a septum
    // across the aperture. The outer cap ends at the two septal lips.
    mesh(shell,surface(36,14,(u,v)=>point(u,v,0)),m.sac);
    mesh(shell,surface(54,16,(u,v)=>{
      const a=TAU*u-.96;
      const p=point(TAU*u/(Math.PI+1.92),v,.013);
      const opening=ease(-Math.sin(a),.79,1);
      p[2]-=.027*opening*(1-v)*(1-v);
      return p;
    }),m.sacInterior);
    const lip=Array.from({length:39},(_,i)=>point(i/38,0,.005));
    tube(shell,lip,.0095,m.sacLip,38);
    const capillary=Array.from({length:26},(_,i)=>{
      const p=point(.042+.909*i/25,.012,-.005+.005*Math.sin(i*.48+seed));
      p[2]+=.009;return p;
    });
    tube(shell,capillary,.0055,seed%3===0?m.venule:m.vessel,25);
  }
  for(const [idx,points] of ducts.entries()){
    const openings=[];
    for(const {u,r,dir} of ports){
      const q=u*(points.length-1),i=Math.floor(q);
      const [x,y,w]=points[i].map((a,j)=>mix(a,points[i+1][j],q-i));
      const innerSide=(dir<0&&idx<2)||(dir>0&&idx>0);
      const radius=r*(innerSide?.83:idx===2?.91:1);
      openings.push({x,r:radius,dir});
      alveolus(x,y+dir*(w-.012),radius,dir,.063*Math.sin(k*1.6));
    }
    const duct=branch(points,false,openings),[x,y]=duct(1);
    alveolus(x-.005,y,.103,1,-Math.PI/2);
  }
  alveolus(1.805,.853,.068,1,.47);
  alveolus(1.811,.135,.059,-1,-.27);
  // Smooth shoulders of the two carinas in the plane of section.
  for(const [x,y,r] of [[1.39,.46,.024],[1.923,.806,.019]]){
    ball(g,bead,m.sacLip,[x+.009,y,-.002],[r,r*.9,.026]);
    mesh(g,surface(16,10,(u,v)=>[x-.073*(1-u),y+(2*v-1)*r*(.12+.93*u),-.017-.089*(1-u)]),m.smallWall);
  }
  // Vessels follow, but never fill, the distal ducts.
  for(const sign of [-1,1]){
    tube(g,[[1.03,.45+sign*.36,-.056],[1.278,.46+sign*.257,-.065],[1.539,.46+sign*.295,-.081],
      [1.76,.485+sign*.40,-.107],[1.963,.49+sign*.455,-.185],[2.16,.55+sign*.607,-.196],
      [2.41,.581+sign*.739,-.224],[2.715,.58+sign*.698,-.104],[2.782,.58+sign*.679,-.055]],.010,sign>0?m.venule:m.vessel);
  }
  anchors.set('alveoli',{g,p:[2.44,.73,.044]});
  return g;
}

const lensLeft=-2.57,lensRight=2.14;
const sourceLeft=-2.4,sourceRight=.73;
const lensToSource=x=>mix(sourceLeft,sourceRight,(x-lensLeft)/(lensRight-lensLeft));
const sourceToLens=x=>mix(lensLeft,lensRight,(x-sourceLeft)/(sourceRight-sourceLeft));
const lensTop=(x,s)=>-1.08+.044*Math.sin(1.4*x)+.216*inflammationAt(lensToSource(x))*s;
const cellX=i=>mix(lensLeft+.065,lensRight-.065,i/33);
const goblets=[3,10,17,23,30];
function makeEpithelium(root,m,bead,anchors){
  const g=group(root,'Magnified ciliated bronchial epithelium');
  const moving=[];
  const base=(x,v)=>mix(-1.78+.020*Math.sin(x*1.01),lensTop(x,0),v);
  const ply=(v0,v1,z,material)=>{
    const surfaceMesh=mesh(g,surface(78,7,(u,v)=>{
      const x=mix(lensLeft,lensRight,u),f=mix(v0,v1,v);
      return [x,base(x,f),z-.034*Math.cos(Math.PI*v)];
    }),material);
    moving.push(morph(surfaceMesh,(x,y)=>{
      const low=base(x,0),f=clamp((y-low)/(lensTop(x,0)-low),0,1);
      return [0,.216*inflammationAt(lensToSource(x))*f,0];
    }));
  };
  ply(0,.44,.085,m.stroma);ply(.44,1,.13,m.epithelium);
  const cap=mesh(g,surface(75,6,(u,v)=>{
    const x=mix(lensLeft,lensRight,u);return [x,lensTop(x,0),mix(-.26,.17,v)];
  }),m.epithelium);
  moving.push(morph(cap,x=>[0,.216*inflammationAt(lensToSource(x)),0]));
  const nuclei=[];
  // A narrow basal stem opens into the apical mucin cup. Cilia are
  // omitted over these secretory cells in both magnifications.
  for(const i of goblets){
    const x=cellX(i);
    const cup=mesh(g,surface(26,24,(u,v)=>{
      const a=TAU*u, f=mix(.46,1,v);
      const r=.019+.042*ease(v,.24,.67)-.015*ease(v,.91,1);
      return [x+r*Math.cos(a),base(x,f),.17+.62*r*Math.sin(a)];
    }),m.goblet);
    moving.push(morph(cup,(xx,y)=>{
      const f=clamp((y-base(x,0))/(lensTop(x,0)-base(x,0)),0,1);
      return [0,.216*inflammationAt(lensToSource(x))*f,0];
    }));
    for(let j=0;j<8;j++){
      const f=.798+.046*Math.floor(j/2),xx=x+(j%2?1:-1)*.022;
      const n=ball(g,bead,m.granule,[xx,base(x,f),.204],[.014,.013,.009]);
      nuclei.push({n,x,f,y:n.position.y});
    }
  }
  for(let i=0;i<34;i++){
    const x=cellX(i);
    const f=goblets.includes(i)?.568:.575+.202*fract(Math.sin(i*514.76)*374.83);
    const n=ball(g,bead,m.nucleus,[x,base(x,f),goblets.includes(i)?.199:.164],[.025+.008*Math.sin(i)**2,goblets.includes(i)?.04:.064,.020]);
    n.rotation.z=.17*Math.sin(i*2.19);nuclei.push({n,x,f,y:n.position.y});
    if(i%4===1){
      const s=ball(g,bead,m.nucleus,[x+.037,base(x,.505),.156],[.031,.040,.018]);
      nuclei.push({n:s,x,f:.505,y:s.position.y});
    }
    if(i<33){
      const xx=x+.069;
      const l=tube(g,[[xx+.014,base(xx,.47),.147],[xx-.011,base(xx,.75),.154],[xx,.985*lensTop(xx,0)-.017,.164]],.006,m.cellSeam,7);
      moving.push(morph(l,(a,y)=>{
        const f=clamp((y-base(a,0))/(lensTop(a,0)-base(a,0)),0,1);
        return [0,.216*inflammationAt(lensToSource(a))*f,0];
      }));
    }
  }
  for(let i=0;i<17;i++){
    const x=mix(lensLeft+.10,lensRight-.10,i/16);
    const y=base(x,.20+.07*Math.sin(i*2.6));
    ball(g,bead,m.subnucleus,[x,y,.099],[.048,.018,.012]);
  }
  for(let i=0;i<4;i++){
    const path=Array.from({length:33},(_,j)=>{
      const x=lensLeft+.06+1.162*i+1.04*j/32;
      return [x,base(x,.26+.056*Math.sin(6*x+i)+.019*Math.cos(12*x)),.132];
    });
    const cap=tube(g,path,.014,i%2?m.venule:m.vessel,36);
    moving.push(morph(cap,x=>[0,.058*inflammationAt(lensToSource(x)),0]));
  }
  const basement=tube(g,Array.from({length:48},(_,i)=>{
    const x=mix(lensLeft,lensRight,i/47);return [x,base(x,.441),.158];
  }),.011,m.basement,47);
  moving.push(morph(basement,x=>[0,.216*.441*inflammationAt(lensToSource(x)),0]));
  anchors.set('epithelium',{g,p:[-.91,lensTop(-.91,0)-.059,.19],dy:.19});
  return {g,moving,nuclei};
}
function makeCilia(parent,m,lens) {
  const count=lens?89:58,rows=lens?2:1,rings=4,sides=4;
  const xmin=lens?lensLeft:left+.018,xmax=lens?lensRight:right-.018;
  const length=lens?.157:.068,radius=lens?.0088:.0064;
  const seeds=[],indices=[];
  for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
    const x=mix(xmin+.012,xmax-.012,(i+.39*j)/(count-.52));
    if(goblets.some(k=>Math.abs((lens?x:sourceToLens(x))-cellX(k))<.045))continue;
    const z=lens?.150-j*.10:.09;
    const offset=seeds.length*rings*sides;
    seeds.push({x,z,offset,phase:.039*i+.16*j,len:length*(.89+.14*fract(Math.sin(i*9.8+j*32)*111))});
    for(let k=0;k<rings-1;k++)for(let h=0;h<sides;h++){
      const a=offset+k*sides+h,b=offset+k*sides+(h+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  const g=new THREE.BufferGeometry(),p=new THREE.Float32BufferAttribute(seeds.length*rings*sides*3,3);
  g.setAttribute('position',p.setUsage(THREE.DynamicDrawUsage));g.setIndex(indices);
  const c=mesh(parent,g,m.cilia);c.frustumCulled=false;
  return function set(t,swelling){
    for(const f of seeds){
      const angle=fract(5.6*t+f.phase),power=angle<.48;
      const phase=power?angle/.48:(angle-.48)/.52;
      // A long proximal power stroke is followed by a low, bent recovery.
      const tilt=power?mix(.39,-.91,ease(phase,0,1)):mix(-.91,.39,ease(phase,0,1));
      const bend=power?0:Math.sin(Math.PI*phase);
      const rootY=lens?lensTop(f.x,swelling):floorAt(f.x,swelling);
      for(let k=0;k<rings;k++){
        const h=k/(rings-1),dx=f.len*(tilt*h*h-.30*bend*Math.sin(h*Math.PI)),
          dy=f.len*h*(1-.39*bend*h-.14*Math.abs(tilt)*h);
        for(let j=0;j<sides;j++){
          const a=j*TAU/sides,r=radius*(1-.65*h);
          p.setXYZ(f.offset+k*sides+j,f.x+dx+r*Math.cos(a),rootY+dy,f.z+r*Math.sin(a));
        }
      }
    }
    p.needsUpdate=true;
    g.computeVertexNormals();
  };
}

function deposit(x,swelling,cough) {
  const origin=.025-1.70*cough,disp=x-origin;
  const large=.209*Math.exp(-(((disp+.15+.033*cough)/.285)**2));
  const small=.126*Math.exp(-(((disp-.26+.02*cough)/.144)**2));
  const skirt=.038*Math.exp(-(((disp-.10)/.66)**2));
  return .015+swelling*(.022+.006*Math.sin(4*x)+large+small+skirt);
}
function makeFilm(parent,m,lens) {
  const cols=132,rows=12,xmin=lens?lensLeft:left+.008,xmax=lens?lensRight:right-.008;
  const geometry=surface(cols,rows,(u,v)=>[mix(xmin,xmax,u),v,0]);
  const film=mesh(parent,geometry,m.mucus);film.frustumCulled=false;
  const pos=geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
  const gleamGeometry=new THREE.BufferGeometry();
  const gleamPos=new THREE.Float32BufferAttribute((cols+1)*3,3).setUsage(THREE.DynamicDrawUsage);
  gleamGeometry.setAttribute('position',gleamPos);
  const gleam=new THREE.Line(gleamGeometry,m.gleam);parent.add(gleam);gleam.frustumCulled=false;
  return function set(swelling,cough) {
    for(let i=0;i<=cols;i++){
      const x=mix(xmin,xmax,i/cols),source=lens?lensToSource(x):x;
      const floor=lens?lensTop(x,swelling):floorAt(x,swelling);
      const base=floor+(lens?.120:.051);
      for(let j=0;j<=rows;j++){
        // Closed meniscus in section. The sheet remains attached to the
        // periciliary layer on both sides of the raised secretion.
        const a=j/rows*TAU, width=lens?.275:.199;
        const s=Math.sin(a),z=.027+width*Math.cos(a);
        const thick=deposit(source+.051*Math.cos(a),swelling,cough)*(lens?1.40:1);
        const y=base+thick*(.51+.49*s)+.009*Math.cos(a);
        pos.setXYZ(j*(cols+1)+i,x,y,z);
      }
      const z=lens?.152:.125,y=base+deposit(source+.026,swelling,cough)*(lens?1.40:1)*.92+.008;
      gleamPos.setXYZ(i,x,y,z);
    }
    pos.needsUpdate=true;gleamPos.needsUpdate=true;geometry.computeVertexNormals();
  };
}
function selectionGuide(parent,m) {
  const g=group(parent,'Bronchial wall sampling limits');
  // The measured region is an uninterrupted segment of the lower wall.
  [[sourceLeft,lensLeft],[sourceRight,lensRight]].forEach(([x,target])=>{
    tube(g,[[x,axisY(x)-outerR(x)-.035,.092],[x,-.25,.088],[target,-.55,.086]],.009,m.guide);
    tube(g,[[x-.047,axisY(x)-outerR(x)-.025,.09],[x+.047,axisY(x)-outerR(x)-.025,.09]],.013,m.guide,3);
  });
  return g;
}
function makeCough(parent,m) {
  const particles=[];
  for(let i=0;i<7;i++){
    const arrow=group(parent,'expiratory air tracer');
    const tip=mesh(arrow,new THREE.ConeGeometry(.035,.082,10),m.air);tip.rotation.z=Math.PI/2;tip.position.x=-.055;
    const shaft=mesh(arrow,new THREE.CylinderGeometry(.010,.014,.10,8),m.air);shaft.rotation.z=Math.PI/2;
    particles.push(arrow);
  }
  return particles;
}

export function createScene(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.60));
  renderer.setClearColor(0x08151d,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  const scene=new THREE.Scene(),root=group(scene,'Longitudinal segmental bronchus and terminal air spaces');
  const camera=new THREE.OrthographicCamera(-3,3,2,-2,.1,40);camera.position.z=10;
  const sky=new THREE.HemisphereLight('#daebef','#62596d',1.63);scene.add(sky);
  const light=new THREE.DirectionalLight('#f4f4ff',2.05);light.position.set(-3,4,6);scene.add(light);
  const back=new THREE.DirectionalLight('#a0c6ba',.95);back.position.set(3,2,-3);scene.add(back);
  const m=Object.fromEntries(Object.entries(palette).map(([name,color])=>[name,mat(color)]));
  m.adventitia.transparent=true;m.adventitia.depthWrite=false;
  m.mucus=mat(palette.mucus,{transparent:true,opacity:.80,depthWrite:false,roughness:.19,metalness:.065});
  m.gleam=new THREE.LineBasicMaterial({color:palette.meniscus,transparent:true,opacity:.85});
  m.subnucleus=mat('#635d71');m.cellSeam=mat('#7d898d');m.basement=mat('#ac9eac');
  m.air.emissive.set('#9dcfd1');m.air.emissiveIntensity=.42;
  m.guide.transparent=true;m.guide.opacity=.50;m.guide.depthWrite=false;
  const bead=new THREE.SphereGeometry(1,15,10),anchorsMap=new Map();
  const macro=makeBronchus(root,m,bead,anchorsMap);makeAcinus(root,m,bead,anchorsMap);
  const detail=makeEpithelium(root,m,bead,anchorsMap),guide=selectionGuide(root,m);
  const filmMacro=makeFilm(macro.g,m,false),filmMicro=makeFilm(detail.g,m,true);
  const ciliaMacro=makeCilia(macro.g,m,false),ciliaMicro=makeCilia(detail.g,m,true);
  const arrows=makeCough(root,m);
  const colors=new Map(Object.values(m).map(mat=>[mat,[mat.color.clone(),mat.emissive?.clone()]]));
  let width=1,height=1,swelling=0,mono=null,oldFilm='',oldTime='';
  let state={t:0,healthy:false,mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto'};
  function changePalette(on) {
    if(mono===on)return;
    const gray=c=>.2126*c.r+.7152*c.g+.0722*c.b;
    colors.forEach(([c,e],mat)=>{
      if(on)mat.color.setScalar(gray(c));else mat.color.copy(c);
      if(e){if(on)mat.emissive.setScalar(gray(e));else mat.emissive.copy(e);}
    });
    sky.color.set(on?'#efefef':'#daebef');sky.groundColor.set(on?'#686868':'#62596d');
    light.color.set(on?'#fafafa':'#f4f4ff');back.color.set(on?'#bbbbbb':'#a0c6ba');mono=on;
  }
  function update(next={}){
    state={...state,...next};
    const t=clamp(Number(state.t)||0,0,1),healthy=Boolean(state.healthy);
    changePalette(Boolean(state.mono));
    swelling=healthy?0:ease(t,.201,.383)*(1-.88*ease(t,.806,.991));
    const cough=ease(t,.644,.737);
    const focus=state.focus,forcedDetail=focus==='epithelium';
    const reveal=forcedDetail?1:ease(t,.35,.434);
    detail.g.visible=reveal>.005;guide.visible=reveal>.04;
    const q=mix(.07,1,reveal);
    detail.g.scale.set(q,q,q);
    detail.g.position.set(mix(-.89,0,reveal),mix(-.026,0,reveal),.01);
    macro.shell.material.opacity=.15+.75*clamp(state.opacity,0,1);
    macro.edematous.forEach(o=>o.morphTargetInfluences[0]=swelling);
    detail.moving.forEach(o=>o.morphTargetInfluences[0]=swelling);
    detail.nuclei.forEach(({n,x,f,y})=>{n.position.y=y+.216*inflammationAt(lensToSource(x))*swelling*f;});
    const filmKey=swelling.toFixed(5)+'/'+cough.toFixed(5);
    if(oldFilm!==filmKey){filmMacro(swelling,cough);filmMicro(swelling,cough);oldFilm=filmKey;}
    const tick=t.toFixed(5)+'/'+swelling.toFixed(5);
    if(oldTime!==tick){ciliaMacro(t,swelling);ciliaMicro(t,swelling);oldTime=tick;}
    const burst=ease(t,.621,.65)*(1-ease(t,.738,.773));
    arrows.forEach((a,i)=>{
      const f=fract(i/arrows.length+1.38*cough),x=mix(.84,-2.97,f);
      a.visible=burst>.025;
      const floor=floorAt(x,swelling)+.058+deposit(x,swelling,cough);
      const open=ceilingAt(x,swelling)-floor;
      a.position.set(x,floor+open*.55,.24);
      a.scale.setScalar(burst*ease(open,.036,.155));
    });
    const approach=ease(t,.02,.13),close=ease(t,.354,.434)*(1-ease(t,.605,.651));
    let cx=-.04,cy=mix(.52,-.23,reveal),w=mix(7.05,6.62,approach),h=mix(3.65,3.91,reveal);
    w-=.38*close;cy-=.032*close;
    if(forcedDetail){cx=-.18;cy=-.975;w=5.15;h=2.13;}
    if(focus==='alveoli'){cx=2.09;cy=.61;w=2.30;h=1.82;}
    const aspect=width/height,half=Math.max(h*.5,w*.5/aspect)/clamp(state.zoom||1,.40,5);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.set(cx,cy+(Number(state.pan)||0),10);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    root.rotation.y=.108+(Number(state.yaw)||0);
    scene.updateMatrixWorld(true);renderer.render(scene,camera);
  }
  function project(id){
    const a=anchorsMap.get(id);if(!a||!a.g.visible)return null;
    const p=V(a.p);p.y+=(a.dy||0)*swelling;
    a.g.localToWorld(p).project(camera);
    if(Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
    return {id,x:(p.x+1)*.5,y:(1-p.y)*.5};
  }
  function resize(){
    const r=canvas.getBoundingClientRect();width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));
    renderer.setSize(width,height,false);update();
  }
  function dispose(){
    const materials=new Set(),geometries=new Set();
    scene.traverse(o=>{if(o.material)materials.add(o.material);if(o.geometry)geometries.add(o.geometry);});
    materials.forEach(mat=>mat.dispose());geometries.forEach(g=>g.dispose());renderer.dispose();
  }
  resize();
  return {update,resize,project,anchors:()=>['bronchus','mucosa','epithelium','alveoli'].map(project).filter(Boolean),dispose};
}
