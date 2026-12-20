import * as T from 'three';
import {patch,curve,thread,bead,slab,loft,add,series,mix} from './mesh.js';

// Continuous elliptical cross-sections with independent transverse and
// anteroposterior diameters. The person faces left throughout the pullback.
function contour(parent,m,levels,trunk=false){
  const centre=curve(levels.map(p=>p.slice(0,3)));
  const radii=curve(levels.map((p,i)=>[p[3],p[4],i]));
  const data=series(64,u=>[centre.getPoint(u),radii.getPoint(u)]);
  patch(parent,m.skin,'response',64,40,(u,v,i)=>{
    const [p,r]=data[i],a=v*Math.PI*2;
    const z=p.z+r.y*Math.sin(a);
    let x=p.x+r.x*Math.cos(a);
    if(trunk&&Math.cos(a)<0){
      const volume=(y0,z0,h,w)=>Math.exp(-(((p.y-y0)/h)**2+((Math.abs(z)-z0)/w)**2));
      x+=(-.229*volume(-4.123,1.06,.625,.794)-.092*volume(-3.126,1.37,.122,1.04)
        +.049*volume(-4.976,.813,.098,.845)+.065*volume(-6.934,0,.149,.119)
        -.072*volume(-5.968,.538,1.11,.373)-.108*volume(-7.916,0,.819,1.14))*Math.cos(a)**2;
    }
    return [x,p.y,z];
  });
}

export function patient(parent,m){
  const body=new T.Group();
  parent.add(body);
  contour(body,m,[
    [.36,-.96,0,.677,.76],[.437,-1.86,0,.952,1.068],[.425,-2.391,0,1.235,1.876],
    [.345,-2.677,0,1.386,2.491],[.264,-2.947,0,1.49,2.638],[.165,-3.817,0,1.537,2.414],[.248,-4.738,0,1.49,2.279],
    [.198,-5.874,0,1.361,1.871],[.111,-6.729,0,1.337,1.719],[.19,-7.639,0,1.359,1.954],
    [.339,-8.417,0,1.402,2.108],[.473,-9.12,0,1.348,2.113],[.486,-9.652,0,1.145,1.821],
    [.417,-9.924,0,.665,1.26],[.341,-10.047,0,.134,.449],
  ],true);
  for(const side of [-1,1]){
    const links=levels=>levels.map(([x,y,z,a,b])=>[x,y,z*side,a,b]);
    contour(body,m,links([
      [.34,-2.545,1.794,.216,.239],[.355,-2.707,2.241,.391,.483],[.327,-3.236,2.416,.793,.706],
      [.312,-3.934,2.589,.658,.598],[.312,-4.767,2.76,.659,.531],[.452,-5.626,2.963,.562,.459],
      [.501,-6.293,3.029,.457,.431],[.405,-6.842,3.104,.546,.487],[.241,-7.552,3.216,.475,.443],
      [.09,-8.485,3.319,.339,.323],[-.038,-9.065,3.341,.305,.237],[-.124,-9.6,3.363,.428,.192],
      [-.107,-10.022,3.352,.441,.184],[-.075,-10.21,3.341,.314,.158],
    ]));
    for(let k=0;k<4;k++){
      const x=-.429+.211*k,z=side*3.36;
      loft(body,m.skin,'response',[[x,-9.96,z],[x-.015,-10.243,z],[x+.035,-10.679+.139*Math.abs(k-1),z],
        [x+.07,-10.845+.132*Math.abs(k-1),z-.048*side]],[.109,.098,.088,.023],.96,9);
    }
    loft(body,m.skin,'response',[[-.317,-9.426,side*3.358],[-.536,-9.704,side*3.241],
      [-.662,-10.083,side*3.237],[-.613,-10.158,side*3.248]],[.175,.144,.107,.026],.96,14);
    const stride=.208*side;
    const leg=links([
      [.36,-8.426,.857,.733,.759],[.328,-9.286,.995,1.169,1.053],[.273,-10.239,1.102,1.196,1.006],
      [.164,-11.424,1.123,1.025,.856],[.112,-12.636,1.096,.816,.716],[.06,-13.632,1.079,.733,.647],
      [.126,-14.263,1.042,.627,.569],[.292,-15.163,1.017,.779,.611],[.458,-15.879,1.029,.794,.602],
      [.466,-16.639,1.038,.619,.526],[.415,-17.663,1.022,.469,.426],[.33,-18.72,1.032,.404,.341],
      [.299,-19.267,1.032,.43,.367],[.288,-19.717,1.035,.491,.401],
    ]);
    for(const p of leg)p[0]+=stride*Math.min(1,(-p[1]-8)/9);
    contour(body,m,leg);
    loft(body,m.skin,'response',[[.799+stride,-19.725,1.04*side],[.384+stride,-19.644,1.036*side],
      [-.211+stride,-19.643,1.063*side],[-.903+stride,-19.785,1.14*side],[-1.469+stride,-19.867,1.184*side],
      [-1.712+stride,-19.857,1.2*side]],[.029,.48,.429,.329,.244,.049],1.26);
  }
  return body;
}

