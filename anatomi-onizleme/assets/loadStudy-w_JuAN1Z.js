import{d as U}from"./locale-C3ifjFX9.js";import{aA as I,aB as M,R,aC as D,b as N,l as F,D as O,V as _,N as C}from"./three.module-B-74k3bd.js";import{_ as T}from"./atlas-DRQb7M3o.js";const B=827542614;async function P(e,i,a){const r=new DataView(e);if(e.byteLength<8||r.getUint32(0,!0)!==B)throw Error("Invalid offline layer");const t=8+r.getUint32(4,!0);if(t>e.byteLength)throw Error("Truncated layer header");const n=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,t-8))),l=n.flatMap(([,o])=>o).sort((o,f)=>o[0]-f[0]);let m=0;for(const[o,f,u]of l){if(![o,f,u].every(Number.isSafeInteger)||f<0||u<=0||o!==m||o+u>i)throw Error("Invalid layer slice");m=o+u}if(m!==i)throw Error("Incomplete offline layer");const s=new Uint8Array(i);for(const[o,f]of n){if(o!==""&&!/^[a-z][a-z0-9-]*$/.test(o))throw Error("Invalid local study ID");const u=o?new Uint8Array(await a(o)):new Uint8Array(e,t);for(const[v,c,h]of f){if(c+h>u.length)throw Error("Missing layer bytes");s.set(u.subarray(c,c+h),v)}}return s.buffer}const V=827542870;function E(e){const i=new DataView(e);if(e.byteLength<4||i.getUint32(0,!0)!==V)return e;if(e.byteLength<12)throw Error("Truncated mesh streams");const a=i.getUint32(4,!0),r=i.getUint32(8,!0),t=12+8*r;if(!r||t+a>e.byteLength)throw Error("Invalid mesh header");let n=0,l=0;for(let c=12;c<t;c+=8){const h=i.getUint32(c,!0);n+=h,l+=i.getUint32(c+4,!0)*(h>65535?4:2)}if(t+a+n*10+l!==e.byteLength)throw Error("Invalid mesh lengths");const m=new Uint8Array(e),s=new Uint8Array(e.byteLength-t);s.set(m.subarray(t,t+a));let o=t+a,f=o+n*6,u=f+n*4,v=a;for(let c=12;c<t;c+=8){const h=i.getUint32(c,!0),w=i.getUint32(c+4,!0);for(let d=0;d<3;d++){let y=0;for(let p=0,b=v+2*d;p<h;p++,b+=6)y=y+m[o+p]+(m[o+h+p]<<8)&65535,s[b]=y,s[b+1]=y>>>8;o+=h*2}v+=h*6;for(let d=0;d<4;d++){let y=0;for(let p=0;p<h;p++)s[v+4*p+d]=y=y+m[f++]&255}v+=h*4;const g=h>65535?4:2;for(let d=0;d<g;d++)for(let y=0;y<w;y++)s[v+g*y+d]=m[u++];v+=w*g}return s.buffer}const $=["skeletal","borrowed","cardiac","respiratory"],k=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function S(e,i){if(e.reduce((v,c)=>v+k(c),0)!==i.byteLength)throw Error("Incomplete layer");const r=new Float32Array(e.reduce((v,c)=>v+c.vertexCount*3,0)),t=new Int8Array(r.length),n=new Uint8Array(r.length/3),l=new Uint32Array(e.reduce((v,c)=>v+c.indexCount,0)),m=new DataView(i);let s=0,o=0,f=0;const u=e.map(v=>{const{vertexCount:c,bounds:h}=v,w={part:v,vertex:o,index:f};for(let d=0;d<c;d++){const y=s+c*6+d*4;for(let p=0;p<3;p++){const b=m.getUint16(s+d*6+p*2,!0)/65535;r[o*3+p]=h[p]+b*(h[p+3]-h[p]),t[o*3+p]=m.getInt8(y+p)}n[o++]=m.getUint8(y+3)}s+=c*10;let g=0;for(let d=0;d<v.indexCount;d++){if(c>65535?(g=g+m.getUint32(s,!0)>>>0,s+=4):(g=g+m.getUint16(s,!0)&65535,s+=2),g>=c)throw Error("Invalid index for "+v.id);l[f++]=w.vertex+g}return w});return{positions:r,normals:t,shade:n,indices:l,spans:u}}async function z(e,i,a){return G(await fetch(e,{signal:i}),i,a)}async function G(e,i,a){if(!e.ok)throw Error("Missing layer");if(e.body?.pipeThrough&&typeof DecompressionStream=="function"){let l=0;const s=(a&&typeof TransformStream=="function"?e.body.pipeThrough(new TransformStream({transform(f,u){a(l+=f.byteLength),u.enqueue(f)}})):e.body).pipeThrough(new DecompressionStream("gzip")),o=await new Response(s).arrayBuffer();if(i.aborted)throw new DOMException("Aborted","AbortError");return E(o)}const[{gunzipSync:r},t]=await Promise.all([T(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),e.arrayBuffer()]);if(i.aborted)throw new DOMException("Aborted","AbortError");const n=r(new Uint8Array(t));return E(n.buffer.slice(n.byteOffset,n.byteOffset+n.byteLength))}async function Q(e,i,a){const r=await z(e,a),t=i.reduce((n,l)=>n+k(l),0);return r.byteLength===t?S(i,r):S(i,await P(r,t,n=>z(new URL("../study/"+n+".bin",e).href,a)))}function A(e,i){const a=new DataView(e).getUint32(0,!0),r=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,a))),t=new Set(i);if(!r.every(s=>t.delete(s.id))||t.size)throw Error("Wrong specimen");const n=new Map;for(const s of r)n.has(s.system)||n.set(s.system,[]),n.get(s.system).push(s);let l=4+a;const m=[...n].map(([s,o])=>{const f=l+o.reduce((v,c)=>v+k(c),0),u=S(o,e.slice(l,f));return l=f,{system:s,batch:u}});if(l!==e.byteLength)throw Error("Unexpected specimen length");return m}var Y={abdomen:{size:354196,quick:!0},"airways-male":{size:541653,quick:!0},aorta:{size:47314,quick:!1},"bowel-female":{size:229266,quick:!0},"brain-female":{size:535176,quick:!0},brain:{size:261060,quick:!0},"coronary-male":{size:450504,quick:!0},"deep-nuclei":{size:329920,quick:!0},elbow:{size:175073,quick:!1},"eye-female":{size:540089,quick:!0},frontal:{size:498898,quick:!0},"heart-cycle":{size:313847,quick:!1},"heart-male":{size:486955,quick:!0},heart:{size:501379,quick:!0},kidney:{size:348886,quick:!0},knee:{size:91991,quick:!1},"liver-female":{size:200910,quick:!0},lungs:{size:247145,quick:!0},parietal:{size:543240,quick:!0},"pelvis-female":{size:272155,quick:!0},"pelvis-male":{size:79604,quick:!1},"pharynx-male":{size:548439,quick:!0},"segments-left":{size:330084,quick:!0},"segments-right":{size:411990,quick:!0},shoulder:{size:141252,quick:!1},"temporal-occipital":{size:504013,quick:!0},urinary:{size:447012,quick:!0},"visual-pathway":{size:514552,quick:!0}};const X=new URL("anatomy/",U()).href,Z=Y;function ee({normals:e,shade:i,indices:a}){const r=new Float32Array(i.length*5);for(let t=0;t<a.length;t++){const n=a[t],l=a[t%3===2?t-2:t+1],m=e[3*l],s=e[3*l+1],o=e[3*l+2],f=(e[3*n]*m+e[3*n+1]*s+e[3*n+2]*o)/16129,u=Math.max(0,f-.43);r[5*n]+=u*m,r[5*n+1]+=u*s,r[5*n+2]+=u*o,r[5*n+3]+=u*i[l],r[5*n+4]+=u}for(let t=0;t<i.length;t++){const n=5*t,l=3*t,m=r[n+4];if(m<.1)continue;const s=e[l]+r[n],o=e[l+1]+r[n+1],f=e[l+2]+r[n+2],u=127/Math.max(1,Math.sqrt(s*s+o*o+f*f));e[l]=Math.round(s*u),e[l+1]=Math.round(o*u),e[l+2]=Math.round(f*u),i[t]=Math.round(.28*i[t]+.72*r[n+3]/m)}}function te({positions:e,spans:i}){const a=new Float32Array(e.length);for(const{part:r,vertex:t}of i){const n=r.bounds,l=(n[0]+n[3])/2,m=(n[1]+n[4])/2,s=(n[2]+n[5])/2;let o=0,f=0,u=0,v=0,c=0,h=0;const w=3*(t+r.vertexCount);for(let d=t*3;d<w;d+=3){const y=e[d]-l,p=e[d+1]-m,b=e[d+2]-s;o+=y*y,f+=y*p,u+=y*b,v+=p*p,c+=p*b,h+=b*b}const g=new _(1,.8,.6);for(let d=0;d<9;d++){const{x:y,y:p,z:b}=g;g.set(o*y+f*p+u*b,f*y+v*p+c*b,u*y+c*p+h*b).normalize()}(r.id==="FJ1504"||r.id==="FJ1500")&&g.set(1,-.42,0).normalize();for(let d=3*t;d<w;d+=3)g.toArray(a,d)}return new C(a,3)}function re(){const i=new Uint8Array(262144);let a=1523;for(let t=0;t<i.length;t++)a=Math.imul(a,1664525)+1013904223>>>0,i[t]=a>>>24;const r=new I(i,64,64,64);return r.format=M,r.wrapS=r.wrapT=r.wrapR=R,r.minFilter=D,r.magFilter=N,r.generateMipmaps=!0,r.needsUpdate=!0,r}const J=e=>e==="muscular"||e==="donor-muscle";function ie(e,i,a){return new F({side:O,defines:{FIBRE:J(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:i},clipAt:{value:a},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}const q=4*1024*1024,x=new Map;function L(e,i){x.delete(e);let a=i.byteLength;for(const r of x.values())a+=r.byteLength;for(const[r,t]of x){if(a<=q)break;a-=t.byteLength,x.delete(r)}i.byteLength<=q&&x.set(e,i)}function j(e){const i=x.get(e);return i&&L(e,i),i}async function ne(e,i,a,r,t,n,l){const m=e+"study/"+i+".bin",s=j(m);if(s){t.aborted||n(A(s,a),"ready");return}const o=new AbortController,f=()=>o.abort();t.addEventListener("abort",f,{once:!0}),r?.quick&&z(e+"quick/"+i+".bin",o.signal).then(v=>{o.signal.aborted||n(A(v,a),"preview")}).catch(()=>{});let u=0;try{const v=await z(m,t,h=>{const w=Math.min(99,Math.floor(h*100/r.size));!t.aborted&&w>u&&l(u=w)});if(t.aborted)return;const c=A(v,a);n(c,"ready"),L(m,v)}finally{f(),t.removeEventListener("abort",f)}}export{X as a,te as b,ie as c,ne as d,Z as e,z as f,j as g,L as h,J as i,Q as l,re as m,$ as p,A as r,ee as s};
