import {curve,PI,tau,sin,cos,mix,surface,membrane,randomStream} from './surfaces.js';

// Left lateral view of an anteflexed uterus. Anterior is screen left,
// cranial is up. The cut plane is z=0. The far half extends away from it.
// Each organ has its own matched anterior and posterior contours.
export function makePelvis() {
  const soft=surface(),film=surface(),bone=surface();
  function organ(a,b,w,tint,inside,depth,folds,covered=1) {
    const front=curve(a),back=curve(b);
    const at=(u,v,f=1)=>{
      const p=front.getPoint(u),q=back.getPoint(u);
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      const phase=tau*folds*u+1.18*sin(3*v+12*u)+.43*cos(24*u-2*v);
      const rug=.063*sin(phase)+.025*cos(2.5*phase+v);
      const r=f===1?1:f*(1+rug);
      const x=mix(p.x,q.x,.5-.5*r*cos(v)), y=mix(p.y,q.y,.5-.5*r*cos(v));
      return [x,y,-.08-.49*depth*d*sin(v)*r,.78+.19*sin(phase)+.2*sin(v)];
    };
    soft.grid(104,28,inside,(u,v)=>at(u,PI*v,w));
    soft.grid(80,24,tint,(u,v)=>at(u,PI*v));
    film.grid(64,22,tint,(u,v)=>at(u*covered,-PI*v));
    for (const angle of [0,PI]){
      soft.grid(104,9,tint,(u,v)=>{
        const p=at(u,angle,w),q=at(u,angle);
        return [mix(p[0],q[0],v),mix(p[1],q[1],v),-.08+.028*sin(PI*v),
          .74+.23*sin(v*PI)+.105*cos(125*u+v*5)+.07*sin(242*u)];
      });
    }
  }
  // Vagina and fornices, behind the cervix and below the bladder.
  organ([[-.56,-1.96],[-.42,-1.52],[-.27,-1.12],[-.16,-.76],[-.13,-.5],[.03,-.35],[.36,-.37]],
    [[.0,-1.96],[.22,-1.53],[.45,-1.24],[.76,-1.0],[.934,-.76],[.91,-.39],[.36,-.37]],
    .37,0x965672,0x61364f,.77,16,.55);
  // Rectal ampulla, narrowing at the anorectal junction.
  organ([[.45,-1.97],[.64,-1.58],[.93,-1.18],[1.085,-.77],[1.04,-.34],[1.08,.1],[1.15,.52],[1.14,.96],[.99,1.36],[1.11,1.86]],
    [[.83,-1.97],[1.0,-1.67],[1.55,-1.39],[1.871,-.95],[1.91,-.42],[1.81,.12],[1.83,.55],[1.77,1.04],[1.57,1.4],[1.76,1.92]],
    .69,0x846b82,0x493e5a,.94,9);
  // Neck of the bladder continues into the urethra.
  organ([[-1.138,-1.87],[-1.046,-1.52],[-1.02,-1.23],[-1.156,-1.036],[-1.61,-.894],[-1.88,-.55],[-1.817,-.135],[-1.55,.094],[-1.095,.109]],
    [[-.855,-1.87],[-.756,-1.5],[-.68,-1.23],[-.57,-1.04],[-.414,-.86],[-.303,-.522],[-.306,-.231],[-.62,-.051],[-1.095,.109]],
    .77,0x418eaa,0x214c68,.92,11);
  // Continuous bony surface joining the fused sacral bodies.
  const sacrum=curve([[2,1.86],[2.205,1.115],[2.313,.558],[2.338,.05],[2.291,-.411],[2.216,-.793],[2.114,-1.07],[1.986,-1.257]]);
  bone.grid(72,16,0x6a889a,(u,v)=>{
    const p=sacrum.getPoint(u);
    return [p.x+(.319-.26*u)*(2*v-1),p.y,-.24-.11*cos(v*PI)**2,.72+.15*sin(16*v)];
  });
  // Section of the pubic symphysis, sacrum and coccyx.
  const rng=randomStream(147);
  function section(x,y,a,b,turn) {
    const p=(u,r,z)=>{
      const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.67);
      const dx=r*a*f(cos(tau*u)),dy=r*b*f(sin(tau*u));
      return [x+dx*cos(turn)-dy*sin(turn),y+dx*sin(turn)+dy*cos(turn),z,
        .5+.26*rng()+.11*sin(106*u+29*r)];
    };
    bone.grid(80,14,0x718792,(u,v)=>p(u,v*.88,-.157+.012*sin(v*PI)));
    bone.grid(80,8,0x9cb6bd,(u,v)=>p(u,.88+.12*sin(v*PI*.65),-.156-.31*v*v));
  }
  section(-2.12,-1.047,.229,.542,.44);
  [[2.019,1.68,.326,.252,.29],[2.205,1.115,.314,.265,.29],[2.313,.558,.291,.25,.11],
    [2.338,.05,.241,.22,-.015],[2.291,-.411,.203,.207,-.11],[2.216,-.793,.136,.156,-.22],
    [2.114,-1.07,.096,.106,-.39],[1.986,-1.257,.07,.091,-.64]].forEach(d=>section(...d));

  // Pelvic floor recedes behind the open visceral section.
  const floor=curve([[-2.01,-1.18],[-1.56,-1.64],[-.53,-1.864],[.4,-1.83],[1.1,-1.632],[2,-1.215]]);
  soft.grid(72,14,0x564e6e,(u,v)=>{
    const p=floor.getPoint(u);
    return [p.x,p.y+.28*v+.03*sin(7*u+v),-.52-.35*v,.68+.21*cos(47*v+4*u)];
  });
  // Recesses of the supporting soft tissue around the pelvic viscera.
  const contour=curve([[-2.1,-.9],[-1.61,-.46],[-.92,.127],[-.005,-.06],[.41,.205],
    [.713,.7],[.959,-.212],[1.352,.371],[1.742,1.471],[2.118,1.59]]);
  soft.grid(126,32,0x2e4253,(u,v)=>{
    const p=contour.getPointAt(u),q=floor.getPointAt(u);
    const line=sin(94*u+3*v+.98*sin(17*v-5*u));
    return [mix(p.x,q.x,v),mix(p.y,q.y,v),-.76-.08*sin(PI*v),.77+.058*line+.03*sin(83*v)+.05*rng()];
  });
  const shell=film.mesh('Pelvic glass',membrane());
  const anatomy=soft.mesh('Pelvis minor');
  anatomy.userData.key='pelvis';
  return [anatomy,bone.mesh('Symphysis pubica / os sacrum'),shell];
}
