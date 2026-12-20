import * as T from 'three';
import {box,oval,group,cylinder,rod,path,shadow,mark,mesh,between,v} from './forms.js';
import {smooth} from './narrative.js';

const {sin,cos,PI}=Math,mix=T.MathUtils.lerp;
const shirt=0xf4a04d,skin=0xd88e66,pants=0x32446a,hair=0x241f31,socks=0xf6f0d9;
function head(body){
  const h=group(body,0,1.054,.028);
  cylinder(body,skin,0,.814,0,.096,.116,.232);
  oval(h,skin,0,0,0,.229,.286,.241);
  oval(h,skin,0,-.067,.201,.054,.054,.086);
  oval(h,hair,0,.092,-.047,.255,.245,.254);
  for(let i=0;i<11;i++){
    const a=i*2*PI/11;
    oval(h,hair,.16*sin(a),.173+.025*sin(5*a),.149*cos(a)-.016,.116,.127,.115);
  }
  for(const s of [-1,1]){
    oval(h,hair,s*.184,.03,-.081,.073,.16,.15);
    oval(h,skin,s*.214,-.032,.007,.056,.068,.045);
    oval(h,hair,s*.096,-.004,.219,.016,.023,.016);
  }
  // Neutral face for every day and every observation.
  return h;
}
function torso(body){
  const profile=[[.05,-.069],[.244,-.032],[.274,.05],[.264,.28],[.284,.549],[.28,.664],[.176,.767],[.094,.789]];
  const m=mesh(body,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28),shirt,0,0,0);
  m.scale.set(1.17,1,.85);
  oval(body,0xea823c,0,.043,0,.323,.061,.242);
  oval(body,0xfaca70,0,.737,-.088,.298,.129,.241);
  oval(body,shirt,0,.673,-.197,.27,.149,.176);
  for(const s of [-1,1])path(body,socks,.012,[[.09*s,.739,.115],[.081*s,.658,.198],[s*.095,.483,.241]]);
  path(body,0xfac46b,.014,[[-.184,.288,.171],[-.129,.187,.201],[.129,.187,.201],[.184,.288,.171]]);
}

// Two-link chains preserve the bend direction through sitting and stepping.
function joint(a,b,pole,l1,l2){
  const axis=b.clone().sub(a);
  const distance=Math.max(.001,axis.length());
  axis.divideScalar(distance);
  const along=Math.min(l1,(l1*l1-l2*l2+distance*distance)/(2*distance));
  const normal=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  return a.clone().addScaledVector(axis,along).addScaledVector(normal,Math.sqrt(Math.max(0,l1*l1-along*along)));
}

function limb(parent,leg){
  const color=leg?pants:shirt;
  const r=leg ? .137 : .106;
  const start=oval(parent,color,0,0,0,r,r,r);
  const first=cylinder(parent,color,0,0,0,r*.81,r,1);
  const elbow=oval(parent,color,0,0,0,r*.818,r*.818,r*.818);
  const second=cylinder(parent,color,0,0,0,r*.651,r*.815,1);
  const cuff=cylinder(parent,leg?0x253852:0xffc16d,0,0,0,r*.699,r*.735,1);
  return (a,b,pole)=>{
    const middle=joint(a,b,pole,leg ? .67 : .455,leg ? .719 : .451);
    start.position.copy(a);
    elbow.position.copy(middle);
    between(first,a,middle);
    between(second,middle,b);
    between(cuff,middle.clone().lerp(b,.801),middle.clone().lerp(b,.965));
  };
}

