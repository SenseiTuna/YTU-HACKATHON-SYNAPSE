import * as T from 'three';

// Seeded, seamless material maps. The four channels carry coarse stroma,
// tissue grain, fine fibre irregularity and lobular texture.
function texture(){
  let seed=741;
  function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
  const n=512;
  const lattice=Float32Array.from({length:n*n},random);
  function sample(x,y,f){
    const px=x*f,py=y*f,i=Math.floor(px),j=Math.floor(py);
    const a=(i+f)%f,b=(a+1)%f,c=(j+f)%f*n,d=((j+1+f)%f)*n;
    const u=T.MathUtils.smoothstep(px-i,0,1),w=T.MathUtils.smoothstep(py-j,0,1);
    return (lattice[a+c]*(1-u)+lattice[b+c]*u)*(1-w)+(lattice[a+d]*(1-u)+lattice[b+d]*u)*w;
  }
  const rgba=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const a=(i%n)/n,b=Math.floor(i/n)/n;
    const x=a+.049*sample(a,b,6),y=b+.049*sample(b,a,7);
    rgba[4*i]=255*(.57*sample(x,y,12)+.28*sample(x,y,27)+.15*sample(x,y,60));
    rgba[4*i+1]=255*(.59*sample(x,y,90)+.25*sample(x,y,165)+.16*random());
    rgba[4*i+2]=255*random();
    rgba[4*i+3]=255*sample(x,y,37);
  }
  const t=new T.DataTexture(rgba,n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;
  t.needsUpdate=true;
  return t;
}

