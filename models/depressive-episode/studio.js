import * as T from 'three';
import {box,oval,cylinder,group,glow,rod,path,shadow,mark,mesh,drawing} from './forms.js';
import {smooth} from './narrative.js';

const wood=0x966541,oak=0xe4b47b,linen=0xe6f3e2,teal=0x388c90,indigo=0x354066;
const rim=glow(0x86e5dd);
function bed(room){
  const g=group(room,-1.82,0,-.06);
  shadow(g,0,.023,0,1.16,1.92);
  box(g,0x20374b,0,.38,0,1.86,.45,3.38,.105);
  box(g,wood,0,.95,-1.68,1.91,1.67,.15,.07);
  box(g,teal,0,1.19,-1.58,1.78,1.02,.17,.076);
  for(const x of [-.76,.76])for(const z of [-1.49,1.49])
    cylinder(g,oak,x,.19,z,.068,.057,.38);
  box(g,oak,0,.54,0,1.92,.093,3.44,.04);
  box(g,linen,0,.735,0,1.87,.33,3.37,.143);
  box(g,0xb2dcd8,.2,.971,-1.13,1.29,.27,.77,.13).rotation.x=.13;
  box(g,linen,.2,1,-1.14,1.22,.269,.737,.13).rotation.x=.13;
  // A folded throw leaves the sleeping surface visible.
  const quilt=group(g,-.46,0,.329);
  box(quilt,teal,0,.88,0,1.06,.205,2.64,.09);
  for(let i=0;i<6;i++){
    const z=-.82+i*.398;
    box(quilt,i%2?0x54bdb4:0x51afa7,.01,.961,z,1.04,.08,.349,.036);
    box(quilt,0x8cdbcd,.01,1.006,z+.145,1.018,.01,.026);
  }
  box(quilt,0x85d8c9,0,1.036,-.86,1.068,.126,.335,.055);
  mark(g,'sleep');
}

function windowAndClock(room){
  const g=group(room,-1.68,2.62,-1.874);
  const night=new T.Color(0x16234c),day=new T.Color(0x71cdd8),dusk=new T.Color(0xf7aa83);
  const sky=glow(0x71cdd8);
  box(g,sky,0,0,0,2.31,1.92,.049);
  const sun=oval(g,glow(0xffdc82),.44,.35,.047,.322,.322,.023);
  const moon=group(g,.365,.25,.062);
  oval(moon,glow(0xffefc0),0,0,0,.31,.31,.02);
  oval(moon,sky,.133,.084,.029,.272,.272,.017);
  for(let i=0;i<17;i++){
    const x=-1.46+1.83*((i*.618)%1),y=-.26+.815*((i*.343)%1);
    if(Math.abs(x)<.38&&y<.43)continue;
    oval(moon,glow(0xfffae2),x,y,0,.018,.018,.016);
  }
  for(let i=0;i<10;i++){
    const x=-1.035+.23*i,h=.24+.39*(1+Math.cos(i*1.61))*.5;
    box(g,i%2?0x365579:0x314a64,x,-.944+h*.5,.10,.235,h,.043);
    for(let j=0;j<2;j++)box(g,glow(0xffcc86),x-.05+j*.09,-.995+h,.131,.042,.041,.018);
  }
  for(const x of [-1.148,-.262,1.148])box(g,indigo,x,0,.161,.065,1.98,.132);
  for(const y of [-.971,.969])box(g,indigo,0,y,.166,2.37,.076,.133);
  box(g,oak,0,-.97,.194,2.53,.119,.418,.034);
  for(let j=0;j<3;j++){
    const x=-1.203+j*.101;
    cylinder(g,j%2?0x6977aa:0x566992,x,-.058,.276,.085,.106,2.146);
  }
  mark(g,'sleep');
  const clock=group(room,.066,3.264,-1.69);
  oval(clock,0x0b2537,0,0,0,.47,.47,.086);
  oval(clock,linen,0,0,.071,.422,.422,.035);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(clock,0x233249,.34*Math.sin(a),.34*Math.cos(a),.106,.024,i%3 ? .048 : .09,.018).rotation.z=-a;
  }
  const hands=[.21,.311].map(len=>{
    const pivot=group(clock,0,0,.127);
    box(pivot,0x092233,0,len/2,0,.04,len,.022);
    return pivot;
  });
  oval(clock,wood,0,0,.148,.056,.056,.025);
  mark(clock,'calendar');
  return view=>{
    sky.color.copy(view.instant<.18?dusk:day).lerp(night,view.night);
    sun.visible=view.night<.55;
    sun.position.y=.355-.81*view.night+.167*Math.sin(view.clock*1.37)-.385*(1-smooth(view.instant,0,.28));
    moon.visible=!sun.visible;
    moon.position.y=.32-.72*(1-view.night);
    const hour=19+12*smooth(view.instant,0,.41)+15*smooth(view.instant,.41,.93);
    hands[0].rotation.z=-hour*Math.PI/6;
    hands[1].rotation.z=-hour*Math.PI*2;
  };
}

