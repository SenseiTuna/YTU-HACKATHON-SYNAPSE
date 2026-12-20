import * as T from 'three';
import {v,box,mesh,cylinder,oval,rod,path,group,shadow,mark,glow} from './forms.js';
import {smooth} from './narrative.js';
const {sin,cos,PI}=Math;
const teal=0x26a59c,dark=0x102635,ivory=0xeef6df,steel=0x47677d,paint=0xfbc457;
const skin=0xd9946f,hair=0x302232,coat=0xe89033,navy=0x364373;
const mix=T.MathUtils.lerp;

// A standing figure with articulated shoulders, hips, knees and ankles.
function traveller(parent){
  const figure=group(parent),pelvis=group(figure);
  const upper=group(pelvis);
  cylinder(upper,coat,0,.311,0,.226,.199,.605).scale.z=.779;
  oval(upper,coat,0,.596,0,.234,.117,.161);
  oval(upper,0xffc059,0,.616,-.108,.251,.123,.141);
  oval(pelvis,navy,0,.032,0,.209,.127,.165);
  cylinder(upper,skin,0,.692,0,.071,.078,.186);
  const head=group(upper,0,.868,0);
  oval(head,skin,0,0,0,.172,.213,.184);
  oval(head,skin,0,-.048,.166,.044,.04,.053);
  oval(head,hair,0,.072,-.054,.199,.188,.185);
  for(let i=0;i<9;i++){
    const a=i*PI/4.5;
    oval(head,hair,.14*cos(a),.124+.017*sin(3*a),.134*sin(a)-.021,.083,.089,.078);
  }
  box(upper,0x26536c,0,.361,-.209,.381,.522,.212,.078);
  box(upper,teal,0,.278,-.324,.301,.211,.055,.025);
  const chains=[-1,1].map(s=>{
    oval(head,skin,s*.159,-.021,.005,.036,.054,.031);
    oval(head,hair,s*.066,-.016,.169,.011,.014,.012);
    path(upper,0x22445f,.022,[[.151*s,.091,.087],[.141*s,.473,.162],[.162*s,.654,.073],[.129*s,.646,-.141]]);
    const leg=group(pelvis,s*.103,0,0);
    cylinder(leg,navy,0,-.223,0,.101,.087,.458);
    const knee=group(leg,0,-.45,0);
    oval(knee,navy,0,0,0,.087,.089,.087);
    cylinder(knee,navy,0,-.224,0,.088,.069,.456);
    const foot=group(knee,0,-.449,0);
    box(foot,ivory,0,-.035,.066,.147,.122,.298,.053);
    box(foot,0x7d92ad,0,-.086,.059,.153,.042,.304,.019);
    const arm=group(upper,s*.241,.559,0);
    oval(arm,coat,0,0,0,.087,.105,.099);
    cylinder(arm,coat,0,-.157,0,.087,.064,.323);
    const elbow=group(arm,0,-.313,0);
    oval(elbow,coat,0,0,0,.065,.072,.067);
    cylinder(elbow,coat,0,-.154,0,.067,.055,.317);
    cylinder(elbow,0xffbc5a,0,-.292,0,.061,.059,.056);
    oval(elbow,skin,0,-.364,0,.053,.085,.059);
    return {s,leg,knee,foot,arm,elbow};
  });
  return {figure,head,pose({step=0,walk=0,climb=0,rest=0,look=0,stairs=false,clock=0,watch=0}){
    upper.rotation.x=.027+.077*walk+.009*sin(2.21*clock);
    upper.rotation.y=.078*walk*sin(step)+.033*sin(1.07*clock);
    upper.scale.y=1+.005*sin(clock*2.19);
    head.rotation.x=.043+.152*look;
    head.rotation.y=watch+.055*sin(1.86*clock);
    const levels=[];
    for(const {s,leg,knee,foot,arm,elbow} of chains){
      const stride=walk*s*sin(step),lift=walk*Math.max(0,s*cos(step));
      leg.rotation.x=-.061-.417*stride-.079*walk-.722*climb*lift-1.458*rest;
      knee.rotation.x=.121+lift*(.536+.415*climb)+1.397*rest;
      if(stairs){
        // Foot coordinates on an advancing flight. One foot stays planted
        // while its partner clears the next riser and lands on the tread.
        const phase=step/PI%1;
        const stance=(Math.floor(step/PI)%2===0)===(s===1);
        const n=.5-phase+(stance?0:2*smooth(phase,.07,.93)-1);
        const dz=.437*n-.04,dy=.84-.107-.159*n-(stance?0:.195*sin(PI*phase));
        const bend=Math.acos(Math.min(1,Math.hypot(dz,dy)/.899));
        leg.rotation.x=-Math.atan2(dz,dy)-bend;
        knee.rotation.x=2*bend;
      }
      foot.rotation.x=-(leg.rotation.x+knee.rotation.x)+.15*lift;
      arm.rotation.x=.448*stride-.57*rest-.058;
      elbow.rotation.x=-.221-.25*walk-1.021*rest;
      levels.push(.45*cos(leg.rotation.x)+.449*cos(leg.rotation.x+knee.rotation.x));
    }
    pelvis.position.y=stairs ? .84 : .108+Math.max(...levels);
  }};
}

