import type { Mechanism } from './types.ts';
import {ramp, lerp, bell, noise, cloud, sheet, cable, curve, tint, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  kind:'change',
  title:["Atopik deride bariyer işlevi","Barrier function in atopic skin"],
  note:["Su molekülleri ve lipit aralıkları büyütülmüştür. İltihap ile bariyer bozukluğu birbirini etkileyebilir.","Water molecules and lipid gaps are enlarged. Inflammation and barrier dysfunction can influence each other."],
  sources:[
    ["DermNet","https://dermnetnz.org/topics/atopic-dermatitis"],
    ["DermNet","https://dermnetnz.org/topics/barrier-function-in-atopic-dermatitis"],
  ],
  eye:[0.26,0.27,1],center:[0,0.2,-0.48],size:[6.3,4.35],
  steps:[
    {at:0, point:[-1.5,0.72,0], title:["Koruyucu örtü","Protective covering"],
      text:["Yassı korneositler ve aralarındaki lipit tabakaları su kaybını sınırlar.","Flattened corneocytes and intervening lipids limit water loss."]},
    {at:0.25, point:[0.386,0.684,0.181], title:["Lipit düzeni","Lipid organisation"],
      text:["Lipit tabakaları bazı bölgelerde sürekliliğini kaybediyor.","The lipid layers become discontinuous in patches."]},
    {at:0.5, point:[1.422,1.306,0.23], title:["Artan su kaybı","Increased water loss"],
      text:["Bariyer zayıflayınca daha çok su yüzeyden dışarı geçebilir.","With a weakened barrier, more water can escape through the surface."]},
    {at:0.75, point:[1.24,1.14,0.05], title:["Kuruluk ve pullanma","Dryness and scaling"],
      text:["Su tutma azalınca en dıştaki hücrelerin kenarları kalkabilir.","As moisture retention falls, the outermost cells can lift at the edges."]},
    {at:1, point:[0.44,-0.72,0.1], title:["Doku yanıtı","Tissue response"],
      text:["Yüzeye yakın damarlar genişleyebilir. İltihap ve kaşıntı bariyeri daha da zayıflatabilir.","Superficial vessels may dilate. Inflammation and itching can further impair the barrier."]},
  ],
  build(root) {
    const base=(x:number)=>-.57+.12*sin(4*x)+.053*cos(8*x);
    const dermis=sheet(root,0xc78870,87,19,(u,v,_t,p)=>{
      const x=5.37*u-2.685;
      p.set(x,lerp(-1.52+.05*sin(6*x),base(x),v),-.109+.02*cos(23*x+11*v));
    });
    const layers=cloud(root,125,0xcf9378,15),nuclei=cloud(root,125,0x704549);
    for(let i=0;i<125;i++){
      const f=i%25,row=Math.floor(i/25),x=(f-12)*.213+.039*sin(row*2+f);
      const y=lerp(base(x)+.061,.333,row/4);
      layers.put(i,x,y,-.13,.14+row*.009,.135-row*.013,.22,.12*cos(i));
      layers.shade(i,[0xd4aa9c,0xe6cdc1,0xf1dacc,0xffe9d6,0xfff1d4][row]);
      nuclei.put(i,x,y,.063,.049+.006*row,.064-.009*row,.028,.15*cos(i));
    }
    layers.end();nuclei.end();
    const plates=cloud(root,6*10*4,0xe1aa79,16),lipids=cloud(root,6*10*4,0x9b6a43,10);
    const vessels:((t:number)=>void)[]=[];
    for(let i=0;i<5;i++){
      const x=i*.94-1.88;
      const edge=(u:number)=>-1.46+.05*sin(6*u);
      const loop=cable(root,0x9e3e38,curve([[x-.31,edge(x-.31),0],[x-.16,-1.06,0],[x-.1,base(x)-.22,0],
        [x+.1,base(x)-.17,0],[x+.16,-1.14,0],[x+.32,edge(x+.32),0]]),(_v,t)=>.024+.022*ramp(t,.72,1),36,8);
      vessels.push(loop.update);
    }
    const oxygen=cloud(root,21,0x63b9ce),hydrogen=cloud(root,42,0xd8f5ed,8),immune=cloud(root,21,0x964e56);
    return t=>{
      const gaps=ramp(t,.02,.36),dry=ramp(t,.4,.84),response=ramp(t,.7,1);
      for(let i=0;i<240;i++){
        const k=i%10,j=Math.floor(i/10)%6,d=Math.floor(i/60);
        const x=(k-4.5)*.537+.088*cos(j*3),z=-d*.41-.14;
        const a=.006*sin(27*x)+.04*sin(4*x),w=bell(x/1.95);
        const y=.47+j*.106+a+.012*d;
        const lift=w*dry*(j/5)**3*(.18+.18*sin(12*x+i));
        const tilt=.067*cos(4*x)+dry*(j/5)**3*.65*sin(i*4);
        plates.put(i,x,y+lift,z,.34-.089*gaps*w,.068,.296,tilt);
        plates.shade(i,i%3===0?0xf3d5ba:0xffeed5);
        lipids.put(i,x,y-.047+lift,z+.04,.34*(1-.73*w*gaps),.035,.32,tilt);
      }
      for(let i=0;i<21;i++){
        const x=-2.45+4.9*noise(18+i),r=noise(i+87);
        const f=ramp(t,i===0?0:.23+.19*r,.54+.44*r);
        const y=.02+.28*r+f*(1.2+.57*noise(i+44));
        const xx=x+.058*sin(27*y+i),z=.223+.09*sin(i*3);
        oxygen.put(i,xx,y,z,.057);
        for(let j=0;j<2;j++)hydrogen.put(2*i+j,xx+(j-.5)*.124,y+.051,z,.037);
        immune.put(i,x*.83,-.85-.5*r+response*.29,.035,.075*response);
      }
      for(const u of vessels)u(t);
      for(const c of [plates,lipids,oxygen,hydrogen,immune])c.end();
      tint(dermis.obj,0xc78870,0xb55b51,response);
    };
  },
};
