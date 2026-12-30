import * as T from 'three';
import type { Mechanism } from './types.ts';
import { anatomy, ease, Fibres, grain, grains, pigment, step, v } from './shared/g03.ts';

// Integrated arousal keeps both rhythms continuous on arbitrary seeks.
function integral(t:number,a:number,b:number){
  const u=T.MathUtils.clamp((t-a)/(b-a),0,1);
  return (b-a)*u*u*u*(1-.5*u)+Math.max(0,t-b);
}
function cycle(t:number){
  const drive=ease(.055,.38,t)-ease(.63,.94,t);
  const area=integral(t,.055,.38)-integral(t,.63,.94);
  const beat=(.51+6.4*t+4.93*area)%1,breath=(.106+1.72*t+1.55*area)%1;
  const atrial=ease(0,.12,beat)-ease(.12,.28,beat);
  const ventricular=ease(.14,.36,beat)-ease(.41,.78,beat);
  const inhale=(ease(0,.42,breath)-ease(.42,1,breath))*(.54+.46*drive);
  return {drive,atrial,ventricular,inhale,breath};
}

// Shared displacement field across segment boundaries. The lung bases
// descend farther than the apices, with a small anterior expansion.
function respiratoryMotion(m:T.Mesh){
  const attr=m.geometry.attributes.position,scale=m.scale.x;
  const start=attr.array.slice(),offset=new Float32Array(attr.count*3);
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i)*scale,y=attr.getY(i)*scale,z=attr.getZ(i)*scale;
    const low=1-ease(1170,1380,y);
    offset[3*i]=x*(.014+.055*low)/scale;
    offset[3*i+1]=(1.4-18.6*low)/scale;
    offset[3*i+2]=(z+96)*(.013+.073*low)/scale;
  }
  m.frustumCulled=false;
  return (a:number)=>{
    for(let i=0;i<offset.length;i++)attr.array[i]=start[i]+a*offset[i];
    attr.needsUpdate=true;
  };
}

// Example airway paths follow the specimen's tracheal bifurcation, hilar
// and lobar landmarks. No airway narrowing is introduced in a panic attack.
function bronchi(root:T.Group){
  const fork=v(-4,1322,-88),inlet=v(-3,1393,-43);
  const main=[inlet,v(-4,1364,-60),v(-4,1340,-78),fork];
  const tree=new Fibres().add(main,10.3,9.37,32,21);
  const cartilage=new Fibres();
  const trachea=new T.CatmullRomCurve3(main);
  for(let i=0;i<14;i++){
    const u=.025+i*.068,p=trachea.getPointAt(u),n=trachea.getTangentAt(u);
    const radial=v(1,0,0).cross(n).normalize();
    cartilage.add(Array.from({length:19},(_,k)=>{
      const a=.62+k*(2*Math.PI-1.24)/18;
      return p.clone().addScaledVector(radial,(10-.92*u)*Math.cos(a)).add(v((10-.92*u)*Math.sin(a),0,0));
    }),1.12,1.12,22,6);
  }
  cartilage.mesh(root,pigment(0xe3cba8,.98));
  const paths:T.CatmullRomCurve3[]=[];
  // Adjacent branch cuts are oblique. Blend their open ends at the
  // bifurcations so the background cannot show through either hilum.
  const junctions:[T.Vector3,number][]=[[fork,9.4]];
  for(const side of [-1,1]){
    const left=side>0,h=left?v(46,1296,-95):v(-32,1290,-96);
    const upper=left?v(54,1304,-96):v(-44,1302,-91);
    const lower=left?v(56,1263,-116):v(-46,1258,-109);
    const mid=left?v(21,1307,-96):v(-20,1303,-95);
    junctions.push([h,5.74]);
    tree.add([fork,mid,h],7.65,5.7,16,14);
    tree.add([h,upper,v(side*58,1323,-96),v(side*67,1350,-87)],4.5,1.7);
    tree.add([h,h.clone().lerp(lower,.5).add(v(0,1,-3)),lower,v(side*66,1221,-137)],5.1,1.76);
    const plane=left?upper:h.clone().lerp(lower,.57);
    tree.add([plane,v(side*57,left?1298:1267,-74),v(side*84,left?1290:1255,-41)],3.61,1.39);
    paths.push(new T.CatmullRomCurve3([...main,mid,h,lower,v(side*66,1221,-137)]));
    for(let i=0;i<12;i++){
      const start=i<4?upper:i<8?lower:plane;
      const a=1.57*i+.1;
      const tip=start.clone().add(v(side*(25+6*Math.cos(i*4)),(i<4?24:i<8?-21:0)+Math.sin(a)*13,Math.cos(a)*22));
      const junction=start.clone().lerp(tip,.56).add(v(side*4,0,-2));
      tree.add([start,junction,tip],2.6,1.15);
      for(const s of [-1,1])tree.add([tip,tip.clone().add(v(side*6,2*s,-3)),tip.clone().add(v(side*12,s*9,7*s))],1.16,.42,7);
    }
  }
  const lungTree=tree.mesh(root,pigment(0xca9a70,.97));
  const breathe=respiratoryMotion(lungTree);
  const moveJunctions=junctions.map(([p,r])=>{
    const sphere=new T.SphereGeometry(r,22,14).translate(p.x,p.y,p.z);
    const junction=new T.Mesh(sphere,lungTree.material);
    root.add(junction);
    return respiratoryMotion(junction);
  });
  const air=grains(root,26,0xe2f6fa,10);
  air.material.transparent=true;air.material.opacity=.95;air.material.depthWrite=false;
  air.renderOrder=2;
  return ({inhale,breath}:ReturnType<typeof cycle>)=>{
    breathe(inhale);
    for(const move of moveJunctions)move(inhale);
    const phase=ease(0,.42,breath)-ease(.42,1,breath);
    const speed=Math.abs(Math.sin(Math.PI*(breath<.42?breath/.42:(breath-.42)/.58)));
    paths.forEach((c,i)=>{
      for(let j=0;j<13;j++){
        const u=(j/13+phase*.53)%1;
        const p=c.getPointAt(u);
        p.x+=(i?1:-1)*2.9*(1-ease(.24,.47,u));
        const low=1-ease(1170,1380,p.y);
        p.x+=inhale*p.x*(.014+.055*low);
        p.y+=inhale*(1.4-18.6*low);
        p.z+=inhale*(p.z+96)*(.013+.073*low);
        const s=(.45+.55*speed)*(1.98-.95*u);
        grain(air,i*13+j,p,s,1.78*s,s,c.getTangentAt(u));
      }
    });
    air.instanceMatrix.needsUpdate=true;
  };
}