function bench(parent,x,z){
  const b=group(parent,x,0,z);
  for(const s of [-1,1]){
    box(b,steel,s*.723,.268,0,.101,.525,.415,.024);
    box(b,steel,s*.712,.713,-.24,.056,.961,.069);
  }
  for(let i=0;i<3;i++){
    box(b,0xd89054,0,.545,.183-i*.199,1.874,.085,.178,.026);
    box(b,0xbe7645,0,.776+i*.204,-.257,1.874,.174,.104,.023);
  }
}

export function activity(parent,affected){
  const person=traveller(parent);
  const stairs=group(parent);
  if(affected){
    bench(parent,0,-.146);
    person.figure.position.z=.055;
    person.figure.rotation.y=-.61;
    const book=group(person.figure,0,.829,.492);
    book.rotation.x=.316;
    box(book,navy,0,0,0,.623,.072,.368,.031);
    box(book,ivory,0,.04,0,.599,.036,.352);
    box(book,steel,0,.061,0,.013,.006,.341);
  }else{
    for(let i=0;i<4;i++){
      box(stairs,0x518993,0,0,0,.439,.187,.649,.021);
      box(stairs,0xb0e9d4,0,0,0,.442,.041,.666,.015);
    }
    person.figure.rotation.y=1.407;
  }
  mark(parent,'heart');
  return view=>{
    const step=view.seconds*4.31;
    if(affected){
      person.pose({rest:1,look:.34,clock:view.seconds});
      person.figure.position.y=.112;
    }else{
      person.pose({step,walk:1,stairs:true,clock:view.seconds});
      const phase=step/PI%1;
      stairs.children.forEach((m,i)=>{
        const n=Math.floor(i/2)-.5-phase;
        const lo=Math.max(-1.197,n-.5),hi=Math.min(1.779,n+.5);
        m.visible=hi-lo>.015;
        m.position.set(.437*(lo+hi)/2,.159*n-(i%2 ? .019 : .122),0);
        m.scale.x=Math.max(.015,hi-lo);
      });
    }
  };
}

function coach(parent){
  const bus=group(parent);
  shadow(bus,1.29,.044,-.302,2.179,.777);
  box(bus,teal,1.388,1.47,-.711,4.362,2.422,1.77,.169);
  box(bus,0x143d52,1.389,1.785,.171,4.265,1.438,.055,.023);
  box(bus,ivory,1.39,2.667,-.704,4.285,.173,1.736,.081);
  box(bus,steel,1.93,2.794,-.746,1.421,.212,1.097,.091);
  for(let i=0;i<4;i++){
    const x=1.08+.681*i;
    box(bus,0x5aa4b6,x,1.804,.218,.616,1.064,.052,.023);
    box(bus,0x2e5268,x,1.397,.251,.537,.201,.043,.017);
    rod(bus,0x97cfd1,[x-.234,1.874,.249],[x+.041,2.281,.249],.017);
  }
  box(bus,paint,2.093,.934,.205,2.82,.116,.082);
  box(bus,ivory,2.093,.657,.209,2.82,.399,.092);
  const wheels=[];
  for(const x of [1.141,2.957])for(const z of [.241,-1.538]){
    const axle=group(bus,x,.395,z);
    wheels.push(axle);
    for(const [r,col,d] of [[.397,dark,0],[.236,0xa7bec6,.104],[.132,steel,.134]]){
      cylinder(axle,col,0,0,d,r,r,.146).rotation.x=PI/2;
    }
    for(let i=0;i<6;i++)oval(axle,dark,.177*cos(i*PI/3),.177*sin(i*PI/3),.189,.025,.025,.018);
  }
  const gate=group(bus,.064,0,.236);
  box(gate,dark,0,1.414,0,1.208,2.311,.072,.035);
  box(gate,0x26435a,0,1.477,.037,1.026,2.072,.042);
  box(gate,0x55788c,0,1.688,.071,.842,1.198,.024,.011);
  for(let i=0;i<2;i++)box(gate,i?paint:steel,0,.184+i*.151,.193-i*.055,.994,.123,.322);
  for(const s of [-1,1]){
    rod(gate,paint,[s*.477,.462,.235],[s*.477,2.227,.235],.024);
    oval(gate,glow(0xffe4a1),s*.438,2.484,.04,.045,.04,.031);
  }
  const doors=[-1,1].map(s=>{
    const pivot=group(gate,s*.553,0,.301);
    const panel=group(pivot,-.267*s,1.391,0);
    box(panel,teal,0,0,0,.543,2.128,.071,.032);
    box(panel,dark,0,.262,.045,.439,1.397,.042,.019);
    box(panel,0x7099a9,0,.267,.071,.371,1.312,.026);
    box(panel,paint,0,-.703,.047,.519,.081,.04);
    return {pivot,s};
  });
  box(bus,0x15334c,-.764,1.864,-.674,.079,1.304,1.43,.036);
  box(bus,ivory,-.789,.518,-.686,.096,.184,1.424);
  for(const z of [-.119,-1.229])oval(bus,glow(0xffebbc),-.831,.801,z,.049,.099,.143);
  rod(bus,steel,[-.672,2.341,.125],[-.959,2.254,.451],.025);
  box(bus,dark,-.94,2.09,.437,.139,.321,.114,.056);
  mark(bus,'trip');
  return view=>{
    bus.visible=view.arrival>.006;
    bus.position.x=5.319*(1-view.arrival);
    for(const axle of wheels)axle.rotation.z=-bus.position.x/.397;
    for(const {pivot,s} of doors)pivot.rotation.y=-s*1.519*view.door;
  };
}

