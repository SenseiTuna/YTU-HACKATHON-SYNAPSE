import type {Mechanism} from './types.ts';
import {ease,mix,seed,shade,step,tau,tissue} from './shared/g04.ts';
const {sin,cos,PI}=Math;

const wave=(x:number)=>.066*sin(1.8*x);
const row=(x:number,s:number)=>wave(x)+s*1.153;

export const mechanism:Mechanism={
  title:['Hepatositte yağ birikimi','Fat accumulation in a hepatocyte'],
  kind:'change',eye:[.087,.145,1],center:[0,0,-.27],size:[7.12,4.32],
  note:['Makroveziküler steatozun büyütülmüş bir örneği. Damlacıklar hücre içindedir. Bu görünüm tek başına iltihap veya fibrozis göstermez.',
    'An enlarged example of macrovesicular steatosis. Droplets are intracellular. This appearance alone does not establish inflammation or fibrosis.'],
  sources:[['World Journal of Gastroenterology · Liver biopsy in NAFLD','https://pmc.ncbi.nlm.nih.gov/articles/PMC4112884/'],['University of Utah · Hepatic pathology','https://webpath.med.utah.edu/LIVEHTML/LIVER004.html']],
  steps:[
    step(0,[-.2832,.058,.044],'Sinüzoid','Sinusoid','Kan, iki hepatosit dizisi arasındaki sinüzoidden geçer. Hücre çekirdekleri çoğunlukla ortadadır.','Blood flows through a sinusoid between plates of hepatocytes. Most nuclei lie near the cell center.'),
    step(.25,[-.23,.6231,.253],'Yağ asidi alımı','Fatty acid uptake','Hepatosit dolaşımdan yağ asitleri alır. Kullanım ve dışa taşıma bu girdiyi dengeleyemezse yağ birikir.','The hepatocyte takes up fatty acids. Fat accumulates when utilization and export cannot balance this supply.'),
    step(.5,[-.3299,1.3435,.27],'Trigliserit depolanması','Triglyceride storage','Hücre, yağ asitlerini trigliseritlere dönüştürür. Küçük lipit damlacıkları belirginleşir.','The cell converts fatty acids into triglycerides. Small lipid droplets become apparent.'),
    step(.75,[-.18,1.1566,.3645],'Damlacık büyür','Droplet enlargement','Depolanan yağın hacmi arttıkça baskın damlacık sitoplazmada yer kaplar.','As stored fat increases, a dominant droplet occupies more of the cytoplasm.'),
    step(1,[.5159,1.2171,.2756],'Çekirdek kenara itilir','Peripheral nucleus','Büyük yağ damlacığı çekirdeği hücrenin kenarına iter. Sinüzoid hücre dışında kalır.','A large fat droplet displaces the nucleus toward the cell margin. The sinusoid remains outside the cell.'),
  ],
  build(root){
    const {grid,put,tube,oval,run}=tissue(root,'Hepatic plates flanking a sinusoid');
    let fat=0;
    const load=(j:number,s:number)=>fat*(s>0&&!j?1:.19+.664*seed(45+4*j+s));
    grid(70,18,(u,v,i)=>{
      const x=6.58*(u-.5);
      put(i,x,wave(x)+(2*v-1)*.56,-.36-.224*sin(v*PI),0x82403c,.94+.06*sin(27*u+9*v));
    },true);
    for(const s of [-1,1]){
      tube(v=>{const x=(v-.5)*6.54;return [x,wave(x)+s*.348,.019];},.029,0xcb8271,68,8,true);
      for(let j=-2;j<=2;j++){
        const x=j*1.315;
        grid(36,16,(u,v,i)=>{
          const a=tau*u,corner=(u*6+.5)%1-.5;
          const e=.89/cos(corner*PI/3),q=load(j,s),r=(v<.63? v/.63:1)*e*(1+.053*q);
          const X=x+.732*r*cos(a),Y=row(x,s)+.761*r*sin(a);
          const z=v<.63?.093+.027*sin(v*4):.093-.96*ease(.63,.999,v);
          put(i,X,Y,z,shade(0xbf7054,0xe0ac5e,q*.454),(.938+.088*cos(11*a+v*5)*sin(v*PI))*(1-.21*ease(.5,.66,v)));
        });
      }
    }
    return run(t=>{
      fat=ease(.374,1,t);
      for(const s of [-1,1])for(let j=-2;j<=2;j++){
        const x=j*1.315,y=row(x,s),q=load(j,s),dx=.512*q+.084*(1-q)*ease(0,.06,q);
        oval(x+dx,y+.058*q,.163,.207-.073*q,.204,.116,0x774662,.27*q);
        oval(x+dx-.036,y+.048*q,.263,.052,.054,.024,0x492742);
        for(let k=0;k<23;k++){
          const a=tau*seed(43+k+10*j),d=.27+.318*seed(4.3*k+3);
          const ax=d*cos(a),ay=d*sin(a);
          if((ax-dx)**2+ay*ay<.061||(ax+.147)**2+ay*ay<(.505*q+.053)**2)continue;
          oval(x+ax,y+ay,.139,.06,.029,.019,k%4?0x9d503e:0xefaf69,a+1);
        }
        for(let k=0;k<6;k++){
          const a=k*tau/6+j,d=.36+.074*cos(k);
          const ax=d*sin(a),ay=d*cos(a);
          // Leave cytoplasm between the small droplets, the nucleus and the growing vacuole.
          const space=Math.min(Math.hypot(ax-dx,ay-.058*q)-.216,Math.hypot(ax+.147,ay)-.493*q-.008);
          const w=Math.min(Math.max(0,space),(.048+.049*seed(k+6))*ease(.237,.502,t)*(1-ease(.243,.934,q)));
          oval(x+ax,y+ay,.186,w,w,w,0xf3c966);
        }
        const r=.493*q;
        oval(x-.147,y,.145,r,r,.74*r,0xf4c967);
        oval(x-.147-r*.28,y+r*.28,.145+r*.664,.186*r,.091*r,.044*r,0xffeb9d,.35);
      }
      for(let j=0;j<11;j++){
        const x=6.23*((j/11+.543*t)%1-.5);
        oval(x,wave(x)+.132*sin(19*j+6*t),-.031,.202,.109,.075,0x9f2f31,.245*cos(j));
      }
      for(let k=0;k<8;k++){
        const a=ease(.031*k,.276+.031*k,t),x=-.42+.095*k,r=.035*(1-ease(.7,1,a));
        oval(x,mix(.041,.842,a)+wave(x),.222,r,r,r,0xffce55);
      }
    });
  },
};
