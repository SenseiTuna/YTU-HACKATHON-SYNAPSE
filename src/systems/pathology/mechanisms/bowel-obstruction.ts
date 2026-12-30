import type {Mechanism} from './types.ts';
import {clamp,ease,gauss,mix,seed,step,tissue,type P} from './shared/g04.ts';
const {sin,cos,min,PI}=Math;

const x=(u:number)=>6.56*(u-.5);
const gut=(u:number):P=>[x(u),.18*sin(7*u)-.18,0];
const pinch=.623;
export const mechanism:Mechanism={
  title:['Yapışıklığa bağlı ince bağırsak tıkanması','Adhesive small bowel obstruction'],
  kind:'change',eye:[.081,.145,1],center:[0,.08,-.26],size:[7.21,4.57],
  note:['İleumda tek bir mekanik geçiş noktası gösterilir. Paralitik ileusta itici hareket bozulur ve bu tür yerel bir engel bulunmaz.',
    'This ileal example has one mechanical transition point. Paralytic ileus impairs propulsion without this type of localized block.'],
  sources:[['JSLS · Laparoscopic adhesiolysis in small bowel obstruction','https://pmc.ncbi.nlm.nih.gov/articles/PMC3015331/'],
    ['NCBI Bookshelf · Ileus','https://www.ncbi.nlm.nih.gov/books/NBK558937/']],
  steps:[
    step(0,[-2.06,.017,.03],'İleri geçiş','Forward transit','Kasılma, içeriğin arkasından ilerleyerek onu ileumun distal ucuna doğru iter.','Contraction behind the contents propels them toward the distal ileum.'),
    step(.25,[.818,.211,.062],'Dıştan bası','External compression','Lifli bir yapışıklık bandı bağırsağı dıştan sıkıştırır ve lümeni daraltır.','A fibrous adhesion compresses the bowel from outside and narrows the lumen.'),
    step(.5,[.782,-.324,.035],'Geçiş durur','Transit stops','Kasılma sürse de içerik dar geçişi aşamaz.','Contractions continue, but contents cannot pass the narrowing.'),
    step(.75,[-1.28,-.681,.012],'Gaz ve sıvı birikir','Gas and fluid accumulate','Engelin gerisinde sıvı ve gaz tutuldukça proksimal ans genişler.','Retained fluid and gas expand the bowel loop upstream of the obstruction.'),
    step(1,[1.95,-.286,.021],'Çap değişir','A change in caliber','Genişlemiş proksimal bağırsak, geçiş noktasında sönük distal bağırsakla birleşir.','At the transition point the dilated proximal bowel meets the decompressed distal bowel.'),
  ],
  build(root){
    const {lumen,tube,oval,grid,put,run}=tissue(root,'Adhesive transition in ileum');
    let block=0,load=0,distal=0,wave=0,phase=0;
    const bore=(u:number)=>{
      const upstream=1-ease(.46,.62,u);
      const narrow=1-.971*block*gauss(u-pinch,.053);
      return (.656+.033*sin(38*u)+.742*load*upstream-.407*distal*ease(.63,.78,u)
        -.188*wave*gauss(u-phase,.061))*narrow;
    };
    lumen(gut,bore,u=>.155+.07*block*gauss(u-pinch,.08),{transverse:[0,1],folds:6,segments:110});
    // The fibrous band lies on the serosal side of the compressed loop.
    for(let j=-3;j<=3;j++)tube(v=>{
      const u=pinch+.0062*j+.014*cos(v*PI);
      return [x(u),gut(u)[1]+(bore(u)+.221)*cos(PI*v),(.144+.009*j)+(bore(u)+.147)*sin(PI*v)];
    },v=>.032*ease(.03,.24,block)*(.74+.19*cos(j+8*v)),j%2?0xe3c69e:0xd1a982,20);
    for(const sign of [1,-1])for(let j=-3;j<=3;j++)tube(v=>{
      const u=pinch+.0062*j+.014*sign;
      return [x(u)+v*(.187*j+.243*sign),gut(u)[1]+sign*mix(bore(u)+.221,sign>0?2.146:1.63,v),.144+.009*j-.61*v];
    },v=>.028*ease(.03,.24,block)*(1-.67*v),0xddbd9c,16);
    grid(63,10,(u,v,i)=>{
      const a=mix(.476-.476*load,.58,u),r=bore(a)*.919;
      const fill=ease(.014,.229,load)*ease(1,.916,u);
      const line=clamp(.49+.065*sin(9*u+3*load));
      const h=mix(-.965,line,v*fill);
      put(i,x(a),gut(a)[1]+h*r,-.025*(1-h*h)-.223*(1-fill),0xb38a4e,.91+.084*sin(22*u+3*v));
    });
    return run(t=>{
      block=ease(.061,.383,t);load=ease(.438,.948,t);distal=ease(.603,1,t);
      wave=sin(PI*min(1,t*1.84))+.78*gauss(t-.756,.083);
      phase=mix(.017,.468,ease(0,.47,t))-.07*load;
      const p=.171+.339*ease(0,.484,t);
      oval(x(p),gut(p)[1],-.018,.492-.076*block,.409+.036*load,.301,0xb7813c);
      for(let k=0;k<33;k++){
        const a=.027+.432*seed(k+11),d=(.054+.167*seed(49+k))*load;
        oval(x(a),gut(a)[1]+bore(a)*(.51+.247*seed(3*k)),.001,d,d*.794,d*.65,k%2?0xeed8a8:0xd6b87c);
      }
    });
  },
};
