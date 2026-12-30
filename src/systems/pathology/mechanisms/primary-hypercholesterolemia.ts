import type {Mechanism} from './types.ts';
import {type P,ease,gauss,mix,seed,step,tau,tissue} from './shared/g04.ts';
const {abs,sin,cos,PI}=Math;

const center=-.498,depth=.17;
// Leave a clear route to the pore for the larger LDL particle.
const circulatingX=[-2.73,-1.92,-1.61,-.05,.51,1.32,2.13];
function circulatingLDL(j:number,t:number):P {
  return [circulatingX[j]+.132*t,1.39+.081*sin(t*6+j),.084];
}
function approachingLDL(t:number):P {
  // Align above the opening before crossing the endothelium.
  const x=mix(-1.278,center,ease(0,.127,t));
  const y=mix(1.455,.91,ease(.127,.26,t));
  return [x,mix(y,.543,ease(.24,.448,t)),depth];
}
export const mechanism:Mechanism={
  title:['Karaciğerde LDL temizlenmesi','Hepatic LDL clearance'],
  kind:'function',eye:[-.092,.155,1],center:[0,.036,-.24],size:[6.73,4.63],
  note:['İşlevsel LDL reseptörü sayısının az olduğu bir örnek. Tek bir reseptörün döngüsü büyütüldü. Primer hiperkolesteroleminin başka nedenleri de vardır.',
    'This example has fewer functional LDL receptors. A single receptor cycle is magnified. Primary hypercholesterolemia can also have other causes.'],
  sources:[['MedlinePlus Genetics · LDLR','https://medlineplus.gov/genetics/gene/ldlr/'],
    ['Genetic determinants of familial hypercholesterolaemia','https://pmc.ncbi.nlm.nih.gov/articles/pmid/40171628/']],
  steps:[
    step(0,approachingLDL(0),'Sinüzoidde LDL','LDL in a sinusoid','LDL parçacıkları karaciğer sinüzoidindeki kanla taşınır. Yüzeylerindeki apoB, reseptörün tanıdığı proteindir.','LDL particles circulate through the liver sinusoids. Surface apoB is the protein recognized by the receptor.'),
    step(.25,approachingLDL(.25),'Hepatosite yaklaşım','Approach to the hepatocyte','LDL, gözenekli endoteli aşarak hepatositin kana bakan yüzüne yaklaşır.','LDL passes through the fenestrated endothelium toward the blood-facing hepatocyte surface.'),
    step(.5,[-.498,.258,.146],'Reseptöre bağlanma','Receptor binding','İşlevsel bir LDL reseptörü parçacığı bağlar. Zar bu kompleksin çevresinde içeri çöker.','A functional LDL receptor binds the particle. The membrane begins to invaginate around the complex.'),
    step(.75,[-.498,-.881,.166],'Hücre içine alım','Internalization','Kesecik zardan ayrılır. Asidik endozomda LDL ile reseptör birbirinden ayrılır.','The vesicle separates from the surface. LDL dissociates from its receptor in the acidic endosome.'),
    step(1,circulatingLDL(5,1),'Dolaşımda kalan LDL','Residual circulating LDL','Reseptör yüzeye döner. Az sayıda reseptörle daha az LDL temizlenir ve kandaki LDL düzeyi yükselir.','The receptor returns to the surface. Fewer receptors clear less LDL, raising blood LDL levels.'),
  ],
  build(root){
    const {tube,grid,put,oval,run}=tissue(root,'Hepatocyte at the sinusoidal interface');
    let pit=0,internal=0,recycle=0;
    const face=(x:number)=>.031*cos(3.5*x)-.714*pit*gauss(x-center,.361);
    grid(120,27,(u,v,i)=>{
      const x=mix(-3.15,3.15,u);
      put(i,x,mix(-1.986,face(x),v),-.411+.064*cos(16*x+4*v),0xb7664d,.945+.056*sin(33*u+14*v));
    });
    grid(119,17,(u,v,i)=>{
      const x=mix(-3.15,3.15,u);
      put(i,x,face(x)+.017*sin(27*v+4*x),.032-1.33*v,0xdb9576,.95+.044*cos(86*u-12*v));
    });
    for(let j=-3;j<4;j++){
      const x=center+(j+.5)*.91;
      if(x< -3.1||x>3.1)continue;
      tube(u=>[x+.479*(u-.5),1.116+.024*cos(PI*u+j),depth],u=>.059*sin(PI*u),0xad6460,16,8,true);
    }
    tube(u=>[mix(-3.1,3.1,u),2+.037*sin(u*12),-.336],.057,0xbe7c6a,56,8,true);
    const rootX=()=>center+.266*internal;
    const rootY=()=>mix(face(center),-1.16,internal);
    tube(u=>[rootX()+.066*sin(4*u),rootY()+.432*u,.132],.051,0x387779,18);
    function ldl(x:number,y:number,z:number,r:number){
      oval(x,y,z,r,r,r,0xe6ad44);
      for(let k=0;k<18;k++){
        const a=tau*k/18;
        oval(x+r*.825*sin(a),y+r*.825*cos(a),z+r*(.375+.146*cos(3*a)),.23*r,.16*r,.185*r,k<11?0xffdf84:0xa3623d,a);
      }
    }
    return run(t=>{
      pit=ease(.392,.621,t)*(1-ease(.64,.748,t));
      recycle=ease(.764,.988,t);
      internal=ease(.572,.73,t)*(1-recycle);
      for(let k=0;k<70;k++){
        const x=(k-34.5)*.089;
        oval(x,face(x),.073,.051,.066,.044,k%2?0xebbc85:0xcf9062);
      }
      for(let j=0;j<8;j++){
        const x=-2.72+.756*j;
        if(abs(x-center)<.48)continue;
        for(let k=0;k<3;k++)oval(x+.116*k,face(x)+.108,.018,.035,.136,.027,0xecaa7c,.078*sin(j+k));
      }
      for(let j=0;j<7;j++){
        const x=-2.76+.88*j+.18*t;
        oval(x,1.757+.043*sin(j+t*8),-.12,.312,.131,.19,0x9c3331,.13*cos(j));
        ldl(...circulatingLDL(j,t),.124);
      }
      const uptake=ease(.561,.734,t);
      const [px,py,pz]=approachingLDL(t);
      const x=px+.054*pit-.451*recycle;
      const y=py-.714*pit*(1-uptake);
      ldl(x,mix(y,-.926,uptake),pz,.184-.056*recycle);
      for(let k=0;k<25;k++){
        const ang=k*tau/25,v=ease(.589,.726,t);
        oval(center+.424*v*cos(ang)-.433*recycle,-.931+.398*v*sin(ang),.077,.064*v,.052*v,.049*v,0xe5b891,ang);
      }
      for(let k=0;k<7;k++)oval(rootX()+.036*cos(k),rootY()+.061*k,.163,.074,.063,.052,0x438482);
      oval(1.822,-1.36,-.138,.674,.52,.347,0x77435b);
      oval(1.76,-1.315,.163,.136,.115,.063,0x512c49);
      for(let k=0;k<27;k++){
        const x=5.98*(seed(k+28)-.5),y=-.434-1.38*seed(78+k);
        if(abs(x+.613)<.957||(x>1&&x<2.61&&y<-.752))continue;
        oval(x,y,-.167,.158,.074,.077,0xb04934,k*2.4);
      }
    });
  },
};
