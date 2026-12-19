import{_ as S}from"./atlas-CkqzVI-H.js";import{c as z}from"./locale-BoYFRFRa.js";import{ac as E,ad as R,R as F,ae as I,b as M,l as O,D as N,V as D,Y as L}from"./three.module-CrR4XpGj.js";const B=["skeletal","borrowed","cardiac","respiratory"],y=e=>e.vertexCount*10+e.indexCount*(e.vertexCount>65535?4:2);function A(e,n){if(e.reduce((p,u)=>p+y(u),0)!==n.byteLength)throw Error("Incomplete layer");const t=new Float32Array(e.reduce((p,u)=>p+u.vertexCount*3,0)),r=new Int8Array(t.length),i=new Uint8Array(t.length/3),a=new Uint32Array(e.reduce((p,u)=>p+u.indexCount,0)),f=new DataView(n);let o=0,d=0,m=0;const v=e.map(p=>{const{vertexCount:u,bounds:b}=p,w={part:p,vertex:d,index:m};for(let c=0;c<u;c++){const h=o+u*6+c*4;for(let l=0;l<3;l++){const x=f.getUint16(o+c*6+l*2,!0)/65535;t[d*3+l]=b[l]+x*(b[l+3]-b[l]),r[d*3+l]=f.getInt8(h+l)}i[d++]=f.getUint8(h+3)}o+=u*10;let g=0;for(let c=0;c<p.indexCount;c++){if(u>65535?(g=g+f.getUint32(o,!0)>>>0,o+=4):(g=g+f.getUint16(o,!0)&65535,o+=2),g>=u)throw Error("Invalid index for "+p.id);a[m++]=w.vertex+g}return w});return{positions:t,normals:r,shade:i,indices:a,spans:v}}async function k(e,n){const s=await fetch(e,{signal:n});if(!s.ok)throw Error("Missing layer");if(s.body?.pipeThrough&&typeof DecompressionStream=="function"){const a=s.body.pipeThrough(new DecompressionStream("gzip")),f=await new Response(a).arrayBuffer();if(n.aborted)throw new DOMException("Aborted","AbortError");return f}const[{gunzipSync:t},r]=await Promise.all([S(()=>import("./fflate.module-CXh1ITwj.js"),[],import.meta.url),s.arrayBuffer()]);if(n.aborted)throw new DOMException("Aborted","AbortError");const i=t(new Uint8Array(r));return i.buffer.slice(i.byteOffset,i.byteOffset+i.byteLength)}async function T(e,n,s){return A(n,await k(e,s))}function V(e,n){const s=new DataView(e).getUint32(0,!0),t=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,s))),r=new Set(n);if(!t.every(o=>r.delete(o.id))||r.size)throw Error("Wrong specimen");const i=new Map;for(const o of t)i.has(o.system)||i.set(o.system,[]),i.get(o.system).push(o);let a=4+s;const f=[...i].map(([o,d])=>{const m=a+d.reduce((p,u)=>p+y(u),0),v=A(d,e.slice(a,m));return a=m,{system:o,batch:v}});if(a!==e.byteLength)throw Error("Unexpected specimen length");return f}const G=new URL("anatomy/",z()).href;function Y({normals:e,shade:n,indices:s}){const t=new Float32Array(n.length*5);for(let r=0;r<s.length;r++){const i=s[r],a=s[r%3===2?r-2:r+1],f=e[3*a],o=e[3*a+1],d=e[3*a+2],m=(e[3*i]*f+e[3*i+1]*o+e[3*i+2]*d)/16129,v=Math.max(0,m-.43);t[5*i]+=v*f,t[5*i+1]+=v*o,t[5*i+2]+=v*d,t[5*i+3]+=v*n[a],t[5*i+4]+=v}for(let r=0;r<n.length;r++){const i=5*r,a=3*r,f=t[i+4];if(f<.1)continue;const o=e[a]+t[i],d=e[a+1]+t[i+1],m=e[a+2]+t[i+2],v=127/Math.max(1,Math.sqrt(o*o+d*d+m*m));e[a]=Math.round(o*v),e[a+1]=Math.round(d*v),e[a+2]=Math.round(m*v),n[r]=Math.round(.28*n[r]+.72*t[i+3]/f)}}function q({positions:e,spans:n}){const s=new Float32Array(e.length);for(const{part:t,vertex:r}of n){const i=t.bounds,a=(i[0]+i[3])/2,f=(i[1]+i[4])/2,o=(i[2]+i[5])/2;let d=0,m=0,v=0,p=0,u=0,b=0;const w=3*(r+t.vertexCount);for(let c=r*3;c<w;c+=3){const h=e[c]-a,l=e[c+1]-f,x=e[c+2]-o;d+=h*h,m+=h*l,v+=h*x,p+=l*l,u+=l*x,b+=x*x}const g=new D(1,.8,.6);for(let c=0;c<9;c++){const{x:h,y:l,z:x}=g;g.set(d*h+m*l+v*x,m*h+p*l+u*x,v*h+u*l+b*x).normalize()}(t.id==="FJ1504"||t.id==="FJ1500")&&g.set(1,-.42,0).normalize();for(let c=3*r;c<w;c+=3)g.toArray(s,c)}return new L(s,3)}function j(){const n=new Uint8Array(262144);let s=1523;for(let r=0;r<n.length;r++)s=Math.imul(s,1664525)+1013904223>>>0,n[r]=s>>>24;const t=new E(n,64,64,64);return t.format=R,t.wrapS=t.wrapT=t.wrapR=F,t.minFilter=I,t.magFilter=M,t.generateMipmaps=!0,t.needsUpdate=!0,t}const C=e=>e==="muscular"||e==="donor-muscle";function J(e,n,s){return new O({side:N,defines:{FIBRE:C(e),BONE:e==="skeletal"||e==="borrowed",LUNG:e==="respiratory",SKIN:e==="integumentary",CARDIAC:e==="cardiac",VESSEL:e==="arterial"||e==="venous",SENSORY:e==="sensory",SOFT_ORGAN:["urinary","digestive","reproductive","brain","lymphatic"].includes(e)},uniforms:{grain:{value:n},clipAt:{value:s},emphasis:{value:0},gloss:{value:["digestive","cardiac","urinary","lymphatic","brain"].includes(e)?.21:["arterial","venous","respiratory"].includes(e)?.13:.064}},vertexShader:`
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
      }`})}export{G as a,q as b,J as c,k as f,C as i,T as l,j as m,B as p,V as r,Y as s};
