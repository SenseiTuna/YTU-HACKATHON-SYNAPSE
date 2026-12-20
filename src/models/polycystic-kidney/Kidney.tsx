import { useMemo } from 'react';
import { DoubleSide, Vector4 } from 'three';

// Local coordinates refer to the hilum. The cysts have distinct 3D centres,
// including cysts behind and in front of the mid-coronal plane.
type Cyst = [number, number, number, number];
const cysts: Cyst[] = [
  [1.01,.31,.08,.14], [.64,.98,.07,.20], [.99,.83,-.10,.205], [.32,.79,.09,.14],
  [1.33,.63,.14,.155], [1.30,-.12,.02,.20], [1.00,-.56,.08,.255],
  [.53,-1.00,.10,.235], [.91,-1.13,-.15,.18], [.33,-.67,.26,.15],
  [.64,.42,.46,.20], [.92,-.12,.50,.20], [.94,.69,.45,.19],
  [.66,-.57,.42,.20], [.44,-.92,-.31,.17], [1.04,.13,-.47,.20],
  [.76,-.45,-.44,.20], [.62,.59,-.40,.20], [1.33,-.40,-.24,.125],
  [.51,1.27,.13,.09], [.90,-.92,.34,.15], [.60,.13,.35,.108],
];
const sinus = [0.005,0,-.045] as const;
const sinusR = [.64,.86,.30] as const;
const common = `
const int N = ${cysts.length};
uniform vec4 sacs[N];
uniform float disease;
uniform float progress;
uniform float cut;
varying vec3 p;
vec3 profile(float y){
  float h = clamp(y/1.43,-1.,1.);
  float s = sqrt(max(.00001,1.-h*h));
  float l = .65-.96*s+.31*s*exp(-6.5*y*y);
  float r = .65+(.85-.055*h)*s;
  return vec3((r+l)*.5,(r-l)*.5,s*(.55+.045*cos(y*2.7)));
}
float kidneyField(vec3 q){
  vec3 b=profile(q.y);
  return max(abs(q.y)-1.43,(length(vec2((q.x-b.x)/b.y,q.z/b.z))-1.)*min(b.y,b.z));
}
float sinusField(vec3 q){
  return length((q-vec3(.005,0.,-.045))/vec3(.64,.86,.30))-1.;
}
`;
const vertebral = (layer: string) => common + `
void main(){
  ${layer}
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const outerVertex = vertebral(`
  vec3 d=normalize(position); float y=1.43*d.y; vec3 b=profile(y);
  vec2 az=d.xz/max(.00001,length(d.xz));
  p=vec3(b.x+b.y*az.x,y,b.z*az.y);