function stop(parent){
  box(parent,0x112f46,0,-.198,0,7.5,.351,3.872,.127);
  box(parent,0x587581,0,-.041,.98,7.485,.093,1.853,.038);
  box(parent,0x8bdfce,0,-.106,1.918,7.219,.036,.041);
  for(let i=0;i<13;i++)box(parent,0x90b4b8,-3.462+.58*i,.014,1.111,.021,.012,1.47);
  box(parent,0xf8c466,0,.013,.721,7.29,.018,.096);
  const sign=group(parent,-2.968,0,.255);
  cylinder(sign,0xd2e3df,0,1.158,0,.053,.067,2.535);
  box(sign,0x287795,0,2.464,0,.737,.918,.139,.066);
  box(sign,ivory,0,2.464,.078,.622,.794,.043,.02);
  box(sign,0x183f57,0,2.497,.112,.451,.543,.061,.03);
  box(sign,ivory,0,2.561,.155,.361,.213,.043);
  for(const s of [-1,1]){
    box(sign,dark,s*.14,2.214,.126,.103,.148,.062);
    oval(sign,paint,s*.136,2.355,.16,.041,.041,.025);
  }
  bench(parent,-1.889,-.205);
  for(let i=0;i<12;i++){
    const h=1.143+.944*(1+sin(i*2.38));
    const x=-3.391+i*.622;
    box(parent,i%2?0x19384d:0x264a60,x,h*.5,-1.772,.605,h,.181,.039);
    for(let row=0;row<Math.floor(h/.47)-1;row++)for(const s of [-1,1])
      box(parent,(row+i+s)%4?0x3f6879:0xe0ac72,x+.13*s,h-.311-.431*row,-1.665,.135,.182,.028);
  }
  for(const x of [-3.332,3.26,1.94]){
    cylinder(parent,0x795035,x,.92,-1.181,.061,.102,1.836);
    for(let j=0;j<5;j++)oval(parent,j%2?0x39887d:0x256659,x+.324*sin(j*2),1.664+.294*j,-1.173,.367,.61,.322);
  }
  mark(parent,'trip');
}

export function journey(parent,affected){
  stop(parent);
  const moveBus=coach(parent);
  const {figure,head,pose}=traveller(parent);
  const cast=shadow(parent,0,.039,0,.33,.191);
  mark(figure,'trip');
  return view=>{
    moveBus(view);
    const {approachStop:a,decision:d,turn}=view;
    const walk=sin(PI*a)+sin(PI*d);
    const dest=affected?-1.923:.065;
    const x=mix(-1.439,-.432,a)+(dest+.432)*d;
    const z=1.079+(affected ? .338 : -.617)*d;
    const y=.012+(affected?0:.399*smooth(d,.243,.862));
    figure.position.set(x,y,z);
    cast.position.set(x,y+.029,z);
    cast.visible=affected||d<.42;
    figure.rotation.y=.397+.891*a+(affected?-2.85:1.922)*turn+(affected ? .453 : -.696)*d;
    const watch=.494*(smooth(view.instant,.70,.765)-smooth(view.instant,.776,.849));
    pose({step:(a+d)*4*PI,walk,climb:affected?0:sin(PI*d)*.55,look:.219,clock:view.seconds,watch});
    figure.updateMatrixWorld(true);
    return head.getWorldPosition(v());
  };
}
