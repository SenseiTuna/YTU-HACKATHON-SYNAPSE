import"./modulepreload-polyfill-B5Qt9EMX.js";import{j as e,c as H}from"./client-BWqxPUl5.js";import{r as h}from"./index-DZhvtroF.js";/* empty css             */import{C as J,u as Q}from"./react-three-fiber.esm-50qvSV-r.js";import{ay as K,D as S,V as M,g as ee,B as U,F as te,M as F}from"./three.module-3_l5xhz3.js";import{T as ae,m as se,Z as ne,r as re,R as W,A as ie,a as oe,s as le,b as ce}from"./icons-DSy9iG6N.js";const L=[[1.01,.31,.08,.14],[.64,.98,.07,.2],[.99,.83,-.1,.205],[.32,.79,.09,.14],[1.33,.63,.14,.155],[1.3,-.12,.02,.2],[1,-.56,.08,.255],[.53,-1,.1,.235],[.91,-1.13,-.15,.18],[.33,-.67,.26,.15],[.64,.42,.46,.2],[.92,-.12,.5,.2],[.94,.69,.45,.19],[.66,-.57,.42,.2],[.44,-.92,-.31,.17],[1.04,.13,-.47,.2],[.76,-.45,-.44,.2],[.62,.59,-.4,.2],[1.33,-.4,-.24,.125],[.51,1.27,.13,.09],[.9,-.92,.34,.15],[.6,.13,.35,.108]],q=`
const int N = ${L.length};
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
`,D=t=>q+`
void main(){
  ${t}
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,de=D(`
  vec3 d=normalize(position); float y=1.43*d.y; vec3 b=profile(y);
  vec2 az=d.xz/max(.00001,length(d.xz));
  p=vec3(b.x+b.y*az.x,y,b.z*az.y);