function decor(room){
  const shelf=group(room,2.12,3.226,-1.652);
  box(shelf,oak,0,0,0,1.97,.092,.53,.038);
  for(let i=0;i<6;i++){
    const h=.31+.17*Math.abs(Math.cos(i*3.56));
    const x=.133+.114*i;
    const book=group(shelf,x,.046,0);
    if(i===0)book.rotation.z=.42;
    box(book,[teal,indigo,0xdd865d,linen][i%4],0,h/2,0,.104,h,.29,.015);
    box(book,oak,0,h*.225,.149,.098,.03,.015);
  }
  oval(shelf,teal,-.574,.226,0,.189,.193,.19);
  cylinder(shelf,teal,-.574,.374,0,.068,.083,.139);
  for(let i=0;i<4;i++){
    const x=-.58+.39*Math.sin(2*i);
    rod(shelf,teal,[-.574,.39,0],[x,.66,0],.012);
    oval(shelf,0xffce74,x,.68,0,.058,.068,.048);
  }
  const plant=group(room,2.787,0,1.164);
  shadow(plant,0,.05,0,.412,.316);
  cylinder(plant,0xd37b56,0,.303,0,.263,.185,.559);
  cylinder(plant,oak,0,.546,0,.294,.29,.103);
  cylinder(plant,0x362831,0,.601,0,.254,.25,.027);
  for(let i=0;i<10;i++){
    const angle=i*2.399,h=.4+.051*i;
    const leaf=group(plant,0,.598,0);
    leaf.rotation.y=angle;
    leaf.rotation.z=.21+.96*(1-i/10);
    oval(leaf,[0x50c495,0x358b72,0x83d497][i%3],0,h*.51,0,.115,h*.51,.051);
    rod(leaf,0x386e57,[0,0,.045],[0,h*.84,.045],.009,.004);
  }
  const light=group(room,-.163,0,-1.24);
  cylinder(light,wood,0,.066,0,.32,.34,.116);
  cylinder(light,oak,0,1.08,0,.033,.039,2.109);
  cylinder(light,glow(0xffce86),0,2.204,0,.219,.386,.478);
  oval(light,glow(0xffebba),0,1.959,0,.311,.064,.311);
}

// Paint an original landscape on the easel. The faint underdrawing remains
// visible ahead of the brush. Revealing paint follows the moving hand.
function artwork(){
  const {ctx:c,map}=drawing(384,448);
  const picture=document.createElement('canvas');
  picture.width=384;picture.height=448;
  const a=picture.getContext('2d');
  function fill(d,color){a.fillStyle=color;a.fill(new Path2D(d));}
  a.fillStyle='#f4b97f';a.fillRect(0,0,384,448);
  a.fillStyle='#fff3bc';a.beginPath();a.arc(255,108,65,0,7);a.fill();
  fill('M0 180 L80 88 L154 163 L188 145 L260 228 L384 156 V448 H0Z','#84759b');
  fill('M0 230 Q84 166 182 226 Q260 164 384 199 V448 H0Z','#495785');
  fill('M0 197 Q88 262 228 250 L384 233 V448 H0Z','#79c8c1');
  fill('M0 276 Q98 232 213 284 L384 297 V448 H0Z','#237570');
  fill('M384 261 Q276 309 124 331 Q68 335 0 390 V448 H384Z','#15384f');
  fill('M73 448 Q53 364 213 342 Q341 322 264 296 Q387 318 221 363 Q123 398 162 448Z','#ffd790');
  for(const [x,y,h] of [[48,331,156],[100,318,95],[327,382,172],[350,297,117],[19,328,82]]){
    a.fillStyle='#163245';a.fillRect(x-3,y-h,6,h);
    for(let i=0;i<3;i++)fill('M'+x+' '+(y-h+i*h*.181)+' l'+h*.19+' '+h*.46+' h-'+h*.38+' Z','#19374d');
  }
  for(let i=0;i<39;i++){
    a.fillStyle=i%2?'#f9de8f':'#d1f5d1';
    a.fillRect(79+(i*31)%271,231+(i*7)%43,6+i%15,2);
  }
  const outline=new Path2D('M0 180 L80 88 L154 163 L188 145 L260 228 L384 156 M0 230 Q84 166 182 226 Q260 164 384 199 M0 276 Q98 232 213 284 L384 297 M384 261 Q276 309 124 331 Q68 335 0 390');
  let last=-1;
  return {map,update(progress){
    const step=Math.round(progress*122);
    if(step===last)return;
    last=step;
    c.fillStyle='#f9efd9';c.fillRect(0,0,384,448);
    c.strokeStyle='#798d95';c.lineWidth=2.5;c.stroke(outline);c.beginPath();c.arc(255,108,65,0,7);c.stroke();
    if(step){
      c.save();c.beginPath();c.moveTo(0,0);
      for(let x=0;x<=384;x+=4)c.lineTo(x,step*4-16+10*Math.sin(x*.03)+5*Math.sin(x*.17));
      c.lineTo(384,0);c.closePath();c.clip();c.drawImage(picture,0,0);c.restore();
    }
    map.needsUpdate=true;
  }};
}
function easel(room){
  const g=group(room,1.871,0,.117);
  g.rotation.y=-.466;
  shadow(g,0,.039,0,1.03,.46);
  for(const side of [-1,1])rod(g,oak,[.88*side,.034,.1],[.13*side,2.986,-.022],.051);
  rod(g,wood,[0,.044,-1],[0,2.8,.015],.068);
  box(g,wood,0,1.69,0,.144,3.11,.127,.024);
  box(g,oak,0,.929,.16,1.987,.112,.345,.026);
  box(g,linen,0,1.948,.153,1.692,1.945,.095,.025);
  box(g,oak,0,2.951,.142,.43,.09,.205,.017);
  const art=artwork();
  mesh(g,new T.PlaneGeometry(1.628,1.875),new T.MeshStandardMaterial({map:art.map,roughness:1}),0,1.947,.206);
  mark(g,'activity');
  return art.update;
}

