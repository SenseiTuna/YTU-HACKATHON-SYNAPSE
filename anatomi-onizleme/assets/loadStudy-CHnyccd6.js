import{d as L}from"./locale-C3ifjFX9.js";import{ac as M,ad as R,R as F,ae as I,b as N,l as O,D,V as _,Y as U}from"./three.module-CrR4XpGj.js";import{_ as C}from"./atlas-__4gJxlQ.js";const j=["skeletal","borrowed","cardiac","respiratory"],A=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function q(e,r){if(e.reduce((f,v)=>f+A(v),0)!==r.byteLength)throw Error("Incomplete layer");const t=new Float32Array(e.reduce((f,v)=>f+v.vertexCount*3,0)),i=new Int8Array(t.length),n=new Uint8Array(t.length/3),s=new Uint32Array(e.reduce((f,v)=>f+v.indexCount,0)),u=new DataView(r);let a=0,c=0,d=0;const l=e.map(f=>{const{vertexCount:v,bounds:g}=f,w={part:f,vertex:c,index:d};for(let m=0;m<v;m++){const b=a+v*6+m*4;for(let p=0;p<3;p++){const h=u.getUint16(a+m*6+p*2,!0)/65535;t[c*3+p]=g[p]+h*(g[p+3]-g[p]),i[c*3+p]=u.getInt8(b+p)}n[c++]=u.getUint8(b+3)}a+=v*10;let y=0;for(let m=0;m<f.indexCount;m++){if(v>65535?(y=y+u.getUint32(a,!0)>>>0,a+=4):(y=y+u.getUint16(a,!0)&65535,a+=2),y>=v)throw Error("Invalid index for "+f.id);s[d++]=w.vertex+y}return w});return{positions:t,normals:i,shade:n,indices:s,spans:l}}async function S(e,r,o){const t=await fetch(e,{signal:r});if(!t.ok)throw Error("Missing layer");if(t.body?.pipeThrough&&typeof DecompressionStream=="function"){let u=0;const c=(o&&typeof TransformStream=="function"?t.body.pipeThrough(new TransformStream({transform(l,f){o(u+=l.byteLength),f.enqueue(l)}})):t.body).pipeThrough(new DecompressionStream("gzip")),d=await new Response(c).arrayBuffer();if(r.aborted)throw new DOMException("Aborted","AbortError");return d}const[{gunzipSync:i},n]=await Promise.all([C(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),t.arrayBuffer()]);if(r.aborted)throw new DOMException("Aborted","AbortError");const s=i(new Uint8Array(n));return s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength)}async function J(e,r,o){return q(r,await S(e,o))}function z(e,r){const o=new DataView(e).getUint32(0,!0),t=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,o))),i=new Set(r);if(!t.every(a=>i.delete(a.id))||i.size)throw Error("Wrong specimen");const n=new Map;for(const a of t)n.has(a.system)||n.set(a.system,[]),n.get(a.system).push(a);let s=4+o;const u=[...n].map(([a,c])=>{const d=s+c.reduce((f,v)=>f+A(v),0),l=q(c,e.slice(s,d));return s=d,{system:a,batch:l}});if(s!==e.byteLength)throw Error("Unexpected specimen length");return u}var B={abdomen:{size:354196,quick:!0},"airways-male":{size:541653,quick:!0},aorta:{size:47314,quick:!1},"bowel-female":{size:229266,quick:!0},"brain-female":{size:535176,quick:!0},brain:{size:261060,quick:!0},"coronary-male":{size:450504,quick:!0},"deep-nuclei":{size:329920,quick:!0},elbow:{size:175073,quick:!1},"eye-female":{size:540089,quick:!0},frontal:{size:498898,quick:!0},"heart-cycle":{size:313847,quick:!1},"heart-male":{size:486955,quick:!0},heart:{size:501379,quick:!0},kidney:{size:348886,quick:!0},knee:{size:91991,quick:!1},"liver-female":{size:200910,quick:!0},lungs:{size:247145,quick:!0},parietal:{size:543240,quick:!0},"pelvis-female":{size:272155,quick:!0},"pelvis-male":{size:79604,quick:!1},"pharynx-male":{size:548439,quick:!0},"segments-left":{size:330084,quick:!0},"segments-right":{size:411990,quick:!0},shoulder:{size:141252,quick:!1},"temporal-occipital":{size:504013,quick:!0},urinary:{size:447012,quick:!0},"visual-pathway":{size:514552,quick:!0}};const K=new URL("anatomy/",L()).href,W=B;function H({normals:e,shade:r,indices:o}){const t=new Float32Array(r.length*5);for(let i=0;i<o.length;i++){const n=o[i],s=o[i%3===2?i-2:i+1],u=e[3*s],a=e[3*s+1],c=e[3*s+2],d=(e[3*n]*u+e[3*n+1]*a+e[3*n+2]*c)/16129,l=Math.max(0,d-.43);t[5*n]+=l*u,t[5*n+1]+=l*a,t[5*n+2]+=l*c,t[5*n+3]+=l*r[s],t[5*n+4]+=l}for(let i=0;i<r.length;i++){const n=5*i,s=3*i,u=t[n+4];if(u<.1)continue;const a=e[s]+t[n],c=e[s+1]+t[n+1],d=e[s+2]+t[n+2],l=127/Math.max(1,Math.sqrt(a*a+c*c+d*d));e[s]=Math.round(a*l),e[s+1]=Math.round(c*l),e[s+2]=Math.round(d*l),r[i]=Math.round(.28*r[i]+.72*t[n+3]/u)}}function Q({positions:e,spans:r}){const o=new Float32Array(e.length);for(const{part:t,vertex:i}of r){const n=t.bounds,s=(n[0]+n[3])/2,u=(n[1]+n[4])/2,a=(n[2]+n[5])/2;let c=0,d=0,l=0,f=0,v=0,g=0;const w=3*(i+t.vertexCount);for(let m=i*3;m<w;m+=3){const b=e[m]-s,p=e[m+1]-u,h=e[m+2]-a;c+=b*b,d+=b*p,l+=b*h,f+=p*p,v+=p*h,g+=h*h}const y=new _(1,.8,.6);for(let m=0;m<9;m++){const{x:b,y:p,z:h}=y;y.set(c*b+d*p+l*h,d*b+f*p+v*h,l*b+v*p+g*h).normalize()}(t.id==="FJ1504"||t.id==="FJ1500")&&y.set(1,-.42,0).normalize();for(let m=3*i;m<w;m+=3)y.toArray(o,m)}return new U(o,3)}function X(){const r=new Uint8Array(262144);let o=1523;for(let i=0;i<r.length;i++)o=Math.imul(o,1664525)+1013904223>>>0,r[i]=o>>>24;const t=new M(r,64,64,64);return t.format=R,t.wrapS=t.wrapT=t.wrapR=F,t.minFilter=I,t.magFilter=N,t.generateMipmaps=!0,t.needsUpdate=!0,t}const P=e=>e==="muscular"||e==="donor-muscle";function Z(e,r,o){return new O({side:D,defines:{FIBRE:P(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:r},clipAt:{value:o},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
      attribute vec3 pigment;
      attribute float cavity, selected;
      uniform float emphasis;
      varying vec3 vNormal, vPigment, vPosition;
      varying float vShade, vSelected;
      #ifdef SENSORY
        attribute vec2 iris;
        varying vec2 vIris;
      #endif
      #ifdef FIBRE
        attribute vec3 axis;
        varying vec3 vAxis;
      #endif
      void main() {
        #ifdef SENSORY
          vIris=iris;
        #endif
        #ifdef FIBRE
          vAxis = axis;
        #endif
        vNormal = normalMatrix * normal;
        vPosition = position;
        vShade = cavity;
        vPigment = pigment;
        vSelected = selected;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        // In study mode reveal the selected structure without moving its silhouette.
        gl_Position.z -= .19 * emphasis * selected;
      }`,fragmentShader:`
      uniform highp sampler3D grain;
      uniform float gloss, emphasis;
      uniform vec4 clipAt;
      varying vec3 vNormal, vPigment, vPosition;
      varying float vShade, vSelected;
      #ifdef SENSORY
        varying vec2 vIris;
      #endif
      #ifdef FIBRE
        varying vec3 vAxis;
      #endif
      float noiseAt(vec3 p) { return texture(grain,p).r - .5; }
      void main() {
        if (dot(clipAt.xyz,vPosition)>clipAt.w) discard;
        vec3 n = normalize(vNormal);
        if (n.z < 0.) n = -n;
        vec3 p = vPosition;
        float macro = noiseAt(p*1.4);
        float pore = noiseAt(p*22.);
        float fine = noiseAt(p*10. + macro*.026);
        vec3 base = vPigment;
        float bump = .024;
        #ifdef FIBRE
          vec3 axis = normalize(vAxis);
          vec3 crossSection = p - axis*dot(p,axis);
          vec3 fibres = crossSection*12. + p*1.3 + .018*macro;
          float strands = noiseAt(fibres) + .48*noiseAt(fibres*2.7);
          base *= 1. + strands*.58 + macro*.3;
          base += vec3(.26,.135,.088)*smoothstep(.15,.48,strands);
          fine = strands;
          bump = .045;
        #elif defined(BONE)
          base *= 1. + .17*macro + .19*fine + .19*pore;
          base.gb *= .97 + .11*macro;
          bump = .052;
        #elif defined(LUNG)
          base *= 1. + macro*.24 + fine*.33 + pore*.26;
          bump = .046;
        #elif defined(CARDIAC)
          // Distinguish collagen-rich pale leaflets from darker muscle by pigment.
          // This fine tissue grain is illustrative, not a histology section.
          float pale = smoothstep(.15,.38,base.g);
          vec3 q = p*vec3(6.,16.,11.) + .019*macro;
          float tissue = noiseAt(q) + .46*noiseAt(q*2.2);
          base *= 1. + (macro*.36+tissue*.22+pore*.12)*(1.-pale*.36);
          base += vec3(.07,.021,.011)*max(.0,macro+tissue);
          fine=tissue;
          bump=.042;
        #elif defined(VESSEL)
          base *= 1. + macro*.18 + fine*.12;
          bump=.018;
        #elif defined(SENSORY)
          float radius=length(vIris);
          if(radius>.1) {
            // Object-space radial grain around this specimen's pupil.
            vec2 radial=vIris/radius;
            float streak=noiseAt(vec3(radial*2.2,radius*.09))+.58*noiseAt(vec3(radial*.83,radius*.16));
            base *= (1.+streak*.92)*(1.-smoothstep(.82,1.,radius)*.66);
            base += vec3(.16,.073,.018)*max(0.,.56-radius);
            fine=streak;
          }
        #elif defined(SOFT_ORGAN)
          float tissue = noiseAt(p*4.9+.014*macro);
          base *= 1. + macro*.31 + tissue*.16 + fine*.15 + pore*.08;
          bump=.031;
        #else
          base *= 1. + .26*macro + .16*fine + .10*pore;
          base += vec3(.06,.021,.008)*max(.0,macro+fine);
        #endif
        vec2 tilt = vec2(dFdx(fine),dFdy(fine));
        n = normalize(n+vec3(tilt*bump*3.,0.));
        vec3 key = normalize(vec3(-.56,.82,.67));
        vec3 fill = normalize(vec3(.77,.22,.48));
        vec3 view = vec3(0.,0.,1.);
        float wrap = max(0.,(dot(n,key)+.32)/1.32);
        float edge = pow(1.-max(0.,n.z),3.);
        float shine = pow(max(dot(n,normalize(key+view)),0.),36.);
        float stripe = pow(max(dot(n,normalize(fill+view)),0.),72.);
        float back = pow(max(0.,dot(n,normalize(vec3(.83,.56,-.48)))),3.);
        vec3 color = base * (vec3(.145,.095,.09) + vec3(1.06,.98,.89)*wrap
          + vec3(.20,.24,.29)*max(dot(n,fill),0.));
        color += gloss*(shine+.53*stripe)*(.94+fine*.55)
          + vec3(.17,.31,.43)*back + vec3(.074,.104,.14)*edge;
        #if defined(CARDIAC) || defined(SOFT_ORGAN) || defined(VESSEL)
          float fresnel = pow(1.-clamp(n.z,0.,1.),4.);
          vec3 reflected = reflect(-view,n);
          float windowLight = smoothstep(.82,.97,dot(reflected,normalize(vec3(-.9,.46,.6))));
          color += vec3(.12,.11,.1)*windowLight*(.55+fine*.32)
            + vec3(.18,.19,.21)*fresnel*(.42+.58*wrap);
          color.r += .028*wrap*(1.-wrap);
        #endif
        color *= vShade*vShade;
        #ifdef SKIN
          color = mix(color,vec3(.05,.27,.38)+edge*vec3(.24,.60,.78),.62);
        #endif
        if (emphasis > .5) {
          vec3 context = mix(color, vec3(.31,.41,.52)*dot(color,vec3(.25,.61,.14)),.58)*.54;
          color = mix(context,color*1.22 + vec3(.035,.24,.21)*(.15+edge),vSelected);
        } else {
          color = mix(color,vec3(.018,.88,.78)*(.22+.83*wrap)+shine*.14, vSelected*.95);
        }
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`})}const k=4*1024*1024,x=new Map;function E(e,r){x.delete(e);let o=r.byteLength;for(const t of x.values())o+=t.byteLength;for(const[t,i]of x){if(o<=k)break;o-=i.byteLength,x.delete(t)}r.byteLength<=k&&x.set(e,r)}function T(e){const r=x.get(e);return r&&E(e,r),r}async function $(e,r,o,t,i,n,s){const u=e+"study/"+r+".bin",a=T(u);if(a){i.aborted||n(z(a,o),"ready");return}const c=new AbortController,d=()=>c.abort();i.addEventListener("abort",d,{once:!0}),t?.quick&&S(e+"quick/"+r+".bin",c.signal).then(f=>{c.signal.aborted||n(z(f,o),"preview")}).catch(()=>{});let l=0;try{const f=await S(u,i,g=>{const w=Math.min(99,Math.floor(g*100/t.size));!i.aborted&&w>l&&s(l=w)});if(i.aborted)return;const v=z(f,o);n(v,"ready"),E(u,f)}finally{d(),i.removeEventListener("abort",d)}}export{K as a,Q as b,Z as c,$ as d,W as e,S as f,T as g,E as h,P as i,J as l,X as m,j as p,z as r,H as s};