function mark(parent,m,key,points,r=.044,z=.066){
  return thread(parent,m,key,points.map(([x,y])=>[x,y,z]),r,Math.max(points.length*4,12));
}
function panel(parent,x,y){
  const group=new T.Group();
  group.position.set(x,y,0);
  parent.add(group);
  return group;
}

// Standalone pictograms are intentionally outside the anatomy. No signal
// travels from the airway to the limbs, and no muscle changes material.
export function symptoms(parent,m,affected){
  const hot=affected?m.pain:m.healthy;
  const fever=panel(parent,.88,1.29);
  mark(fever,m.bright,'fever',[[-.162,-.235],[-.162,.363],[-.131,.49],[0,.553],
    [.129,.49],[.162,.362],[.162,-.235]],.032);
  mark(fever,m.bright,'fever',series(26,t=>{
    const a=mix(2.36,7.06,t);
    return [.231*Math.cos(a),-.382+.231*Math.sin(a)];
  }),.032);
  bead(fever,hot,'fever',[0,-.384,.086],[.149,.146,.072]);
  const mercury=add(fever,hot,'fever',new T.CylinderGeometry(.072,.072,1,16));
  for(let i=0;i<3;i++)mark(fever,m.bright,'fever',[[.214,i*.145-.045],[i===1?.336:.408,i*.145-.045]],.021);
  if(affected)for(let j=0;j<2;j++)mark(fever,m.pain,'fever',[[-.493+j*.162,-.202],
    [-.535+j*.162,-.071],[-.465+j*.162,.087],[-.491+j*.162,.237]],.028);

  const arm=panel(parent,.88,.016);
  const muscle=[[-.655,-.29],[-.488,.277],[-.365,.427],[-.212,.4],[-.159,.271],
    [-.274,.197],[-.309,.037],[-.272,-.123],[-.092,.065],[.162,.122],[.367,.031],
    [.532,.139],[.646,.071],[.64,-.257],[.202,-.432],[-.18,-.461],[-.558,-.421]];
  slab(arm,m.dim,'myalgia',muscle,-.027,.036,.083);
  mark(arm,m.bright,'myalgia',[...muscle,muscle[0]],.028);
  mark(arm,affected?m.response:hot,'myalgia',[[-.271,-.17],[-.021,-.248],[.185,-.179],[.275,-.078]],.029);
  if(affected)for(const [x,dir] of [[-.037,-1],[.26,1],[.478,1]])
    mark(arm,m.pain,'myalgia',[[x,.212],[x+.063*dir,.321],[x-.009*dir,.35],[x+.077*dir,.524]],.031);

  const battery=panel(parent,.88,-1.346);
  mark(battery,m.bright,'fatigue',[[-.558,-.198],[-.558,.187],[-.532,.264],[-.453,.28],
    [.448,.28],[.539,.247],[.548,.164],[.548,-.176],[.533,-.254],[.455,-.28],[-.467,-.28],
    [-.532,-.254],[-.558,-.198]],.034);
  mark(battery,m.bright,'fatigue',[[.652,-.112],[.652,.112]],.047);
  const bars=series(3,(_,i)=>{
    const mesh=add(battery,hot,'fatigue',new T.BoxGeometry(.167,.349,.072));
    mesh.position.set(-.346+i*.23,0,.012);
    return mesh;
  });
  const marks=[fever,arm,battery];
  return (view,scale)=>{
    const level=affected?.79:.268;
    mercury.position.set(0,-.395+.5*level,.091);
    mercury.scale.y=level;
    bars.forEach((p,i)=>p.visible=!affected||i<=Math.floor(3.99*(1-view.signs[2])));
    marks.forEach((p,i)=>{
      p.visible=view.signs[i]>.002;
      p.scale.setScalar(.72*view.signs[i]*scale);
      p.position.x=.913*scale;
      p.position.y=[1.282,.026,-1.296][i]*scale;
    });
  };
}
