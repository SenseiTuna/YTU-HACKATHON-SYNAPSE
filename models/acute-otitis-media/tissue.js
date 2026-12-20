import * as T from 'three';

// Tileable, deterministic grain and marrow spaces. The shader samples them
// in local section coordinates so they stay on the specimen during rotation.
let texture;
function makeTexture() {
  const n=512, bytes=new Uint8Array(n*n*4);
  let state=23;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const noise=Float32Array.from({length:n*n},rand);
  const wrap=(i,d)=>(i%d+d)%d;
  function sample(x,y,d){
    const i=Math.floor(x*d), j=Math.floor(y*d);
    const u=x*d-i,v=y*d-j;
    const at=(a,b)=>noise[wrap(i+a,d)+n*wrap(j+b,d)];
    return (1-v)*((1-u)*at(0,0)+u*at(1,0))+v*((1-u)*at(0,1)+u*at(1,1));
  }
  const count=13;
  const sites=Array.from({length:count*count},()=>[.12+.76*rand(),.12+.76*rand(),.13+rand()*.52]);
  for(let i=0;i<n*n;i++){
    const x=(i%n)/n, y=Math.floor(i/n)/n;
    const a=sample(x,y,17), b=sample(x,y,33), c=sample(x,y,72);
    const xx=x*count+.55*a+.21*c+.07*sample(x,y,134);
    const yy=y*count+.53*b+.18*sample(y,x,60)+.31*a;
    let f=2,g=2,shade=0;
    for(let k=Math.floor(xx)-1;k<=Math.floor(xx)+1;k++)
      for(let j=Math.floor(yy)-1;j<=Math.floor(yy)+1;j++){
        const [dx,dy,h]=sites[wrap(k,count)+count*wrap(j,count)];
        const d=(xx-k-dx)**2+(yy-j-dy)**2;
        if(d<f){g=f;f=d;shade=h;}else g=Math.min(g,d);
      }
    bytes[4*i]=255*(a*.52+b*.25+c*.14+noise[i]*.09);
    bytes[4*i+1]=255*noise[i];
    bytes[4*i+2]=255*Math.min(1,(Math.sqrt(g)-Math.sqrt(f))*(.94+a));
    bytes[4*i+3]=255*shade;
  }
  const map=new T.DataTexture(bytes,n,n);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.needsUpdate=true;
  return map;
}

