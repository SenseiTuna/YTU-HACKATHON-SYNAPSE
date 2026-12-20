import {v,curve,tau,tube,oval,batch,section} from './forms.js';

const {sin,cos}=Math;
export const hilum=[-.115,-.339,.125];
export const atPlate=[[.081,-.319,.112],[-.005,-.297,-.051]];
export const iliac=[[1.409,-2.271,.018],[1.403,-2.276,-.121]];
export const hepatic=[.871,-1.722,.128];

function bed(group,m) {
  const key='placenta';
  const band=(material,upper,lower,z,depth)=>{
    const top=[],bottom=[];
    for(let i=0;i<=18;i++){
      const x=(i-9)*.24;
      top.push([x,upper(x)]);
      bottom.unshift([x,lower(x)]);
    }
    section(group,material,key,top.concat(bottom),z,depth);
  };
  const roof=x=>1.035-.078*x*x+.026*cos(7*x);
  const floor=x=>-.29+.061*x*x+.013*sin(9*x);
  band(m.sinus,roof,floor,-.337,.239);
  band(m.wall,x=>roof(x)+.229,roof,.016,.52);
  band(m.decidua,x=>roof(x)+.095,roof,.087,.55);
  band(m.plate,x=>floor(x)+.064,x=>floor(x)-.113,.086,.66);
  band(m.trophoblast,x=>floor(x)-.114,x=>floor(x)-.151,.094,.58);
  band(m.pool,roof,floor,-.283,.02);
  const lobes=[],pores=[];
  for(let i=0;i<67;i++) {
    const x=(i-33)*.065, r=.061+.032*sin(13*i)**2;
    lobes.push([[x,roof(x)+.059,.057],[r,.059+.016*cos(i),.047],.3*sin(i)]);
    for(let j=0;j<3;j++)pores.push([[x+.02*cos(i*j),roof(x)+.14+j*.031,.015],
      [.022+.015*cos(i+j),.01,.009],.41*sin(j+i)]);
  }
  batch(group,m.decidua,key,lobes);
  batch(group,m.sinus,key,pores);
  // Uterine spiral arteries open into the space above the villi. A separate
  // venous outlet collects the returning maternal stream.
  for(const x of [-1.67,-.46,.418,1.65]) {
    const y=roof(x);
    const drain=x+Math.sign(x)*.23;
    tube(group,m.arteriole,'space',[[x-.12,y+.266,.026],[x+.022,y+.204,.079],[x-.069,y+.119,.133],
      [x,y+.067,.151],[x,y-.014,.132]],u=>.039+.031*u,28);
    tube(group,m.venule,'space',[[drain,y-.016,.125],[drain+.022,y+.122,.102],
      [drain-.053,y+.232,.055]],.059,16);
  }
}

