import * as T from 'three';

// Periodic value noise with separate macroscopic and cellular frequency bands.
function grain() {
  let seed=13;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const size=256, pixels=new Uint8Array(size*size*4);
  for (const [band,n] of [8,32,128,256].entries()) {
    const field=Float32Array.from({length:n*n},random);
    const at=(i,j)=>field[(j%n)*n+i%n];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=x*n/size,b=y*n/size,i=a|0,j=b|0;
      const u=(a-i)**2*(3-2*(a-i)),v=(b-j)**2*(3-2*(b-j));
      pixels[4*(x+y*size)+band]=255*((1-v)*(at(i,j)*(1-u)+at(i+1,j)*u)
        +v*(at(i,j+1)*(1-u)+at(i+1,j+1)*u));
    }
  }
  const texture=new T.DataTexture(pixels,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

const vertexShader = `
  varying vec3 p, n, rgb;
  uniform vec3 pigment;
  void main(){
    vec4 v=vec4(position,1.);
    vec3 normalLocal=normal;
    #ifdef USE_INSTANCING
      v=instanceMatrix*v;
      normalLocal=mat3(instanceMatrix)*normalLocal;
    #endif
    p=v.xyz;
    n=normalMatrix*normalLocal;
    #ifdef USE_COLOR
      rgb=color;
    #else
      rgb=pigment;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*v;
  }
`;

// Artist colours are in display space. Use the same output conversion for all
// materials so disabling colour also removes vessel and specular tints.
const fragmentShader = `
  varying vec3 p, n, rgb;
  uniform sampler2D grain;
  uniform float mono, alpha;
  #ifdef STROMA
    uniform vec3 pits[COUNT];
    uniform vec3 leadPosition;
  #endif
  void main() {
    vec3 N=normalize(n);
    if(N.z<0.) N=-N;
    vec3 c=rgb;
    float opacity=alpha;
    vec4 noise=texture2D(grain,p.xy*.72+p.zz*.26);
    vec2 flow=vec2(p.x-.21*p.y,p.y-.085*sin(3.*p.x+1.25*p.y)-.098*noise.r);
    vec4 fibre=texture2D(grain,flow*vec2(.48,2.46));
    float detail=dot(noise-.5,vec4(.12,.16,.145,.17))+.13*(fibre.g-.5);
    #ifdef STROMA
      float d=length(p.xy-leadPosition.xy)-leadPosition.z;
      for (int i=0; i<COUNT; ++i) {
        vec3 pit=pits[i];
        d=min(d,length(p.xy-pit.xy)-pit.z);
      }
      if (d < -.014) discard;
      float core=length((p.xy+vec2(.16,.17))*vec2(.77,1.65))+.23*(noise.r-.5);
      float cortex=smoothstep(.57,1.04,core);
      c*=mix(vec3(.67,.52,.78),vec3(1.06,1.05,1.03),cortex);
      c*=.58+.42*smoothstep(-.01,.124,d);
      float vessels=1.-smoothstep(.002,.038,abs(fibre.r-.48+.115*(noise.g-.5)));
      c*=1.-vec3(.026,.154,.125)*vessels;
      detail+=.17*(fibre.r-.5)+.15*(fibre.b-.5);
      detail+=.038*sin(fibre.r*38.+noise.g*2.)*(.5+fibre.b);
      c*=.87-.064*p.x-.042*p.y;
      c*=mix(vec3(1.),vec3(1.02,.91,.941),smoothstep(.42,.74,fibre.r));
      detail+=.13*smoothstep(.62,.91,noise.a);
    #endif
    #ifdef SHELL
      float rim=pow(1.-N.z,2.);
      float band=1.-smoothstep(.04,.29,abs(p.x*.27+p.y-.79-.072*noise.r));
      opacity*=.081+1.16*rim+.086*noise.r+.215*band;
      c+=vec3(.25,.44,.40)*(rim+band);
      detail*=.4;
    #endif
    #ifdef FLUID
      if(c.b>c.r) {
        detail*=.29;
        vec3 reflected=reflect(vec3(0.,0.,-1.),N);
        float shine=smoothstep(.93,1.,dot(reflected,normalize(vec3(-.57,.64,.48))));
        c+=vec3(.182,.248,.28)*shine;
      }
    #endif
    #ifdef GLOSS
      detail*=.22;
    #endif
    N=normalize(N+vec3(noise.gb-.5,0.)*.092);
    vec3 light=normalize(vec3(-.48,.72,.66));
    float halfLambert=dot(N,light)*.5+.5;
    float spec=pow(max(0.,dot(N,normalize(light+vec3(0.,0.,1.)))),32.);
    float bounce=pow(1.-N.z,1.9);
    c=c*(.41+.66*halfLambert+detail)+vec3(.28,.55,.66)*bounce*.59;
    #ifdef GLOSS
      c+=.56*spec;
    #else
      c+=.19*spec;
    #endif
    #ifdef SHELL
      opacity+=spec*alpha*.32;
    #endif
    gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mono),opacity);
  }
`;

export function tissue() {
  const grainMap=grain();
  const mono={value:0};
  const leadPosition={value:new T.Vector3(0,0,-4)};
  function material(hex,{vertexColors=false,gloss=false,pits,shell=false,transparent=false,fluid=false}={}) {
    const pigment=new T.Color(hex).convertLinearToSRGB();
    const defines={};
    if (pits) Object.assign(defines,{STROMA:1,COUNT:pits.length});
    if (shell) defines.SHELL=1;
    if (fluid) defines.FLUID=1;
    if (gloss) defines.GLOSS=1;
    const mat=new T.ShaderMaterial({
      uniforms:{pigment:{value:pigment},mono,grain:{value:grainMap},alpha:{value:1},pits:{value:pits},leadPosition},
      vertexShader,fragmentShader,defines,vertexColors,side:T.DoubleSide,
      transparent,depthWrite:!transparent,
    });
    mat.forceSinglePass=true;
    return mat;
  }
  return {material,mono,leadPosition};
}

// Capped and open surfaces use a regular grid. Keep the two lips of the stigma
// distinct so opening and closing the mesh does not require rebuilding indices.
export function surface(parent, material, steps, rows, pick) {
  const geom=new T.BufferGeometry();
  const size=(steps+1)*rows;
  const position=new T.BufferAttribute(new Float32Array(3*size),3);
  const color=material.vertexColors ? new T.BufferAttribute(new Float32Array(3*size),3) : null;
  geom.setAttribute('position',position);
  if (color) geom.setAttribute('color',color);
  const indices=[];
  for (let i=0;i<steps;i++)for (let j=0;j<rows-1;j++) {
    const k=i*rows+j;
    indices.push(k,k+rows,k+1,k+1,k+rows,k+rows+1);
  }
  geom.setIndex(indices);
  const mesh=new T.Mesh(geom,material);
  mesh.frustumCulled=false;
  mesh.userData.pick=pick;
  parent.add(mesh);
  function set(i,j,x,y,z,tint) {
    const k=i*rows+j;
    position.setXYZ(k,x,y,z);
    if(color)color.setXYZ(k,...tint);
  }
  function finish() {
    position.needsUpdate=true;
    if(color)color.needsUpdate=true;
    geom.computeVertexNormals();
    geom.boundingSphere=null;
    geom.boundingBox=null;
  }
  return {mesh,set,finish};
}

export function tint(hex) {
  return new T.Color(hex).convertLinearToSRGB().toArray();
}

export function blend(a,b,u,gain=1) {
  return a.map((v,i)=>gain*(v*(1-u)+b[i]*u));
}
