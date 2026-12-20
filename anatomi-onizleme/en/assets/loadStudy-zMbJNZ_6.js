import{d as D}from"./locale-BsH3zzqR.js";import{aC as R,X as N,R as F,aD as O,b as _,l as C,D as T,V as B,Y as P}from"./three.module-C5Qs0Ch2.js";import{_ as V}from"./atlas-BP69tMCv.js";const Y=827542614;async function G(e,n,o){const r=new DataView(e);if(e.byteLength<8||r.getUint32(0,!0)!==Y)throw Error("Invalid offline layer");const t=8+r.getUint32(4,!0);if(t>e.byteLength)throw Error("Truncated layer header");const i=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,t-8))),c=i.flatMap(([,a])=>a).sort((a,f)=>a[0]-f[0]);let d=0;for(const[a,f,s]of c){if(![a,f,s].every(Number.isSafeInteger)||f<0||s<=0||a!==d||a+s>n)throw Error("Invalid layer slice");d=a+s}if(d!==n)throw Error("Incomplete offline layer");const l=new Uint8Array(n);for(const[a,f]of i){if(a!==""&&!/^[a-z][a-z0-9-]*$/.test(a))throw Error("Invalid local study ID");const s=a?new Uint8Array(await o(a)):new Uint8Array(e,t);for(const[m,v,w]of f){if(v+w>s.length)throw Error("Missing layer bytes");l.set(s.subarray(v,v+w),m)}}return l.buffer}const J=827542870;function U(e,n){return j(e)}function j(e,n){const o=new DataView(e);if((e.byteLength>=4?o.getUint32(0,!0):0)!==J)return e;if(e.byteLength<12)throw Error("Truncated mesh streams");const t=o.getUint32(4,!0),i=o.getUint32(8,!0),c=12+8*i;if(!i||c+t>e.byteLength)throw Error("Invalid mesh header");let d=0,l=0;for(let h=12;h<c;h+=8){const u=o.getUint32(h,!0),g=o.getUint32(h+4,!0);d+=u,l+=g*(u>65535?4:2)}let a=c+t+d*10;if(a+=l,a!==e.byteLength)throw Error("Invalid mesh lengths");const f=new Uint8Array(e),s=new Uint8Array(t+d*10+l);s.set(f.subarray(c,c+t)),new DataView(s.buffer);let m=c+t,v=m+d*6,w=v+d*4,b=t;for(let h=12;h<c;h+=8){const u=o.getUint32(h,!0),g=o.getUint32(h+4,!0);for(let y=0;y<3;y++){let x=0;for(let z=0,k=b+2*y;z<u;z++,k+=6)x=x+f[m+z]+(f[m+u+z]<<8)&65535,s[k]=x,s[k+1]=x>>>8;m+=u*2}b+=u*6;for(let y=0;y<4;y++){let x=0;for(let z=0;z<u;z++)s[b+4*z+y]=x=x+f[v++]&255}b+=u*4;const p=u>65535?4:2;for(let y=0;y<p;y++)for(let x=0;x<g;x++)s[b+p*x+y]=f[w++];b+=g*p}return s.buffer}const ee=["skeletal","borrowed","cardiac","respiratory"],L=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function q(e,n){if(e.reduce((m,v)=>m+L(v),0)!==n.byteLength)throw Error("Incomplete layer");const r=new Float32Array(e.reduce((m,v)=>m+v.vertexCount*3,0)),t=new Int8Array(r.length),i=new Uint8Array(r.length/3),c=new Uint32Array(e.reduce((m,v)=>m+v.indexCount,0)),d=new DataView(n);let l=0,a=0,f=0;const s=e.map(m=>{const{vertexCount:v,bounds:w}=m,b={part:m,vertex:a,index:f};for(let u=0;u<v;u++){const g=l+v*6+u*4;for(let p=0;p<3;p++){const y=d.getUint16(l+u*6+p*2,!0)/65535;r[a*3+p]=w[p]+y*(w[p+3]-w[p]),t[a*3+p]=d.getInt8(g+p)}i[a++]=d.getUint8(g+3)}l+=v*10;let h=0;for(let u=0;u<m.indexCount;u++){if(v>65535?(h=h+d.getUint32(l,!0)>>>0,l+=4):(h=h+d.getUint16(l,!0)&65535,l+=2),h>=v)throw Error("Invalid index for "+m.id);c[f++]=b.vertex+h}return b});return{positions:r,normals:t,shade:i,indices:c,spans:s}}async function A(e,n,o){return K(await fetch(e,{signal:n}),n,o)}async function K(e,n,o){if(!e.ok)throw Error("Missing layer");if(e.body?.pipeThrough&&typeof DecompressionStream=="function"){let c=0;const l=(o&&typeof TransformStream=="function"?e.body.pipeThrough(new TransformStream({transform(f,s){o(c+=f.byteLength),s.enqueue(f)}})):e.body).pipeThrough(new DecompressionStream("gzip")),a=await new Response(l).arrayBuffer();if(n.aborted)throw new DOMException("Aborted","AbortError");return U(a)}const[{gunzipSync:r},t]=await Promise.all([V(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),e.arrayBuffer()]);if(n.aborted)throw new DOMException("Aborted","AbortError");const i=r(new Uint8Array(t));return U(i.buffer.slice(i.byteOffset,i.byteOffset+i.byteLength))}async function te(e,n,o){const r=await A(e,o),t=n.reduce((i,c)=>i+L(c),0);return r.byteLength===t?q(n,r):q(n,await G(r,t,i=>A(new URL("../study/"+i+".bin",e).href,o)))}function E(e,n){const o=new DataView(e).getUint32(0,!0),r=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,o))),t=new Set(n);if(!r.every(l=>t.delete(l.id))||t.size)throw Error("Wrong specimen");const i=new Map;for(const l of r)i.has(l.system)||i.set(l.system,[]),i.get(l.system).push(l);let c=4+o;const d=[...i].map(([l,a])=>{const f=c+a.reduce((m,v)=>m+L(v),0),s=q(a,e.slice(c,f));return c=f,{system:l,batch:s}});if(c!==e.byteLength)throw Error("Unexpected specimen length");return d}var W={abdomen:{size:354196,quick:!0},"airways-male":{size:541653,quick:!0},aorta:{size:47314,quick:!1},"bowel-female":{size:229266,quick:!0},"brain-female":{size:535176,quick:!0},brain:{size:261060,quick:!0},"coronary-male":{size:450504,quick:!0},"deep-nuclei":{size:329920,quick:!0},elbow:{size:175073,quick:!1},"eye-female":{size:540089,quick:!0},frontal:{size:498898,quick:!0},"heart-cycle":{size:313847,quick:!1},"heart-male":{size:486955,quick:!0},heart:{size:501379,quick:!0},kidney:{size:348886,quick:!0},knee:{size:91991,quick:!1},"liver-female":{size:200910,quick:!0},lungs:{size:247145,quick:!0},parietal:{size:543240,quick:!0},"pelvis-female":{size:272155,quick:!0},"pelvis-male":{size:79604,quick:!1},"pharynx-male":{size:548439,quick:!0},"segments-left":{size:330084,quick:!0},"segments-right":{size:411990,quick:!0},shoulder:{size:141252,quick:!1},"temporal-occipital":{size:504013,quick:!0},urinary:{size:447012,quick:!0},"visual-pathway":{size:514552,quick:!0}};const re=new URL("anatomy/",D()).href,ie=W;function ne({normals:e,shade:n,indices:o}){const r=new Float32Array(n.length*5);for(let t=0;t<o.length;t++){const i=o[t],c=o[t%3===2?t-2:t+1],d=e[3*c],l=e[3*c+1],a=e[3*c+2],f=(e[3*i]*d+e[3*i+1]*l+e[3*i+2]*a)/16129,s=Math.max(0,f-.43);r[5*i]+=s*d,r[5*i+1]+=s*l,r[5*i+2]+=s*a,r[5*i+3]+=s*n[c],r[5*i+4]+=s}for(let t=0;t<n.length;t++){const i=5*t,c=3*t,d=r[i+4];if(d<.1)continue;const l=e[c]+r[i],a=e[c+1]+r[i+1],f=e[c+2]+r[i+2],s=127/Math.max(1,Math.sqrt(l*l+a*a+f*f));e[c]=Math.round(l*s),e[c+1]=Math.round(a*s),e[c+2]=Math.round(f*s),n[t]=Math.round(.28*n[t]+.72*r[i+3]/d)}}function oe({positions:e,spans:n}){const o=new Float32Array(e.length);for(const{part:r,vertex:t}of n){const i=r.bounds,c=(i[0]+i[3])/2,d=(i[1]+i[4])/2,l=(i[2]+i[5])/2;let a=0,f=0,s=0,m=0,v=0,w=0;const b=3*(t+r.vertexCount);for(let u=t*3;u<b;u+=3){const g=e[u]-c,p=e[u+1]-d,y=e[u+2]-l;a+=g*g,f+=g*p,s+=g*y,m+=p*p,v+=p*y,w+=y*y}const h=new B(1,.8,.6);for(let u=0;u<9;u++){const{x:g,y:p,z:y}=h;h.set(a*g+f*p+s*y,f*g+m*p+v*y,s*g+v*p+w*y).normalize()}(r.id==="FJ1504"||r.id==="FJ1500")&&h.set(1,-.42,0).normalize();for(let u=3*t;u<b;u+=3)h.toArray(o,u)}return new P(o,3)}function ae(){const n=new Uint8Array(262144);let o=1523;for(let t=0;t<n.length;t++)o=Math.imul(o,1664525)+1013904223>>>0,n[t]=o>>>24;const r=new R(n,64,64,64);return r.format=N,r.wrapS=r.wrapT=r.wrapR=F,r.minFilter=O,r.magFilter=_,r.generateMipmaps=!0,r.needsUpdate=!0,r}const H=e=>e==="muscular"||e==="donor-muscle";function se(e,n,o){return new C({side:T,defines:{FIBRE:H(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:n},clipAt:{value:o},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}const I=4*1024*1024,S=new Map;function M(e,n){S.delete(e);let o=n.byteLength;for(const r of S.values())o+=r.byteLength;for(const[r,t]of S){if(o<=I)break;o-=t.byteLength,S.delete(r)}n.byteLength<=I&&S.set(e,n)}function X(e){const n=S.get(e);return n&&M(e,n),n}async function ce(e,n,o,r,t,i,c){const d=e+"study/"+n+".bin",l=X(d);if(l){t.aborted||i(E(l,o),"ready");return}const a=new AbortController,f=()=>a.abort();t.addEventListener("abort",f,{once:!0}),r?.quick&&A(e+"quick/"+n+".bin",a.signal).then(m=>{a.signal.aborted||i(E(m,o),"preview")}).catch(()=>{});let s=0;try{const m=await A(d,t,w=>{const b=Math.min(99,Math.floor(w*100/r.size));!t.aborted&&b>s&&c(s=b)});if(t.aborted)return;const v=E(m,o);i(v,"ready"),M(d,m)}finally{f(),t.removeEventListener("abort",f)}}export{re as a,oe as b,se as c,ce as d,ie as e,A as f,X as g,M as h,H as i,te as l,ae as m,ee as p,E as r,ne as s};
