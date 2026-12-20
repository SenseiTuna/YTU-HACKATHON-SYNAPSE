import{d as L}from"./locale-C3ifjFX9.js";import{aq as M,ar as R,R as F,as as I,b as N,l as O,D,V as _,X as U}from"./three.module-TO73BsUg.js";import{_ as C}from"./atlas-4vgCJIns.js";const J=["skeletal","borrowed","cardiac","respiratory"],A=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function q(e,n){if(e.reduce((d,v)=>d+A(v),0)!==n.byteLength)throw Error("Incomplete layer");const t=new Float32Array(e.reduce((d,v)=>d+v.vertexCount*3,0)),i=new Int8Array(t.length),r=new Uint8Array(t.length/3),s=new Uint32Array(e.reduce((d,v)=>d+v.indexCount,0)),u=new DataView(n);let a=0,c=0,l=0;const f=e.map(d=>{const{vertexCount:v,bounds:g}=d,w={part:d,vertex:c,index:l};for(let m=0;m<v;m++){const b=a+v*6+m*4;for(let p=0;p<3;p++){const h=u.getUint16(a+m*6+p*2,!0)/65535;t[c*3+p]=g[p]+h*(g[p+3]-g[p]),i[c*3+p]=u.getInt8(b+p)}r[c++]=u.getUint8(b+3)}a+=v*10;let y=0;for(let m=0;m<d.indexCount;m++){if(v>65535?(y=y+u.getUint32(a,!0)>>>0,a+=4):(y=y+u.getUint16(a,!0)&65535,a+=2),y>=v)throw Error("Invalid index for "+d.id);s[l++]=w.vertex+y}return w});return{positions:t,normals:i,shade:r,indices:s,spans:f}}async function S(e,n,o){return B(await fetch(e,{signal:n}),n,o)}async function B(e,n,o){if(!e.ok)throw Error("Missing layer");if(e.body?.pipeThrough&&typeof DecompressionStream=="function"){let s=0;const a=(o&&typeof TransformStream=="function"?e.body.pipeThrough(new TransformStream({transform(l,f){o(s+=l.byteLength),f.enqueue(l)}})):e.body).pipeThrough(new DecompressionStream("gzip")),c=await new Response(a).arrayBuffer();if(n.aborted)throw new DOMException("Aborted","AbortError");return c}const[{gunzipSync:t},i]=await Promise.all([C(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),e.arrayBuffer()]);if(n.aborted)throw new DOMException("Aborted","AbortError");const r=t(new Uint8Array(i));return r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength)}async function K(e,n,o){return q(n,await S(e,o))}function z(e,n){const o=new DataView(e).getUint32(0,!0),t=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,o))),i=new Set(n);if(!t.every(a=>i.delete(a.id))||i.size)throw Error("Wrong specimen");const r=new Map;for(const a of t)r.has(a.system)||r.set(a.system,[]),r.get(a.system).push(a);let s=4+o;const u=[...r].map(([a,c])=>{const l=s+c.reduce((d,v)=>d+A(v),0),f=q(c,e.slice(s,l));return s=l,{system:a,batch:f}});if(s!==e.byteLength)throw Error("Unexpected specimen length");return u}var P={abdomen:{size:354196,quick:!0},"airways-male":{size:541653,quick:!0},aorta:{size:47314,quick:!1},"bowel-female":{size:229266,quick:!0},"brain-female":{size:535176,quick:!0},brain:{size:261060,quick:!0},"coronary-male":{size:450504,quick:!0},"deep-nuclei":{size:329920,quick:!0},elbow:{size:175073,quick:!1},"eye-female":{size:540089,quick:!0},frontal:{size:498898,quick:!0},"heart-cycle":{size:313847,quick:!1},"heart-male":{size:486955,quick:!0},heart:{size:501379,quick:!0},kidney:{size:348886,quick:!0},knee:{size:91991,quick:!1},"liver-female":{size:200910,quick:!0},lungs:{size:247145,quick:!0},parietal:{size:543240,quick:!0},"pelvis-female":{size:272155,quick:!0},"pelvis-male":{size:79604,quick:!1},"pharynx-male":{size:548439,quick:!0},"segments-left":{size:330084,quick:!0},"segments-right":{size:411990,quick:!0},shoulder:{size:141252,quick:!1},"temporal-occipital":{size:504013,quick:!0},urinary:{size:447012,quick:!0},"visual-pathway":{size:514552,quick:!0}};const W=new URL("anatomy/",L()).href,H=P;function X({normals:e,shade:n,indices:o}){const t=new Float32Array(n.length*5);for(let i=0;i<o.length;i++){const r=o[i],s=o[i%3===2?i-2:i+1],u=e[3*s],a=e[3*s+1],c=e[3*s+2],l=(e[3*r]*u+e[3*r+1]*a+e[3*r+2]*c)/16129,f=Math.max(0,l-.43);t[5*r]+=f*u,t[5*r+1]+=f*a,t[5*r+2]+=f*c,t[5*r+3]+=f*n[s],t[5*r+4]+=f}for(let i=0;i<n.length;i++){const r=5*i,s=3*i,u=t[r+4];if(u<.1)continue;const a=e[s]+t[r],c=e[s+1]+t[r+1],l=e[s+2]+t[r+2],f=127/Math.max(1,Math.sqrt(a*a+c*c+l*l));e[s]=Math.round(a*f),e[s+1]=Math.round(c*f),e[s+2]=Math.round(l*f),n[i]=Math.round(.28*n[i]+.72*t[r+3]/u)}}function Q({positions:e,spans:n}){const o=new Float32Array(e.length);for(const{part:t,vertex:i}of n){const r=t.bounds,s=(r[0]+r[3])/2,u=(r[1]+r[4])/2,a=(r[2]+r[5])/2;let c=0,l=0,f=0,d=0,v=0,g=0;const w=3*(i+t.vertexCount);for(let m=i*3;m<w;m+=3){const b=e[m]-s,p=e[m+1]-u,h=e[m+2]-a;c+=b*b,l+=b*p,f+=b*h,d+=p*p,v+=p*h,g+=h*h}const y=new _(1,.8,.6);for(let m=0;m<9;m++){const{x:b,y:p,z:h}=y;y.set(c*b+l*p+f*h,l*b+d*p+v*h,f*b+v*p+g*h).normalize()}(t.id==="FJ1504"||t.id==="FJ1500")&&y.set(1,-.42,0).normalize();for(let m=3*i;m<w;m+=3)y.toArray(o,m)}return new U(o,3)}function Z(){const n=new Uint8Array(262144);let o=1523;for(let i=0;i<n.length;i++)o=Math.imul(o,1664525)+1013904223>>>0,n[i]=o>>>24;const t=new M(n,64,64,64);return t.format=R,t.wrapS=t.wrapT=t.wrapR=F,t.minFilter=I,t.magFilter=N,t.generateMipmaps=!0,t.needsUpdate=!0,t}const T=e=>e==="muscular"||e==="donor-muscle";function $(e,n,o){return new O({side:D,defines:{FIBRE:T(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:n},clipAt:{value:o},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}const k=4*1024*1024,x=new Map;function E(e,n){x.delete(e);let o=n.byteLength;for(const t of x.values())o+=t.byteLength;for(const[t,i]of x){if(o<=k)break;o-=i.byteLength,x.delete(t)}n.byteLength<=k&&x.set(e,n)}function V(e){const n=x.get(e);return n&&E(e,n),n}async function ee(e,n,o,t,i,r,s){const u=e+"study/"+n+".bin",a=V(u);if(a){i.aborted||r(z(a,o),"ready");return}const c=new AbortController,l=()=>c.abort();i.addEventListener("abort",l,{once:!0}),t?.quick&&S(e+"quick/"+n+".bin",c.signal).then(d=>{c.signal.aborted||r(z(d,o),"preview")}).catch(()=>{});let f=0;try{const d=await S(u,i,g=>{const w=Math.min(99,Math.floor(g*100/t.size));!i.aborted&&w>f&&s(f=w)});if(i.aborted)return;const v=z(d,o);r(v,"ready"),E(u,d)}finally{l(),i.removeEventListener("abort",l)}}export{W as a,Q as b,$ as c,ee as d,H as e,S as f,V as g,E as h,T as i,K as l,Z as m,J as p,z as r,X as s};
