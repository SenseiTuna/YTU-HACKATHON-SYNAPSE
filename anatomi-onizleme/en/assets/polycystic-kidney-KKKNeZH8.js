import{r as p,j as e,c as X}from"./index-PxJr3GP9.js";/* empty css             */import{C as H,u as J}from"./react-three-fiber.esm-nPOgnjPG.js";import{o as G,D as z,V as k,d as Q,B as U,F as ee,M as P}from"./three.module-4coKEJ5b.js";import{T as te}from"./tags-CgYYAIoZ.js";import{L as se}from"./layers-B5woB-rr.js";import{Z as ae,a as ne,C as re}from"./zoom-out-IN-t0O0e.js";import{R as W}from"./rotate-ccw-aMZZBvpc.js";import{A as ie}from"./activity-CpRPy87j.js";import{C as oe}from"./chevron-right-DekDfpqc.js";import{P as ce}from"./play-DY01ENsN.js";import"./createLucideIcon-CyCnYLAf.js";const L=[[1.01,.31,.08,.14],[.64,.98,.07,.2],[.99,.83,-.1,.205],[.32,.79,.09,.14],[1.33,.63,.14,.155],[1.3,-.12,.02,.2],[1,-.56,.08,.255],[.53,-1,.1,.235],[.91,-1.13,-.15,.18],[.33,-.67,.26,.15],[.64,.42,.46,.2],[.92,-.12,.5,.2],[.94,.69,.45,.19],[.66,-.57,.42,.2],[.44,-.92,-.31,.17],[1.04,.13,-.47,.2],[.76,-.45,-.44,.2],[.62,.59,-.4,.2],[1.33,-.4,-.24,.125],[.51,1.27,.13,.09],[.9,-.92,.34,.15],[.6,.13,.35,.108]],A=`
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
`,R=t=>A+`
void main(){
  ${t}
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,le=R(`
  vec3 d=normalize(position); float y=1.43*d.y; vec3 b=profile(y);
  vec2 az=d.xz/max(.00001,length(d.xz));
  p=vec3(b.x+b.y*az.x,y,b.z*az.y);