`);
const sinusVertex = vertebral('p=vec3(.005,0.,-.045)+position*vec3(.64,.86,.30);');
const cystVertex = 'uniform vec4 cavity;\n'+vertebral('p=cavity.xyz+position*cavity.w;');
const capVertex = vertebral('p=vec3(position.x+.66,position.y,cut);');
const lighting = `
float light(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  return .67+.33*abs(dot(n,normalize(vec3(-.34,.56,.77))));
}
float grain(vec3 q){
  return sin(q.x*147.+sin(q.y*70.)*2.1)*sin(q.y*111.+q.z*52.);
}
`;
const outerFrag = (isSinus:boolean) => common+lighting+`
void main(){
 if(p.z>cut || ${isSinus?'kidneyField(p)>.002':'sinusField(p)<0.'})discard;
 float g=grain(p);
 vec3 base=${isSinus?'vec3(.46,.39,.45)':'vec3(.49,.39,.50)'};
 float streak=sin(19.*p.y+7.*p.x+2.*sin(5.*p.x+2.*p.y));
 gl_FragColor=vec4((base+(.014*g+.014*streak))*light(),1.);
}`;
const cystFrag = common+lighting+`
uniform vec4 cavity;
void main(){
 if(p.z>cut-.007 || sinusField(p)<0. || kidneyField(p)<-.004)discard;
 vec3 n=normalize(p-cavity.xyz);
 float gloss=pow(max(0.,dot(n,normalize(vec3(-.46,.59,.7)))),17.);
 vec3 c=mix(vec3(.26,.39,.48),vec3(.53,.72,.73),max(n.z,0.)*.43+.17);
 gl_FragColor=vec4(c*light()+.18*gloss,1.);
}`;
const capFrag = common+lighting+`
// A pyramid tapers from its cortical base to the appropriate calyx.
vec2 pyramid(vec3 q,vec2 tip,vec2 base,float width,float z){
 vec2 axis=base-tip; float len=length(axis); axis/=len;
 vec2 d=q.xy-tip; float t=dot(d,axis)/len;
 float lateral=dot(d,vec2(axis.y,-axis.x));
 float rad=length(vec2(lateral,(q.z-z)*.75));
 float sdf=max(rad-min(width,.092+width*.72*clamp(t,0.,1.)),max(-t,t-1.)*len);
 return vec2(sdf, .5+.5*cos(190.*atan(lateral,max(.075,t*len))*.13+q.z*43.));
}
void main(){
 float field=kidneyField(p);
 float nearest=100.; vec4 hit=vec4(0.); int id=0;
 if(disease>.5){
   for(int i=0;i<N;i++){
     vec4 b=sacs[i]; float d=length(p-b.xyz)-b.w;
     if(d<nearest){nearest=d;hit=b;id=i;}
   }
 }
 if(min(field,nearest)>.0001 || sinusField(p)<0.)discard;
 vec3 warped=p;
 if(disease>.5){
   vec3 d=p-sacs[0].xyz;
   warped-=normalize(d+.00001)*(.105*progress*exp(-dot(d,d)*4.));
 }
 vec2 m=pyramid(warped,vec2(.49,.53),vec2(.70,1.18),.24,-.055);
 vec2 r=pyramid(warped,vec2(.58,.48),vec2(1.16,.85),.21,-.06);
 if(r.x<m.x)m=r;
 r=pyramid(warped,vec2(.64,.08),vec2(1.30,.32),.23,-.08); if(r.x<m.x)m=r;
 r=pyramid(warped,vec2(.64,-.04),vec2(1.32,-.22),.22,-.08); if(r.x<m.x)m=r;
 r=pyramid(warped,vec2(.55,-.49),vec2(1.11,-.86),.22,-.05); if(r.x<m.x)m=r;
 r=pyramid(warped,vec2(.49,-.55),vec2(.66,-1.20),.22,-.07); if(r.x<m.x)m=r;
 vec3 tissue=vec3(.69,.51,.48)+.024*grain(warped);
 tissue=mix(tissue,vec3(.45,.34,.45)+.055*m.y,1.-smoothstep(-.004,.007,m.x));
 tissue=mix(tissue,vec3(.87,.69,.62),smoothstep(-.019,-.004,field));
 if(nearest<.014){
   float rr=max(.0001,sqrt(max(.00001,hit.w*hit.w-(p.z-hit.z)*(p.z-hit.z))));
   vec2 uv=(p.xy-hit.xy)/rr;
   float edge=length(uv);
   float crescent=exp(-65.*abs(length(uv-vec2(.08,-.05))-.84))*smoothstep(.2,.8,-uv.x+uv.y);
   vec3 fluid=mix(vec3(.12,.38,.46),vec3(.36,.65,.68),clamp(.52-.31*uv.y+.21*uv.x,0.,1.));
   fluid*=1.-.36*smoothstep(.63,.99,edge);
   fluid+=vec3(.53,.68,.63)*crescent;
   vec3 wall=id==0?vec3(.92,.81,.63):vec3(.75,.83,.78);
   tissue=mix(fluid,wall,smoothstep(-.016,-.006,nearest));
 }
 gl_FragColor=vec4(tissue,1.);
}`;

export function kidneyScale(diseased:boolean, stage:number):[number,number,number] {
  const s=Math.min(1,Math.max(0,stage));
  return diseased ? [1.29+.075*s,1.17+.065*s,1.20+.06*s] : [1,1,1];
}
export interface KidneyProps { diseased:boolean; stage:number; slice:number }
export function Kidney({diseased,stage,slice}: KidneyProps) {
  const s=Math.min(1,Math.max(0,stage));
  const [sx,sy,sz]=kidneyScale(diseased,s);
  const sacs=useMemo(()=>cysts.map(([x,y,z,r],i)=>{
    if(i===0)return new Vector4(x,y,z,r+.18*s);
    const dx=x-cysts[0][0],dy=y-cysts[0][1],dz=z-cysts[0][2];
    const dist=Math.hypot(dx,dy,dz);
    const displacement=.115*s*Math.exp(-4*dist*dist)/dist;
    return new Vector4(x+dx*displacement,y+dy*displacement,z+dz*displacement,r);
  }),[s]);
  const uniforms = useMemo(()=>({sacs:{value:sacs},disease:{value:Number(diseased)},progress:{value:s},cut:{value:slice/sz}}),[sacs,diseased,s,slice,sz]);
  return <group scale={[sx,sy,sz]} name="renal-parenchyma-volume">
    <mesh><sphereGeometry args={[1,80,72]}/><shaderMaterial uniforms={uniforms} vertexShader={outerVertex} fragmentShader={outerFrag(false)} side={DoubleSide}/></mesh>
    <mesh><sphereGeometry args={[1,48,40]}/><shaderMaterial uniforms={uniforms} vertexShader={sinusVertex} fragmentShader={outerFrag(true)} side={DoubleSide}/></mesh>
    {diseased && sacs.map((c,i)=><mesh key={i} name={`cyst-${i+1}`} frustumCulled={false}><sphereGeometry args={[1,32,24]}/><shaderMaterial uniforms={{...uniforms,cavity:{value:c}}} vertexShader={cystVertex} fragmentShader={cystFrag} side={DoubleSide}/></mesh>)}
    <mesh frustumCulled={false}><planeGeometry args={[3.5,3.5]}/><shaderMaterial uniforms={uniforms} vertexShader={capVertex} fragmentShader={capFrag} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} side={DoubleSide}/></mesh>
    <object3D name="capsule" position={[1.38,.57,.24]}/>
    <object3D name="cortex" position={[1.23,.66,slice/sz]}/>
    <object3D name="medulla" position={[.95,-.25,slice/sz]}/>
    <object3D name="cyst" position={[sacs[0].x-sacs[0].w*.8,sacs[0].y+sacs[0].w*.57,slice/sz]}/>
    <object3D name="parenchyma" position={[.612,-.344,slice/sz]}/>
  </group>;
}
