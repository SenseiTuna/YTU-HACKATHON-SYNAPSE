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
  uniform vec3 tint;
  uniform int kind;
  uniform bool mono;
  uniform float edema, opacity, shine;
  void main() {
    vec3 n=normalize(N);
    if(n.z<0.) n=-n;
    vec2 uv=p.xy+vec2(.46,.38)*p.z;
    vec4 field=texture2D(grain,uv*.58);
    vec4 fine=texture2D(grain,uv*1.45);
    float tex=field.r-.5, fleck=field.g-.5;
    float face=clamp(n.z,0.,1.);
    float edge=pow(1.-face,2.2);
    float diffuse=max(0.,dot(n,normalize(vec3(-.54,.69,.72))));
    float glint=pow(max(0.,dot(n,normalize(vec3(-.36,.32,.88)))),34.);
    vec3 col=tint;
    float light=.55+.59*diffuse;
    float alpha=1.;
    if(kind==1){ // cut enamel
      float r=length(vec2(p.x,p.y-.46));
      light*=.87+.034*sin(172.*r+tex*4.)+.24*tex+.061*fleck;
      light*=.86+.29*smoothstep(.03,.88,p.y)+.12*abs(p.x);
      col+=vec3(.12,.17,.2)*smoothstep(.78,1.18,r);
      col-=vec3(.16,.07,.02)*smoothstep(.52,.95,abs(p.x));
    } else if(kind==2){ // dentine, gently radiating towards the periphery
      float r=abs(p.x-.09*pow(clamp(-p.y/2.73,0.,1.),3.));
      float line=p.y+.18*r+.24*r*r+.04*tex;
      float bands=sin(234.*line+1.4*field.r)+.58*sin(377.*line+.6*tex);
      light*=.83+.23*tex+.092*fleck+.025*bands+.19*smoothstep(.1,.53,r);
      light*=.89+.21*smoothstep(-2.74,.88,p.y)+.056*cos(8.*r+p.y);
      float cusp=smoothstep(.42,1.45,p.y);
      col=mix(col,vec3(1.,.91,.69),.38*cusp);
      light*=1.-.25*(1.-smoothstep(.06,.4,r))*(1.-cusp);
    } else if(kind==3){ // cortical rim and cancellous section
      float border=min(min(coord.x*.84,1.-coord.x),min(coord.y*1.8,(1.-coord.y)*1.7));
      float interior=smoothstep(.047,.143,border+.033*tex);
      vec2 plane=uv*vec2(.49,.363)+.028*field.rr;
      vec4 pores=texture2D(grain,plane);
      vec4 rear=texture2D(grain,plane*1.31+vec2(.2,.4));
      float d=pores.b*.76+fine.b*.18+field.r*.22;
      float pit=smoothstep(.188,.41,d)*interior;
      float shadow=smoothstep(.225,.55,d);
      float wall=1.-smoothstep(.12,.38,rear.b+field.r*.186);
      vec3 marrow=vec3(.22,.095,.07)*(.49+pores.a+tex*.39);
      marrow+=vec3(.18,.098,.062)*wall;
      float ridge=.91+.38*tex+.15*fleck+.14*(fine.r-.5);
      col=mix(col*ridge,marrow,pit);
      float bevel=texture2D(grain,plane+vec2(.003,-.005)).b-pores.b;
      light*=.93-.15*shadow+.24*interior*(1.-smoothstep(.19,.33,d));
      light*=clamp(1.+1.4*interior*bevel,.52,1.39);
      light*=.84+.23*smoothstep(-3.1,-.63,p.y);
      light*=1.-.23*(1.-smoothstep(0.,.045,coord.x));
    } else if(kind==4 || kind==5){ // gingival connective tissue / epithelial edge
      float hot=edema*smoothstep(.12,.9,p.x)*smoothstep(-1.8,-.08,p.y);
      col=mix(col,vec3(.69,.046,.065),hot*.92);
      float stipple=1.-smoothstep(.12,.41,fine.b);
      light*=.89+.46*tex+.18*fleck+.11*stipple;
      if(kind==4) {
        float side=abs(p.x);
        light*=.91+.13*sin(4.*side-2.*p.y+tex);
        light*=.76+.32*smoothstep(.65,1.55,side)+.21*smoothstep(-.24,.21,p.y);
        light+=.13*(fine.r-.5)+.07*field.a;
        col+=vec3(.14,.08,.06)*(1.-hot)*smoothstep(-.65,.25,p.y);
      }
      if(kind==5)light*=1.14;
    } else if(kind==6){ // cut wall of the pulp chamber
      float center=abs(p.x-.09*pow(clamp(-p.y/2.73,0.,1.),3.));
      light*=.68+.54*tex+.22*fleck+.31*(1.-smoothstep(.02,.24,center));
    } else if(kind==7){ // translucent enamel surface above the section
      alpha=opacity*(.42+.52*edge+.36*glint);
      col=mix(vec3(.08,.31,.34),col,.64+.28*edge);
    } else if(kind==8){ // shadow inside the sulcus
      light*=.078+.42*(1.-smoothstep(.0,.28,abs(p.z)))+.08*tex;
    } else if(kind==9){
      float hot=edema*smoothstep(.12,.9,p.x);
      col=mix(vec3(.46,.099,.118),vec3(.37,.027,.038),hot);
      light*=.86+.58*tex;
    } else if(kind==10) {
      light*=.52+.72*sin(coord.x*3.14159)+.16*tex+.16*fleck;
    } else {
      light*=.95+.24*tex+.08*fleck;
    }
    light*=.985+.097*smoothstep(-2.84,1.65,p.y)-.093*smoothstep(1.55,2.12,abs(p.x));
    col=col*light+shine*(vec3(.82,.96,1.)*glint+.48*vec3(.28,.72,.8)*edge);
    if(mono)col=vec3(dot(col,vec3(.2126,.7152,.0722)));
    gl_FragColor=vec4(col,alpha);
    #include <colorspace_fragment>
  }`;

export function materials(){
  texture??=makeTexture();
  const mono={value:false}, opacity={value:0}, edema={value:0};
  function make(color,kind=0,shine=.14){
    const material=new T.ShaderMaterial({
      uniforms:{grain:{value:texture},mono,edema,opacity,shine:{value:shine},
        tint:{value:new T.Color(color)},kind:{value:kind}},
      vertexShader,fragmentShader,side:T.DoubleSide,transparent:kind===7,depthWrite:kind!==7,
    });
    material.forceSinglePass=true;
    return material;
  }
  return {
    enamel:make(0xd9f6f2,1,.51), glass:make(0xb0f4f8,7,.88),
    dentine:make(0xe7c589,2), cementum:make(0x8fd2be,0,.24), junction:make(0x4ce1e0,0,.42),
    pulp:make(0xb44856,6), artery:make(0xff6f60), vein:make(0x806eb6), nerve:make(0xf2bc79),
    socket:make(0xe7c9a4,3), cortex:make(0xc2a382), crest:make(0xffe0b7),
    ligament:make(0x42516d,10), fibre:make(0x97e9db,0,.25), bundle:make(0xc0aeeb),
    tissue:make(0xee8c95,4), rim:make(0xffb0b2,5,.35), cuff:make(0xa04b58,8,.02),
    seal:make(0xffb29c), vessel:make(0xaa414f,9,.023), plaque:make(0xd9ab61),
    update(view,caseSide) {
      mono.value=view.mono;
      opacity.value=view.glass*(1.23-.92*view.settle+.85*view.glass**3)+.43*(1-view.settle);
      edema.value=caseSide?view.edema:0;
    },
  };
}