// Chorionic plate → stem → intermediate branch → terminal villi.
// The arterial and venous limbs are embedded in the same stroma. Every
// terminal loop starts and ends on the paired stem vessels.
function tree(group,m,x,h,side,loops) {
  const root=-.27+.062*x*x, z=-.127-.038*cos(11*x);
  const key='villus', nuclei=[],buds=[];
  const axis=t=>[x+.055*side*sin(5*t)+.015*sin(13*t),root+h*t,z+.025*cos(7*t)];
  const trunk=tube(group,m.branch,key,[0,.17,.35,.56,.78].map(axis),t=>.108-.051*t,30);
  const rail=(t,s)=>{
    const [a,b,c]=axis(t);
    return [a+s*(.033-.015*t),b,c+.055-.034*t];
  };
  const trunks=[1,-1].map(s=>{
    const p=[s===1?atPlate[x>0?0:1]:hilum,
      [x*.52,-.31+.019*x*x+.035*s,.148+s*.024],
      [x+s*.037,root-.021,.135],[x+s*.046,root+.047,.103],rail(.091,s),
      ...[.18,.32,.47,.62,.78].map(t=>rail(t,s))];
    return tube(group,s>0?m.art:m.vein,'capillary',p,t=>.031-.021*t,62,8);
  });
  const attached=(curve,height)=>{
    // Use the actual ascending part of the curved vessel rather than a
    // nearby straight line so no free branch end appears on rotation.
    let lo=.39,hi=1;
    for(let i=0;i<15;i++){
      const t=(lo+hi)*.5;
      if(curve.getPoint(t).y<height)lo=t;else hi=t;
    }
    return curve.getPoint((lo+hi)*.5).toArray();
  };
  for(let k=0;k<6;k++){
    const s=k%2?-1:1,t=.157+.122*k+.009*sin(9*x+4*k);
    const [a,b,c]=axis(t);
    const length=.193+.043*sin(7*x+2*k);
    const mid=[a+s*length*.61,b+.077*h,c+.025*cos(11*k)];
    const end=[a+s*length,b+.132*h,c+.038*sin(5*k)];
    const limb=tube(group,m.branch,key,[[a,b,c],mid,end],u=>.071-.018*u+.004*sin(13*u),19,9);
    const roots=trunks.map(line=>attached(line,b));
    for(let j=0;j<2;j++){
      const tip=limb.getPointAt(1-.41*j);
      const dx=(j===0?.061:-.033)*s+.018*sin(k*2+x*5),dy=.112+.03*cos(13*x+2*k+j);
      const bud=[tip.x+dx,tip.y+dy,tip.z+.034*sin(k+j)];
      // The terminal villus has a narrow neck and an expanded exchange tip.
      tube(group,m.villus,key,[tip.toArray(),[tip.x+dx*.51,tip.y+.53*dy,bud[2]],bud],
        u=>.043+.023*sin(Math.PI*u)**2,16,9);
      buds.push([bud,[.055,.069,.053],-dx*5]);
      const fork=limb.getPointAt(.38-.12*j);
      const left=x=>[x.x-.013,x.y+.011,x.z+.019];
      const right=x=>[x.x+.013,x.y-.011,x.z+.019];
      const path=[roots[0],right(fork),right(tip),[bud[0]+.019,bud[1]-.014,bud[2]+.009],
        [bud[0],bud[1]+.025,bud[2]+.009],[bud[0]-.020,bud[1],bud[2]+.009],
        left(tip),left(fork),roots[1]];
      const loop=tube(group,m.micro,'capillary',path,u=>.009+.005*sin(Math.PI*u)**6,38,7);
      loops.push(loop);
      for(let n=0;n<5;n++){
        const w=1.18*n+2*k;
        nuclei.push([[bud[0]+.046*cos(w),bud[1]+.062*sin(w),bud[2]+.025],
          [.011+.004*cos(w),.008,.008],w+1.57]);
      }
    }
  }
  const tip=trunk.getPointAt(1);
  buds.push([tip.toArray(),[.062,.067,.064],.4]);
  const apex=tube(group,m.micro,'capillary',[trunks[0].getPoint(1).toArray(),
    [tip.x,tip.y+.032,tip.z+.019],trunks[1].getPoint(1).toArray()],.011,11,7);
  loops.push(apex);
  batch(group,m.villus,key,buds);
  batch(group,m.nucleus,key,nuclei);
}

