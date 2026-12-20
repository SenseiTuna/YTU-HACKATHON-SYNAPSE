import * as T from 'three';
import {mesh,vector,mix} from './geometry.js';
import {smooth,chapters} from './narrative.js';

// Paths are parameterized vein-out / artery-in. Integrate the return stroke
// from a fixed turning time so seeks in either direction give the same frame.
export const reversal=chapters[2];
export function travel(t,variant) {
  return variant && t>reversal ? 2*reversal-t : t;
}

function glyph() {
  const profile=new T.Shape();
  profile.moveTo(0,.61);
  profile.lineTo(-.48,-.056);
  profile.lineTo(-.153,.04);
  profile.lineTo(-.088,-.57);
  profile.lineTo(.088,-.57);
  profile.lineTo(.153,.04);
  profile.lineTo(.48,-.056);
  profile.closePath();
  return new T.ShapeGeometry(profile);
}

export function flow(group,variant,upper,lower) {
  const arrow=glyph();
  const layers=[0x0b1829,0xf0fffc].map(color=>{
    const layer=new T.InstancedMesh(arrow,new T.MeshBasicMaterial({color}),36);
    layer.frustumCulled=false;
    group.add(layer);
    return layer;
  });
  const mark=new T.Object3D();
  return view=>{
    const {t,yaw,close,mono}=view;
    const distension=view.distension;
    const facing=vector([-Math.sin(yaw),0,Math.cos(yaw)]);
    const horizontal=vector([Math.cos(yaw),0,Math.sin(yaw)]);
    const tilt=new T.Quaternion().setFromAxisAngle(vector([0,1,0]),-yaw);
    const venous=travel(t,variant);
    const reverse=variant&&t>=reversal;
    let index=0;
    function run(path,count,phase,width,back=false,inset=.07) {
      for(let i=0;i<count;i++) {
        const f=(i/count+phase)%1, u=mix(inset,1-inset,f);
        const scale=width*Math.min(smooth(f,0,.06),smooth(1-f,0,.06));
        if(scale<.01)continue;
        const p=path.at(u,distension);
        const d=path.at(u+.015,distension).sub(path.at(u-.015,distension));
        const a=Math.atan2(-d.dot(horizontal),d.y)+(back?Math.PI:0);
        mark.quaternion.copy(tilt);
        mark.rotateZ(a);
        layers.forEach((layer,k)=>{
          mark.position.copy(p).addScaledVector(facing,path.size(u,distension)+.009+.008*k);
          mark.scale.setScalar(scale*(k?1:1.31));
          mark.updateMatrix();
          layer.setMatrixAt(index,mark.matrix);
        });
        index++;
      }
    }
    if(close<.98) {
      run(upper.renal,3,t*2.08+.13,.413*(1-close));
      run(upper.vein,3,venous*1.68+.12,.385*(1-close),reverse,.126);
      run(upper.artery,3,t*1.68+.1,.323*(1-close),false,.139);
    }
    if(close>.02) {
      run(lower.artery,3,t*2.58+.19,.15*close,false,.023);
      run(lower.veins[0],3,venous*2.04+.126,.174*close,reverse,.125);
      run(lower.veins[2],3,venous*2.04+.29,.174*close,reverse,.125);
    }
    for(const layer of layers) {
      layer.count=index;
      layer.instanceMatrix.needsUpdate=true;
    }
    layers[1].material.color.setHex(mono?0xffffff:0xf0fffc);
  };
}

// Posture symbol, separate from the anatomy. Its head rotates from screen
// left to the top while the frontal dissection remains registered.
export function postureKey() {
  const scene=new T.Scene(), body=new T.Group(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,6);
  camera.position.z=3;
  scene.add(body);
  const tone=new T.MeshBasicMaterial({color:0x79b5b3,side:T.DoubleSide});
  const profile=new T.Shape();
  profile.moveTo(-.07,.48);
  profile.bezierCurveTo(-.158,.468,-.186,.356,-.144,.218);
  profile.bezierCurveTo(-.126,.089,-.21,-.025,-.122,-.192);
  profile.lineTo(-.057,-.342);
  profile.quadraticCurveTo(-.101,-.42,-.045,-.681);
  profile.lineTo(-.044,-.755);
  profile.lineTo(.186,-.755);
  profile.quadraticCurveTo(.203,-.71,.051,-.668);
  profile.lineTo(.062,-.409);
  profile.lineTo(.071,-.296);
  profile.lineTo(.103,-.009);
  profile.lineTo(.088,.222);
  profile.quadraticCurveTo(.166,.342,.041,.444);
  profile.lineTo(.048,.52);
  profile.lineTo(.113,.537);
  profile.lineTo(.119,.601);
  profile.lineTo(.158,.611);
  profile.lineTo(.12,.677);
  profile.bezierCurveTo(.118,.826,-.186,.815,-.105,.581);
  profile.closePath();
  mesh(body,new T.ShapeGeometry(profile),tone,'symbol');
  const signal=new T.MeshBasicMaterial({color:0xf7fcff});
  mesh(body,new T.CircleGeometry(.066,20),signal).position.set(.106,-.062,.02);
  const floor=mesh(scene,new T.PlaneGeometry(1.74,.022),tone);
  const gravity=mesh(scene,glyph(),signal);
  gravity.rotation.z=Math.PI;
  gravity.scale.setScalar(.305);
  return (renderer,view,i,x,y,w,h)=>{
    renderer.setViewport(x,y,w,h);
    renderer.setScissor(x,y,w,h);
    renderer.clear();
    const aspect=h/w;
    camera.top=aspect; camera.bottom=-aspect; camera.updateProjectionMatrix();
    const standing=view.standing;
    const base=-Math.min(1.6,aspect*.57);
    const scale=.87;
    floor.position.set(0,base,0);
    body.scale.setScalar(scale);
    body.rotation.z=(1-standing)*Math.PI/2;
    body.position.set(-.07*standing,base+scale*(.759*Math.sin(standing*Math.PI/2)
      +.17*Math.cos(standing*Math.PI/2))+.025,0);
    gravity.position.set(.59,base+.91,.01);
    tone.color.setHex(view.mono?0xa9a9a9:0x79b5b3);
    signal.color.setHex(view.mono?0xffffff:0xf7fcff);
    renderer.render(scene,camera);
  };
}
