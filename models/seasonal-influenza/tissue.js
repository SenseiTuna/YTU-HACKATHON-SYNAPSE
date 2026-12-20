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
uniform vec3 tint,flushed;
uniform sampler2D grain;
uniform bool mono;
uniform float local,hot,glass,shine,opacity;
uniform int kind;
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec2 uv=p.xy+.51*p.z;
  vec4 a=texture2D(grain,uv*.46);
  vec4 b=texture2D(grain,uv*1.12);
  float speck=b.g-.5,grainy=a.r-.5;
  float gloss=pow(max(0.,dot(n,normalize(vec3(-.41,.56,.73)))),31.);
  float edge=pow(max(0.,1.-n.z),2.5);
  float light=.47+.64*max(0.,dot(n,normalize(vec3(-.53,.73,.91))));
  float noise=.63*grainy+.23*speck+.147*(b.b-.5);
  float zonal=1.-smoothstep(.56,1.99,abs(p.x-.07));
  float change=hot;
  if(kind==4||kind==5||kind==6)change*=zonal;
  if(kind==1)change*=smoothstep(-1.34,-.11,p.x);
  vec3 col=mix(tint,flushed,change);
  float alpha=opacity;
  if(kind==1){ // soft tissue
    light*=.85+noise+.16*sin(7.*p.y+3.*p.x+grainy);
  }else if(kind==2){ // bone
    float indent=smoothstep(.25,.62,a.b+.15*b.b);
    light*=.96+noise-.24*indent;
  }else if(kind==3){ // translucent skin
    alpha*=glass*(.16+.54*edge+.42*gloss);
    col+=vec3(.13,.18,.22)*edge;
  }else if(kind==4){ // columnar cells
    light*=.74+.42*sin(2.97*coord.x)+noise*.64;
    light+=.13*smoothstep(.82,.99,coord.x);
    light+=.045*sin(93.*p.x+2.*sin(6.*p.y)+3.*grainy);
    col+=vec3(.09,.1,.12)*smoothstep(.2,.75,p.y);
  }else if(kind==5){ // connective tissue
    light*=.88+.21*sin(3.14159*coord.y)+.7*noise;
    float fibre=sin(76.*p.y+8.*sin(3.*p.x)+8.*grainy+2.*b.b);
    light+=.07*fibre;
  }else if(kind==6){ // cilia
    light*=.9+.4*coord.y;
  }else if(kind==7){ // mucous gel
    light*=.87+.22*grainy+.08*sin(p.x*9.+3.*p.y);
    col+=vec3(.18,.36,.27)*smoothstep(.63,1.,coord.y);
    alpha*=.56+.32*glass;
  }else if(kind==8){ // patient surface
    light*=.865+.062*sin(p.y*3.)+.13*grainy;
    col+=vec3(.09,.29,.32)*edge;
  }else if(kind==9){
    light=1.;
  }else if(kind==10){
    light*=.86+.33*a.r+.13*speck+.095*b.b;
    col+=vec3(.046,.039,.107)*a.a;
  }else light*=1.+.43*noise;
  col=col*light+shine*(vec3(.74,.98,1.)*gloss+vec3(.31,.76,.94)*edge);
  if(mono)col=vec3(dot(col,vec3(.2126,.7152,.0722)));
  gl_FragColor=vec4(col,alpha);
  #include <colorspace_fragment>
}`;

export function materials(){
  texture??=makeTexture();
  const mono={value:false},hot={value:0},glass={value:0};
  function paint(tint,kind=0,shine=.14,flushed=tint,opacity=1){
    const transparent=kind===3||kind===7||opacity<1;
    const mat=new T.ShaderMaterial({
      uniforms:{mono,hot,glass,grain:{value:texture},tint:{value:new T.Color(tint)},
        flushed:{value:new T.Color(flushed)},kind:{value:kind},shine:{value:shine},opacity:{value:opacity}},
      side:T.DoubleSide,transparent,depthWrite:!transparent,vertexShader,fragmentShader,
    });
    mat.forceSinglePass=true;
    return mat;
  }
  return {
    skin:paint(0x50929f,8,.22), outline:paint(0x86e5df,0,.31),
    cut:paint(0xa47179,1), shadow:paint(0x572f49,1), rim:paint(0xf8ac96,1,.24,0xf45764),
    bone:paint(0xe3c8a7,2,.21), brain:paint(0x936475,1), brainFold:paint(0xc89092,1),
    palate:paint(0xb15a6c,1,.21), tongue:paint(0xe5818b,1,.31),
    airway:paint(0x163d55,0,.12,0x583247), tissue:paint(0xde8796,1,.29,0xe13948),
    cartilage:paint(0x81ccd0,0,.28),glass:paint(0x67d8df,3,.37),
    liquid:paint(0x47e4bf,0,.52,0xfeb268),fleck:paint(0xecffcc,9),
    stroma:paint(0x916180,5,.18,0xdf5f76), collagen:paint(0xd497a8,5,.14,0xdd8b86),
    capillary:paint(0xf16671,5,.21,0xff4343),venule:paint(0x8073c8,5,.27,0xa35692),
    blood:paint(0xde7372,10,.09),membrane:paint(0xffdb9c,0,.21),
    cell:paint(0x53acc5,4,.19,0xde7774), alternate:paint(0x68bfbc,4,.175,0xe78e78),
    matrix:paint(0x3e657d,4,.11,0xa04e6a),water:paint(0x257588,7,.03,0x6c777b,.8),
    goblet:paint(0x82c9b0,4,.21,0xb09d85),nucleus:paint(0x6560a7,10,.26),
    nucleolus:paint(0xb9a1e6,10,.22), basal:paint(0x69a2b7,10,.14),
    tuft:paint(0x87ffec,6,.29,0xfac9b1),back:paint(0x4e9dba,6,.29,0xc47c7c),
    film:paint(0x36d1cf,7,.41,0x98ca96,.96), lip:paint(0x91ffea,0,.55),
    neutral:paint(0x6ba8b4),healthy:paint(0x6bf3cc,9),pain:paint(0xffa577,9),
    bright:paint(0xd3faf6,9),response:paint(0xcdacff,9),dim:paint(0x284157,0),
    update(view,affected){
      mono.value=view.mono;hot.value=affected?view.swelling:0;glass.value=view.glass;
    },
  };
}
