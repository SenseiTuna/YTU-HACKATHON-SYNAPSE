import"./modulepreload-polyfill-B5Qt9EMX.js";import{c as pe,s as ge}from"./scene-D_LgKMWv.js";import{m as ke}from"./BufferGeometryUtils-COs-dsKO.js";import{a as ye,R as ve,b as be,L as ae,l as q,D as ne,C as xe,h as we,B as se,F as E,T as Me,g as re,V as I,j as oe,X as ze,m as Se,Y as Ce,w as Ae,G as V,c as Re,U as Le}from"./three.module-sZlndAou.js";/* empty css             *//* empty css             */function L(t,e,u){const n=new se,h=[],s=[],r=[];for(let d=0;d<=t;d++)for(let c=0;c<=e;c++){const l=d/t,p=c/e;h.push(...u(l,p)),s.push(l,p);const m=d*(e+1)+c;d<t&&c<e&&r.push(m,m+1,m+e+1,m+1,m+e+2,m+e+1)}return n.setIndex(r),n.setAttribute("position",new E(h,3)),n.setAttribute("uv",new E(s,2)),n.computeVertexNormals(),n}function x(t,e=!1,u=90){return L(u,64,(n,h)=>{const[s,r]=t(n),d=h*Math.PI;return[s,r*Math.cos(d),r*Math.sin(d)*(e?1:-1)]})}const R=(t,e,u,n=0)=>L(118,4,(h,s)=>{const[r,d]=t(h),[c,l]=e(h);return[r+(c-r)*s,u*(d+(l-d)*s),n+.042*Math.sin(Math.PI*s)]}),M=(t,e,u=28)=>new Me(new re(t.map(n=>new I(...n))),u,e,8,!1),b=t=>ke(t);function k(t,e,u,n,h=0){const s=new we(e,u);return s.userData.structure=n,s.renderOrder=h,t.add(s),s}function Te(){let t=236;const e=256,u=new Uint8Array(e*e*4);for(const[h,s]of[7,23,83,256].entries()){const r=Float32Array.from({length:s*s},()=>(t=Math.imul(1664525,t)+1013904223>>>0)/4294967296),d=(c,l)=>r[c%s+l%s*s];for(let c=0;c<e;c++)for(let l=0;l<e;l++){const p=l*s/e,m=c*s/e,a=p|0,o=m|0,i=(p-a)**2*(3-2*(p-a)),f=(m-o)**2*(3-2*(m-o));u[4*(l+c*e)+h]=255*((1-f)*(d(a,o)*(1-i)+d(a+1,o)*i)+f*(d(a,o+1)*(1-i)+d(a+1,o+1)*i))}}const n=new ye(u,e,e);return n.wrapS=n.wrapT=ve,n.magFilter=be,n.minFilter=ae,n.generateMipmaps=!0,n.needsUpdate=!0,n}const Pe=`
  varying vec3 p,N;
  varying vec2 st;
  void main(){
    p=position;
    N=normalMatrix*normal;
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`,De=`
  varying vec3 p,N;
  varying vec2 st;
  uniform vec3 col;
  uniform sampler2D grain;
  uniform float mono, opacity, cloud, glass;
  void main(){
    vec3 norm=normalize(N);
    if(norm.z<0.)norm=-norm;
    vec3 c=col;
    float alpha=opacity;
    vec4 g=texture2D(grain,.109*p.xy+.049*p.zz);
    vec4 h=texture2D(grain,.288*p.xy+.129*p.zz+.086*g.r);
    float f=dot(g-.5,vec4(.18,.14,.19,.10))+.09*(h.b-.5);
    float rim=pow(max(0.,1.-norm.z),1.36);
    vec3 l=normalize(vec3(-.43,.68,.73));
    float spec=pow(max(0.,dot(norm,normalize(l+vec3(0.,0.,1.)))),27.);
    #ifdef CUP
      float d=length(vec2(p.x-1.09,p.y))/11.;
      c=mix(vec3(.054,.062,.134),c,smoothstep(.20,1.12,d));
      c*=.59+.42*smoothstep(-11.,0.,p.x);
      c*=.9+.1*cos(6.*g.r);
    #endif
    #ifdef IRIS
      float lines=sin(st.y*163.+g.g*2.)+cos(st.y*257.+h.r*1.4);
      c*=.50+.14*lines+.32*g.g;
      c*=.53+.54*smoothstep(.02,.45,st.x);
      c+=vec3(.46,.20,.04)*smoothstep(.37,.74,h.g)*exp(-10.*abs(st.x-.32));
    #endif
    #ifdef VITREOUS
      c+=vec3(.07,.36,.48)*rim;
      alpha*=.071+glass*(.25+rim*.83+.15*spec);
      f*=.15;
    #endif
    #ifdef CLEAR
      alpha*=.23+.81*rim+.23*spec;
      c+=vec3(.31,.39,.4)*rim;
      f*=.27;
    #endif
    #ifdef LENS
      float edge=abs(2.*st.y-1.);
      float layer=length(vec2((st.y-.5)*2.,2.*st.x-1.));
      c*=.86+.036*cos(41.*layer+g.b)+.09*g.g;
      alpha*=.36+.40*edge+.21*layer;
      f*=.32;
    #endif
    #ifdef NUCLEUS
      vec2 local=st*2.-1.;
      float r=length(local);
      float packedDensity=dot(g,vec4(.21,.13,.15,.11))+dot(h,vec4(.28,.22,.32,.27));
      float edge=1.-smoothstep(.42+.20*cloud,.96,r+.068*(g.r-.5));
      float density=clamp((.60+.65*packedDensity)*cloud,0.,1.);
      c=mix(vec3(.89,.82,.64),vec3(1.,.71,.31),cloud*.86);
      c*=.77+.32*packedDensity+.035*cos(r*59.+g.g);
      alpha=edge*density;
      f*=.48;
    #endif
    c*=.76+.23*max(-.53,dot(norm,l))+f;
    c+=vec3(.21,.36,.43)*rim+.21*spec;
    gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mono),alpha);
  }`;function Ee(){const t={value:0},e={value:0},u={value:0},n={value:Te()};function h(s,r,d=1){const c=new q({uniforms:{col:{value:new xe(s).convertLinearToSRGB()},opacity:{value:d},grain:n,mono:t,cloud:e,glass:u},defines:r?{[r]:1}:{},vertexShader:Pe,fragmentShader:De,side:ne,transparent:d<1,depthWrite:d===1});return c.forceSinglePass=!0,c}return{paint:h,mono:t,cloud:e,glass:u}}const D=2.42,T=4.62,P=5.8,ie=-8.57,K=-4.47,Y=-6.99,Z=-6.61,Ie=1.28,Ge=3.13,j=t=>-12+7.8-Math.sqrt(7.8**2-t*t),ce=t=>-11.45+6.5-Math.sqrt(6.5**2-t*t);function le(t,e,u){const n=Math.min(1,(t/T)**2),h=T**2/(2*u*Math.abs(Y-e));return e+(Y-e)*(1-(1-n)**h)}const G=t=>le(t,ie,10),N=t=>le(t,K,6),Ne=[[-12,1.376,7.8,j],[-11.45,1.336,6.5,ce],[ie,1.42,10,G],[K,1.336,-6,N]];function ue(t){let e=-12,u=1,n=0,h=t;const s=[[-17.92,t,0]];for(const[r,d,c,l]of Ne){h+=n*(r-e);let p=l(h);for(let m=0;m<6;m++)p=l(h+n*(p-r));s.push([p,h+n*(p-r),0]),n=(n*u-h*(d-u)/c)/d,u=d,e=r}return{path:s,focus:n?e-h/n:null}}const B=ue(1).focus,J=B+.98-j(P),H=(J**2+P**2)/(2*J),C=H-.98,F=B-C;function de(t){return[...ue(t).path,[B,0,0]]}const X=[-2.24,-1.5,-.75,0,.75,1.5,2.24];function je(t,e){const u=de(X[(t*3+1)%X.length]),[n,h]=u.slice(3,5),s=Z+.48*Math.sin(t*7.46),r=n[1]+(h[1]-n[1])*(s-n[0])/(h[0]-n[0]),d=2*(t+.5)/e-1,c=.69*d*(.44+.56*d*d),l=.38*Math.cos(t*4.73),p=C*Math.sin(c),m=[F+C*Math.cos(c),p*Math.cos(l),p*Math.sin(l)],a=i=>{const f=(i-s)/(m[0]-s);return[i,r+f*(m[1]-r),f*m[2]]};let o=a(K);for(let i=0;i<8;i++)o=a(N(Math.hypot(o[1],o[2])));return[[s,r,0],o,m]}const z=Math.PI,fe=(t,e)=>[F+t*Math.cos(e),t*Math.sin(e)],O=z-Math.asin(P/H),Q=-.278;function Be(t,e){const u=(h,s)=>r=>fe(H-h,r*s),n=[[0,.54,O,16772315],[.54,.79,2.393,9782357],[.79,.98,2.075,16755312]];for(const[h,s,r,d]of n){const c=u(h,r),l=u(s,r),p=[R(c,l,1)];for(const[m,a]of[[0,.196],[.36,r]]){const o=i=>f=>i((m+f*(a-m))/r);p.push(R(o(c),o(l),-1))}k(t,b(p),e(d),s===.98?"retina":void 0)}k(t,x(u(0,O)),e(15590357)),k(t,x(u(.98,2.15)),e(10438726,"CUP"),"retina"),k(t,x(u(.3,O),!0),e(6995151,"VITREOUS",.5),null,14)}function Fe(t,e){const[u,n]=fe(C,Q),h=[[u-.06,n,-.54],[u+.93,n-.32,-.51],[u+2.5,n-.75,-.67],[u+4.22,n-1.48,-.89],[u+5.54,n-2.37,-1.35]];k(t,M(h,1.16),e(14266764));const s=[];for(let c=-4;c<=4;c++){const l=c*.215;s.push(M(h.map(([p,m,a],o)=>[p+.18*l,m+l+.044*Math.sin(o+c),a+Math.sqrt(1.16**2-l*l)-.082]),.11,18))}k(t,b(s),e(16768432));const r=new oe(1,32,22);r.scale(.47,1.01,.84),r.translate(u,n,-.14),k(t,r,e(16764550),"retina");const d=[[],[]];for(let c of[-1,1])for(let l=0;l<2;l++){const p=(i,f)=>{const g=C-.056;return[F+g*Math.cos(i)*Math.cos(f),g*Math.sin(i),-g*Math.cos(i)*Math.sin(f)]},m=c===1?.9:.49,a=(i,f=0)=>p(Q+c*(m*Math.sin(2.42*i)+.067*i+.018*l+.018*Math.sin(32*i)+f),.076+1.88*i+.023*l-.032*Math.cos(i*9)),o=Array.from({length:41},(i,f)=>a(f/40));d[l].push(M(o,l?.055:.069,76));for(let i=0;i<7;i++){const f=.076+.124*i,g=Array.from({length:13},(y,v)=>a(f+.16*v/12,(i%2?1:-1)*v*.021+.009*Math.sin(v)));if(d[l].push(M(g,.032,24)),!l){const y=Array.from({length:9},(v,w)=>a(f+.08+.017*w,(i%2?1:-1)*(.124+.005*w)+.014*Math.sin(w)));d[l].push(M(y,.018,15))}}}for(let c=0;c<2;c++)k(t,b(d[c]),e(c?8798294:14179660),"retina")}function Ue(t,e){const u=a=>[j(P*a),P*a],n=a=>[ce(5.32*a),5.32*a],h=b([-1,1].map(a=>R(u,n,a)));k(t,h,e(7194328,null,.65),"cornea",6),k(t,x(u),e(5752032,"CLEAR",.44),"cornea",4),k(t,x(u,!0),e(10283766,"CLEAR",.32),null,15);const s=[];for(const a of[-1,1])for(const o of[n,u])s.push(M(Array.from({length:41},(i,f)=>{const[g,y]=o(f/40);return[g,a*y,.052]}),o===u?.065:.035,48));k(t,b(s),e(10611952),"cornea");const r=a=>[-8.766+.051*Math.sin(4*z*a)-.085*Math.sin(z*a),D+a*(5.45-D)],d=a=>[r(a)[0]+.195+.13*a,r(a)[1]];k(t,x(r),e(3246461,"IRIS"),"iris"),k(t,x(d),e(3946822),"iris");const c=[],l=[],p=[],m=[];for(const a of[-1,1]){c.push(R(r,d,a));const o=new oe(.202,18,12);o.translate(-8.672,a*D,0),c.push(o);const i=[[-8.99,5.31],[-8.53,6.19],[-7.38,7.09],[-5.54,8.75],[-4.24,9.76]],f=[[-8.74,5.28],[-8.22,5.18],[-7.48,5.66],[-5.87,8.09],[-4.24,9.76]],g=w=>{const S=new re(w.map(([A,U])=>new I(A,U,0)));return A=>S.getPoint(A).toArray()},y=g(i),v=g(f);m.push(R(y,v,a)),a===1&&m.push(x(v));for(let w=0;w<11;w++){const S=w/10,A=-8.37+1.95*S,U=5.19+1.91*S*S,me=Y-.72+S*1.41;p.push(M([[A,a*U,0],[me,a*(T-.43*Math.abs(2*S-1)),0]],.021,5))}}for(let a=0;a<=64;a++){const o=a*z/64,i=[[-8.33,5.29],[-7.97,4.985+.07*Math.sin(a)],[-7.57,5.21],[-6.63,6.68],[-6.04,7.99]];l.push(M(i.map(([f,g])=>[f,g*Math.cos(o),-g*Math.sin(o)]),.115,14))}k(t,b(c),e(5550742),"iris"),k(t,b(m),e(8862802)),k(t,b(l),e(9981522)),k(t,b(p),e(16772557),"capsule")}function Ve(t,e){const u=r=>{const d=z*r,c=T*Math.sin(d);return[r<.5?G(c):N(c),c]},n=L(112,28,(r,d)=>{const c=T*Math.cos(z*r),l=Math.abs(c);return[(1-d)*G(l)+d*N(l),c,.065+.1*Math.sin(z*d)*Math.sin(z*r)]});k(t,n,e(8048352,"LENS",.76),"lens",5),k(t,x(u),e(6866399,"CLEAR",.65),"lens",3),k(t,x(u,!0),e(12581374,"CLEAR",.245),"capsule",11);const h=[];for(let r of[-1,1]){const d=Array.from({length:69},(c,l)=>{const[p,m]=u(l/68);return[p,r*m,.107]});h.push(M(d,.078,86))}k(t,b(h),e(12976127),"capsule");const s=L(58,64,(r,d)=>{const c=2*r-1,l=2*d-1,p=Math.sqrt(Math.max(0,1-c*c-l*l));return[Z+Ie*c,Ge*l,.174+.89*p]});k(t,s,e(16768934,"NUCLEUS",.95),"nucleus",9)}function Oe(t,e){Be(t,e.paint),Fe(t,e.paint),Ue(t,e.paint),Ve(t,e.paint)}const $=26;function ee(t,e){const u=[],n=[],h=[];for(const r of t){const d=u.length/3;r.forEach(([c,l,p],m)=>{for(const a of[-1,1])u.push(c,l+a*e,p),n.push((c+18)/30,a);if(m){const a=d+m*2;h.push(a-2,a-1,a,a,a-1,a+1)}})}const s=new se;return s.setAttribute("position",new E(u,3)),s.setAttribute("uv",new E(n,2)),s.setIndex(h),s}const _e=`
  varying vec2 st;
  varying float X;
  void main(){
    st=uv;
    X=position.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`,We=`
  varying vec2 st;
  varying float X;
  uniform float mono,cloud,progress,flow;
  void main(){
    float dist=abs(st.y);
    float aa=clamp(fwidth(st.y),.04,.83);
    float gain=.86*exp(-dist*dist/(.034+.46*aa*aa))+.18*exp(-3.4*dist*dist);
    float front=.26+.74*(1.-smoothstep(progress-.06,progress+.06,st.x));
    float pulse=exp(-140.*pow(abs(fract(st.x*1.87-flow)-.5),2.));
    vec3 color=vec3(.95,.99,.70);
    float transmission=1.-.83*cloud*smoothstep(-7.9,-5.72,X);
    float a=gain*front*(.62+.49*pulse)*transmission;
    #ifdef STRAY
      color=vec3(1.,.7,.31);
      a=gain*front*(.25+.42*pulse)*cloud;
    #endif
    #ifdef SPOT
      float d=abs(st.x-.5)*2.;
      float direct=exp(-160.*d*d)*(1.-.67*cloud);
      a=(direct+.67*cloud*exp(-3.2*d*d))*smoothstep(.94,1.02,progress);
      color=mix(color,vec3(1.,.56,.14),cloud);
    #endif
    gl_FragColor=vec4(mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),mono),a);
  }
`;function Ye(t,e){const u={value:0},n={value:0};function h(d){const c=new q({uniforms:{progress:u,flow:n,mono:e.mono,cloud:e.cloud},defines:d,vertexShader:_e,fragmentShader:We,side:ne,transparent:!0,depthWrite:!1,blending:ze});return c.forceSinglePass=!0,c}k(t,ee(X.map(de),.194),h({}),null,7);const s=Array.from({length:$},(d,c)=>je(c,$));k(t,ee(s,.174),h({STRAY:1}),null,8);const r=L(64,10,(d,c)=>{const l=(d-.5)*1.22,p=C-.48+.59*c;return[F+p*Math.cos(l),p*Math.sin(l),.089]});return k(t,r,h({SPOT:1}),null,10),d=>{u.value=d.travel*1.1,n.value=d.t*8.1}}function Xe(){const t=document.createElement("canvas");t.width=1536,t.height=384;const e=t.getContext("2d");let u=73;const n=()=>(u=Math.imul(1664525,u)+1013904223>>>0)/4294967296;function h(a,o,i){const f=e.createLinearGradient(0,a,0,a+o);return i.forEach((g,y)=>f.addColorStop(y/(i.length-1),g)),f}function s(a,...o){e.fillStyle=a,e.beginPath();for(const i of o)e.lineTo(...i);e.closePath(),e.fill()}function r(a,o,i,f,g){e.fillStyle=a,e.fillRect(o,i,f,g)}function d(a,o,i,f){e.fillStyle=a,e.beginPath(),e.arc(o,i,f,0,Math.PI*2),e.fill()}r(h(0,255,["#2d527d","#91b9cd","#ffd69b","#fb9571"]),0,0,1536,260);const c=e.createRadialGradient(952,155,24,952,155,191);c.addColorStop(0,"#fff2b5"),c.addColorStop(1,"#ffcc8a00"),d(c,952,155,193),d("#ffffe8",952,155,35);for(let a=0;a<90;a++){const o=n()*1536,i=25+n()*104,f=24+n()*177;s("#ffebc329",[o,i],[o+f*.59,i-4-n()*7],[o+f,i+3],[o+f*.18,i+4])}for(let a=0;a<3;a++){const o=[[0,265]];let i=0;for(let f=0;f<=1540;f+=4){i=i*.95+(n()-.5)*9;const g=180+a*24+17*Math.cos(f/68+a)+24*Math.sin(f/136+a*.48)+i;o.push([f,g])}s(["#827d92","#485774","#23334c"][a],...o,[1540,265])}for(let a=0;a<156;a++){const o=1536*n(),i=7+n()*23,f=5+n()*26;if(!(o>636&&o<1090)){r("#232e43",o,253-f,i,f);for(let g=0;g<3;g++)r(n()>.46?"#ffc066":"#425168",o+g*i/3,255-f,3,4)}}r(h(252,132,["#8cb8bb","#3e7890","#163958"]),0,252,1536,132);for(let a=0;a<1050;a++){const o=254+n()*128,i=n()*1536;r(n()>.45?"#e9ffd746":"#04253451",i,o,3+n()*(o-231)*.36,n()*2)}for(let a=0;a<195;a++){const o=254+n()*130;r(n()>.5?"#fffacdbb":"#ffb9769c",940+(n()-.5)*(o-210),o,6+n()*27,1+n()*2)}const l="#101d30";s(l,[0,216],[138,246],[263,256],[311,278],[439,290],[581,335],[0,407]),s(l,[1536,222],[1439,246],[1392,278],[1320,298],[1120,367],[1536,399]);for(let a=0;a<28;a++){const o=n()*250,i=250+o*.13,f=40+n()*115;s(l,[o-30,i],[o-8,i-f*.66],[o-14,i-f*.53],[o,i-f],[o+22,i-f*.34],[o+9,i-f*.4],[o+29,i])}e.save(),e.translate(371,294),s("#f6edc1",[-49,0],[-29,-181],[29,-181],[49,0]);for(let a=0;a<2;a++){const o=-52-a*78,i=45-a*9;s("#b64638",[-i,o],[i,o],[i-5,o-36],[-i+5,o-36])}s("#33436188",[-49,0],[-29,-180],[-4,-180],[-3,0]);for(const a of[-156,-113,-75,-35])r(l,-6,a,10,17);r(l,-44,-190,88,13),r(l,-27,-227,54,38),r("#fff4bd",-19,-220,38,24),r(l,-3,-224,6,38),s(l,[-34,-226],[0,-249],[34,-226]),r(l,-2,-260,4,20),r(l,-46,-204,92,3);for(let a=-4;a<=4;a++)r(l,a*11,-204,2,16);e.restore();function p(a,o,i){e.save(),e.translate(a,o),e.scale(i,i),s(l,[-84,0],[68,0],[45,18],[-58,18]),r(l,-5,-152,5,158),s("#fff3d0",[-12,-138],[-12,-11],[-86,-11]),s("#f6a458",[5,-114],[62,-13],[6,-13]),e.restore()}p(731,318,1),p(1203,282,.58);for(let a=0;a<7;a++){const o=560+n()*250,i=49+n()*48;s(l,[o-14,i-5],[o,i],[o+12,i-5],[o,i+5])}const m=new Se(t);return m.minFilter=ae,m}function qe(t,e,u){const n=new q({uniforms:{picture:{value:u},mono:e.mono,cloud:e.cloud},transparent:!0,depthWrite:!1,depthTest:!1,vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,fragmentShader:`
      varying vec2 st;
      uniform float mono,cloud;
      uniform sampler2D picture;
      void main(){
        // Combine narrow and broad scatter. A luminous veil accompanies the
        // reduced fine detail, while the object's geometry stays unchanged.
        vec3 direct=texture2D(picture,st).rgb;
        vec3 nearField=textureLod(picture,st,4.15).rgb;
        vec3 wide=textureLod(picture,st,6.60).rgb;
        vec3 c=mix(direct,nearField,.67*cloud);
        c=mix(c,wide,.44*cloud);
        vec2 d=(st-vec2(.62,.596))*vec2(4.,1.);
        float glare=exp(-5.7*dot(d,d));
        c=mix(c,vec3(.888,.838,.701),cloud*(.39+.33*glare));
        c*=mix(vec3(1.),vec3(.98,.935,.84),cloud);
        float border=min(min(st.x,1.-st.x)*4.,min(st.y,1.-st.y));
        c=mix(vec3(.34,.51,.54),c,smoothstep(.005,.014,border));
        gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mono),1.);
      }
    `});return k(t,new Ce(1,1),n,"vision",42)}const Ke={cornea:[j(3.9),3.9,0],iris:[-8.73,-D-.39,0],lens:[-6.9,2.46,0],capsule:[G(3.73),3.73,0],nucleus:[Z,0,0],retina:[B,0,0]};function te(t,e,u){const n=new Ae,h=new V,s=new V;n.add(h),h.add(s);const r=Ee(),d={};Oe(s,r);const c=Ye(s,r),l=qe(n,r,u);return{scene:n,macro:{group:h,targets:d,update({view:m}){const a=e(m),o=Math.max(4.6,6.08/a),i=o*a,f=Math.min(i/37.35,o/40.25);s.scale.setScalar(f),s.rotation.set(0,.12,0),s.position.set(.4*f,5.15*f,0),s.updateMatrix(),l.scale.set(34.65*f/m.zoom,8.66*f/m.zoom,1),l.position.set(0,-12.52*f/m.zoom,5);for(const[g,y]of Object.entries(Ke))d[g]??=new I,d[g].fromArray(y).applyMatrix4(s.matrix);d.vision??=new I,d.vision.set(0,0,0),r.cloud.value=t?m.opacity:0,r.mono.value=Number(m.mono),r.glass.value=m.glass,c(m)}},window:l,micro:{group:new V}}}function Ze(t,e,u,n){const h=n.find(f=>t>=f.x&&t<f.x+f.sw&&u-e>=f.y&&u-e<f.y+f.sh);if(!h)return;const{camera:s,sw:r,sh:d,sample:{macro:c,window:l}}=h,p=new Re((t-h.x)*2/r-1,(u-e-h.y)*2/d-1),m=new Le;if(m.setFromCamera(p,s),m.intersectObject(l).length)return"vision";let a,o=10;for(const[f,g]of Object.entries(c.targets)){if(f==="vision")continue;const y=c.group.localToWorld(g.clone()).project(s),v=Math.hypot((p.x-y.x)*r/2,(p.y-y.y)*d/2);v<o&&(a=f,o=v)}return a||m.intersectObject(c.group).find(({object:f})=>f.userData.structure)?.object.userData.structure}function He(t){const e=s=>t.clientWidth/t.clientHeight*(s.mode!=="pair"?1:matchMedia("(max-width:600px)").matches?2:.5),u=Xe(),n=pe(t,{specimens:[te(!1,e,u),te(!0,e,u)],showRing:()=>!1,showMarker:s=>s.labels&&s.focus!=="vision",pick:Ze}),h=(s,r)=>n({...s,pan:-s.pan},r);return h.pick=n.pick,h}const Je=18,he=[0,.21,.474,.798],_={auto:0,cornea:.044,iris:.154,lens:.262,capsule:.363,nucleus:.564,retina:.732,vision:1};function W(t,e,u){const n=Math.min(1,Math.max(0,(t-e)/(u-e)));return n*n*(3-2*n)}function Qe(t){const e=he.findLastIndex(n=>t>=n),u=t<.117?"cornea":t<.21?"iris":t<.324?"lens":t<.405?"capsule":t<.65?"nucleus":t<.798?"retina":"vision";return{chapter:e,focus:u,depot:u,open:1,approach:0,reveal:0,travel:W(t,0,.201),opacity:.24*W(t,.211,.481)+.76*W(t,.405,.949)}}const $e={title:"Yaşa bağlı katarakt",description:"Mercek çekirdeğindeki bulanıklığın ışık saçılımını ve görüntü kontrastını nasıl etkilediğini inceleyin.",plate:"Gözün optik ekseni boyunca kesit ve örnek görüş manzarası",language:"English",phases:"Evreler",start:"Işık yolu",age:"Mercek",scatter:"Saçılım",contrast:"Kontrast",part:"Yapı",auto:"Başlangıç",front:"Kornea",diaphragm:"İris",crystal:"Mercek",cover:"Mercek kapsülü",core:"Mercek çekirdeği",layer:"Retina",vista:"Görüş penceresi",view:"Görünüm",pair:"Karşılaştır",ref:"Referans",case:"Vaka",play:"Oynat",pause:"Duraklat",restart:"Başa al",timeline:"Zaman",in:"Yakınlaştır",out:"Uzaklaştır",reset:"Görünümü sıfırla",glass:"Saydamlık",labels:"Etiket",color:"Renk",scales:[["Aynı manzara","Aynı manzara"],["Saydam mercek","Çekirdekte başlayan bulanıklık"],["Retinada dar odak","Odak çevresine saçılan ışık"],["Belirgin sınırlar","Azalan kontrast"]],cornea:["Cornea (kornea)","Işık öndeki saydam korneada yön değiştirir. Alt pencerede gözün baktığı manzarayı izleyin."],iris:["Iris (iris)","İrisin ortasındaki açıklık göz bebeğidir. Işık bu açıklıktan merceğe geçer."],lens:["Lens (göz merceği)","İrisin arkasındaki doğal mercek, korneayla birlikte ışığı retinaya odaklar. Yıllar içinde merceğin içi bulanıklaşabilir."],capsule:["Capsula lentis (mercek kapsülü)","İnce kapsül merceği sarar. Bu örnekte bulanıklık kapsülün içinde, merceğin merkezinde başlar.","İnce, saydam kapsül doğal merceğin dış sınırını oluşturur."],nucleus:["Nucleus lentis (mercek çekirdeği)","Çekirdek sararıp saydamlığını yitirdikçe içinden geçen ışığın bir bölümü farklı yönlere saçılır.","Saydam çekirdekten geçen ışık dar bir demet halinde retinaya yönelir."],retina:["Retina (ağ tabaka)","Doğrudan gelen ışık aynı noktada odaklanır. Saçılan ışık komşu alanlara da ulaştığı için koyu bölgeler aydınlanır.","Aynı uzak noktadan gelen ışınlar retinanın üzerinde birleşir."],vision:["Görüş penceresi","Deniz fenerinin şeritlerine ve yelkenlere bakın. Gözün uzunluğu değişmeden, saçılan ışık açık ve koyu alanlar arasındaki farkı azaltır.","Deniz fenerinin şeritlerini ve gökyüzünün önündeki yelkenleri ayırt edebilirsiniz."],more:"Gözün uzunluğu aynıyken kontrast neden düşer?",factors:"Optik mekanizma",texts:["Doğal mercekteki proteinler yaşla değişip kümelenebilir. Nükleer kataraktta saydamlık kaybı özellikle merkezdeki çekirdeği etkiler. Başlangıçta görme az etkilenebilir.","Kesitteki ana demet, uzaktaki tek bir noktadan gelen ışığı temsil eder. Çekirdekten ayrılan ışınlar, ileri saçılmanın ışığı retinada daha geniş bir alana yaymasını gösterir.","Parlak bir bölgeden gelen ışığın bir kısmı komşu karanlık ayrıntılara ulaşır. Bu ışık, manzaranın üzerinde ince bir perde varmış gibi kontrastı azaltabilir ve kamaşmaya yol açabilir."],limit:"Bu örnekte saçılmayı ayrı incelemek için odak konumu sabit tutuldu. Gerçek kataraktta kırma gücü de değişebilir. Görüş penceresi kişisel görme düzeyini ölçmez.",hint:"Yıllara yayılan değişim ve ışık hareketi temsilîdir. Döndürmek için sürükleyin. Yakınlaştırınca kesiti kaydırabilirsiniz.",atlas:"Atlasta mercek",nei:"NEI · Katarakt",ncbi:"NCBI · Nükleer katarakt",study:"Işık saçılımı çalışması",loading:"Göz kesitleri hazırlanıyor…",fail:"Kesitler açılamadı. WebGL desteğini kontrol edip sayfayı yenileyin."},et={title:"Age-related cataract",description:"Explore how clouding in the centre of the natural lens scatters light and reduces image contrast.",plate:"Eye section along the optical axis and a simulated view of a landscape",language:"Türkçe",phases:"Phases",start:"Light path",age:"Lens",scatter:"Scatter",contrast:"Contrast",part:"Structure",auto:"Start",front:"Cornea",diaphragm:"Iris",crystal:"Lens",cover:"Lens capsule",core:"Lens nucleus",layer:"Retina",vista:"Simulated view",view:"View",pair:"Compare",ref:"Reference",case:"Case",play:"Play",pause:"Pause",restart:"Restart",timeline:"Time",in:"Zoom in",out:"Zoom out",reset:"Reset view",glass:"Transparency",labels:"Labels",color:"Colour",scales:[["Same scene","Same scene"],["Clear lens","Early nuclear clouding"],["Narrow retinal focus","Light scattered around the focus"],["Distinct edges","Reduced contrast"]],cornea:["Cornea","Light bends as it enters the clear front surface of the eye. The window below shows the scene in view."],iris:["Iris","Light passes through the pupil, the opening in the centre of the iris, to reach the lens."],lens:["Crystalline lens","Behind the iris, the natural lens works with the cornea to focus light onto the retina. The lens can cloud over the years."],capsule:["Capsula lentis (lens capsule)","A thin capsule surrounds the lens. Clouding begins inside it, in the centre of the lens in this example.","A thin transparent capsule encloses the natural lens."],nucleus:["Nucleus lentis (lens nucleus)","As the nucleus yellows and becomes less transparent, it scatters some of the passing light in other directions.","Light passing through the clear nucleus travels towards the retina in a narrow beam."],retina:["Retina","Direct rays still converge at the same point. Scattered light also reaches nearby areas and brightens dark regions.","Rays from one distant point converge on the retina."],vision:["Simulated view","Look at the stripes on the lighthouse and the sails. Scattered light reduces the contrast between bright and dark areas while eye length stays the same.","The stripes on the lighthouse and the sails stand out against the sky."],more:"Why does contrast fall if eye length stays the same?",factors:"Optical mechanism",texts:["Proteins in the natural lens can change and clump together with age. A nuclear cataract affects the central part of the lens. Vision may change very little at first.","The main bundle represents light from a single distant point. The rays separating in the nucleus illustrate how forward scatter spreads light over a larger area of the retina.","Some light from a bright area reaches neighbouring dark details. It can veil the scene, reducing contrast and causing glare."],limit:"The model holds the focal point fixed to isolate scattering. A cataract can also change refractive power. The simulated view cannot measure an individual’s vision.",hint:"The time course over years and the motion of light are illustrative. Drag to rotate, or to pan when zoomed in.",atlas:"Lens in the atlas",nei:"NEI · Cataracts",ncbi:"NCBI · Nuclear cataract",study:"Light scattering study",loading:"Preparing eye sections…",fail:"Unable to display the sections. Check WebGL support and reload the page."};(new URLSearchParams(location.search).get("lang")==="en"||location.pathname.includes("/en/"))&&(document.documentElement.lang="en");function tt({frame:t,dict:e,panes:u,mono:n,mode:h,$:s,write:r}){const{focus:d,chapter:c}=t;u.forEach((a,o)=>r(a.querySelector(".scale"),e.scales[c][o]));const[l,p,m]=e[d];s("anatomy").parentElement.dataset.tone=n?"neutral":c>0?"inside":"under",r(s("anatomy"),l),r(s("description"),h==="ref"&&m?m:p),s("structure").value=d}ge({createViewer:He,seconds:Je,chapters:he,positions:_,frameAt:Qe,tr:$e,en:et,describe:tt,panWhenZoomed:!0,selectionTime:t=>_[t]??0,tapTime:(t,e)=>e?_[e]:null});
