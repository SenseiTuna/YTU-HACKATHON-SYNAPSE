import{r as h,j as e,c as Z}from"./index-PxJr3GP9.js";/* empty css             */import{C as H,u as J}from"./react-three-fiber.esm-eC16Zdza.js";import{r as K,D as C,V as M,g as Q,B as G,F as ee,M as F}from"./three.module-DzRCzMrG.js";import{T as te}from"./tags-CgYYAIoZ.js";import{L as ae}from"./layers-B5woB-rr.js";import{Z as se,a as re,C as ne}from"./zoom-out-IN-t0O0e.js";import{R as U}from"./rotate-ccw-aMZZBvpc.js";import{A as ie}from"./activity-CpRPy87j.js";import{C as oe}from"./chevron-right-DekDfpqc.js";import{P as le}from"./play-DY01ENsN.js";import"./createLucideIcon-CyCnYLAf.js";const L=[[1.01,.31,.08,.14],[.64,.98,.07,.2],[.99,.83,-.1,.205],[.32,.79,.09,.14],[1.33,.63,.14,.155],[1.3,-.12,.02,.2],[1,-.56,.08,.255],[.53,-1,.1,.235],[.91,-1.13,-.15,.18],[.33,-.67,.26,.15],[.64,.42,.46,.2],[.92,-.12,.5,.2],[.94,.69,.45,.19],[.66,-.57,.42,.2],[.44,-.92,-.31,.17],[1.04,.13,-.47,.2],[.76,-.45,-.44,.2],[.62,.59,-.4,.2],[1.33,-.4,-.24,.125],[.51,1.27,.13,.09],[.9,-.92,.34,.15],[.6,.13,.35,.108]],D=`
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
`,E=t=>D+`
void main(){
  ${t}
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,ce=E(`
  vec3 d=normalize(position); float y=1.43*d.y; vec3 b=profile(y);
  vec2 az=d.xz/max(.00001,length(d.xz));
  p=vec3(b.x+b.y*az.x,y,b.z*az.y);