export function placentalSection(group,m) {
  bed(group,m);
  const loops=[];
  for(const [x,h,s] of [[-1.87,.801,-1],[-1.215,1.011,1],[1.107,1.061,-1],[1.587,.89,1],[1.977,.75,-1]])tree(group,m,x,h,s,loops);
  // A longitudinal window through the central terminal villus exposes its
  // returning capillary loop. The outer trophoblast remains continuous.
  const outline=[[-.24,-.236],[-.209,-.062],[-.231,.067],[-.263,.228],[-.242,.355],[-.238,.464],[-.263,.598],
    [-.171,.733],[-.074,.798],[.028,.792],[.122,.762],[.204,.654],[.216,.547],[.231,.441],[.255,.271],[.229,.142],
    [.208,-.079],[.227,-.246]];
  section(group,m.matrix,'villus',outline,-.047,.165);
  section(group,m.villus,'villus',outline,.249,.279);
  const border=curve(outline.map(([x,y])=>[x,y,.188]));
  tube(group,m.trophoblast,'villus',border,u=>.029+.004*cos(u*41)+.002*sin(159*u),95);
  const nuclei=[],brush=[],stroma=[],base=[],endothelium=[];
  // The thinner exchange region is flanked by clusters of nuclei.
  // Microvilli face the maternal blood, the basal lamina faces the core.
  for(let i=0;i<=154;i++){
    const u=i/154,p=border.getPointAt(u),t=border.getTangentAt(u);
    const n=v([-t.y,t.x,0]),a=Math.atan2(t.y,t.x);
    const clear=p.x<0&&Math.abs(p.y-.35)<.068;
    const basal=p.clone().addScaledVector(n,-.027);
    basal.z=.199;
    base.push(basal.toArray());
    if(!clear && (i%7===0 || i%16===1 || i%23===2)){
      const q=p.clone().addScaledVector(n,.006*cos(7*i));
      nuclei.push([[q.x,q.y,.213],[.023+.005*sin(13*i),.014,.012],a+.26*cos(i)]);
    }
    if(i<4||i>150)continue;
    const q=p.clone().addScaledVector(n,.031+.002*cos(15*i));
    brush.push([q.toArray(),[.006,.015+.004*sin(i*3),.007],a+.11*sin(7*i)]);
  }
  tube(group,m.basal,'villus',base,.005,159,7);
  batch(group,m.nucleus,'villus',nuclei);
  batch(group,m.trophoblast,'villus',brush);
  // Fibroblast profiles in the narrow stromal septum between limbs.
  for(let i=0;i<20;i++){
    const y=-.18+.039*i;
    stroma.push([[(.018+.008*cos(i))*sin(12*i),y,.029],
      [.009+.003*sin(i),.021+.011*cos(i),.007],.28*sin(i*5)]);
  }
  batch(group,m.core,'villus',stroma);
  for(let j=-1;j<=1;j++){
    const septum=Array.from({length:20},(_,i)=>[j*.026+.009*sin(i+j),-.179+i*.039,.018]);
    tube(group,m.basal,'villus',septum,.003,28,6);
  }
  const cap=tube(group,m.vessel,'capillary',[atPlate[0],[.113,-.086,.115],
    [.138,.201,.114],[.117,.524,.114],[.089,.638,.114],[-.021,.688,.114],
    [-.124,.605,.114],[-.132,.395,.117],[-.122,.071,.124],hilum],.073,76,18);
  for(const side of [-1,1]) {
    const wall=[];
    for(let i=0;i<=62;i++) {
      const u=i/62,p=cap.getPointAt(u),d=cap.getTangentAt(u);
      wall.push([p.x-side*.071*d.y,p.y+side*.071*d.x,p.z]);
    }
    tube(group,m.micro,'capillary',wall,.008,74,7);
    for(let i=2;i<62;i+=6){
      const [x,y,z]=wall[i];
      const d=cap.getTangentAt(i/62);
      if(x<-.16&&Math.abs(y-.35)<.075)continue;
      endothelium.push([[x,y,z+.008],[.027,.012,.012],Math.atan2(d.y,d.x)]);
    }
  }
  batch(group,m.nucleus,'capillary',endothelium);
  // A recessed communicating loop remains inside the stem. No fetal
  // erythrocyte is seeded outside the lumen, including during direct seeks.
  const bridge=tube(group,m.micro,'capillary',[cap.getPointAt(.184).toArray(),
    [.059,.12,.018],[.035,.237,.013],[-.035,.248,.015],
    [-.068,.167,.027],cap.getPointAt(.781).toArray()],.023,29,9);
  const maternal=[
    [[-.46,1.028,.131],[-.443,.733,.119],[-.43,.38,.128],[-.445,.118,.126],[-.513,-.018,.131],
      [-.665,.131,.116],[-.702,.482,.129],[-.663,.753,.126],[-.69,1.004,.106]],
    [[.418,1.013,.125],[.452,.711,.109],[.42,.262,.109],[.433,.057,.142],
      [.585,.214,.144],[.627,.612,.164],[.633,.881,.11],[.639,.996,.102]],
  ].map(curve);
  return {cap,maternal,loops,bridge};
}

export function umbilicus(group,m) {
  const centre=curve([[-.038,-.344,.074],[-.361,-.571,.142],[-.942,-.764,.085],
    [-1.344,-1.195,.089],[-1.32,-1.776,.061],[-.856,-2.157,.042],[-.186,-2.063,.102],
    [.202,-2.008,.079],[.571,-2.083,.031]]);
  tube(group,m.cord,'umbilical',centre,u=>.158+.006*cos(u*37),105,20);
  const branches=[[],[]],vein=[];
  for(let i=0;i<=48;i++){
    const u=i/48, p=centre.getPointAt(u), tangent=centre.getTangentAt(u);
    const side=v([-tangent.y,tangent.x,0]).normalize();
    vein.push(p.clone().add(v([0,0,.085])).addScaledVector(side,.014*sin(15*u)).toArray());
    for(let j=0;j<2;j++) {
      const angle=tau*(u*2.23+j*.5);
      branches[j].push(p.clone().addScaledVector(side,.079*cos(angle)).add(v([0,0,-.06+.046*sin(angle)])).toArray());
    }
  }
  vein[0]=hilum;
  vein.push([.656,-1.974,.106],[.726,-1.833,.122],hepatic);
  const venous=tube(group,m.vessel,'umbilical',vein,.056,138,15);
  const arteries=branches.map((path,i)=>{
    path[0]=atPlate[i];
    path.push([.688,-2.172,.04-i*.16],[.939,-2.318-i*.052,.044-i*.16],
      [1.198,-2.386+i*.031,.042-i*.156],iliac[i]);
    return tube(group,m.art,'umbilical',path.reverse(),.03,138,10);
  });
  return {venous,arteries};
}
