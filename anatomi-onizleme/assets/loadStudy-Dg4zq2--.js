import{d as F}from"./locale-C3ifjFX9.js";import{aE as N,$ as O,R as _,aF as T,b as C,l as B,D as P,V,N as G}from"./three.module-3_l5xhz3.js";import{_ as Y}from"./atlas-B4mDM4Uw.js";const J=827542614;async function j(e,n,o){const r=new DataView(e);if(e.byteLength<8||r.getUint32(0,!0)!==J)throw Error("Invalid offline layer");const t=8+r.getUint32(4,!0);if(t>e.byteLength)throw Error("Truncated layer header");const i=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,t-8))),l=i.flatMap(([,a])=>a).sort((a,f)=>a[0]-f[0]);let u=0;for(const[a,f,c]of l){if(![a,f,c].every(Number.isSafeInteger)||f<0||c<=0||a!==u||a+c>n)throw Error("Invalid layer slice");u=a+c}if(u!==n)throw Error("Incomplete offline layer");const s=new Uint8Array(n);for(const[a,f]of i){if(a!==""&&!/^[a-z][a-z0-9-]*$/.test(a))throw Error("Invalid local study ID");const c=a?new Uint8Array(await o(a)):new Uint8Array(e,t);for(const[d,p,b]of f){if(p+b>c.length)throw Error("Missing layer bytes");s.set(c.subarray(p,p+b),d)}}return s.buffer}const K=new Float32Array(1);new Uint32Array(K.buffer);const W=827542870;function $(e,n){return e.byteLength>=4&&new DataView(e).getUint32(0,!0),H(e)}function H(e,n){const o=new DataView(e);if((e.byteLength>=4?o.getUint32(0,!0):0)!==W)return e;if(e.byteLength<12)throw Error("Truncated mesh streams");const t=o.getUint32(4,!0),i=o.getUint32(8,!0),l=12+8*i,u=l+0;if(!i||u+t>e.byteLength)throw Error("Invalid mesh header");let s=0,a=0;for(let m=12,h=l;m<l;m+=8,h+=7){const v=o.getUint32(m,!0),g=o.getUint32(m+4,!0);s+=v,a+=g*(v>65535?4:2)}let f=u+t+s*10;if(f+=a,f!==e.byteLength)throw Error("Invalid mesh lengths");const c=new Uint8Array(e),d=new Uint8Array(t+s*10+a);d.set(c.subarray(u,u+t)),new DataView(d.buffer);let p=u+t,b=p+s*6,z=b+s*4,y=t;for(let m=12,h=l;m<l;m+=8,h+=7){const v=o.getUint32(m,!0),g=o.getUint32(m+4,!0);for(let w=0;w<3;w++){let x=0;for(let A=0,q=y+2*w;A<v;A++,q+=6)x=x+c[p+A]+(c[p+v+A]<<8)&65535,d[q]=x,d[q+1]=x>>>8;p+=v*2}y+=v*6;for(let w=0;w<4;w++){let x=0;for(let A=0;A<v;A++)d[y+4*A+w]=x=x+c[b++]&255}y+=v*4;const E=v>65535?4:2;{for(let w=0;w<E;w++)for(let x=0;x<g;x++)d[y+E*x+w]=c[z++];y+=g*E}}return d.buffer}async function I(e,n){return $(e)}const ne=["skeletal","borrowed","cardiac","respiratory"],M=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function U(e,n){if(e.reduce((d,p)=>d+M(p),0)!==n.byteLength)throw Error("Incomplete layer");const r=new Float32Array(e.reduce((d,p)=>d+p.vertexCount*3,0)),t=new Int8Array(r.length),i=new Uint8Array(r.length/3),l=new Uint32Array(e.reduce((d,p)=>d+p.indexCount,0)),u=new DataView(n);let s=0,a=0,f=0;const c=e.map(d=>{const{vertexCount:p,bounds:b}=d,z={part:d,vertex:a,index:f};for(let m=0;m<p;m++){const h=s+p*6+m*4;for(let v=0;v<3;v++){const g=u.getUint16(s+m*6+v*2,!0)/65535;r[a*3+v]=b[v]+g*(b[v+3]-b[v]),t[a*3+v]=u.getInt8(h+v)}i[a++]=u.getUint8(h+3)}s+=p*10;let y=0;for(let m=0;m<d.indexCount;m++){if(p>65535?(y=y+u.getUint32(s,!0)>>>0,s+=4):(y=y+u.getUint16(s,!0)&65535,s+=2),y>=p)throw Error("Invalid index for "+d.id);l[f++]=z.vertex+y}return z});return{positions:r,normals:t,shade:i,indices:l,spans:c}}async function k(e,n,o){return Q(await fetch(e,{signal:n}),n,o)}async function Q(e,n,o){if(!e.ok)throw Error("Missing layer");if(e.body?.pipeThrough&&typeof DecompressionStream=="function"){let l=0;const s=(o&&typeof TransformStream=="function"?e.body.pipeThrough(new TransformStream({transform(f,c){o(l+=f.byteLength),c.enqueue(f)}})):e.body).pipeThrough(new DecompressionStream("gzip")),a=await new Response(s).arrayBuffer();if(n.aborted)throw new DOMException("Aborted","AbortError");return I(a)}const[{gunzipSync:r},t]=await Promise.all([Y(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),e.arrayBuffer()]);if(n.aborted)throw new DOMException("Aborted","AbortError");const i=r(new Uint8Array(t));return I(i.buffer.slice(i.byteOffset,i.byteOffset+i.byteLength))}async function oe(e,n,o){const r=await k(e,o),t=n.reduce((i,l)=>i+M(l),0);return r.byteLength===t?U(n,r):U(n,await j(r,t,i=>k(new URL("../study/"+i+".bin",e).href,o)))}function L(e,n){const o=new DataView(e).getUint32(0,!0),r=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,o))),t=new Set(n);if(!r.every(s=>t.delete(s.id))||t.size)throw Error("Wrong specimen");const i=new Map;for(const s of r)i.has(s.system)||i.set(s.system,[]),i.get(s.system).push(s);let l=4+o;const u=[...i].map(([s,a])=>{const f=l+a.reduce((d,p)=>d+M(p),0),c=U(a,e.slice(l,f));return l=f,{system:s,batch:c}});if(l!==e.byteLength)throw Error("Unexpected specimen length");return u}var X={abdomen:{size:354196,quick:!0},"airways-male":{size:541653,quick:!0},aorta:{size:47314,quick:!1},"bowel-female":{size:229266,quick:!0},"brain-female":{size:535176,quick:!0},brain:{size:261060,quick:!0},"coronary-male":{size:450504,quick:!0},"deep-nuclei":{size:329920,quick:!0},elbow:{size:175073,quick:!1},"eye-female":{size:540089,quick:!0},frontal:{size:498898,quick:!0},"heart-cycle":{size:313847,quick:!1},"heart-male":{size:486955,quick:!0},heart:{size:501379,quick:!0},kidney:{size:348886,quick:!0},knee:{size:91991,quick:!1},"liver-female":{size:200910,quick:!0},lungs:{size:247145,quick:!0},parietal:{size:543240,quick:!0},"pelvis-female":{size:272155,quick:!0},"pelvis-male":{size:79604,quick:!1},"pharynx-male":{size:548439,quick:!0},"segments-left":{size:330084,quick:!0},"segments-right":{size:411990,quick:!0},shoulder:{size:141252,quick:!1},"temporal-occipital":{size:504013,quick:!0},urinary:{size:447012,quick:!0},"visual-pathway":{size:514552,quick:!0}};const ae=new URL("anatomy/",F()).href,se=X;function ce({normals:e,shade:n,indices:o}){const r=new Float32Array(n.length*5);for(let t=0;t<o.length;t++){const i=o[t],l=o[t%3===2?t-2:t+1],u=e[3*l],s=e[3*l+1],a=e[3*l+2],f=(e[3*i]*u+e[3*i+1]*s+e[3*i+2]*a)/16129,c=Math.max(0,f-.43);r[5*i]+=c*u,r[5*i+1]+=c*s,r[5*i+2]+=c*a,r[5*i+3]+=c*n[l],r[5*i+4]+=c}for(let t=0;t<n.length;t++){const i=5*t,l=3*t,u=r[i+4];if(u<.1)continue;const s=e[l]+r[i],a=e[l+1]+r[i+1],f=e[l+2]+r[i+2],c=127/Math.max(1,Math.sqrt(s*s+a*a+f*f));e[l]=Math.round(s*c),e[l+1]=Math.round(a*c),e[l+2]=Math.round(f*c),n[t]=Math.round(.28*n[t]+.72*r[i+3]/u)}}function le({positions:e,spans:n}){const o=new Float32Array(e.length);for(const{part:r,vertex:t}of n){const i=r.bounds,l=(i[0]+i[3])/2,u=(i[1]+i[4])/2,s=(i[2]+i[5])/2;let a=0,f=0,c=0,d=0,p=0,b=0;const z=3*(t+r.vertexCount);for(let m=t*3;m<z;m+=3){const h=e[m]-l,v=e[m+1]-u,g=e[m+2]-s;a+=h*h,f+=h*v,c+=h*g,d+=v*v,p+=v*g,b+=g*g}const y=new V(1,.8,.6);for(let m=0;m<9;m++){const{x:h,y:v,z:g}=y;y.set(a*h+f*v+c*g,f*h+d*v+p*g,c*h+p*v+b*g).normalize()}(r.id==="FJ1504"||r.id==="FJ1500")&&y.set(1,-.42,0).normalize();for(let m=3*t;m<z;m+=3)y.toArray(o,m)}return new G(o,3)}function fe(){const n=new Uint8Array(262144);let o=1523;for(let t=0;t<n.length;t++)o=Math.imul(o,1664525)+1013904223>>>0,n[t]=o>>>24;const r=new N(n,64,64,64);return r.format=O,r.wrapS=r.wrapT=r.wrapR=_,r.minFilter=T,r.magFilter=C,r.generateMipmaps=!0,r.needsUpdate=!0,r}const Z=e=>e==="muscular"||e==="donor-muscle";function ue(e,n,o){return new B({side:P,defines:{FIBRE:Z(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:n},clipAt:{value:o},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}const D=4*1024*1024,S=new Map;function R(e,n){S.delete(e);let o=n.byteLength;for(const r of S.values())o+=r.byteLength;for(const[r,t]of S){if(o<=D)break;o-=t.byteLength,S.delete(r)}n.byteLength<=D&&S.set(e,n)}function ee(e){const n=S.get(e);return n&&R(e,n),n}async function de(e,n,o,r,t,i,l){const u=e+"study/"+n+".bin",s=ee(u);if(s){t.aborted||i(L(s,o),"ready");return}const a=new AbortController,f=()=>a.abort();t.addEventListener("abort",f,{once:!0}),r?.quick&&k(e+"quick/"+n+".bin",a.signal).then(d=>{a.signal.aborted||i(L(d,o),"preview")}).catch(()=>{});let c=0;try{const d=await k(u,t,b=>{const z=Math.min(99,Math.floor(b*100/r.size));!t.aborted&&z>c&&l(c=z)});if(t.aborted)return;const p=L(d,o);i(p,"ready"),R(u,d)}finally{f(),t.removeEventListener("abort",f)}}export{ae as a,le as b,ue as c,de as d,se as e,k as f,ee as g,R as h,Z as i,oe as l,fe as m,ne as p,L as r,ce as s};