`),de=E("p=vec3(.005,0.,-.045)+position*vec3(.64,.86,.30);"),me=`uniform vec4 cavity;
`+E("p=cavity.xyz+position*cavity.w;"),ue=E("p=vec3(position.x+.66,position.y,cut);"),I=`
float light(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  return .67+.33*abs(dot(n,normalize(vec3(-.34,.56,.77))));
}
float grain(vec3 q){
  return sin(q.x*147.+sin(q.y*70.)*2.1)*sin(q.y*111.+q.z*52.);
}
`,O=t=>D+I+`
void main(){
 if(p.z>cut || ${t?"kidneyField(p)>.002":"sinusField(p)<0."})discard;
 float g=grain(p);
 vec3 base=${t?"vec3(.46,.39,.45)":"vec3(.49,.39,.50)"};
 float streak=sin(19.*p.y+7.*p.x+2.*sin(5.*p.x+2.*p.y));
 gl_FragColor=vec4((base+(.014*g+.014*streak))*light(),1.);
}`,pe=D+I+`
uniform vec4 cavity;
void main(){
 if(p.z>cut-.007 || sinusField(p)<0. || kidneyField(p)<-.004)discard;
 vec3 n=normalize(p-cavity.xyz);
 float gloss=pow(max(0.,dot(n,normalize(vec3(-.46,.59,.7)))),17.);
 vec3 c=mix(vec3(.26,.39,.48),vec3(.53,.72,.73),max(n.z,0.)*.43+.17);
 gl_FragColor=vec4(c*light()+.18*gloss,1.);
}`,he=D+I+`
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
}`;function W(t,s){const i=Math.min(1,Math.max(0,s));return t?[1.29+.075*i,1.17+.065*i,1.2+.06*i]:[1,1,1]}function xe({diseased:t,stage:s,slice:i}){const r=Math.min(1,Math.max(0,s)),[o,m,d]=W(t,r),l=h.useMemo(()=>L.map(([c,u,v,j],g)=>{if(g===0)return new K(c,u,v,j+.18*r);const b=c-L[0][0],y=u-L[0][1],x=v-L[0][2],n=Math.hypot(b,y,x),a=.115*r*Math.exp(-4*n*n)/n;return new K(c+b*a,u+y*a,v+x*a,j)}),[r]),p=h.useMemo(()=>({sacs:{value:l},disease:{value:Number(t)},progress:{value:r},cut:{value:i/d}}),[l,t,r,i,d]);return e.jsxs("group",{scale:[o,m,d],name:"renal-parenchyma-volume",children:[e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[1,80,72]}),e.jsx("shaderMaterial",{uniforms:p,vertexShader:ce,fragmentShader:O(!1),side:C})]}),e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[1,48,40]}),e.jsx("shaderMaterial",{uniforms:p,vertexShader:de,fragmentShader:O(!0),side:C})]}),t&&l.map((c,u)=>e.jsxs("mesh",{name:`cyst-${u+1}`,frustumCulled:!1,children:[e.jsx("sphereGeometry",{args:[1,32,24]}),e.jsx("shaderMaterial",{uniforms:{...p,cavity:{value:c}},vertexShader:me,fragmentShader:pe,side:C})]},u)),e.jsxs("mesh",{frustumCulled:!1,children:[e.jsx("planeGeometry",{args:[3.5,3.5]}),e.jsx("shaderMaterial",{uniforms:p,vertexShader:ue,fragmentShader:he,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:C})]}),e.jsx("object3D",{name:"capsule",position:[1.38,.57,.24]}),e.jsx("object3D",{name:"cortex",position:[1.23,.66,i/d]}),e.jsx("object3D",{name:"medulla",position:[.95,-.25,i/d]}),e.jsx("object3D",{name:"cyst",position:[l[0].x-l[0].w*.8,l[0].y+l[0].w*.57,i/d]}),e.jsx("object3D",{name:"parenchyma",position:[.79,-.4,i/d]})]})}function q(t,s,i=0){const r=new Q(t.map(u=>new M(...u))),o=(t.length-1)*10,m=28,d=[],l=[],p=new M(0,0,1);for(let u=0;u<=o;u++){const v=u/o,j=r.getPoint(v),g=r.getTangent(v),b=p.clone().cross(g).normalize(),y=g.clone().cross(b).normalize(),x=v*(s.length-1),n=Math.min(s.length-2,Math.floor(x)),a=x-n,f=s[n][0]*(1-a)+s[n+1][0]*a-i,w=s[n][1]*(1-a)+s[n+1][1]*a-i;for(let k=0;k<=m;k++){const z=Math.PI*2*k/m,A=j.clone().addScaledVector(b,f*Math.cos(z)).addScaledVector(y,w*Math.sin(z));if(d.push(A.x,A.y,A.z),k<m&&u<o){const S=u*(m+1)+k;l.push(S,S+1,S+m+2,S,S+m+2,S+m+1)}}}const c=new G;return c.setAttribute("position",new ee(d,3)),c.setIndex(l),c.computeVertexNormals(),c}const Y=[[-.22,-1.91,-.19],[-.2,-1.48,-.18],[-.19,-1.07,-.145],[-.22,-.68,-.105],[-.2,-.43,-.065],[-.145,-.23,-.037],[-.075,-.12,-.025]],$=[Y[6],[.05,-.055,-.04],[.19,-.005,-.052],[.34,.025,-.064],[.46,.013,-.073]],_=[[.43,.4,-.065],$[4],[.43,-.37,-.064]],fe=[[[.2,.015,-.055],[.31,.16,-.075],[.38,.29,-.069],_[0]],[[.2,-.045,-.06],[.32,-.19,-.073],[.38,-.29,-.07],_[2]]],ve=[[[.49,.53,-.055],[.7,1.18,-.055]],[[.58,.48,-.06],[1.16,.85,-.06]],[[.64,.08,-.08],[1.3,.32,-.08]],[[.64,-.04,-.08],[1.32,-.22,-.08]],[[.55,-.49,-.05],[1.11,-.86,-.05]],[[.49,-.55,-.07],[.66,-1.2,-.07]]],X=ve.map(([t,s])=>{const i=new M(...s).sub(new M(...t)).normalize(),r=o=>new M(...t).addScaledVector(i,o).toArray();return{point:r,geometry:q([r(-.005),r(.025),r(.08),r(.19)],[[.012,.018],[.042,.048],[.07,.074],[.098,.1]])}}),ye=[[.04,.043],[.041,.044],[.043,.044],[.041,.046],[.042,.047],[.041,.047],[.045,.047]],ge=[[.045,.047],[.073,.063],[.105,.081],[.081,.069],[.048,.05]],je=[[.075,.062],[.058,.052],[.046,.048],[.044,.047]],be=[{name:"Ureter",points:Y,radii:ye,internal:!1},{name:"Pelvis renalis",points:$,radii:ge,internal:!0},...fe.map((t,s)=>({name:"Calix renalis "+s,points:t,radii:je,internal:!0})),...X.map(({point:t},s)=>({name:"Calix renalis minor "+s,internal:!0,points:[_[Math.floor(s/2)],t(-.044),t(.01),t(.063)],radii:[[.04,.042],[.035,.04],[.051,.054],[.085,.092]]}))].map(t=>({...t,outer:q(t.points,t.radii),inner:q(t.points,t.radii,.009)})),ke=[{name:"Aorta abdominalis",color:"#76515e",points:[[-.55,-1.43,-.4],[-.57,-.6,-.39],[-.59,.2,-.43],[-.61,1.26,-.44]],radius:.092},{name:"Vena cava inferior",color:"#3b5b70",points:[[-.82,-1.43,-.46],[-.83,-.56,-.43],[-.85,.31,-.43],[-.86,1.23,-.45]],radius:.103},{name:"Arteria renalis sinistra",color:"#9a6471",points:[[-.6,.2,-.43],[-.41,.21,-.28],[-.18,.17,-.18],[.1,.1,-.12],[.26,.12,-.13]],radius:.047},{name:"Vena renalis sinistra",color:"#67899f",points:[[-.84,.13,-.4],[-.71,.095,-.24],[-.54,.077,-.16],[-.28,.082,-.12],[.1,.066,-.005]],radius:.051}].map(t=>({...t,geometry:q(t.points,[[t.radius,t.radius],[t.radius,t.radius]])}));function we({slice:t,diseased:s,stage:i}){const r=h.useMemo(()=>({value:t}),[]);r.value=t;const o=h.useMemo(()=>({value:new M(1,1,1)}),[]);o.value.set(...W(s,i));const m=h.useMemo(()=>({side:C,roughness:.55}),[]),d=h.useMemo(()=>l=>{l.uniforms.renalSlice=r,l.uniforms.renalScale=o,l.vertexShader=`uniform vec3 renalScale; varying vec3 vRenalLocal;
`+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 transformed *= mix(vec3(1.),renalScale,smoothstep(-.03,.16,position.x)); vRenalLocal=transformed;`),l.fragmentShader=`uniform float renalSlice; varying vec3 vRenalLocal;
`+l.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
 if(vRenalLocal.x > -.06 && vRenalLocal.z > renalSlice) discard;`)},[r,o]);return e.jsxs("group",{name:"renal-hilum",children:[ke.map(({name:l,color:p,geometry:c})=>e.jsx("mesh",{name:l,geometry:c,children:e.jsx("meshStandardMaterial",{color:p,side:C,roughness:.62})},l)),be.map(({name:l,internal:p,outer:c,inner:u})=>e.jsxs("group",{name:l,children:[e.jsx("mesh",{geometry:c,children:e.jsx("meshStandardMaterial",{...m,...p?{onBeforeCompile:d}:{},color:"#c1a479"})}),e.jsx("mesh",{geometry:u,children:e.jsx("meshStandardMaterial",{...m,...p?{onBeforeCompile:d}:{},color:"#f4ddb0"})})]},l)),X.map(({geometry:l},p)=>e.jsx("mesh",{geometry:l,name:"Papilla renalis "+p,children:e.jsx("meshStandardMaterial",{...m,onBeforeCompile:d,color:"#ad8c9a"})},p)),e.jsx("object3D",{name:"pelvis",position:[.19*o.value.x,-.005*o.value.y,.028*o.value.z]})]})}const Me={capsule:"Capsula fibrosa renis (böbreğin fibröz kapsülü)",cortex:"Cortex renalis (korteks)",medulla:"Medulla renalis (medulla)",pelvis:"Pelvis renalis (böbrek havuzcuğu)",cyst:"Kist duvarı",parenchyma:"Parenchyma renis (böbrek parankimi)"};function R(t){const s=(o,m)=>F.smoothstep(t,o,m),i=s(.4,.74),r=1.5-1.46*s(.15,.4)-.46*s(.75,.86)+.38*s(.88,.98);return{stage:i,slice:r}}function ze(t){const s=F.smoothstep(t,.15,.36),i=[.53,-.03,0];return{height:F.lerp(5.18,4.72,s),target:i}}const Ce=new G().setFromPoints([[-.28,-1.9],[2.18,-1.9],[2.18,1.9],[-.28,1.9]].map(([t,s])=>new M(t,s,0)));function Se({diseased:t,phase:s,depth:i}){const r=R(s),o=i??r.slice,m=F.smoothstep(s,.1,.16)*(1-F.smoothstep(s,.29,.39));return e.jsxs("group",{name:"polycystic-kidney",children:[e.jsx(xe,{diseased:t,stage:r.stage,slice:o}),e.jsx(we,{diseased:t,stage:r.stage,slice:o}),m>0&&e.jsxs("group",{position:[0,0,o+.006],name:"planum-coronale",children:[e.jsx("lineLoop",{geometry:Ce,children:e.jsx("lineBasicMaterial",{color:"#a4dccb",transparent:!0,opacity:.65*m,depthWrite:!1})}),e.jsxs("mesh",{position:[.95,0,0],children:[e.jsx("planeGeometry",{args:[2.46,3.8]}),e.jsx("meshBasicMaterial",{color:"#8cc4bc",side:C,transparent:!0,opacity:.045*m,depthWrite:!1})]})]})]})}const T={yaw:.09,pitch:.026,zoom:1},P=(t,s,i)=>Math.min(i,Math.max(s,t));function Le({phase:t,depth:s,diseased:i,pose:r,pin:o}){const{camera:m,size:d,scene:l,invalidate:p}=J();return h.useLayoutEffect(()=>{const c=m,{height:u,target:v}=ze(t),j=d.width/d.height,g=u*Math.max(1,.84/j)/r.zoom;if(c.left=-g*j/2,c.right=-c.left,c.top=g/2,c.bottom=-c.top,c.position.set(Math.sin(r.yaw)*Math.cos(r.pitch),Math.sin(r.pitch),Math.cos(r.yaw)*Math.cos(r.pitch)).multiplyScalar(15).add(new M(...v)),c.lookAt(...v),c.updateProjectionMatrix(),c.updateMatrixWorld(),o.current){const y=(s??R(t).slice)>.85?"capsule":t<.33?"cortex":t<.45?"medulla":t<.72&&i?"cyst":t<.89?"parenchyma":"pelvis",x=new M;l.getObjectByName(y)?.getWorldPosition(x),x.project(c);const n=(x.x+1)*d.width/2,a=(1-x.y)*d.height/2;o.current.style.left=n+"px",o.current.style.top=a+"px",o.current.style.visibility=Math.abs(x.x)<.96&&Math.abs(x.y)<.92?"visible":"hidden",o.current.classList.toggle("opens-left",n>d.width/2),o.current.lastElementChild.textContent=Me[y]}p()},[m,t,s,i,r,o,l,d,p]),null}function Ne({diseased:t,phase:s,depth:i,bare:r,onReady:o}){const[m,d]=h.useState(T),[l,p]=h.useState(new URLSearchParams(location.search).has("mono")),[c,u]=h.useState(!1),[v,j]=h.useState(!1),g=h.useRef(null),b=h.useRef(null),y=h.useRef(null);function x(a){d(f=>({...f,zoom:P(f.zoom*a,.65,2.6)}))}h.useLayoutEffect(()=>{const a=b.current;function f(w){w.preventDefault(),x(Math.exp(-P(w.deltaY,-240,240)*.0015))}return a?.addEventListener("wheel",f,{passive:!1}),()=>a?.removeEventListener("wheel",f)},[]);function n(a){const f=y.current;if(!f||f.id!==a.pointerId)return;const w=a.clientX-f.x,k=a.clientY-f.y;y.current={x:a.clientX,y:a.clientY,id:a.pointerId},d(z=>({...z,yaw:z.yaw-w*.008,pitch:P(z.pitch+k*.006,-1.1,1.1)}))}return e.jsxs("section",{className:"viewer","aria-label":"Model görüntüleyicisi",children:[!r&&e.jsxs("div",{className:"viewer-head",children:[e.jsx("span",{children:"Sol böbrek"}),e.jsxs("div",{className:"view-options",children:[e.jsx("button",{"aria-pressed":l,onClick:()=>p(a=>!a),children:"Gri tonlar"}),e.jsxs("button",{className:"label-toggle","aria-pressed":c,onClick:()=>u(a=>!a),children:[e.jsx(te,{size:16})," Etiketler"]})]})]}),e.jsxs("div",{className:l?"stage mono":"stage",ref:b,tabIndex:r?-1:0,"aria-label":"3B model. Ok tuşlarıyla döndürün, artı ve eksi ile yakınlaştırın.",onKeyDown:a=>{a.key.startsWith("Arrow")&&(a.preventDefault(),d(f=>({...f,yaw:f.yaw+(a.key==="ArrowLeft"?-.12:a.key==="ArrowRight"?.12:0),pitch:P(f.pitch+(a.key==="ArrowUp"?.1:a.key==="ArrowDown"?-.1:0),-1.1,1.1)}))),(a.key==="+"||a.key==="=")&&x(1.15),a.key==="-"&&x(1/1.15)},onPointerDown:a=>{a.button===0&&(a.currentTarget.setPointerCapture(a.pointerId),y.current={x:a.clientX,y:a.clientY,id:a.pointerId})},onPointerMove:n,onLostPointerCapture:()=>{y.current=null},children:[v?e.jsx("p",{children:"3B görüntü kesildi. Sayfayı yenileyebilir veya sessiz kaydı açabilirsiniz."}):e.jsxs(H,{orthographic:!0,frameloop:"demand",dpr:[1,1.5],gl:{antialias:!0,alpha:!0,preserveDrawingBuffer:!0},fallback:e.jsx("p",{children:"3B görüntü için WebGL gerekir. Sessiz kaydı açabilirsiniz."}),onCreated:({gl:a})=>{a.domElement.addEventListener("webglcontextlost",()=>j(!0),{once:!0}),a.localClippingEnabled=!0,o()},children:[e.jsx("hemisphereLight",{args:["#f2f9fc","#485069",1.55]}),e.jsx("directionalLight",{position:[-3,5,6],intensity:2.1,color:"#fff2dc"}),e.jsx("directionalLight",{position:[4,0,2],intensity:.95,color:"#95cfec"}),e.jsx("directionalLight",{position:[2,4,-3],intensity:1.7,color:"#9be4d5"}),e.jsx(Se,{diseased:t,phase:s,depth:i}),e.jsx(Le,{phase:s,depth:i,diseased:t,pose:m,pin:g})]}),e.jsxs("div",{className:"pin",ref:g,hidden:!c||r,"aria-hidden":!c||r,children:[e.jsx("i",{}),e.jsx("span",{})]})]}),!r&&e.jsxs("div",{className:"viewer-foot",children:[e.jsxs("span",{children:[e.jsx(ae,{size:16})," ",(i??R(s).slice)>.85?"Dış kontur":"Koronal kesit"]}),e.jsxs("div",{className:"tools",children:[e.jsx("button",{"aria-label":"Uzaklaştır",onClick:()=>x(1/1.18),children:e.jsx(se,{})}),e.jsx("button",{"aria-label":"Yakınlaştır",onClick:()=>x(1.18),children:e.jsx(re,{})}),e.jsx("button",{"aria-label":"Kamerayı sıfırla",onClick:()=>d(T),children:e.jsx(U,{})})]})]})]})}const V=[{start:0,frame:.04,name:"Dış kontur"},{start:.15,frame:.4,name:"Koronal kesit"},{start:.4,frame:.59,name:"Yıllar içinde büyüme"},{start:.75,frame:.86,name:"Derin kesit"}],Fe=14,N=new URLSearchParams(location.search),B=N.has("bare");function Pe(){const t=Math.min(1,Math.max(0,Number(N.get("frame")??0)||0)),[s,i]=h.useState(t),[r,o]=h.useState(()=>N.get("inline")==="1"&&!B&&!matchMedia("(prefers-reduced-motion: reduce)").matches),[m,d]=h.useState(!1),[l,p]=h.useState(N.get("sample")!=="healthy"),[c,u]=h.useState(null),v=h.useRef(t),j=V.reduce((n,a,f)=>s>=a.start?f:n,0);function g(n){u(null),o(!1),v.current=n,i(n)}function b(){s===1&&(v.current=0,i(0)),u(null),o(n=>!n)}h.useEffect(()=>{const n=matchMedia("(prefers-reduced-motion: reduce)"),a=()=>{n.matches&&o(!1)};return n.addEventListener("change",a),()=>n.removeEventListener("change",a)},[]),h.useEffect(()=>{if(!r||!m)return;let n=0,a=performance.now();const f=()=>{a=performance.now()};function w(k){if(!document.hidden&&k-a>=32){const z=(k-a)/(1e3*Fe);a=k,v.current=Math.min(1,v.current+z),i(v.current)}v.current<1?n=requestAnimationFrame(w):o(!1)}return n=requestAnimationFrame(w),document.addEventListener("visibilitychange",f),()=>{cancelAnimationFrame(n),document.removeEventListener("visibilitychange",f)}},[r,m]);const y=e.jsx(Ne,{phase:s,diseased:l,depth:c,bare:B,onReady:()=>d(!0)}),x=e.jsx("input",{id:"case-phase",type:"range","aria-label":"Vaka evresi",min:0,max:1e3,step:1,value:Math.round(s*1e3),"aria-valuetext":V[j].name,onChange:n=>g(Number(n.currentTarget.value)/1e3)});return B?e.jsxs("main",{className:"bare",children:[y,e.jsxs("div",{hidden:!0,children:[x,e.jsx("button",{"aria-pressed":l,onClick:()=>p(n=>!n),children:"Örnek"})]})]}):e.jsxs("main",{className:N.has("inline")?"shell inline":"shell",children:[e.jsxs("header",{children:[e.jsxs("span",{className:"brand",children:[e.jsx(ie,{})," Vitruvian"]}),e.jsx("span",{children:"Model atölyesi"})]}),e.jsxs("div",{className:"title-row",children:[e.jsxs("div",{children:[e.jsx("h1",{children:"Polikistik böbrek hastalığı"}),e.jsx("p",{children:"Otozomal dominant örnek"})]}),e.jsxs("div",{className:"samples",role:"group","aria-label":"Karşılaştırma örneği",children:[e.jsx("button",{"aria-pressed":!l,onClick:()=>p(!1),children:"Sağlıklı"}),e.jsx("button",{"aria-pressed":l,onClick:()=>p(!0),children:"Hastalıklı"})]})]}),e.jsxs("div",{className:"workbench",children:[y,e.jsxs("aside",{children:[e.jsx("h2",{children:"Vaka evreleri"}),e.jsx("ol",{children:V.map((n,a)=>e.jsx("li",{children:e.jsxs("button",{"aria-current":j===a?"step":void 0,onClick:()=>{g(n.frame)},children:[e.jsx("span",{className:"step-mark","aria-hidden":"true",children:a+1}),n.name,e.jsx(oe,{size:16})]})},n.name))}),e.jsxs("div",{className:"depth-control",children:[e.jsx("label",{htmlFor:"case-depth",children:"Koronal kesit derinliği"}),e.jsx("input",{id:"case-depth",type:"range",min:"-60",max:"150",step:"1",value:Math.round(100*(c??R(s).slice)),onChange:n=>{o(!1),u(Number(n.currentTarget.value)/100)}}),e.jsx("button",{"aria-pressed":c===null,onClick:()=>u(null),children:"Çekim sırası"})]}),e.jsxs("div",{className:"transport",children:[e.jsx("label",{htmlFor:"case-phase",children:"Evreyi elle ilerlet"}),e.jsx("div",{children:x}),e.jsxs("div",{className:"playback",children:[e.jsxs("button",{className:"play",onClick:b,children:[r?e.jsx(ne,{}):e.jsx(le,{}),r?"Duraklat":s===1?"Tekrar oynat":"Oynat"]}),e.jsx("button",{className:"rewind","aria-label":"Başa sar",onClick:()=>{g(0)},children:e.jsx(U,{})})]})]})]})]}),e.jsx("footer",{children:e.jsx("span",{children:"Sürükleyerek döndürün. Tekerlekle yakınlaştırın."})})]})}Z.createRoot(document.getElementById("root")).render(e.jsx(Pe,{}));