export function student(parent,affected){
  const actor=group(parent),body=group(actor);
  const pelvis=oval(actor,pants,0,0,0,.273,.152,.176);
  torso(body);
  const face=head(body);
  const limbs=[-1,1].map(side=>{
    const foot=group(actor);
    oval(foot,socks,0,-.061,.097,.099,.091,.193);
    oval(foot,socks,0,.005,0,.088,.106,.081);
    const hand=group(actor);
    oval(hand,skin,0,0,0,.069,.097,.06);
    oval(hand,skin,-side*.051,.004,.037,.036,.057,.039);
    return {side,foot,hand,arm:limb(actor,false),leg:limb(actor,true)};
  });
  const brush=group(actor);
  cylinder(brush,0x633d32,0,.04,0,.022,.014,.395);
  cylinder(brush,socks,0,.247,0,.025,.02,.089);
  cylinder(brush,0x287e79,0,.324,0,.01,.034,.078);
  const pad=group(actor);
  box(pad,0x884729,0,0,0,.57,.057,.448,.02);
  box(pad,socks,0,.038,0,.544,.025,.427);
  for(let i=0;i<5;i++)rod(pad,0x638b95,[-.19,.056,.043*i-.128],[.12+.06*sin(i),.056,.043*i-.128],.006);
  const shade=shadow(actor,0,.09,.4,.472,.243);
  const seat=shadow(actor,-1.323,.908,.29,.381,.255);
  const pencil=group(actor);
  rod(pencil,0x433552,[0,-.067,0],[.108,.214,.048],.017,.022);
  mark(actor,'mood');mark(pad,'activity');mark(pencil,'activity');mark(brush,'interest');
  return view=>{
    const {clock,lie,awake}=view;
    const rest=affected?lie*(1-.395*awake):lie;
    const stand=affected?0:view.rise,walk=affected?0:view.walk;
    const drawing=affected?0:view.paint,notes=affected?view.sketch:0;
    const stride=sin(walk*PI*4),moving=sin(walk*PI);
    const angle=(1-lie)*1.318+walk*.81+.09*notes;
    const forward=v(sin(angle),0,cos(angle)),right=v(cos(angle),0,-sin(angle));
    const lean=-1.452*rest+(.115-.073*stand)*(1-rest)+.36*sin(stand*PI)+.065*notes+.056*moving;
    const hip=v(-1.173-.216*lie+.695*stand+1.069*walk,
      1.041+.025*lie+.565*stand-.054*moving*Math.abs(stride),.366-.189*lie+.042*walk);
    pelvis.position.copy(hip);
    pelvis.rotation.y=angle;
    body.position.copy(hip);
    body.rotation.set(lean,angle,0,'YXZ');
    body.scale.y=1+.006*sin(clock*3);
    face.rotation.set(.123+.142*notes-.103*drawing,-.093+.035*sin(clock*1.7),0);
    body.updateMatrix();
    const headPoint=face.position.clone().applyMatrix4(body.matrix);
    shade.position.x=hip.x+.43*(1-stand);
    seat.visible=stand<.07;
    shade.visible=lie<.2;
    const touchX=.146+.086*sin(clock*5.3),touchY=.776-.452*view.progress+.118*sin(clock*3.6);
    const tip=v(1.871+(touchX-.5)*1.628*cos(.466)-.099,1.947+1.875*(touchY-.5),
      .117+(touchX-.5)*1.628*sin(.466)+.196);
    pad.visible=notes>.05;
    pad.position.copy(hip).addScaledVector(forward,.374).add(v(0,.195,.024));
    pad.rotation.set(.19,angle,0,'YXZ');
    pad.scale.setScalar(notes);
    pencil.visible=notes>.78;
    brush.visible=drawing>.01;
    for(const {side:s,foot,leg,arm,hand} of limbs){
      const footAt=v(-.468+walk*1.069,.231,.448-.036*walk)
        .addScaledVector(right,.166*s).addScaledVector(forward,s*.24*stride*moving);
      footAt.y+=.142*Math.max(0,s*cos(4*PI*walk))*moving;
      // Lift feet first, then swing them onto the mattress.
      footAt.lerp(v(-1.406+s*.146,.231,1.531),smooth(lie,.39,1));
      footAt.y+=.83*smooth(lie,0,.572)+.138*sin(PI*lie);
      foot.position.copy(footAt);
      foot.rotation.set(-lie*1.27,angle,0,'YXZ');
      leg(hip.clone().addScaledVector(right,s*.142),footAt,
        forward.clone().multiplyScalar(1-lie).add(v(0,lie+.02,0)));
      const shoulder=v(.299*s,.669,0).applyMatrix4(body.matrix);
      const resting=hip.clone().addScaledVector(forward,.443).addScaledVector(right,.207*s).add(v(0,.172,0));
      const palm=resting.lerp(v(hip.x+.219*s,1.309,.011),lie);
      palm.lerp(hip.clone().addScaledVector(right,s*.327)
        .addScaledVector(forward,.061-.169*s*stride).add(v(0,-.175,0)),stand);
      if(s<0){
        const direction=v(.753,.17+.33*sin(clock*4.5),-.55).normalize();
        const grasp=tip.clone().addScaledVector(direction,-.362);
        grasp.sub(shoulder).clampLength(0,.898).add(shoulder);
        palm.lerp(grasp,drawing);
        brush.position.copy(palm);
        const aim=tip.clone().sub(grasp);
        brush.scale.y=drawing*aim.length()/.362;
        brush.quaternion.setFromUnitVectors(v(0,1,0),aim.normalize());
      }
      if(notes>0)palm.lerp(pad.position.clone().addScaledVector(right,s*(s>0 ? .094+.044*sin(clock*4) : .243))
        .add(v(0,.106,.018)),notes);
      const pole=forward.clone().multiplyScalar(-.56).addScaledVector(right,.48*s).add(v(0,-.618,0));
      arm(shoulder,palm,pole);
      hand.position.copy(palm);
      if(s>0)pencil.position.copy(palm);
    }
    return headPoint;
  };
}