`),de=R("p=vec3(.005,0.,-.045)+position*vec3(.64,.86,.30);"),me=`uniform vec4 cavity;
`+R("p=cavity.xyz+position*cavity.w;"),ue=R("p=vec3(position.x+.66,position.y,cut);"),I=`
float light(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  return .67+.33*abs(dot(n,normalize(vec3(-.34,.56,.77))));
}
float grain(vec3 q){
  return sin(q.x*147.+sin(q.y*70.)*2.1)*sin(q.y*111.+q.z*52.);
}
`,T=t=>A+I+`
void main(){
 if(p.z>cut || ${t?"kidneyField(p)>.002":"sinusField(p)<0."})discard;
 float g=grain(p);
 vec3 base=${t?"vec3(.46,.39,.45)":"vec3(.49,.39,.50)"};
 float streak=sin(19.*p.y+7.*p.x+2.*sin(5.*p.x+2.*p.y));
 gl_FragColor=vec4((base+(.014*g+.014*streak))*light(),1.);
}`,he=A+I+`
uniform vec4 cavity;
void main(){
 if(p.z>cut-.007 || sinusField(p)<0. || kidneyField(p)<-.004)discard;
 vec3 n=normalize(p-cavity.xyz);
 float gloss=pow(max(0.,dot(n,normalize(vec3(-.46,.59,.7)))),17.);
 vec3 c=mix(vec3(.26,.39,.48),vec3(.53,.72,.73),max(n.z,0.)*.43+.17);
 gl_FragColor=vec4(c*light()+.18*gloss,1.);
}`,pe=A+I+`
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
}`;function Y(t,a){const i=Math.min(1,Math.max(0,a));return t?[1.29+.075*i,1.17+.065*i,1.2+.06*i]:[1,1,1]}function xe({diseased:t,stage:a,slice:i}){const n=Math.min(1,Math.max(0,a)),[o,m,d]=Y(t,n),c=p.useMemo(()=>L.map(([l,u,v,j],g)=>{if(g===0)return new G(l,u,v,j+.18*n);const b=l-L[0][0],y=u-L[0][1],x=v-L[0][2],r=Math.hypot(b,y,x),s=.115*n*Math.exp(-4*r*r)/r;return new G(l+b*s,u+y*s,v+x*s,j)}),[n]),h=p.useMemo(()=>({sacs:{value:c},disease:{value:Number(t)},progress:{value:n},cut:{value:i/d}}),[c,t,n,i,d]);return e.jsxs("group",{scale:[o,m,d],name:"renal-parenchyma-volume",children:[e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[1,80,72]}),e.jsx("shaderMaterial",{uniforms:h,vertexShader:le,fragmentShader:T(!1),side:z})]}),e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[1,48,40]}),e.jsx("shaderMaterial",{uniforms:h,vertexShader:de,fragmentShader:T(!0),side:z})]}),t&&c.map((l,u)=>e.jsxs("mesh",{name:`cyst-${u+1}`,frustumCulled:!1,children:[e.jsx("sphereGeometry",{args:[1,32,24]}),e.jsx("shaderMaterial",{uniforms:{...h,cavity:{value:l}},vertexShader:me,fragmentShader:he,side:z})]},u)),e.jsxs("mesh",{frustumCulled:!1,children:[e.jsx("planeGeometry",{args:[3.5,3.5]}),e.jsx("shaderMaterial",{uniforms:h,vertexShader:ue,fragmentShader:pe,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:z})]}),e.jsx("object3D",{name:"capsule",position:[1.38,.57,.24]}),e.jsx("object3D",{name:"cortex",position:[1.23,.66,i/d]}),e.jsx("object3D",{name:"medulla",position:[.95,-.25,i/d]}),e.jsx("object3D",{name:"cyst",position:[c[0].x-c[0].w*.8,c[0].y+c[0].w*.57,i/d]}),e.jsx("object3D",{name:"parenchyma",position:[.79,-.4,i/d]})]})}function q(t,a,i=0){const n=new Q(t.map(u=>new k(...u))),o=(t.length-1)*10,m=28,d=[],c=[],h=new k(0,0,1);for(let u=0;u<=o;u++){const v=u/o,j=n.getPoint(v),g=n.getTangent(v),b=h.clone().cross(g).normalize(),y=g.clone().cross(b).normalize(),x=v*(a.length-1),r=Math.min(a.length-2,Math.floor(x)),s=x-r,f=a[r][0]*(1-s)+a[r+1][0]*s-i,M=a[r][1]*(1-s)+a[r+1][1]*s-i;for(let w=0;w<=m;w++){const C=Math.PI*2*w/m,E=j.clone().addScaledVector(b,f*Math.cos(C)).addScaledVector(y,M*Math.sin(C));if(d.push(E.x,E.y,E.z),w<m&&u<o){const S=u*(m+1)+w;c.push(S,S+1,S+m+2,S,S+m+2,S+m+1)}}}const l=new U;return l.setAttribute("position",new ee(d,3)),l.setIndex(c),l.computeVertexNormals(),l}const Z=[[-.22,-1.91,-.19],[-.2,-1.48,-.18],[-.19,-1.07,-.145],[-.22,-.68,-.105],[-.2,-.43,-.065],[-.145,-.23,-.037],[-.075,-.12,-.025]],$=[Z[6],[.05,-.055,-.04],[.19,-.005,-.052],[.34,.025,-.064],[.46,.013,-.073]],_=[[.43,.4,-.065],$[4],[.43,-.37,-.064]],fe=[[[.2,.015,-.055],[.31,.16,-.075],[.38,.29,-.069],_[0]],[[.2,-.045,-.06],[.32,-.19,-.073],[.38,-.29,-.07],_[2]]],ve=[[[.49,.53,-.055],[.7,1.18,-.055]],[[.58,.48,-.06],[1.16,.85,-.06]],[[.64,.08,-.08],[1.3,.32,-.08]],[[.64,-.04,-.08],[1.32,-.22,-.08]],[[.55,-.49,-.05],[1.11,-.86,-.05]],[[.49,-.55,-.07],[.66,-1.2,-.07]]],K=ve.map(([t,a])=>{const i=new k(...a).sub(new k(...t)).normalize(),n=o=>new k(...t).addScaledVector(i,o).toArray();return{point:n,geometry:q([n(-.005),n(.025),n(.08),n(.19)],[[.012,.018],[.042,.048],[.07,.074],[.098,.1]])}}),ye=[[.04,.043],[.041,.044],[.043,.044],[.041,.046],[.042,.047],[.041,.047],[.045,.047]],ge=[[.045,.047],[.073,.063],[.105,.081],[.081,.069],[.048,.05]],je=[[.075,.062],[.058,.052],[.046,.048],[.044,.047]],be=[{name:"Ureter",points:Z,radii:ye,internal:!1},{name:"Pelvis renalis",points:$,radii:ge,internal:!0},...fe.map((t,a)=>({name:"Calix renalis "+a,points:t,radii:je,internal:!0})),...K.map(({point:t},a)=>({name:"Calix renalis minor "+a,internal:!0,points:[_[Math.floor(a/2)],t(-.044),t(.01),t(.063)],radii:[[.04,.042],[.035,.04],[.051,.054],[.085,.092]]}))].map(t=>({...t,outer:q(t.points,t.radii),inner:q(t.points,t.radii,.009)})),we=[{name:"Aorta abdominalis",color:"#76515e",points:[[-.55,-1.43,-.4],[-.57,-.6,-.39],[-.59,.2,-.43],[-.61,1.26,-.44]],radius:.092},{name:"Vena cava inferior",color:"#3b5b70",points:[[-.82,-1.43,-.46],[-.83,-.56,-.43],[-.85,.31,-.43],[-.86,1.23,-.45]],radius:.103},{name:"Arteria renalis sinistra",color:"#9a6471",points:[[-.6,.2,-.43],[-.41,.21,-.28],[-.18,.17,-.18],[.1,.1,-.12],[.26,.12,-.13]],radius:.047},{name:"Vena renalis sinistra",color:"#67899f",points:[[-.84,.13,-.4],[-.71,.095,-.24],[-.54,.077,-.16],[-.28,.082,-.12],[.1,.066,-.005]],radius:.051}].map(t=>({...t,geometry:q(t.points,[[t.radius,t.radius],[t.radius,t.radius]])}));function Me({slice:t,diseased:a,stage:i}){const n=p.useMemo(()=>({value:t}),[]);n.value=t;const o=p.useMemo(()=>({value:new k(1,1,1)}),[]);o.value.set(...Y(a,i));const m=p.useMemo(()=>({side:z,roughness:.55}),[]),d=p.useMemo(()=>c=>{c.uniforms.renalSlice=n,c.uniforms.renalScale=o,c.vertexShader=`uniform vec3 renalScale; varying vec3 vRenalLocal;
`+c.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 transformed *= mix(vec3(1.),renalScale,smoothstep(-.03,.16,position.x)); vRenalLocal=transformed;`),c.fragmentShader=`uniform float renalSlice; varying vec3 vRenalLocal;
`+c.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
 if(vRenalLocal.x > -.06 && vRenalLocal.z > renalSlice) discard;`)},[n,o]);return e.jsxs("group",{name:"renal-hilum",children:[we.map(({name:c,color:h,geometry:l})=>e.jsx("mesh",{name:c,geometry:l,children:e.jsx("meshStandardMaterial",{color:h,side:z,roughness:.62})},c)),be.map(({name:c,internal:h,outer:l,inner:u})=>e.jsxs("group",{name:c,children:[e.jsx("mesh",{geometry:l,children:e.jsx("meshStandardMaterial",{...m,...h?{onBeforeCompile:d}:{},color:"#c1a479"})}),e.jsx("mesh",{geometry:u,children:e.jsx("meshStandardMaterial",{...m,...h?{onBeforeCompile:d}:{},color:"#f4ddb0"})})]},c)),K.map(({geometry:c},h)=>e.jsx("mesh",{geometry:c,name:"Papilla renalis "+h,children:e.jsx("meshStandardMaterial",{...m,onBeforeCompile:d,color:"#ad8c9a"})},h)),e.jsx("object3D",{name:"pelvis",position:[.19*o.value.x,-.005*o.value.y,.028*o.value.z]})]})}const ke={capsule:"Capsula fibrosa renis (fibrous capsule of the kidney)",cortex:"Cortex renalis (korteks)",medulla:"Medulla renalis (medulla)",pelvis:"Pelvis renalis (renal pelvis)",cyst:"cyst wall",parenchyma:"Parenchyma renis (kidney parenchyma)"};function D(t){const a=(o,m)=>P.smoothstep(t,o,m),i=a(.4,.74),n=1.5-1.46*a(.15,.4)-.46*a(.75,.86)+.38*a(.88,.98);return{stage:i,slice:n}}function Ce(t){const a=P.smoothstep(t,.15,.36),i=[.53,-.03,0];return{height:P.lerp(5.18,4.72,a),target:i}}const ze=new U().setFromPoints([[-.28,-1.9],[2.18,-1.9],[2.18,1.9],[-.28,1.9]].map(([t,a])=>new k(t,a,0)));function Se({diseased:t,phase:a,depth:i}){const n=D(a),o=i??n.slice,m=P.smoothstep(a,.1,.16)*(1-P.smoothstep(a,.29,.39));return e.jsxs("group",{name:"polycystic-kidney",children:[e.jsx(xe,{diseased:t,stage:n.stage,slice:o}),e.jsx(Me,{diseased:t,stage:n.stage,slice:o}),m>0&&e.jsxs("group",{position:[0,0,o+.006],name:"planum-coronale",children:[e.jsx("lineLoop",{geometry:ze,children:e.jsx("lineBasicMaterial",{color:"#a4dccb",transparent:!0,opacity:.65*m,depthWrite:!1})}),e.jsxs("mesh",{position:[.95,0,0],children:[e.jsx("planeGeometry",{args:[2.46,3.8]}),e.jsx("meshBasicMaterial",{color:"#8cc4bc",side:z,transparent:!0,opacity:.045*m,depthWrite:!1})]})]})]})}const O={yaw:.09,pitch:.026,zoom:1},F=(t,a,i)=>Math.min(i,Math.max(a,t));function Le({phase:t,depth:a,diseased:i,pose:n,pin:o}){const{camera:m,size:d,scene:c,invalidate:h}=J();return p.useLayoutEffect(()=>{const l=m,{height:u,target:v}=Ce(t),j=d.width/d.height,g=u*Math.max(1,.84/j)/n.zoom;if(l.left=-g*j/2,l.right=-l.left,l.top=g/2,l.bottom=-l.top,l.position.set(Math.sin(n.yaw)*Math.cos(n.pitch),Math.sin(n.pitch),Math.cos(n.yaw)*Math.cos(n.pitch)).multiplyScalar(15).add(new k(...v)),l.lookAt(...v),l.updateProjectionMatrix(),l.updateMatrixWorld(),o.current){const y=(a??D(t).slice)>.85?"capsule":t<.33?"cortex":t<.45?"medulla":t<.72&&i?"cyst":t<.89?"parenchyma":"pelvis",x=new k;c.getObjectByName(y)?.getWorldPosition(x),x.project(l);const r=(x.x+1)*d.width/2,s=(1-x.y)*d.height/2;o.current.style.left=r+"px",o.current.style.top=s+"px",o.current.style.visibility=Math.abs(x.x)<.96&&Math.abs(x.y)<.92?"visible":"hidden",o.current.classList.toggle("opens-left",r>d.width/2),o.current.lastElementChild.textContent=ke[y]}h()},[m,t,a,i,n,o,c,d,h]),null}function Ne({diseased:t,phase:a,depth:i,bare:n,onReady:o}){const[m,d]=p.useState(O),[c,h]=p.useState(new URLSearchParams(location.search).has("mono")),[l,u]=p.useState(!1),[v,j]=p.useState(!1),g=p.useRef(null),b=p.useRef(null),y=p.useRef(null);function x(s){d(f=>({...f,zoom:F(f.zoom*s,.65,2.6)}))}p.useLayoutEffect(()=>{const s=b.current;function f(M){M.preventDefault(),x(Math.exp(-F(M.deltaY,-240,240)*.0015))}return s?.addEventListener("wheel",f,{passive:!1}),()=>s?.removeEventListener("wheel",f)},[]);function r(s){const f=y.current;if(!f||f.id!==s.pointerId)return;const M=s.clientX-f.x,w=s.clientY-f.y;y.current={x:s.clientX,y:s.clientY,id:s.pointerId},d(C=>({...C,yaw:C.yaw-M*.008,pitch:F(C.pitch+w*.006,-1.1,1.1)}))}return e.jsxs("section",{className:"viewer","aria-label":"Model viewer",children:[!n&&e.jsxs("div",{className:"viewer-head",children:[e.jsx("span",{children:"left kidney"}),e.jsxs("div",{className:"view-options",children:[e.jsx("button",{"aria-pressed":c,onClick:()=>h(s=>!s),children:"gray tones"}),e.jsxs("button",{className:"label-toggle","aria-pressed":l,onClick:()=>u(s=>!s),children:[e.jsx(te,{size:16})," Labels"]})]})]}),e.jsxs("div",{className:c?"stage mono":"stage",ref:b,tabIndex:n?-1:0,"aria-label":"3D model. Rotate with arrow keys, zoom with plus and minus.",onKeyDown:s=>{s.key.startsWith("Arrow")&&(s.preventDefault(),d(f=>({...f,yaw:f.yaw+(s.key==="ArrowLeft"?-.12:s.key==="ArrowRight"?.12:0),pitch:F(f.pitch+(s.key==="ArrowUp"?.1:s.key==="ArrowDown"?-.1:0),-1.1,1.1)}))),(s.key==="+"||s.key==="=")&&x(1.15),s.key==="-"&&x(1/1.15)},onPointerDown:s=>{s.button===0&&(s.currentTarget.setPointerCapture(s.pointerId),y.current={x:s.clientX,y:s.clientY,id:s.pointerId})},onPointerMove:r,onLostPointerCapture:()=>{y.current=null},children:[v?e.jsx("p",{children:"The 3D image is cut. You can refresh the page or turn on silent recording."}):e.jsxs(H,{orthographic:!0,frameloop:"demand",dpr:[1,1.5],gl:{antialias:!0,alpha:!0,preserveDrawingBuffer:!0},fallback:e.jsx("p",{children:"3D rendering requires WebGL. You can turn on silent recording."}),onCreated:({gl:s})=>{s.domElement.addEventListener("webglcontextlost",()=>j(!0),{once:!0}),s.localClippingEnabled=!0,o()},children:[e.jsx("hemisphereLight",{args:["#f2f9fc","#485069",1.55]}),e.jsx("directionalLight",{position:[-3,5,6],intensity:2.1,color:"#fff2dc"}),e.jsx("directionalLight",{position:[4,0,2],intensity:.95,color:"#95cfec"}),e.jsx("directionalLight",{position:[2,4,-3],intensity:1.7,color:"#9be4d5"}),e.jsx(Se,{diseased:t,phase:a,depth:i}),e.jsx(Le,{phase:a,depth:i,diseased:t,pose:m,pin:g})]}),e.jsxs("div",{className:"pin",ref:g,hidden:!l||n,"aria-hidden":!l||n,children:[e.jsx("i",{}),e.jsx("span",{})]})]}),!n&&e.jsxs("div",{className:"viewer-foot",children:[e.jsxs("span",{children:[e.jsx(se,{size:16})," ",(i??D(a).slice)>.85?"outer contour":"coronal section"]}),e.jsxs("div",{className:"tools",children:[e.jsx("button",{"aria-label":"Zoom out",onClick:()=>x(1/1.18),children:e.jsx(ae,{})}),e.jsx("button",{"aria-label":"Zoom in",onClick:()=>x(1.18),children:e.jsx(ne,{})}),e.jsx("button",{"aria-label":"reset camera",onClick:()=>d(O),children:e.jsx(W,{})})]})]})]})}const V=[{start:0,frame:.04,name:"outer contour"},{start:.15,frame:.4,name:"coronal section"},{start:.4,frame:.59,name:"Growth over the years"},{start:.75,frame:.86,name:"deep section"}],Pe=14,N=new URLSearchParams(location.search),B=N.has("bare");function Fe(){const t=Math.min(1,Math.max(0,Number(N.get("frame")??0)||0)),[a,i]=p.useState(t),[n,o]=p.useState(()=>N.get("inline")==="1"&&!B&&!matchMedia("(prefers-reduced-motion: reduce)").matches),[m,d]=p.useState(!1),[c,h]=p.useState(N.get("sample")!=="healthy"),[l,u]=p.useState(null),v=p.useRef(t),j=V.reduce((r,s,f)=>a>=s.start?f:r,0);function g(r){u(null),o(!1),v.current=r,i(r)}function b(){a===1&&(v.current=0,i(0)),u(null),o(r=>!r)}p.useEffect(()=>{const r=matchMedia("(prefers-reduced-motion: reduce)"),s=()=>{r.matches&&o(!1)};return r.addEventListener("change",s),()=>r.removeEventListener("change",s)},[]),p.useEffect(()=>{if(!n||!m)return;let r=0,s=performance.now();const f=()=>{s=performance.now()};function M(w){if(!document.hidden&&w-s>=32){const C=(w-s)/(1e3*Pe);s=w,v.current=Math.min(1,v.current+C),i(v.current)}v.current<1?r=requestAnimationFrame(M):o(!1)}return r=requestAnimationFrame(M),document.addEventListener("visibilitychange",f),()=>{cancelAnimationFrame(r),document.removeEventListener("visibilitychange",f)}},[n,m]);const y=e.jsx(Ne,{phase:a,diseased:c,depth:l,bare:B,onReady:()=>d(!0)}),x=e.jsx("input",{id:"case-phase",type:"range","aria-label":"Case phase",min:0,max:1e3,step:1,value:Math.round(a*1e3),"aria-valuetext":V[j].name,onChange:r=>g(Number(r.currentTarget.value)/1e3)});return B?e.jsxs("main",{className:"bare",children:[y,e.jsxs("div",{hidden:!0,children:[x,e.jsx("button",{"aria-pressed":c,onClick:()=>h(r=>!r),children:"Example"})]})]}):e.jsxs("main",{className:N.has("inline")?"shell inline":"shell",children:[e.jsxs("header",{children:[e.jsxs("span",{className:"brand",children:[e.jsx(ie,{})," Vitruvian"]}),e.jsx("span",{children:"model workshop"})]}),e.jsxs("div",{className:"title-row",children:[e.jsxs("div",{children:[e.jsx("h1",{children:"Polycystic kidney disease"}),e.jsx("p",{children:"Autosomal dominant example"})]}),e.jsxs("div",{className:"samples",role:"group","aria-label":"Comparison model",children:[e.jsx("button",{"aria-pressed":!c,onClick:()=>h(!1),children:"Healthy"}),e.jsx("button",{"aria-pressed":c,onClick:()=>h(!0),children:"Diseased"})]})]}),e.jsxs("div",{className:"workbench",children:[y,e.jsxs("aside",{children:[e.jsx("h2",{children:"Case stages"}),e.jsx("ol",{children:V.map((r,s)=>e.jsx("li",{children:e.jsxs("button",{"aria-current":j===s?"step":void 0,onClick:()=>{g(r.frame)},children:[e.jsx("span",{className:"step-mark","aria-hidden":"true",children:s+1}),r.name,e.jsx(oe,{size:16})]})},r.name))}),e.jsxs("div",{className:"depth-control",children:[e.jsx("label",{htmlFor:"case-depth",children:"Coronal section depth"}),e.jsx("input",{id:"case-depth",type:"range",min:"-60",max:"150",step:"1",value:Math.round(100*(l??D(a).slice)),onChange:r=>{o(!1),u(Number(r.currentTarget.value)/100)}}),e.jsx("button",{"aria-pressed":l===null,onClick:()=>u(null),children:"Animation sequence"})]}),e.jsxs("div",{className:"transport",children:[e.jsx("label",{htmlFor:"case-phase",children:"Advance the stage manually"}),e.jsx("div",{children:x}),e.jsxs("div",{className:"playback",children:[e.jsxs("button",{className:"play",onClick:b,children:[n?e.jsx(re,{}):e.jsx(ce,{}),n?"Pause":a===1?"replay":"Play"]}),e.jsx("button",{className:"rewind","aria-label":"rewind",onClick:()=>{g(0)},children:e.jsx(W,{})})]})]})]})]}),e.jsx("footer",{children:e.jsx("span",{children:"Rotate by dragging. Zoom in with the wheel."})})]})}X.createRoot(document.getElementById("root")).render(e.jsx(Fe,{}));