// Translucent back panel, with soft ambient occlusion behind the props.
function backdrop(room){
  const {ctx:c,map}=drawing(512,320);
  const wall=new T.MeshStandardMaterial({map,color:0xffffff});
  const grad=c.createLinearGradient(0,0,0,320);
  grad.addColorStop(0,'#132b48');grad.addColorStop(.371,'#24526a');grad.addColorStop(1,'#112342');
  c.fillStyle=grad;c.fillRect(0,0,512,320);
  const spread=(x,y,r,a,b)=>{
    const fade=c.createRadialGradient(x,y,0,x,y,r);
    fade.addColorStop(0,a);fade.addColorStop(1,b);
    c.fillStyle=fade;c.fillRect(0,0,512,320);
  };
  spread(117,121,184,'#68bbd5be','#5aacd500');
  spread(237,202,104,'#fcbe78a9','#ffbf7300');
  c.shadowColor='#040e26ce';c.shadowBlur=16;c.shadowOffsetY=11;
  c.fillStyle='#102638';
  c.fillRect(333,48,131,16);c.fillRect(40,35,172,146);
  c.beginPath();c.arc(262,61,32,0,Math.PI*2);c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;
  for(let x=6;x<512;x+=43){
    c.fillStyle='#a9e5ff12';c.fillRect(x,1,1,318);
  }
  box(room,wall,0,1.993,-1.981,6.644,3.99,.115);
}

export function studio(parent){
  const room=group(parent);
  const glass=glow(0x64cdd0,.25);
  box(room,0x143145,0,-.136,0,6.72,.29,4.062,.092);
  box(room,rim,0,-.163,0,6.74,.035,4.068,.014);
  for(let i=0;i<12;i++)box(room,i%2?0x537578:0x47666f,0,.01,-1.81+.328*i,6.577,.05,.321,.021);
  backdrop(room);
  box(room,glass,0,1.993,-1.906,6.56,3.91,.018);
  box(room,glass,-3.328,1.989,-.342,.025,3.98,3.318);
  for(const x of [-3.326,3.326])box(room,rim,x,1.99,-1.934,.024,3.98,.035);
  box(room,rim,0,3.982,-1.952,6.65,.024,.044);
  box(room,rim,-3.324,3.982,-.31,.024,.024,3.29);
  box(room,0x9bb4b6,0,.143,-1.87,6.609,.179,.091);
  oval(room,indigo,.548,.044,.641,1.914,.017,1.189);
  oval(room,0xa4c4bc,.548,.056,.641,1.826,.015,1.084);
  oval(room,0x49577e,.548,.068,.641,1.75,.011,1.019);
  bed(room);
  const sky=windowAndClock(room);
  decor(room);
  const art=easel(room);
  return (view,affected)=>{
    glass.opacity=.01+.26*view.glass;
    sky(view);
    art(affected?0:view.progress);
  };
}