const vertexShader=`
  varying vec3 p,N;
  varying vec2 coord;
  void main(){
    p=position; N=normalMatrix*normal;
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  varying vec3 p,N;
  varying vec2 coord;
  uniform sampler2D grain;
  uniform vec3 tint,hot;
  uniform float inflamed,blocked,shine,opacity;
  uniform int kind;
  uniform bool mono;
  void main(){
    vec3 n=normalize(N);
    if(n.z<0.) n=-n;
    vec2 pos=p.xy+p.z*vec2(.65,-.16);
    vec4 g=texture2D(grain,pos*.46);
    vec4 fine=texture2D(grain,pos*1.16);
    float t=g.r-.5, micro=fine.g-.5;
    float shade=.38+.68*max(0.,dot(n,normalize(vec3(-.5,.73,.83))));
    float shineSpot=pow(max(dot(n,normalize(vec3(-.39,.45,.86))),0.),27.);
    float fresnel=pow(1.-clamp(n.z,0.,1.),2.);
    vec3 col=tint;
    float alpha=1.;
    float depth=smoothstep(-1.25,.13,p.z);
    float bevel=sin(3.14159*coord.y);
    if(kind==1){ // section through the temporal bone
      vec2 plane=pos*vec2(.42,.49)+.027*g.rr;
      float d=.78*texture2D(grain,plane).b+.18*fine.b+.2*g.r;
      float pit=smoothstep(.14,.5,d)*smoothstep(.15,.67,bevel+t*.22);
      float edge=texture2D(grain,plane+vec2(.005,-.004)).b-d;
      col=mix(col,vec3(.32,.145,.09)*(.4+g.a),pit);
      shade*=.97+.52*edge+.35*t+.15*micro;
      shade*=.57+.54*smoothstep(.03,.27,coord.y);
      float cart=1.-smoothstep(-2.87,-2.42,p.x+.09*t);
      col=mix(col,vec3(.32,.51,.49)*(.72+.38*g.r+.12*fine.b),cart);
      shade*=1.+cart*.13;
    }else if(kind==2){ // lining, skin and soft tissue
      col=mix(col,hot,blocked*smoothstep(1.53,2.35,p.x));
      shade*=.8+.29*bevel+.53*t+.14*micro+.18*fine.r;
    }else if(kind==3||kind==4){ // recessed lumen or tympanic cavity
      if(kind==4)col=mix(col,hot,inflamed);
      shade*=.28+.81*depth+.35*t+.21*(fine.r-.5)+.09*micro;
      shade*=.82+.19*sin(11.*p.y+3.*p.x+t*2.);
    }else if(kind==5){ // ossicles
      shade*=.84+.48*t+.21*micro+.076*sin(54.*p.y+4.*t);
      shade*=.88+.26*smoothstep(-.24,.29,p.z);
      col+=vec3(.13,.135,.12)*smoothstep(.36,1.36,p.y);
    }else if(kind==6){ // radial and circumferential membrane fibres
      col=mix(col,hot,inflamed);
      float r=length(vec2(p.y+.125,p.z*1.2));
      float a=atan(p.y+.125,p.z+.002);
      shade*=.91+.21*t+.041*sin(48.*a+t)+.04*sin(94.*r+2.*t);
      shade*=.71+.54*depth;
      shade+=.23*smoothstep(.73,.94,coord.y);
      col+=vec3(.13,.18,.18)*smoothstep(-.28,.02,p.z);
    }else if(kind==7){ // opalescent fluid
      float edge=smoothstep(.83,1.,coord.y);
      shade*=.78+.31*coord.y+.28*t+.125*micro;
      col=mix(col,vec3(.97,.69,.23),edge*.73);
      col*=.63+.42*smoothstep(.0,.24,coord.x);
      alpha=.93;
    }else if(kind==8){ // glass on the anterior half
      col+=vec3(.3,.55,.53)*fresnel;
      alpha=opacity*(.20+.46*fresnel+.65*shineSpot);
    }else if(kind==9){ // uncalibrated stimulus and motion trace
      shade=1.;
    }else if(kind==10){
      col=mix(col,hot,inflamed);
      shade*=.89+.35*t+.12*micro;
    }else if(kind==11){
      col=mix(col,hot,blocked);
      shade*=.79+.36*bevel+.56*t+.16*micro;
    }else{
      shade*=.96+.28*t+.14*micro;
    }
    col=col*shade+shine*(vec3(.88,.94,1.)*shineSpot+vec3(.23,.43,.48)*fresnel);
    if(mono)col=vec3(dot(col,vec3(.2126,.7152,.0722)));
    gl_FragColor=vec4(col,alpha);
    #include <colorspace_fragment>
  }`;

export function materials(){
  texture??=makeTexture();
  const mono={value:false},inflamed={value:0},blocked={value:0},opacity={value:0};
  function make(tint,kind=0,shine=.14,hot=tint){
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader,side:T.DoubleSide,transparent:kind===7||kind===8,depthWrite:kind!==7&&kind!==8,
      uniforms:{grain:{value:texture},mono,inflamed,blocked,opacity,kind:{value:kind},
        tint:{value:new T.Color(tint)},hot:{value:new T.Color(hot)},shine:{value:shine}},
    });
    material.forceSinglePass=true;
    return material;
  }
  return {
    bone:make(0xecd1ae,1,.12),cortex:make(0xa2816d),
    muscle:make(0xbd686c,2,.19,0xab374d), skin:make(0xffb49c,2,.25,0xeb5a63),
    lining:make(0xea9595,10,.24,0xef4b57), cartilage:make(0x91babc,2),
    canal:make(0x90474d,3,.105), recess:make(0x427486,4,.106,0x963446),
    mucosa:make(0x8a6770,4,.24,0xb9404a), vessel:make(0xb44b60,10,.08,0xa21a31),
    fold:make(0xe89d9d,11,.31,0xea5058),tubal:make(0x37667b,3,.04),
    dark:make(0x3d2530,0,.06), ivory:make(0xffdfaa,5,.37),joint:make(0xffbd87,5,.22),
    drum:make(0x6ccddc,6,.48,0xf55e54),rim:make(0xaff9ed,10,.47,0xffaba0),
    radial:make(0x9acfd2,10,.19,0xf38272),deep:make(0xb2743e,0,.15),
    annulus:make(0xd7d8ac,5,.4),fluid:make(0xe7973a,7,.24),
    surface:make(0xffde86,0,.65), suspended:make(0xefbc61,0,.29), glass:make(0x83d5eb,8,.88),
    pulse:make(0x74ffdf,9,0),trace:make(0xd1b5ff,9,0),quiet:make(0x496372,9,0),glow:make(0xeaffff,9,0),
    update(view,s){
      mono.value=view.mono;
      inflamed.value=s.inflammation;
      blocked.value=s.obstruction;
      opacity.value=view.glass*(.12+view.glass**2)+.62*(1-view.settle);
    },
  };
}
