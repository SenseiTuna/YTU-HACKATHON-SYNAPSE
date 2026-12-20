import{d as L}from"./locale-C3ifjFX9.js";import{au as I,av as M,R,aw as U,b as D,l as N,D as F,V as O,z as _}from"./three.module-B7vGblO9.js";import{_ as C}from"./atlas-CufQqZq8.js";const T=827542614;async function B(e,n,a){const t=new DataView(e);if(e.byteLength<8||t.getUint32(0,!0)!==T)throw Error("Invalid offline layer");const i=8+t.getUint32(4,!0);if(i>e.byteLength)throw Error("Truncated layer header");const r=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,i-8))),l=r.flatMap(([,o])=>o).sort((o,f)=>o[0]-f[0]);let u=0;for(const[o,f,c]of l){if(![o,f,c].every(Number.isSafeInteger)||f<0||c<=0||o!==u||o+c>n)throw Error("Invalid layer slice");u=o+c}if(u!==n)throw Error("Incomplete offline layer");const s=new Uint8Array(n);for(const[o,f]of r){if(o!==""&&!/^[a-z][a-z0-9-]*$/.test(o))throw Error("Invalid local study ID");const c=o?new Uint8Array(await a(o)):new Uint8Array(e,i);for(const[m,d,y]of f){if(d+y>c.length)throw Error("Missing layer bytes");s.set(c.subarray(d,d+y),m)}}return s.buffer}const W=["skeletal","borrowed","cardiac","respiratory"],k=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function A(e,n){if(e.reduce((m,d)=>m+k(d),0)!==n.byteLength)throw Error("Incomplete layer");const t=new Float32Array(e.reduce((m,d)=>m+d.vertexCount*3,0)),i=new Int8Array(t.length),r=new Uint8Array(t.length/3),l=new Uint32Array(e.reduce((m,d)=>m+d.indexCount,0)),u=new DataView(n);let s=0,o=0,f=0;const c=e.map(m=>{const{vertexCount:d,bounds:y}=m,w={part:m,vertex:o,index:f};for(let v=0;v<d;v++){const b=s+d*6+v*4;for(let p=0;p<3;p++){const g=u.getUint16(s+v*6+p*2,!0)/65535;t[o*3+p]=y[p]+g*(y[p+3]-y[p]),i[o*3+p]=u.getInt8(b+p)}r[o++]=u.getUint8(b+3)}s+=d*10;let h=0;for(let v=0;v<m.indexCount;v++){if(d>65535?(h=h+u.getUint32(s,!0)>>>0,s+=4):(h=h+u.getUint16(s,!0)&65535,s+=2),h>=d)throw Error("Invalid index for "+m.id);l[f++]=w.vertex+h}return w});return{positions:t,normals:i,shade:r,indices:l,spans:c}}async function z(e,n,a){return P(await fetch(e,{signal:n}),n,a)}async function P(e,n,a){if(!e.ok)throw Error("Missing layer");if(e.body?.pipeThrough&&typeof DecompressionStream=="function"){let l=0;const s=(a&&typeof TransformStream=="function"?e.body.pipeThrough(new TransformStream({transform(f,c){a(l+=f.byteLength),c.enqueue(f)}})):e.body).pipeThrough(new DecompressionStream("gzip")),o=await new Response(s).arrayBuffer();if(n.aborted)throw new DOMException("Aborted","AbortError");return o}const[{gunzipSync:t},i]=await Promise.all([C(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),e.arrayBuffer()]);if(n.aborted)throw new DOMException("Aborted","AbortError");const r=t(new Uint8Array(i));return r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength)}async function H(e,n,a){const t=await z(e,a),i=n.reduce((r,l)=>r+k(l),0);return t.byteLength===i?A(n,t):A(n,await B(t,i,r=>z(new URL("../study/"+r+".bin",e).href,a)))}function S(e,n){const a=new DataView(e).getUint32(0,!0),t=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,a))),i=new Set(n);if(!t.every(s=>i.delete(s.id))||i.size)throw Error("Wrong specimen");const r=new Map;for(const s of t)r.has(s.system)||r.set(s.system,[]),r.get(s.system).push(s);let l=4+a;const u=[...r].map(([s,o])=>{const f=l+o.reduce((m,d)=>m+k(d),0),c=A(o,e.slice(l,f));return l=f,{system:s,batch:c}});if(l!==e.byteLength)throw Error("Unexpected specimen length");return u}var V={abdomen:{size:354196,quick:!0},"airways-male":{size:541653,quick:!0},aorta:{size:47314,quick:!1},"bowel-female":{size:229266,quick:!0},"brain-female":{size:535176,quick:!0},brain:{size:261060,quick:!0},"coronary-male":{size:450504,quick:!0},"deep-nuclei":{size:329920,quick:!0},elbow:{size:175073,quick:!1},"eye-female":{size:540089,quick:!0},frontal:{size:498898,quick:!0},"heart-cycle":{size:313847,quick:!1},"heart-male":{size:486955,quick:!0},heart:{size:501379,quick:!0},kidney:{size:348886,quick:!0},knee:{size:91991,quick:!1},"liver-female":{size:200910,quick:!0},lungs:{size:247145,quick:!0},parietal:{size:543240,quick:!0},"pelvis-female":{size:272155,quick:!0},"pelvis-male":{size:79604,quick:!1},"pharynx-male":{size:548439,quick:!0},"segments-left":{size:330084,quick:!0},"segments-right":{size:411990,quick:!0},shoulder:{size:141252,quick:!1},"temporal-occipital":{size:504013,quick:!0},urinary:{size:447012,quick:!0},"visual-pathway":{size:514552,quick:!0}};const $=new URL("anatomy/",L()).href,Q=V;function X({normals:e,shade:n,indices:a}){const t=new Float32Array(n.length*5);for(let i=0;i<a.length;i++){const r=a[i],l=a[i%3===2?i-2:i+1],u=e[3*l],s=e[3*l+1],o=e[3*l+2],f=(e[3*r]*u+e[3*r+1]*s+e[3*r+2]*o)/16129,c=Math.max(0,f-.43);t[5*r]+=c*u,t[5*r+1]+=c*s,t[5*r+2]+=c*o,t[5*r+3]+=c*n[l],t[5*r+4]+=c}for(let i=0;i<n.length;i++){const r=5*i,l=3*i,u=t[r+4];if(u<.1)continue;const s=e[l]+t[r],o=e[l+1]+t[r+1],f=e[l+2]+t[r+2],c=127/Math.max(1,Math.sqrt(s*s+o*o+f*f));e[l]=Math.round(s*c),e[l+1]=Math.round(o*c),e[l+2]=Math.round(f*c),n[i]=Math.round(.28*n[i]+.72*t[r+3]/u)}}function Z({positions:e,spans:n}){const a=new Float32Array(e.length);for(const{part:t,vertex:i}of n){const r=t.bounds,l=(r[0]+r[3])/2,u=(r[1]+r[4])/2,s=(r[2]+r[5])/2;let o=0,f=0,c=0,m=0,d=0,y=0;const w=3*(i+t.vertexCount);for(let v=i*3;v<w;v+=3){const b=e[v]-l,p=e[v+1]-u,g=e[v+2]-s;o+=b*b,f+=b*p,c+=b*g,m+=p*p,d+=p*g,y+=g*g}const h=new O(1,.8,.6);for(let v=0;v<9;v++){const{x:b,y:p,z:g}=h;h.set(o*b+f*p+c*g,f*b+m*p+d*g,c*b+d*p+y*g).normalize()}(t.id==="FJ1504"||t.id==="FJ1500")&&h.set(1,-.42,0).normalize();for(let v=3*i;v<w;v+=3)h.toArray(a,v)}return new _(a,3)}function ee(){const n=new Uint8Array(262144);let a=1523;for(let i=0;i<n.length;i++)a=Math.imul(a,1664525)+1013904223>>>0,n[i]=a>>>24;const t=new I(n,64,64,64);return t.format=M,t.wrapS=t.wrapT=t.wrapR=R,t.minFilter=U,t.magFilter=D,t.generateMipmaps=!0,t.needsUpdate=!0,t}const G=e=>e==="muscular"||e==="donor-muscle";function te(e,n,a){return new N({side:F,defines:{FIBRE:G(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:n},clipAt:{value:a},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}const E=4*1024*1024,x=new Map;function q(e,n){x.delete(e);let a=n.byteLength;for(const t of x.values())a+=t.byteLength;for(const[t,i]of x){if(a<=E)break;a-=i.byteLength,x.delete(t)}n.byteLength<=E&&x.set(e,n)}function Y(e){const n=x.get(e);return n&&q(e,n),n}async function ie(e,n,a,t,i,r,l){const u=e+"study/"+n+".bin",s=Y(u);if(s){i.aborted||r(S(s,a),"ready");return}const o=new AbortController,f=()=>o.abort();i.addEventListener("abort",f,{once:!0}),t?.quick&&z(e+"quick/"+n+".bin",o.signal).then(m=>{o.signal.aborted||r(S(m,a),"preview")}).catch(()=>{});let c=0;try{const m=await z(u,i,y=>{const w=Math.min(99,Math.floor(y*100/t.size));!i.aborted&&w>c&&l(c=w)});if(i.aborted)return;const d=S(m,a);r(d,"ready"),q(u,m)}finally{f(),i.removeEventListener("abort",f)}}export{$ as a,Z as b,te as c,ie as d,Q as e,z as f,Y as g,q as h,G as i,H as l,ee as m,W as p,S as r,X as s};