const vertexShader=/* glsl */`
  attribute vec3 grown, grownNormal;
  uniform float morph;
  varying vec3 P,N;
  varying vec2 st;
  void main(){
    P=mix(position,grown,morph);
    N=normalMatrix*mix(normal,grownNormal,morph);
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
  }
`;
const fragmentShader=/* glsl */`
  varying vec3 P,N;
  varying vec2 st;
  uniform sampler2D grainMap;
  uniform float opacity,glass,growth,stream,travel,volume;
  uniform bool mono;
  float line(float x,float w){return 1.-smoothstep(w*.32,w,abs(x));}
  float oval(vec3 p,vec3 centre,vec3 size){
    return length((p-centre)/size);
  }
  // The same 3D fields are evaluated on both cut planes. Each lateral
  // transition zone abuts the proximal urethra. The nodules stay in tissue.
  vec3 prostate(vec4 noise){
    float g=growth;
    vec3 p=P;
    p.z-=.102;
    float asym=sign(p.x);
    p.x=abs(p.x);
    float warp=.022*(noise.r-.5)+.016*(noise.a-.5);
    p+=vec3(warp,.012*sin(13.*p.x+2.*asym),.016*cos(9.*p.x+asym));
    float r=st.x;
    float outerZone=oval(p,vec3(.315+.184*g,.175,.022),
      vec3(.196+.384*g,.332+.167*g,.274+.275*g));
    float tz=1.-smoothstep(.91,1.045,outerZone);
    float anterior=smoothstep(.45,.63,p.z-.096*g+.27*p.x);
    float central=1.-smoothstep(.89,1.06,oval(p,vec3(.075,.42,-.40-.25*g),vec3(.35,.62,.27)));
    vec3 tissue=mix(vec3(.013,.125,.215),vec3(.12,.48,.445),noise.r);
    tissue=mix(tissue,vec3(.14,.25,.39),central);
    tissue=mix(tissue,vec3(.04,.115,.178),anterior);
    tissue=mix(tissue,vec3(.232,.133,.448)+.175*noise.r,tz);
    float relief=1.;
    if(g>.002 && tz>0.){
      vec3 c=vec3(.31+.125*g,.147+.036*asym,.032*asym);
      vec3 d=p-c;
      d.xy=mat2(.984,-.178,.178,.984)*d.xy;
      float h=.035+.965*g;
      float n1=length(d/vec3(.348,.349+.023*asym,.36))/h;
      float n2=oval(p,c+vec3(.34,.054+.05*asym,-.157),vec3(.22,.253,.221))/h;
      float n3=oval(p,c+vec3(.255,-.20,.175),vec3(.169,.19,.183))/h;
      float n4=oval(p,c+vec3(.07,.273,.23),vec3(.146,.16,.16))/h;
      float n=min(min(n1,n2),min(n3,n4))+.066*(noise.r-.5)+.03*sin(p.y*26.+p.z*15.);
      float wrap=sin(39.*n+noise.r*6.+noise.a*1.8);
      float edge=line(n-1.,.062);
      float core=1.-smoothstep(.86,1.04,n);
      vec3 lobe=mix(vec3(.39,.127,.375),vec3(.82,.48,.58),noise.r);
      lobe+=vec3(.056,.044,.038)*wrap+.07*noise.g;
      lobe*=1.19-.56*pow(min(1.,n),3.);
      lobe+=.22*line(n-.88,.028);
      tissue=mix(tissue,lobe,core*tz);
      tissue*=1.-.43*line(n-1.05,.072)*tz;
      tissue+=vec3(.35,.23,.265)*edge*tz;
      relief+=.20*core*(-d.x+.5*d.y);
    }
    tissue*=1.-.34*line(outerZone-1.,.06);
    tissue+=vec3(.11,.12,.16)*line(outerZone-1.07,.023);
    float strands=sin(94.*r+7.*noise.r+2.*noise.g+P.y*14.);
    float gland=smoothstep(.64,.89,noise.a);
    tissue*=relief*(.94+.52*(noise.g-.5)+.21*(noise.b-.5)+.082*strands-.27*gland);
    tissue+=.055*line(noise.a-.7,.072);
    // Fibrous capsule and urethral mucosal margin follow the actual boundaries.
    tissue*=.68+.32*smoothstep(0.,.11,min(r,1.-r));
    tissue=mix(tissue,vec3(.40,.75,.74),smoothstep(.962,.99,r));
    tissue+=.28*line(r-.972,.007);
    tissue=mix(tissue,vec3(.82,.68,.52),1.-smoothstep(.008,.041,r));
    tissue*=.98-.46*line(r-.054,.018);
    return tissue;
  }
  void main(){
    vec3 n=normalize(N);
    if(n.z<0.)n=-n;
    float light=.44+.68*max(0.,dot(n,vec3(-.38,.49,.78)));
    float fresnel=pow(1.-abs(n.z),2.);
    float gloss=pow(max(0.,dot(n,normalize(vec3(-.32,.43,.91)))),34.);
    vec2 q=vec2(P.x+.27*P.z,P.y-.71*P.z);
    vec4 grain=texture2D(grainMap,q*.78);
    float f=grain.r-.5,detail=grain.g-.5;
    vec3 color;
    float alpha=opacity;
    #ifdef SECTION
      color=prostate(grain)*(.79+.21*light);
    #endif
    #ifdef MUSCLE
      float band=st.x+.026*f;
      float fiber=sin(92.*band+9.*grain.r+3.*grain.g+P.y*7.);
      color=mix(vec3(.027,.225,.214),vec3(.14,.47,.389),grain.r);
      color*=.93+.18*fiber+.5*detail;
      color+=vec3(.40,.44,.38)*(line(band-.075,.042)+.63*line(band-.91,.028));
      color=mix(color,vec3(.49,.746,.59),1.-smoothstep(.06,.18,band));
      color+=.08*grain.b;
    #endif
    #ifdef MUCOSA
      float folds=sin(86.*st.x+5.*sin(P.y*4.+14.*st.x)+3.*grain.r);
      color=vec3(.055,.24,.23)*(.92+f+.26*folds+.2*detail)*light+.14*gloss;
    #endif
    #ifdef COAT
      color=vec3(.038,.192,.217)*(.91+.37*f+.18*detail)*light;
      color+=vec3(.14,.34,.32)*fresnel+.085*gloss;
    #endif
    #ifdef CHANNEL
      color=vec3(.023,.04,.063)*(.56+light+.21*f);
      color+=.045*gloss;
    #endif
    #ifdef GLASS
      vec3 edge=vec3(.14,.74,.82);
      float thread=sin(st.x*100.+8.*grain.r+P.y*4.);
      color=mix(vec3(.025,.105,.158),edge,fresnel);
      color+=gloss*.55+edge*(.062*thread+.095*f);
      alpha*=glass*(.115+.76*fresnel+.58*gloss)+.057*fresnel;
      alpha*=.32+.68*smoothstep(.11,.38,abs(P.x));
    #endif
    #ifdef POOL
      float w=st.x*(1.-st.x);
      float rim=min(w*2.,1.-st.y);
      float glint=sin(st.y*53.+f*1.2+st.x*11.);
      float pulse=fract(st.y*2.8+travel-.12*abs(2.*st.x-1.));
      color=mix(vec3(.81,.332,.04),vec3(.86,.594,.16),st.y);
      color*=.67+.25*st.y+.39*w+.065*f+.099*glint*smoothstep(.5,1.,st.y);
      color+=vec3(.41,.31,.16)*line(rim-.046,.029);
      color+=vec3(.52,.42,.24)*line(pulse-.17,.13)*stream*(1.-smoothstep(.03,.27,st.y));
      alpha*=volume*(.89+.11*line(rim,.05));
    #endif
    #ifdef STREAM
      float d=abs(st.x-.5)*2.;
      float arc=(P.y-.72)*2.15+travel;
      float head=line(fract(arc-.281*d)-.17,.111);
      float trail=(1.-smoothstep(.14,.94,fract(arc)))*line(d,.28);
      float flank=1.-smoothstep(.72,1.,d);
      color=mix(vec3(.894,.343,.027),vec3(1.,.895,.519),max(head,trail));
      color+=.52*vec3(.64,.67,.26)*head;
      alpha*=stream*flank*(.53+.47*max(head,trail))*smoothstep(.0,.055,st.y);
    #endif
    #ifdef PLANE
      float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
      color=vec3(.38,.95,.93);
      alpha*=.084+.89*line(border,.008);
    #endif
    #ifdef EDGE
      color=vec3(.59,.98,.86);
      alpha*=.9;
    #endif
    if(mono) color=vec3(dot(color,vec3(.213,.715,.072)));
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

let grain;
export function material(kind){
  grain??=texture();
  const uniforms={grainMap:{value:grain},mono:{value:false}};
  for(const name of ['opacity','growth','morph','stream','travel','glass','volume'])uniforms[name]={value:0};
  return new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,defines:{[kind.toUpperCase()]:1},
    side:T.DoubleSide,transparent:true,forceSinglePass:true,
    depthWrite:!['pool','stream','glass','plane','edge'].includes(kind),
  });
}