export const mechanism:Mechanism={
  title:['Panik atakta kalp ve solunum','Heartbeat and breathing during panic'],
  kind:'function',atlas:true,eye:[.16,.035,1],center:[1,1269,-84],size:[288,265],
  note:['Hareketler ve hava yolları temsilîdir. Benzer değişimler eforla da görülebilir. Tek atak tanı koydurmaz. Yineleyen beklenmedik ataklar ve en az bir ay süren kaygı veya davranış değişikliği değerlendirilir.',
    'Motion and airways are illustrative. Exertion can cause similar changes. One attack is insufficient for diagnosis. Assessment considers recurrent unexpected attacks and at least a month of worry or changed behaviour.'],
  sources:[['National Institute of Mental Health · Panic disorder','https://www.nimh.nih.gov/health/publications/panic-disorder-when-fear-overwhelms']],
  steps:[
    step(0,[48.05,1238.32,-18.18],'Dinlenme','At rest','Kalp atarken kulakçıklar karıncıklardan önce kasılır. Hava iki akciğere girip çıkar.','The atria contract before the ventricles during each heartbeat. Air flows in and out of both lungs.'),
    step(.25,[63.29,1224.5,-22.71],'Ani çarpıntı','Sudden palpitations','Kişi dinlenirken beklenmedik bir çarpıntı hisseder. Sempatik uyarı kalbin daha hızlı ve güçlü atmasına katkıda bulunabilir.','At rest the person unexpectedly feels a pounding heartbeat. Sympathetic activation can make the heart beat faster and harder.'),
    step(.5,[-64.3,1213.78,-6.63],'Solunum hızlanır','Breathing quickens','Bu atakta kişi daha hızlı solur ve nefesinin yetmediğini hisseder. Soluk alırken akciğer tabanları aşağı iner.','During this attack the person breathes faster and feels short of breath. The lung bases descend with inhalation.'),
    step(.75,[25.38,1256.74,-21.88],'Yoğun korku','Intense fear','Kişi korkunun dakikalar içinde doruğa çıktığını anlatır. Bedensel belirtiler sürerken de kalp ve hava yolları yapısını korur.','The person reports fear peaking within minutes. The heart and airways remain structurally intact while symptoms continue.'),
    step(1,[49.21,1230.92,-14.71],'Atak yatışır','The attack subsides','Kalp ve solunum yavaşlar. Kişinin yeni bir ataktan kaygılanıp yolculuklardan kaçınması ayrıca sorgulanır.','Heartbeat and breathing slow down. Worry about another attack and avoidance of travel are assessed separately.'),
  ],
  build(root,parts){
    const lungs:((a:number)=>void)[]=[];
    const heart:((state:ReturnType<typeof cycle>)=>void)[]=[];
    for(const [key,m] of parts){
      const n=+key.slice(4);
      m.geometry.setAttribute('position',m.geometry.attributes.position.clone());
      if(n>=741){
        anatomy(root,key,m,n%3===1?0xe89f8d:0xd88c87,n>750?.34:.26);
        m.renderOrder=1;
        lungs.push(respiratoryMotion(m));
      }else{
        const atrium=n===616||n===618;
        const mat=anatomy(root,key,m,atrium?0xb86b61:0xb24640);
        const base=mat.color.clone(),flush=new T.Color(atrium?0xea8c72:0xe45c43);
        const pos=m.geometry.attributes.position,orig=m.geometry.attributes.restPosition;
        // Blend around the AV junction instead of detaching the chambers.
        heart.push(({drive,atrial,ventricular,inhale})=>{
          const strength=.088+.055*drive;
          for(let i=0;i<pos.count;i++){
            const x=orig.getX(i)*1000,y=orig.getY(i)*1000,z=orig.getZ(i)*1000;
            const f=ease(-13,29,(x-21)*.75-(y-1248)*.44+(z+62)*.44);
            const squeeze=strength*(atrial*(1-f)+ventricular*f);
            pos.setXYZ(i,(x-(x-42)*squeeze)/1000,(y-(y-1224)*squeeze*.62-4*inhale)/1000,(z-(z+57)*squeeze)/1000);
          }
          pos.needsUpdate=true;
          mat.color.copy(base).lerp(flush,drive*(.58+.42*(atrium?atrial:ventricular)));
        });
      }
    }
    const airflow=bronchi(root);
    return t=>{
      const state=cycle(t);
      for(const fn of heart)fn(state);
      for(const fn of lungs)fn(state.inhale);
      airflow(state);
    };
  },
};
