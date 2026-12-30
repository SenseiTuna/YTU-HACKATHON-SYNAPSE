import{aD as O,$ as k,R as C,aE as T,b as P,l as _,D as B,V,N as q}from"./three.module-BBGLwnnz.js";import{_ as G}from"./atlas-J6eKCnWs.js";const Y=827542614;async function j(e,o,i){const r=new DataView(e);if(e.byteLength<8||r.getUint32(0,!0)!==Y)throw Error("Invalid offline layer");const t=8+r.getUint32(4,!0);if(t>e.byteLength)throw Error("Truncated layer header");const n=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,t-8))),f=n.flatMap(([,a])=>a).sort((a,l)=>a[0]-l[0]);let d=0;for(const[a,l,c]of f){if(![a,l,c].every(Number.isSafeInteger)||l<0||c<=0||a!==d||a+c>o)throw Error("Invalid layer slice");d=a+c}if(d!==o)throw Error("Incomplete offline layer");const s=new Uint8Array(o);for(const[a,l]of n){if(a!==""&&!/^[a-z][a-z0-9-]*$/.test(a))throw Error("Invalid local study ID");const c=a?new Uint8Array(await i(a)):new Uint8Array(e,t);for(const[u,p,b]of l){if(p+b>c.length)throw Error("Missing layer bytes");s.set(c.subarray(p,p+b),u)}}return s.buffer}const J=new Float32Array(1);new Uint32Array(J.buffer);const K=827542870;function W(e,o){return e.byteLength>=4&&new DataView(e).getUint32(0,!0),$(e)}function $(e,o){const i=new DataView(e);if((e.byteLength>=4?i.getUint32(0,!0):0)!==K)return e;if(e.byteLength<12)throw Error("Truncated mesh streams");const t=i.getUint32(4,!0),n=i.getUint32(8,!0),f=12+8*n,d=f+0;if(!n||d+t>e.byteLength)throw Error("Invalid mesh header");let s=0,a=0;for(let m=12,h=f;m<f;m+=8,h+=7){const v=i.getUint32(m,!0),g=i.getUint32(m+4,!0);s+=v,a+=g*(v>65535?4:2)}let l=d+t+s*10;if(l+=a,l!==e.byteLength)throw Error("Invalid mesh lengths");const c=new Uint8Array(e),u=new Uint8Array(t+s*10+a);u.set(c.subarray(d,d+t)),new DataView(u.buffer);let p=d+t,b=p+s*6,A=b+s*4,y=t;for(let m=12,h=f;m<f;m+=8,h+=7){const v=i.getUint32(m,!0),g=i.getUint32(m+4,!0);for(let w=0;w<3;w++){let x=0;for(let S=0,U=y+2*w;S<v;S++,U+=6)x=x+c[p+S]+(c[p+v+S]<<8)&65535,u[U]=x,u[U+1]=x>>>8;p+=v*2}y+=v*6;for(let w=0;w<4;w++){let x=0;for(let S=0;S<v;S++)u[y+4*S+w]=x=x+c[b++]&255}y+=v*4;const z=v>65535?4:2;{for(let w=0;w<z;w++)for(let x=0;x<g;x++)u[y+z*x+w]=c[A++];y+=g*z}}return u.buffer}async function R(e,o){return W(e)}const te=["skeletal","borrowed","cardiac","respiratory"],D=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function I(e,o){if(e.reduce((u,p)=>u+D(p),0)!==o.byteLength)throw Error("Incomplete layer");const r=new Float32Array(e.reduce((u,p)=>u+p.vertexCount*3,0)),t=new Int8Array(r.length),n=new Uint8Array(r.length/3),f=new Uint32Array(e.reduce((u,p)=>u+p.indexCount,0)),d=new DataView(o);let s=0,a=0,l=0;const c=e.map(u=>{const{vertexCount:p,bounds:b}=u,A={part:u,vertex:a,index:l};for(let m=0;m<p;m++){const h=s+p*6+m*4;for(let v=0;v<3;v++){const g=d.getUint16(s+m*6+v*2,!0)/65535;r[a*3+v]=b[v]+g*(b[v+3]-b[v]),t[a*3+v]=d.getInt8(h+v)}n[a++]=d.getUint8(h+3)}s+=p*10;let y=0;for(let m=0;m<u.indexCount;m++){if(p>65535?(y=y+d.getUint32(s,!0)>>>0,s+=4):(y=y+d.getUint16(s,!0)&65535,s+=2),y>=p)throw Error("Invalid index for "+u.id);f[l++]=A.vertex+y}return A});return{positions:r,normals:t,shade:n,indices:f,spans:c}}async function L(e,o,i){return H(await fetch(e,{signal:o}),o,i)}async function H(e,o,i){if(!e.ok)throw Error("Missing layer");if(e.body?.pipeThrough&&typeof DecompressionStream=="function"){let f=0;const s=(i&&typeof TransformStream=="function"?e.body.pipeThrough(new TransformStream({transform(l,c){i(f+=l.byteLength),c.enqueue(l)}})):e.body).pipeThrough(new DecompressionStream("gzip")),a=await new Response(s).arrayBuffer();if(o.aborted)throw new DOMException("Aborted","AbortError");return R(a)}const[{gunzipSync:r},t]=await Promise.all([G(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),e.arrayBuffer()]);if(o.aborted)throw new DOMException("Aborted","AbortError");const n=r(new Uint8Array(t));return R(n.buffer.slice(n.byteOffset,n.byteOffset+n.byteLength))}async function re(e,o,i){const r=await L(e,i),t=o.reduce((n,f)=>n+D(f),0);return r.byteLength===t?I(o,r):I(o,await j(r,t,n=>L(new URL("../study/"+n+".bin",e).href,i)))}function M(e,o){const i=new DataView(e).getUint32(0,!0),r=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,i))),t=new Set(o);if(!r.every(s=>t.delete(s.id))||t.size)throw Error("Wrong specimen");const n=new Map;for(const s of r)n.has(s.system)||n.set(s.system,[]),n.get(s.system).push(s);let f=4+i;const d=[...n].map(([s,a])=>{const l=f+a.reduce((u,p)=>u+D(p),0),c=I(a,e.slice(f,l));return f=l,{system:s,batch:c}});if(f!==e.byteLength)throw Error("Unexpected specimen length");return d}function ne({normals:e,shade:o,indices:i}){const r=new Float32Array(o.length*5);for(let t=0;t<i.length;t++){const n=i[t],f=i[t%3===2?t-2:t+1],d=e[3*f],s=e[3*f+1],a=e[3*f+2],l=(e[3*n]*d+e[3*n+1]*s+e[3*n+2]*a)/16129,c=Math.max(0,l-.43);r[5*n]+=c*d,r[5*n+1]+=c*s,r[5*n+2]+=c*a,r[5*n+3]+=c*o[f],r[5*n+4]+=c}for(let t=0;t<o.length;t++){const n=5*t,f=3*t,d=r[n+4];if(d<.1)continue;const s=e[f]+r[n],a=e[f+1]+r[n+1],l=e[f+2]+r[n+2],c=127/Math.max(1,Math.sqrt(s*s+a*a+l*l));e[f]=Math.round(s*c),e[f+1]=Math.round(a*c),e[f+2]=Math.round(l*c),o[t]=Math.round(.28*o[t]+.72*r[n+3]/d)}}function oe({positions:e,spans:o}){const i=new Float32Array(e.length);for(const{part:r,vertex:t}of o){const n=r.bounds,f=(n[0]+n[3])/2,d=(n[1]+n[4])/2,s=(n[2]+n[5])/2;let a=0,l=0,c=0,u=0,p=0,b=0;const A=3*(t+r.vertexCount);for(let m=t*3;m<A;m+=3){const h=e[m]-f,v=e[m+1]-d,g=e[m+2]-s;a+=h*h,l+=h*v,c+=h*g,u+=v*v,p+=v*g,b+=g*g}const y=new V(1,.8,.6);for(let m=0;m<9;m++){const{x:h,y:v,z:g}=y;y.set(a*h+l*v+c*g,l*h+u*v+p*g,c*h+p*v+b*g).normalize()}(r.id==="FJ1504"||r.id==="FJ1500")&&y.set(1,-.42,0).normalize();for(let m=3*t;m<A;m+=3)y.toArray(i,m)}return new q(i,3)}function ie(){const o=new Uint8Array(262144);let i=1523;for(let t=0;t<o.length;t++)i=Math.imul(i,1664525)+1013904223>>>0,o[t]=i>>>24;const r=new O(o,64,64,64);return r.format=k,r.wrapS=r.wrapT=r.wrapR=C,r.minFilter=T,r.magFilter=P,r.generateMipmaps=!0,r.needsUpdate=!0,r}const Q=e=>e==="muscular"||e==="donor-muscle";function ae(e,o,i){return new _({side:B,defines:{FIBRE:Q(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:o},clipAt:{value:i},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}const F=4*1024*1024,E=new Map;function N(e,o){E.delete(e);let i=o.byteLength;for(const r of E.values())i+=r.byteLength;for(const[r,t]of E){if(i<=F)break;i-=t.byteLength,E.delete(r)}o.byteLength<=F&&E.set(e,o)}function X(e){const o=E.get(e);return o&&N(e,o),o}async function se(e,o,i,r,t,n,f){const d=e+"study/"+o+".bin",s=X(d);if(s){t.aborted||n(M(s,i),"ready");return}const a=new AbortController,l=()=>a.abort();t.addEventListener("abort",l,{once:!0}),r?.quick&&L(e+"quick/"+o+".bin",a.signal).then(u=>{a.signal.aborted||n(M(u,i),"preview")}).catch(()=>{});let c=0;try{const u=await L(d,t,b=>{const A=Math.min(99,Math.floor(b*100/r.size));!t.aborted&&A>c&&f(c=A)});if(t.aborted)return;const p=M(u,i);n(p,"ready"),N(d,u)}finally{l(),t.removeEventListener("abort",l)}}export{oe as a,ae as b,se as c,X as d,H as e,L as f,D as g,j as h,Q as i,N as j,re as l,ie as m,te as p,M as r,ne as s,I as u};
