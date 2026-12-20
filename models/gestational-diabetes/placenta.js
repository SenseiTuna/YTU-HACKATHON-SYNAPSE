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
  band(m.rim,x=>floor(x)-.114,x=>floor(x)-.151,.094,.58);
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

function tree(group,m,x,h,side) {
  const root=-.27+.062*x*x, z=-.125;
  const base=[x,root,z], trunk=[x+side*.055,root+h*.42,z];
  const key='villus',dots=[];
  tube(group,m.stem,key,[base,trunk,[x-.038,root+h*.788,z]],u=>.136-.052*u,27);
  for(let k=0;k<5;k++) {
    const sign=k%2===0?-1:1, yy=root+h*(.32+.131*k);
    const tip=[x+sign*(k===4?.098:.233+.039*sin(x*7+k)),yy+h*.174,z+.08*cos(k)];
    const branch=[[x,yy-.136,z],[x+.125*sign,yy-.018,z+.045],tip];
    const path=tube(group,m.rim,key,branch,u=>.072+.017*sin(9*u),21);
    oval(group,m.rim,key,tip,[.077,.113,.083],-sign*.44);
    const edge=branch.map(([a,b,c])=>[a,b,c+.079]);
    tube(group,m.art,key,edge,.017,20,7);
    for(let i=0;i<5;i++){
      const p=path.getPointAt((i+.5)/5);
      dots.push([[p.x+sign*.057,p.y-.02,p.z+.049],[.016,.026,.013],.43*sign]);
    }
  }
  batch(group,m.nucleus,key,dots);
  for(const sign of [-1,1]){
    tube(group,sign>0?m.art:m.vein,key,[[x,root+.52,.012],[x+sign*.064,root+.197,.015],
      [x,root-.038,.13],[x*.49,-.299+.07*x*x,.153+sign*.035],
      sign===1?atPlate[x>0?0:1]:hilum],u=>.024+.018*u,35,10);
  }
}

export function placentalSection(group,m) {
  bed(group,m);
  for(const [x,h,s] of [[-1.87,.801,-1],[-1.128,1.011,1],[1.113,1.061,-1],[1.587,.89,1],[1.977,.75,-1]])tree(group,m,x,h,s);
  // A longitudinal window through the central terminal villus exposes its
  // returning capillary loop. The outer trophoblast remains continuous.
  const outline=[[-.24,-.236],[-.238,.023],[-.263,.228],[-.233,.425],[-.245,.598],
    [-.168,.756],[-.026,.813],[.137,.777],[.231,.641],[.213,.448],[.247,.212],
    [.208,-.079],[.227,-.246]];
  section(group,m.plate,'villus',outline,-.047,.165);
  section(group,m.villus,'villus',outline,.249,.279);
  const border=curve(outline.map(([x,y])=>[x,y,.188]));
  tube(group,m.rim,'villus',border,u=>.033+.007*cos(u*41),95);
  const nuclei=[],brush=[];
  for(let i=0;i<90;i++){
    const u=(i+.5)/90,p=border.getPointAt(u),t=border.getTangentAt(u);
    const normal=v([-t.y,t.x,0]),a=Math.atan2(t.y,t.x);
    if(!(i%3))nuclei.push([[p.x,p.y,p.z+.029],[.031,.017,.014],a]);
    const q=p.addScaledVector(normal,.038);
    brush.push([q.toArray(),[.011,.025+.009*sin(i*3),.012],a]);
  }
  batch(group,m.nucleus,'villus',nuclei);
  batch(group,m.rim,'villus',brush);
  const cap=tube(group,m.vessel,'capillary',[atPlate[0],[.113,-.086,.115],
    [.138,.201,.114],[.117,.524,.114],[.089,.638,.114],[-.021,.688,.114],
    [-.124,.605,.114],[-.132,.395,.117],[-.122,.071,.124],hilum],.073,76,18);
  for(const side of [-1,1]) {
    const wall=[];
    for(let i=0;i<=62;i++) {
      const u=i/62,p=cap.getPointAt(u),d=cap.getTangentAt(u);
      wall.push([p.x-side*.071*d.y,p.y+side*.071*d.x,p.z]);
    }
    tube(group,m.vein,'capillary',wall,.009,74,7);
  }
  const maternal=[
    [[-.46,1.028,.131],[-.443,.733,.119],[-.43,.38,.128],[-.445,.118,.126],[-.513,-.018,.131],
      [-.665,.131,.116],[-.702,.482,.129],[-.663,.753,.126],[-.69,1.004,.106]],
    [[.418,1.013,.125],[.452,.711,.109],[.42,.262,.109],[.433,.057,.142],
      [.527,.227,.144],[.533,.612,.164],[.57,.881,.11],[.639,.996,.102]],
  ].map(curve);
  return {cap,maternal};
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
