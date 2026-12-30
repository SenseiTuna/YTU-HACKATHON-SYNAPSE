import type { Mechanism } from './types.ts';
import * as T from 'three';
import {type P, ramp, bell, ball, cloud, cable, curve, pulse, native, warp, ellipsoid, TAU, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["Karpal tünelde median sinir","Median nerve in the carpal tunnel"],
  note:["Sağ bilekte bir bası örneği. Tendonlar ve sarı sinir demetleri temsili. Hareketli işaretler iletim testi değildir.","One compression pattern in a right wrist. Tendons and gold nerve bundles are illustrative. Moving markers are not a conduction test."],
  sources:[
    ["AAOS","https://orthoinfo.aaos.org/en/diseases--conditions/carpal-tunnel-syndrome/"],
  ],
  eye:[-.08,-1,.32],center:[-255,875,27],size:[54,38],
  steps:[
    {at:0, point:[-254,875,37], title:["Dar geçit","Confined passage"],
      text:["Karpal kemiklerin oluşturduğu oluğun üstünü fleksör retinakulum örter.","The flexor retinaculum roofs a groove formed by the carpal bones."]},
    {at:0.25, point:[-252.4,870.21,32.595], title:["Tendonların kayması","Tendon gliding"],
      text:["Parmaklar bükülürken dokuz fleksör tendonu median sinirin yanından kayar.","Nine flexor tendons slide alongside the median nerve as the digits bend."]},
    {at:0.5, point:[-254.29,868.9,33.36], title:["Yer azalması","Less room"],
      text:["Bu örnekte tendonların çevresindeki kılıflar kalınlaşarak tünelde daha çok yer kaplıyor.","In this example, thickening of the sheaths around the tendons takes up more space."]},
    {at:0.75, point:[-255,870,37], title:["Sinirin biçimi","Nerve shape"],
      text:["Artan basınç altında median sinir retinakulumun derininde yassılaşabilir.","Raised pressure can flatten the median nerve beneath the retinaculum."]},
    {at:1, point:[-255.3,874.4,37.08], title:["Duyusal iletim","Sensory conduction"],
      text:["Sinir iletimi yavaşlayabilir. Başparmak, işaret ve orta parmakta karıncalanma olabilir.","Conduction can slow, with tingling in the thumb, index and middle fingers."]},
  ],
  build(root,parts) {
    for(const id of ['3383','3388','3382','3367','3374','3390','3361','3389'])native(root,parts,'FJ'+id,0xe1c9a9,1,[869,884],true);
    const roof=native(root,parts,'FJ1471',0xb09680,.65,[869,884]);
    const poses=[warp(roof,(p,t)=>{p.z+=.75*ellipsoid((p.x+255)/15,(p.y-871)/13,(p.z-40)/9)*ramp(t,.45,.8)})];
    const markers=cloud(root,9,0x996844);
    const cord=curve([[-254,884,28.6],[-254.5,880,31.6],[-255,876,33.6],[-255.6,872,34.7],[-256,869,35]]);
    const press=(v:number,t:number)=>ramp(t,.43,.8)*ramp(v,.24,.84);
    const median=(v:number,t:number,p:T.Vector3)=>{
      cord(v,t,p);p.z+=2.38*press(v,t);
    };
    const nerve=cable(root,0xefbd72,median,(v,t)=>2.27+1.12*press(v,t),52,22,.68,
      (v,t)=>1.67-1.02*press(v,t));
    poses.push(nerve.update);
    for(let i=-3;i<=3;i++)poses.push(cable(root,i%2?0xc88134:0xfbd58f,(v,t,p)=>{
      median(v,t,p);p.x+=i*(.55+.26*press(v,t));p.z+=.18*cos(9*v+i);
    },.28,38,6).update);
    const centres:P[]=[];
    for(let i=0;i<9;i++){
      const col=i%4,depth=i<4?0:1;
      const x=i===8?-261.7:-258.2+col*3.04+depth*.75;
      const z=i===8?31.7:28.84+depth*3.22-(col>1&&depth===0?1.4:0);
      centres.push([x,870,z]);
      const axis=(v:number,t:number,p:T.Vector3)=>p.set(x+1.2-1.3*v,884-15*v,
        z-6*bell((v+.04)/.36)+.35*pulse(t,.02,.32));
      poses.push(cable(root,0xf4d8ae,axis,1.16,20,10).update);
      poses.push(cable(root,0xab5844,axis,(v,t)=>1.22+.44*ramp(v,0,.68)*ramp(t,.23,.56),28,10,.44).update);
    }
    const cap=ball(root,0xffc469,[-256,869,35],[2.27,.28,1.67]);
    const bundles=cloud(root,9,0xa86633);
    const tendons=cloud(root,9,0xffedd0);
    const sheaths=cloud(root,9,0xb6765d);
    const dot=ball(root,0xfeffcf,[-258,853,37],[.7,.7,.7]);
    return t=>{
      for(const u of poses)u(t);
      centres.forEach(([x,,z],i)=>{
        const v=.98-i*.018-.56*pulse(t,0,.49),slide=.35*pulse(t,.02,.32);
        tendons.put(i,x-.1,868.91,z+slide,1.16,.22,1.16);
        const thick=1.22+.44*ramp(t,.23,.56);
        sheaths.put(i,x-.1,869,z+slide,thick,.19,thick);
        const a=i*TAU/9,k=press(1,t);
        bundles.put(i,-256+cos(a)*(1.6+.95*k),868.79,35+2.38*k+sin(a)*(1.02-.7*k),.41,.18,.38-.19*k);
        markers.put(i,x+1.2-1.3*v,884-15*v,z+slide+1.09-6*bell((v+.04)/.36),.74,.31,.28);
      });
      markers.end();bundles.end();tendons.end();sheaths.end();
      cap.position.z=35+2.38*press(1,t);cap.scale.set(2.27+1.12*press(1,t),.28,1.67-1.02*press(1,t));
      median(1-.27*ramp(t,.66,.83)-.11*ramp(t,.83,1),t,dot.position);
      dot.position.z+=1.1;dot.position.y-=.44;dot.visible=t>.66;
    };
  },
};