`),me=D("p=vec3(.005,0.,-.045)+position*vec3(.64,.86,.30);"),ue=`uniform vec4 cavity;
`+D("p=cavity.xyz+position*cavity.w;"),he=D("p=vec3(position.x+.66,position.y,cut);"),I=`
float light(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  return .67+.33*abs(dot(n,normalize(vec3(-.34,.56,.77))));
}
float grain(vec3 q){
  return sin(q.x*147.+sin(q.y*70.)*2.1)*sin(q.y*111.+q.z*52.);
}
`,O=t=>q+I+`
void main(){
 if(p.z>cut || ${t?"kidneyField(p)>.002":"sinusField(p)<0."})discard;
 float g=grain(p);
 vec3 base=${t?"vec3(.46,.39,.45)":"vec3(.49,.39,.50)"};
 float streak=sin(19.*p.y+7.*p.x+2.*sin(5.*p.x+2.*p.y));
 gl_FragColor=vec4((base+(.014*g+.014*streak))*light(),1.);
}`,pe=q+I+`
uniform vec4 cavity;
void main(){
 if(p.z>cut-.007 || sinusField(p)<0. || kidneyField(p)<-.004)discard;
 vec3 n=normalize(p-cavity.xyz);
 float gloss=pow(max(0.,dot(n,normalize(vec3(-.46,.59,.7)))),17.);
 vec3 c=mix(vec3(.26,.39,.48),vec3(.53,.72,.73),max(n.z,0.)*.43+.17);
 gl_FragColor=vec4(c*light()+.18*gloss,1.);
}`,xe=q+I+`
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
}`;function Y(t,n){const o=Math.min(1,Math.max(0,n));return t?[1.29+.075*o,1.17+.065*o,1.2+.06*o]:[1,1,1]}function fe({diseased:t,stage:n,slice:o}){const r=Math.min(1,Math.max(0,n)),[l,m,d]=Y(t,r),p=h.useMemo(()=>L.map(([s,c,u,g],j)=>{if(j===0)return new K(s,c,u,g+.18*r);const b=s-L[0][0],y=c-L[0][1],x=u-L[0][2],i=Math.hypot(b,y,x),a=.115*r*Math.exp(-4*i*i)/i;return new K(s+b*a,c+y*a,u+x*a,g)}),[r]),v=h.useMemo(()=>({sacs:{value:p},disease:{value:Number(t)},progress:{value:r},cut:{value:o/d}}),[p,t,r,o,d]);return e.jsxs("group",{scale:[l,m,d],name:"renal-parenchyma-volume",children:[e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[1,80,72]}),e.jsx("shaderMaterial",{uniforms:v,vertexShader:de,fragmentShader:O(!1),side:S})]}),e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[1,48,40]}),e.jsx("shaderMaterial",{uniforms:v,vertexShader:me,fragmentShader:O(!0),side:S})]}),t&&p.map((s,c)=>e.jsxs("mesh",{name:`cyst-${c+1}`,frustumCulled:!1,children:[e.jsx("sphereGeometry",{args:[1,32,24]}),e.jsx("shaderMaterial",{uniforms:{...v,cavity:{value:s}},vertexShader:ue,fragmentShader:pe,side:S})]},c)),e.jsxs("mesh",{frustumCulled:!1,children:[e.jsx("planeGeometry",{args:[3.5,3.5]}),e.jsx("shaderMaterial",{uniforms:v,vertexShader:he,fragmentShader:xe,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:S})]}),e.jsx("object3D",{name:"capsule",position:[1.38,.57,.24]}),e.jsx("object3D",{name:"cortex",position:[1.23,.66,o/d]}),e.jsx("object3D",{name:"medulla",position:[.95,-.25,o/d]}),e.jsx("object3D",{name:"cyst",position:[p[0].x-p[0].w*.8,p[0].y+p[0].w*.57,o/d]}),e.jsx("object3D",{name:"parenchyma",position:[.612,-.344,o/d]})]})}function R(t,n,o=0){const r=new ee(t.map(c=>new M(...c))),l=(t.length-1)*10,m=28,d=[],p=[],v=new M(0,0,1);for(let c=0;c<=l;c++){const u=c/l,g=r.getPoint(u),j=r.getTangent(u),b=v.clone().cross(j).normalize(),y=j.clone().cross(b).normalize(),x=u*(n.length-1),i=Math.min(n.length-2,Math.floor(x)),a=x-i,f=n[i][0]*(1-a)+n[i+1][0]*a-o,w=n[i][1]*(1-a)+n[i+1][1]*a-o;for(let k=0;k<=m;k++){const z=Math.PI*2*k/m,A=g.clone().addScaledVector(b,f*Math.cos(z)).addScaledVector(y,w*Math.sin(z));if(d.push(A.x,A.y,A.z),k<m&&c<l){const C=c*(m+1)+k;p.push(C,C+1,C+m+2,C,C+m+2,C+m+1)}}}const s=new U;return s.setAttribute("position",new te(d,3)),s.setIndex(p),s.computeVertexNormals(),s}const $=[[-.22,-1.91,-.19],[-.2,-1.48,-.18],[-.19,-1.07,-.145],[-.22,-.68,-.105],[-.2,-.43,-.065],[-.2,-.185,-.01],[-.075,-.12,-.025]],X=[$[6],[.05,-.055,-.04],[.19,-.005,-.052],[.34,.025,-.064],[.46,.013,-.073]],_=[[.43,.4,-.065],X[4],[.43,-.37,-.064]],ve=[[[.2,.015,-.055],[.31,.16,-.075],[.38,.29,-.069],_[0]],[[.2,-.045,-.06],[.32,-.19,-.073],[.38,-.29,-.07],_[2]]],ye=[[[.49,.53,-.055],[.7,1.18,-.055]],[[.58,.48,-.06],[1.16,.85,-.06]],[[.64,.08,-.08],[1.3,.32,-.08]],[[.64,-.04,-.08],[1.32,-.22,-.08]],[[.55,-.49,-.05],[1.11,-.86,-.05]],[[.49,-.55,-.07],[.66,-1.2,-.07]]],Z=ye.map(([t,n])=>{const o=new M(...n).sub(new M(...t)).normalize(),r=l=>new M(...t).addScaledVector(o,l).toArray();return{point:r,geometry:R([r(-.005),r(.025),r(.08),r(.19)],[[.012,.018],[.042,.048],[.07,.074],[.098,.1]])}}),ge=[[.04,.043],[.041,.044],[.043,.044],[.041,.046],[.042,.047],[.041,.047],[.045,.047]],je=[[.045,.047],[.073,.063],[.105,.081],[.081,.069],[.048,.05]],be=[[.075,.062],[.058,.052],[.046,.048],[.044,.047]],ke=[{name:"Ureter",points:$,radii:ge,internal:!1},{name:"Pelvis renalis",points:X,radii:je,internal:!0},...ve.map((t,n)=>({name:"Calix renalis "+n,points:t,radii:be,internal:!0})),...Z.map(({point:t},n)=>({name:"Calix renalis minor "+n,internal:!0,points:[_[Math.floor(n/2)],t(-.044),t(.01),t(.063)],radii:[[.04,.042],[.035,.04],[.051,.054],[.085,.092]]}))].map(t=>({...t,outer:R(t.points,t.radii),inner:R(t.points,t.radii,.009)})),T=[{name:"Aorta abdominalis",color:"#76515e",points:[[-.55,-1.43,-.4],[-.57,-.6,-.39],[-.59,.2,-.43],[-.61,1.26,-.44]],radius:.092},{name:"Vena cava inferior",color:"#3b5b70",points:[[-.82,-1.43,-.46],[-.83,-.56,-.43],[-.85,.31,-.43],[-.86,1.23,-.45]],radius:.103},{name:"Arteria renalis sinistra",color:"#9a6471",points:[[-.6,.2,-.43],[-.41,.24,-.28],[-.18,.245,-.086],[.02,.232,.049],[.32,.217,.066],[.665,.188,.084]],radius:.047},{name:"Vena renalis sinistra",color:"#67899f",points:[[-.84,.13,-.4],[-.71,.095,-.24],[-.54,.077,-.16],[-.28,.065,.018],[.022,.047,.173],[.29,.028,.189],[.524,-.008,.184]],radius:.051}].map(t=>({...t,geometry:R(t.points,[[t.radius,t.radius],[t.radius,t.radius]])}));function we({slice:t,diseased:n,stage:o}){const r=h.useMemo(()=>({value:t}),[]);r.value=t;const l=h.useMemo(()=>({value:new M(1,1,1)}),[]);l.value.set(...Y(n,o));const m=h.useMemo(()=>({side:S,roughness:.55}),[]),d=h.useMemo(()=>s=>{s.uniforms.renalSlice=r,s.uniforms.renalScale=l,s.vertexShader=`uniform vec3 renalScale; varying vec3 vRenalLocal;
`+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 transformed *= mix(vec3(1.),renalScale,smoothstep(-.03,.16,position.x)); vRenalLocal=transformed;`),s.fragmentShader=`uniform float renalSlice; varying vec3 vRenalLocal;
`+s.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
 if(vRenalLocal.x > -.06 && vRenalLocal.z > renalSlice) discard;`)},[r,l]),p=h.useMemo(()=>s=>{d(s),s.fragmentShader=s.fragmentShader.replace("if(vRenalLocal.x > -.06 && vRenalLocal.z > renalSlice) discard;",`if(vRenalLocal.x <= -.06 || vRenalLocal.z <= renalSlice) discard;
       float fade = smoothstep(-.06,.055,vRenalLocal.x);
       diffuseColor.a *= mix(1.,.38,fade) * (1.-smoothstep(.47,.78,vRenalLocal.x));`)},[d]);function v(s,c){return e.jsx("mesh",{geometry:s,children:e.jsx("meshStandardMaterial",{color:c,transparent:!0,depthWrite:!1,roughness:.62,onBeforeCompile:p})})}return e.jsxs("group",{name:"renal-hilum",children:[T.map(({name:s,color:c,geometry:u})=>e.jsx("mesh",{name:s,geometry:u,children:e.jsx("meshStandardMaterial",{color:c,side:S,roughness:.62,onBeforeCompile:d})},s)),T.slice(2).map(({name:s,color:c,geometry:u})=>e.jsx("group",{children:v(u,c)},s+"-context")),ke.map(({name:s,internal:c,outer:u,inner:g})=>e.jsxs("group",{name:s,children:[e.jsx("mesh",{geometry:u,children:e.jsx("meshStandardMaterial",{...m,...c?{onBeforeCompile:d}:{},color:"#c1a479"})}),c&&v(u,"#c1a479"),e.jsx("mesh",{geometry:g,children:e.jsx("meshStandardMaterial",{...m,...c?{onBeforeCompile:d}:{},color:"#f4ddb0"})})]},s)),Z.map(({geometry:s},c)=>e.jsx("mesh",{geometry:s,name:"Papilla renalis "+c,children:e.jsx("meshStandardMaterial",{...m,onBeforeCompile:d,color:"#ad8c9a"})},c)),e.jsx("object3D",{name:"pelvis",position:[.19*l.value.x,-.005*l.value.y,.028*l.value.z]})]})}const Me={capsule:"Capsula fibrosa renis (böbreğin fibröz kapsülü)",cortex:"Cortex renalis (korteks)",medulla:"Medulla renalis (medulla)",pelvis:"Pelvis renalis (böbrek havuzcuğu)",cyst:"Kist duvarı",parenchyma:"Parenchyma renis (böbrek parankimi)"};function E(t){const n=(l,m)=>F.smoothstep(t,l,m),o=n(.4,.74),r=1.5-1.46*n(.15,.4)-.46*n(.75,.86)+.38*n(.88,.98);return{stage:o,slice:r}}function ze(t){const n=F.smoothstep(t,.15,.36),o=[.53,-.03,0];return{height:F.lerp(5.18,4.72,n),target:o}}const Se=new U().setFromPoints([[-.28,-1.9],[2.18,-1.9],[2.18,1.9],[-.28,1.9]].map(([t,n])=>new M(t,n,0)));function Ce({diseased:t,phase:n,depth:o}){const r=E(n),l=o??r.slice,m=F.smoothstep(n,.1,.16)*(1-F.smoothstep(n,.29,.39));return e.jsxs("group",{name:"polycystic-kidney",children:[e.jsx(fe,{diseased:t,stage:r.stage,slice:l}),e.jsx(we,{diseased:t,stage:r.stage,slice:l}),m>0&&e.jsxs("group",{position:[0,0,l+.006],name:"planum-coronale",children:[e.jsx("lineLoop",{geometry:Se,children:e.jsx("lineBasicMaterial",{color:"#a4dccb",transparent:!0,opacity:.65*m,depthWrite:!1})}),e.jsxs("mesh",{position:[.95,0,0],children:[e.jsx("planeGeometry",{args:[2.46,3.8]}),e.jsx("meshBasicMaterial",{color:"#8cc4bc",side:S,transparent:!0,opacity:.045*m,depthWrite:!1})]})]})]})}const G={yaw:.09,pitch:.026,zoom:1},P=(t,n,o)=>Math.min(o,Math.max(n,t));function Le({phase:t,depth:n,diseased:o,pose:r,pin:l}){const{camera:m,size:d,scene:p,invalidate:v}=Q();return h.useLayoutEffect(()=>{const s=m,{height:c,target:u}=ze(t),g=d.width/d.height,j=c*Math.max(1,.84/g)/r.zoom;if(s.left=-j*g/2,s.right=-s.left,s.top=j/2,s.bottom=-s.top,s.position.set(Math.sin(r.yaw)*Math.cos(r.pitch),Math.sin(r.pitch),Math.cos(r.yaw)*Math.cos(r.pitch)).multiplyScalar(15).add(new M(...u)),s.lookAt(...u),s.updateProjectionMatrix(),s.updateMatrixWorld(),l.current){const y=(n??E(t).slice)>.85?"capsule":t<.33?"cortex":t<.45?"medulla":t<.72&&o?"cyst":t<.89?"parenchyma":"pelvis",x=new M;p.getObjectByName(y)?.getWorldPosition(x),x.project(s);const i=(x.x+1)*d.width/2,a=(1-x.y)*d.height/2;l.current.style.left=i+"px",l.current.style.top=a+"px",l.current.style.visibility=Math.abs(x.x)<.96&&Math.abs(x.y)<.92?"visible":"hidden",l.current.classList.toggle("opens-left",i>d.width/2),l.current.lastElementChild.textContent=Me[y]}v()},[m,t,n,o,r,l,p,d,v]),null}function Ne({diseased:t,phase:n,depth:o,bare:r,onReady:l}){const[m,d]=h.useState(G),[p,v]=h.useState(new URLSearchParams(location.search).has("mono")),[s,c]=h.useState(!1),[u,g]=h.useState(!1),j=h.useRef(null),b=h.useRef(null),y=h.useRef(null);function x(a){d(f=>({...f,zoom:P(f.zoom*a,.65,2.6)}))}h.useLayoutEffect(()=>{const a=b.current;function f(w){w.preventDefault(),x(Math.exp(-P(w.deltaY,-240,240)*.0015))}return a?.addEventListener("wheel",f,{passive:!1}),()=>a?.removeEventListener("wheel",f)},[]);function i(a){const f=y.current;if(!f||f.id!==a.pointerId)return;const w=a.clientX-f.x,k=a.clientY-f.y;y.current={x:a.clientX,y:a.clientY,id:a.pointerId},d(z=>({...z,yaw:z.yaw-w*.008,pitch:P(z.pitch+k*.006,-1.1,1.1)}))}return e.jsxs("section",{className:"viewer","aria-label":"Model görüntüleyicisi",children:[!r&&e.jsxs("div",{className:"viewer-head",children:[e.jsx("span",{children:"Sol böbrek"}),e.jsxs("div",{className:"view-options",children:[e.jsx("button",{"aria-pressed":p,onClick:()=>v(a=>!a),children:"Gri tonlar"}),e.jsxs("button",{className:"label-toggle","aria-pressed":s,onClick:()=>c(a=>!a),children:[e.jsx(ae,{size:16})," Etiketler"]})]})]}),e.jsxs("div",{className:p?"stage mono":"stage",ref:b,tabIndex:r?-1:0,"aria-label":"3B model. Ok tuşlarıyla döndürün, artı ve eksi ile yakınlaştırın.",onKeyDown:a=>{a.key.startsWith("Arrow")&&(a.preventDefault(),d(f=>({...f,yaw:f.yaw+(a.key==="ArrowLeft"?-.12:a.key==="ArrowRight"?.12:0),pitch:P(f.pitch+(a.key==="ArrowUp"?.1:a.key==="ArrowDown"?-.1:0),-1.1,1.1)}))),(a.key==="+"||a.key==="=")&&x(1.15),a.key==="-"&&x(1/1.15)},onPointerDown:a=>{a.button===0&&(a.currentTarget.setPointerCapture(a.pointerId),y.current={x:a.clientX,y:a.clientY,id:a.pointerId})},onPointerMove:i,onLostPointerCapture:()=>{y.current=null},children:[u?e.jsx("p",{children:"3B görüntü kesildi. Sayfayı yenileyebilir veya sessiz kaydı açabilirsiniz."}):e.jsxs(J,{orthographic:!0,frameloop:"demand",dpr:[1,1.5],gl:{antialias:!0,alpha:!0,preserveDrawingBuffer:!0},fallback:e.jsx("p",{children:"3B görüntü için WebGL gerekir. Sessiz kaydı açabilirsiniz."}),onCreated:({gl:a})=>{a.domElement.addEventListener("webglcontextlost",()=>g(!0),{once:!0}),a.localClippingEnabled=!0,l()},children:[e.jsx("hemisphereLight",{args:["#f2f9fc","#485069",1.55]}),e.jsx("directionalLight",{position:[-3,5,6],intensity:2.1,color:"#fff2dc"}),e.jsx("directionalLight",{position:[4,0,2],intensity:.95,color:"#95cfec"}),e.jsx("directionalLight",{position:[2,4,-3],intensity:1.7,color:"#9be4d5"}),e.jsx(Ce,{diseased:t,phase:n,depth:o}),e.jsx(Le,{phase:n,depth:o,diseased:t,pose:m,pin:j})]}),e.jsxs("div",{className:"pin",ref:j,hidden:!s||r,"aria-hidden":!s||r,children:[e.jsx("i",{}),e.jsx("span",{})]})]}),!r&&e.jsxs("div",{className:"viewer-foot",children:[e.jsxs("span",{children:[e.jsx(se,{size:16})," ",(o??E(n).slice)>.85?"Dış kontur":"Koronal kesit"]}),e.jsxs("div",{className:"tools",children:[e.jsx("button",{"aria-label":"Uzaklaştır",onClick:()=>x(1/1.18),children:e.jsx(ne,{})}),e.jsx("button",{"aria-label":"Yakınlaştır",onClick:()=>x(1.18),children:e.jsx(re,{})}),e.jsx("button",{"aria-label":"Kamerayı sıfırla",onClick:()=>d(G),children:e.jsx(W,{})})]})]})]})}const V=[{start:0,frame:.04,name:"Dış kontur"},{start:.15,frame:.4,name:"Koronal kesit"},{start:.4,frame:.59,name:"Yıllar içinde büyüme"},{start:.75,frame:.86,name:"Derin kesit"}],Fe=14,N=new URLSearchParams(location.search),B=N.has("bare");function Pe(){const t=Math.min(1,Math.max(0,Number(N.get("frame")??0)||0)),[n,o]=h.useState(t),[r,l]=h.useState(()=>N.get("inline")==="1"&&!B&&!matchMedia("(prefers-reduced-motion: reduce)").matches),[m,d]=h.useState(!1),[p,v]=h.useState(N.get("sample")!=="healthy"),[s,c]=h.useState(null),u=h.useRef(t),g=V.reduce((i,a,f)=>n>=a.start?f:i,0);function j(i){c(null),l(!1),u.current=i,o(i)}function b(){n===1&&(u.current=0,o(0)),c(null),l(i=>!i)}h.useEffect(()=>{const i=matchMedia("(prefers-reduced-motion: reduce)"),a=()=>{i.matches&&l(!1)};return i.addEventListener("change",a),()=>i.removeEventListener("change",a)},[]),h.useEffect(()=>{if(!r||!m)return;let i=0,a=performance.now();const f=()=>{a=performance.now()};function w(k){if(!document.hidden&&k-a>=32){const z=(k-a)/(1e3*Fe);a=k,u.current=Math.min(1,u.current+z),o(u.current)}u.current<1?i=requestAnimationFrame(w):l(!1)}return i=requestAnimationFrame(w),document.addEventListener("visibilitychange",f),()=>{cancelAnimationFrame(i),document.removeEventListener("visibilitychange",f)}},[r,m]);const y=e.jsx(Ne,{phase:n,diseased:p,depth:s,bare:B,onReady:()=>d(!0)}),x=e.jsx("input",{id:"case-phase",type:"range","aria-label":"Vaka evresi",min:0,max:1e3,step:1,value:Math.round(n*1e3),"aria-valuetext":V[g].name,onChange:i=>j(Number(i.currentTarget.value)/1e3)});return B?e.jsxs("main",{className:"bare",children:[y,e.jsxs("div",{hidden:!0,children:[x,e.jsx("button",{"aria-pressed":p,onClick:()=>v(i=>!i),children:"Örnek"})]})]}):e.jsxs("main",{className:N.has("inline")?"shell inline":"shell",children:[e.jsxs("header",{children:[e.jsxs("span",{className:"brand",children:[e.jsx(ie,{})," Vitruvian"]}),e.jsx("span",{children:"Model atölyesi"})]}),e.jsxs("div",{className:"title-row",children:[e.jsxs("div",{children:[e.jsx("h1",{children:"Polikistik böbrek hastalığı"}),e.jsx("p",{children:"Otozomal dominant örnek"})]}),e.jsxs("div",{className:"samples",role:"group","aria-label":"Karşılaştırma örneği",children:[e.jsx("button",{"aria-pressed":!p,onClick:()=>v(!1),children:"Sağlıklı"}),e.jsx("button",{"aria-pressed":p,onClick:()=>v(!0),children:"Hastalıklı"})]})]}),e.jsxs("div",{className:"workbench",children:[y,e.jsxs("aside",{children:[e.jsx("h2",{children:"Vaka evreleri"}),e.jsx("ol",{children:V.map((i,a)=>e.jsx("li",{children:e.jsxs("button",{"aria-current":g===a?"step":void 0,onClick:()=>{j(i.frame)},children:[e.jsx("span",{className:"step-mark","aria-hidden":"true",children:a+1}),i.name,e.jsx(oe,{size:16})]})},i.name))}),e.jsxs("div",{className:"depth-control",children:[e.jsx("label",{htmlFor:"case-depth",children:"Koronal kesit derinliği"}),e.jsx("input",{id:"case-depth",type:"range",min:"-60",max:"150",step:"1",value:Math.round(100*(s??E(n).slice)),onChange:i=>{l(!1),c(Number(i.currentTarget.value)/100)}}),e.jsx("button",{"aria-pressed":s===null,onClick:()=>c(null),children:"Çekim sırası"})]}),e.jsxs("div",{className:"transport",children:[e.jsx("label",{htmlFor:"case-phase",children:"Evreyi elle ilerlet"}),e.jsx("div",{children:x}),e.jsxs("div",{className:"playback",children:[e.jsxs("button",{className:"play",onClick:b,children:[r?e.jsx(le,{}):e.jsx(ce,{}),r?"Duraklat":n===1?"Tekrar oynat":"Oynat"]}),e.jsx("button",{className:"rewind","aria-label":"Başa sar",onClick:()=>{j(0)},children:e.jsx(W,{})})]})]})]})]}),e.jsx("footer",{children:e.jsx("span",{children:"Sürükleyerek döndürün. Tekerlekle yakınlaştırın."})})]})}H.createRoot(document.getElementById("root")).render(e.jsx(Pe,{}));
