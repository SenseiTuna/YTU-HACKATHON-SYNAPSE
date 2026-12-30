import { type Studio, type P, sin, cos, pi, mix, ease } from './tissue.ts';

// Long-axis posterior half, ventricular apex at u=0, valve plane at u=1.
// Shortening moves the apex toward the base while myocardium thickens.
export function ventricle(s:Studio,x0:number,base:number,r:number,length:number,beat:(t:number)=>number) {
  function at(u:number,a:number,t:number,layer=0):P{
    const b=beat(t),f=1-ease(u,.54,1);
    const cy=base-length*(1-u)*(1-.157*b);
    const w=r*(.259+.11*b)*layer;
    const h=Math.sqrt(Math.max(0,u*(2-u)));
    const radial=h*(r*(1+.143*sin(pi*u))*(1-.363*b*f)+w);
    const shift=.209*r*(1-u);
    return [x0+shift+radial*cos(a),cy-.83*w*(1-u)**2,-radial*.875*sin(a)];
  }
  const inner=s.sheet('Endocardium','#8c403b',45,41,(u,v,t)=>at(u,v*pi,t),true,.104);
  const tint=inner.geometry.attributes.color;
  for(let i=0;i<tint.count;i++){
    const f=.53+.38*Math.abs(cos(pi*Math.floor(i/46)/41));
    tint.setXYZ(i,tint.getX(i)*f,tint.getY(i)*f,tint.getZ(i)*f);
  }
  s.sheet('Epicardium','#ae5145',45,36,(u,v,t)=>at(u,v*pi,t,1));
  for(const a of [0,pi])for(const [lo,hi,c] of [[0,.084,'#ebad8b'],[.084,.91,'#ae483e'],[.91,1,'#d58b6c']] as const)
    s.sheet('Ventricular section',c,48,10,(u,v,t)=>at(u,a,t,mix(lo,hi,v)),true,.111);
  s.sheet('Basal section','#d48366',40,5,(v,h,t)=>at(1,v*pi,t,h));
  for(let j=0;j<11;j++)s.sweep('Trabecula carnea','#ab5546',(u,t)=>r*(.011+.031*sin(pi*u))*(1+.21*beat(t)),(u,t)=>{
    const a=.17+j*.278+.092*sin(u*6+j);
    return at(.064+.56*u+.041*sin(j+u*5),a,t,-.196*sin(u*pi));
  },18,[1,0,0]);
  const pap=(side:number,u:number,t:number):P=>{
    const p=at(.27+.411*u,side===1?.35:pi-.35,t);
    p[0]-=side*r*(.344*u+.105*sin(pi*u));
    p[2]+=.138*r*u;return p;
  };
  for(const side of [-1,1])s.sweep('Papillary muscle','#bc6451',u=>r*(.038+.13*sin(pi*(.05+.91*u))**.76),
    (u,t)=>pap(side,u,t),29,[0,0,1],14);
  return {pap,at};
}

// Cut-away arterial outlet with everted semilunar cusp edges.
export function outlet(s:Studio,x0:number,y0:number,r:number,length:number,open:(t:number)=>number,tilt=-.23,color='#af5547'){
  const axis=(u:number)=>x0+tilt*u;
  const radius=(u:number)=>r*(1+.152*Math.exp(-(((u-.19)/.152)**2)));
  const point=(u:number,v:number,h:number):P=>[axis(u)+cos(pi*v)*(radius(u)+h),y0+u*length,-(radius(u)+h)*sin(pi*v)];
  for(const q of [0,.22*r])s.sheet('Outflow tract',q?color:'#853f40',30,22,(u,v)=>point(u,v,q),false);
  for(const v of [0,1])s.sheet('Aortic wall','#d98667',36,6,(u,w)=>point(u,v,.22*r*w),false);
  for(const u of [0,1])s.sheet('Cut annulus','#e6a281',22,6,(v,w)=>point(u,v,.22*r*w),false);
  for(const side of [-1,1]){
    const cusp=(u:number,v:number,t:number):P=>{
      const q=open(t),a=u*(.18+.102*q);
      return [axis(a)+side*radius(a)*(1-u*(1-.82*q))*(1-.93*v*v),y0+a*length+.09*sin(u*pi)*r,-.84*r*v];
    };
    s.sheet('Aortic cusp','#e3b794',19,12,cusp);
    s.sweep('Semilunar edge','#ffdfb5',.021,(u,t)=>cusp(u,0,t),20);
  }
  return axis;
}
