import"./modulepreload-polyfill-B5Qt9EMX.js";import{c as ue,s as de}from"./player-CFNYFExa.js";import{g as me,V as Y,B as pe,F as X,a0 as he,a1 as $,M as I,l as fe,D as ge,a as ke,R as be,L as ye,b as ve,G as H,w as xe,$ as we,c as ze,h as Me}from"./three.module-C5Qs0Ch2.js";/* empty css             *//* empty css             */const ae=18,W=[0,.25,.6,.88],ee={auto:0,bladder:.025,neck:.105,prostate:.157,transition:.27,nodules:.523,urethra:.703,outcome:1};function p(e,t,i){const s=Math.max(0,Math.min(1,(e-t)/(i-t)));return s*s*(3-2*s)}function Pe(e){const t=W.findLastIndex(n=>e>=n),i=e<.073?"bladder":e<.127?"neck":e<.25?"prostate":e<.332?"transition":e<.6?"nodules":e<.88?"urethra":"outcome",s=p(e,.176,.249)-p(e,.535,.6),a=p(e,.6,.88);return{focus:i,chapter:t,depot:i,open:1,reveal:0,approach:0,axial:s,section:p(e,.117,.144)-p(e,.19,.23),close:p(e,.06,.18)-p(e,.705,.855),growth:p(e,.287,.519),voiding:a,stream:1-p(e,.101,.135)+p(e,.585,.6)-p(e,.837,.88),transit:Math.max(0,e-.58)*ae}}const Be={title:"Benign prostat hiperplazisi",description:"Geçiş zonunda büyüyen nodüllerin üretrayı nasıl sıkıştırdığını aynı kesitte karşılaştır.",ref:"Referans",case:"Vaka",pair:"Karşılaştır",view:"Görünüm",target:"Yapı",auto:"Başlangıç",bladderLabel:"Mesane",neckLabel:"Mesane boynu",prostateLabel:"Prostat",zoneLabel:"Geçiş zonu",noduleLabel:"Nodüller",urethraLabel:"Prostatik üretra",outcomeLabel:"İşeme sonrası",start:"Çıkış yolu",growth:"Büyüme",flow:"İşeme",end:"Sonuç",glass:"Saydamlık",labels:"Etiket",color:"Renk",residual:"Artık idrar",play:"Oynat",pause:"Duraklat",restart:"Başa al",language:"English",phases:"Evre",timeline:"Zaman",in:"Yakınlaştır",out:"Uzaklaştır",reset:"Görünümü sıfırla",plate:"Mesane ve prostat kesiti. Ok tuşlarıyla döndür veya kaydır, artı ve eksiyle yakınlaştır veya uzaklaştır.",loading:"Kesitler hazırlanıyor…",fail:"3B görünüm başlatılamadı. WebGL desteğini kontrol et.",scales:[["Boyuna kesit","Boyuna kesit"],["Aksiyel kesit","Aylar ve yıllar içinde"],["Açık lümen","Sıkışan lümen"],["Boşalan mesane","Olası artık idrar"]],empty:"Gecikmiş boşalma",bladder:["Vesica urinaria (mesane)","Mesanenin altında üretrayı çevreleyen prostata bak. Başlangıçta iki örnekte de idrarın izlediği yol açık."],neck:["Cervix vesicae (mesane boynu)","Mesanenin daralan tabanından aşağı uzanan tek kanalı izle. İdrar bu kanaldan prostatın içinden geçer."],prostate:["Prostata (prostat)","Çizgi, prostatın üst yarısından alınacak kesiti gösterir. Yukarıdan bakarken ön taraf ekranın altında kalır."],transition:["Zona transitionis (geçiş zonu)","Üretranın iki yanındaki küçük doku bölgelerini bul. Bu kesitteki koyu açıklık üretranın lümenidir."],nodules:["Geçiş zonunda nodüler büyüme","Vakada bez ve destek dokusu zamanla çoğalır. İki yanda büyüyen iyi huylu nodüller üretrayı dıştan sıkıştırır."],urethra:["Pars prostatica urethrae (prostatik üretra)","Daralan üretra çıkış direncini artırabilir. Oklar akış yönünü gösterir. Aynı sürede iki mesanenin ne kadar küçüldüğünü karşılaştır."],outcome:["İşeme sonrasında mesane","Bu vakada mesanede bir miktar idrar kaldı. Bu sonuç herkeste görülmez. “Artık idrar” seçimini kaldırıp gecikmiş boşalma örneğini incele."],complete:"Vakada boşalma daha uzun sürdü. Prostatın büyüklüğü tek başına yakınmaların şiddetini belirlemez.",caseFlow:"Büyüyen nodüller üretrayı iki yandan sıkıştırır. Bu darlık idrar çıkışına karşı direnci artırabilir. Oklar akış yönünü gösterir.",healthy:{bladder:"İdrar mesane boynundan üretraya geçer. Altın renkli izler akışın yönünü gösterir.",nodules:"Geçiş zonu üretranın üst bölümünü çevreler. Bu örnekte iki yandaki doku lümeni sıkıştırmıyor.",urethra:"Mesane kasılırken idrar açık kalan prostatik üretradan geçer. Hareketli izler yönü gösterir.",outcome:"İşeme tamamlandığında mesane küçülür. Bu referansta belirgin artık idrar gösterilmiyor."},about:"Geçiş zonu idrar çıkışını nasıl etkiler?",factors:"Mekanizma",location:"Yerleşim",obstruction:"Direnç",emptying:"Boşalma",texts:["İyi huylu prostat hiperplazisi çoğunlukla üretranın mesaneye yakın bölümünü çevreleyen geçiş zonunda başlar. Bu örnekte iki yan lob büyür. Hiperplazi kanser öncüsü değildir.","Büyüyen doku kanalı yanlardan sıkıştırır. Çıkış direncine düz kas tonusu da katkıda bulunabilir. Benzer büyüklükte prostatları olan kişiler farklı yakınmalar yaşayabilir.","İşemeden sonra mesanede idrar kalması çıkışta direnç artışıyla veya mesane kasının yeterince kasılamamasıyla ilişkili olabilir. Tek başına tıkanıklığı kanıtlamaz."],limit:"Her iki panel aynı açı ve ölçektedir. Lümen görünürlük için genişletildi. Renkler, büyüme süresi, akış izleri ve sıvı miktarı temsilîdir.",atlas:"Erkek pelvisini aç",r1:"NIDDK – Prostat büyümesi",r2:"McNeal – Geçiş zonu",r3:"Prostat anatomisi",r4:"EAU – Artık idrar",hint:"Modeli sürükleyerek döndür. İki parmakla veya tekerlekle yakınlaştır. Yakın planda sürükleyerek kaydır. Bir yapıya dokunarak ilgili ana git."},Ae={title:"Benign prostatic hyperplasia",description:"Compare how growing transition zone nodules compress the urethra in matched sections.",ref:"Reference",case:"Case",pair:"Compare",view:"View",target:"Structure",auto:"Start",bladderLabel:"Bladder",neckLabel:"Bladder neck",prostateLabel:"Prostate",zoneLabel:"Transition zone",noduleLabel:"Nodules",urethraLabel:"Prostatic urethra",outcomeLabel:"After voiding",start:"Outlet",growth:"Growth",flow:"Voiding",end:"Outcome",glass:"Transparency",labels:"Labels",color:"Color",residual:"Residual urine",play:"Play",pause:"Pause",restart:"Restart",language:"Türkçe",phases:"Stage",timeline:"Time",in:"Zoom in",out:"Zoom out",reset:"Reset view",plate:"Section of the bladder and prostate. Use arrow keys to rotate or pan, plus and minus to zoom.",loading:"Preparing sections…",fail:"Unable to start the 3D view. Check WebGL support.",scales:[["Longitudinal section","Longitudinal section"],["Axial section","Over months and years"],["Open lumen","Compressed lumen"],["Bladder emptied","Possible residual urine"]],empty:"Delayed emptying",bladder:["Vesica urinaria (urinary bladder)","Look below the bladder for the prostate surrounding the urethra. The urine pathway starts open in both specimens."],neck:["Cervix vesicae (bladder neck)","Trace the single channel descending from the tapering base of the bladder. It carries urine through the prostate."],prostate:["Prostata (prostate)","The line locates the cut in the upper half of the gland. Viewed from above, the anterior side is at the bottom of the screen."],transition:["Zona transitionis (transition zone)","Find the small regions on either side of the urethra. The dark opening in this section is the urethral lumen."],nodules:["Nodular growth in the transition zone","In the case, glandular and stromal tissue proliferate over time. Benign nodules enlarge on both sides and compress the urethra from outside."],urethra:["Pars prostatica urethrae (prostatic urethra)","The narrowed urethra can increase outlet resistance. Follow the arrows and compare how much each bladder shrinks over the same period."],outcome:["Bladder after voiding","Some urine remains in this case. This is one possible outcome. Turn off the residual urine example to see delayed emptying instead."],complete:"The bladder took longer to empty in the case. Prostate size alone does not predict symptom severity.",caseFlow:"Growing nodules compress the urethra from both sides. This narrowing can increase outlet resistance. The arrows indicate flow direction.",healthy:{bladder:"Urine passes through the bladder neck into the urethra. The trails indicate flow direction.",nodules:"The transition zone surrounds the proximal urethra. In this specimen the tissue on either side leaves the lumen open.",urethra:"As the bladder contracts, urine passes through the open prostatic urethra. The moving trails indicate direction.",outcome:"The bladder shrinks after voiding. No appreciable residual urine is shown in this reference."},about:"How does the transition zone affect the outlet?",factors:"Mechanism",location:"Location",obstruction:"Resistance",emptying:"Emptying",texts:["Benign prostatic hyperplasia typically arises in the transition zone surrounding the proximal urethra. This example shows bilateral lateral lobe enlargement. BPH is not a precursor to cancer.","Growing tissue presses inwards on the channel from either side. Smooth muscle tone also contributes to resistance. People with similar prostate sizes can have different symptoms.","Urine remaining after voiding may reflect increased outlet resistance or weak bladder contraction. Residual urine alone does not prove obstruction."],limit:"Both panels share one angle and scale. The lumen is exaggerated for visibility. Colours, growth time, flow trails and fluid amounts are illustrative.",atlas:"View male pelvis",r1:"NIDDK – Enlarged prostate",r2:"McNeal – Transition zone",r3:"Prostate anatomy",r4:"EAU – Residual urine",hint:"Drag to rotate. Pinch or scroll to zoom. Drag to pan when zoomed in. Tap a structure to visit its key moment."},{sin:g,cos:C,PI:z,exp:Le}=Math,O=I.lerp,w=.115,x=.72,q=-1.58,G=-.91,M=(e,t,i)=>new Y(e,t,i),_=(e,t)=>Le(-((e/t)**2)),D=[[q,.206],[-1.33,.194],[-1.08,.228],[G,.364],[-.79,.61],[-.59,.817],[-.35,.985],[-.08,1.079],[.105,1.09],[.3,1.035],[.46,.9],[.565,.737],[.64,.552],[x,.325]];function Se(e){const t=Math.max(1,D.findIndex(m=>m[0]>=e)),[i,s]=D[t-1],[a,n]=D[t],[u,l]=D[Math.min(D.length-1,t+1)],[o,r]=D[Math.max(0,t-2)],c=(e-i)/(a-i),d=1-c;return O(s,n,c*c*(3-2*c))+(a-i)*c*d*(d*(n-r)/(a-o)-c*(l-s)/(u-i))}function U(e,t){const i=p(e,G-.05,-.36)*(1-p(e,.35,x)),s=i*(.74+.26*_(e-.105,.26))*t,a=.139+.041*i+.032*p(e,.44,x);return{x:.018*g(6*e)*i+.011*s,z:.135*_(e+.06,.57)-.079*p(e,.2,x)+.33*(1-p(e,q,-.8)),rx:(.112+.065*i+.044*p(e,.45,x))*(1-.819*s),rz:a*(1-.125*s)}}function E(e,t,i){const s=C(t),a=g(t),n=U(e,i),u=p(e,G,-.41)*(1-p(e,.32,x)),l=1+.047*C(5*t+.6*g(6*e))+.025*g(8*t-3*e),o=M(n.x+n.rx*s*l,e,n.z+n.rz*a*l),r=Se(e),c=1+u*(.037*g(3*t+e*2.1)+.024*C(5*t-.7)+.018*s),d=u*(.36+.034*s+.024*g(t*4))*i,m=(r+d)*s*c*(1-.115*a*u),h=n.z+(r*(1-.19*u)+d*.74)*a*c-u*(.221+.075*i)+.102*u*_(s,.18)*Math.max(0,-a);return[o,M(m,e,h)]}const Te=new me([[.16,0],[.33,.124],[.79,.267],[1.22,.516],[1.49,.93],[1.56,1.49],[1.39,1.934],[.94,2.22],[.43,2.343],[0,2.368]].map(([e,t])=>M(e,t,0))),De=Array.from({length:81},(e,t)=>Te.getPoint(t/80));function N(e,t,i){const s=e/80,a=E(x,t,0);if(!e)return a;const{x:n,y:u}=De[e],l=g(t),o=C(t),r=p(s,0,.3),c=i*r,d=g(17*t+g(6*s+3*t)*1.8)+.47*C(33*t+6*s+g(8*t)),m=(.012+.042*i)*d*r*(1-p(s,.76,1)),h=n*(1-.405*c)*(1+.03*o*g(s*6)+.032*g(3*t+s*4)*r),k=-.07-.106*r+.16*r*s,b=x+u*(1-.72*i)+.085*i*p(s,0,.14)+.029*h*g(3*t)*r,y=.125+.076*c,f=z*(.18+.32*p(s,.09,.46)+.5*p(s,.52,1)),v=M(h*o*(1+m),b+m*.19,k+h*l*(.89+m)),A=M((h+y*g(f))*o,b-r*y*C(f),k+(h*.89+y*g(f))*l),F=p(s,0,.14);return[v.lerp(a[0],1-F),A.lerp(a[1],1-F)]}function B(e,t,i,s=!0){const a=new pe,n=[],u=[],l=[[],[]];for(let o=0;o<=e;o++)for(let r=0;r<=t;r++){const c=o/e,d=r/t;u.push(d,c);for(let m=0;m<=(s?1:0);m++){const h=i(c,d,m,o);l[m].push(h.x,h.y,h.z)}if(o&&r){const m=o*(t+1)+r;n.push(m-t-2,m-t-1,m,m-t-2,m,m-1)}}a.setAttribute("uv",new X(u,2)),a.setIndex(n);for(let o=s?1:0;o>=0;o--){const r=new X(l[o],3);a.setAttribute("position",r),a.computeVertexNormals(),o&&(a.setAttribute("grown",r),a.setAttribute("grownNormal",a.attributes.normal.clone()))}return s||(a.setAttribute("grown",a.attributes.position),a.setAttribute("grownNormal",a.attributes.normal)),a.boundingSphere=new he,new $().setFromBufferAttribute(a.attributes.position).union(new $().setFromBufferAttribute(a.attributes.grown)).getBoundingSphere(a.boundingSphere),a}function Ee(){const e=[];function t(a,n,u,l,o){e.push({name:a,kind:n,part:u,shape:l,site:o})}function i(a,n,u,l,o){const r=n==="bladder";for(const c of[0,1]){const d=B(u,18,(m,h,k,b)=>{const[y,f]=l(m,z*c,k,b);return y.lerp(f,h)});t(a+" section "+c,r?"muscle":"section",n,d,o)}for(const c of[!1,!0]){const d=h=>z*(h+(c?0:1)),m=h=>B(u,64,(k,b,y,f)=>l(k,d(b),y,f)[h]);t(a+" outer "+c,c?"glass":"coat",n,m(1),o),!(c&&(r||n==="upper"))&&(t(a+" lining "+c,r?"mucosa":"channel",n,m(0),r?o:"urethra"),e.at(-1).front=c)}}const s=[];for(const[a,n,u,l,o,r]of[["Membranous urethra","distal",q,G,26,"urethra"],["Prostate below section","lower",G,w,54,"prostate"],["Prostate above section","upper",w,x,42,"prostate"]]){i(a,n,o,(c,d,m)=>E(O(u,l,c),d,m),r);for(let c=0;c<o;c++)s.push(O(u,l,c/o))}return s.push(x),i("Urinary bladder","bladder",80,(a,n,u,l)=>N(l,n,u),"bladder"),t("Axial prostate","section","axial",B(128,46,(a,n,u)=>{const[l,o]=E(w,2*z*a,u);return l.lerp(o,n)}),"transition"),t("Distal cut","section","distal",B(64,3,(a,n,u)=>{const[l,o]=E(q,z*(1+a),u);return l.lerp(o,n)}),"urethra"),t("Bladder contents","pool","bladder",B(80,40,(a,n,u,l)=>{const o=N(l,z,u)[0],r=N(l,0,u)[0],c=O(.02,.042*(r.x-o.x),p(l,0,15));return o.lerp(r,n).add(M(0,0,-c*g(z*n)))}),"bladder"),t("Flow in the urethra","stream","flow",B(s.length-1,40,(a,n,u,l)=>{const o=s[l],[r]=E(o,z,u),[c]=E(o,0,u);return r.lerp(c,n).add(M(0,0,-.02*g(z*n)))}),"urethra"),t("Cut plane","plane","guide",B(1,1,(a,n)=>M((n-.5)*3.4,w,(a-.5)*2.25),!1)),t("Leading edge","edge","guide",B(1,1,(a,n)=>M((n-.5)*3.4,w+.025*(a-.5),1.125),!1)),e}function Ce(){let e=741;function t(){return e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296}const i=512,s=Float32Array.from({length:i*i},t);function a(l,o,r){const c=l*r,d=o*r,m=Math.floor(c),h=Math.floor(d),k=(m+r)%r,b=(k+1)%r,y=(h+r)%r*i,f=(h+1+r)%r*i,v=I.smoothstep(c-m,0,1),A=I.smoothstep(d-h,0,1);return(s[k+y]*(1-v)+s[b+y]*v)*(1-A)+(s[k+f]*(1-v)+s[b+f]*v)*A}const n=new Uint8Array(i*i*4);for(let l=0;l<i*i;l++){const o=l%i/i,r=Math.floor(l/i)/i,c=o+.049*a(o,r,6),d=r+.049*a(r,o,7);n[4*l]=255*(.57*a(c,d,12)+.28*a(c,d,27)+.15*a(c,d,60)),n[4*l+1]=255*(.59*a(c,d,90)+.25*a(c,d,165)+.16*t()),n[4*l+2]=255*t(),n[4*l+3]=255*a(c,d,37)}const u=new ke(n,i,i);return u.wrapS=u.wrapT=be,u.minFilter=ye,u.magFilter=ve,u.generateMipmaps=!0,u.needsUpdate=!0,u}const Ne=`
  attribute vec3 grown, grownNormal;
  uniform float morph;
  varying vec3 P,N;
  varying vec2 st;
  void main(){
    P=mix(position,grown,morph);
    N=normalMatrix*mix(normal,grownNormal,morph);
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
  }
`,Ge=`
  varying vec3 P,N;
  varying vec2 st;
  uniform sampler2D grainMap;
  uniform float opacity,glass,growth,stream,travel,volume;
  uniform bool mono;
  float line(float x,float w){return 1.-smoothstep(w*.32,w,abs(x));}
  float oval(vec3 p,vec3 centre,vec3 size){
    return length((p-centre)/size);
  }
  // The same 3D fields are evaluated on both cut planes. Each lateral
  // transition zone abuts the proximal urethra. The nodules stay in tissue.
  vec3 prostate(vec4 noise){
    float g=growth;
    vec3 p=P;
    p.z-=.102;
    float asym=sign(p.x);
    p.x=abs(p.x);
    float warp=.022*(noise.r-.5)+.016*(noise.a-.5);
    p+=vec3(warp,.012*sin(13.*p.x+2.*asym),.016*cos(9.*p.x+asym));
    float r=st.x;
    float outerZone=oval(p,vec3(.315+.184*g,.175,.022),
      vec3(.196+.384*g,.332+.167*g,.274+.275*g));
    float tz=1.-smoothstep(.91,1.045,outerZone);
    float anterior=smoothstep(.45,.63,p.z-.096*g+.27*p.x);
    float central=1.-smoothstep(.89,1.06,oval(p,vec3(.075,.42,-.40-.25*g),vec3(.35,.62,.27)));
    vec3 tissue=mix(vec3(.013,.125,.215),vec3(.12,.48,.445),noise.r);
    tissue=mix(tissue,vec3(.14,.25,.39),central);
    tissue=mix(tissue,vec3(.04,.115,.178),anterior);
    tissue=mix(tissue,vec3(.232,.133,.448)+.175*noise.r,tz);
    float relief=1.;
    if(g>.002 && tz>0.){
      vec3 c=vec3(.31+.125*g,.147+.036*asym,.032*asym);
      vec3 d=p-c;
      d.xy=mat2(.984,-.178,.178,.984)*d.xy;
      float h=.035+.965*g;
      float n1=length(d/vec3(.348,.349+.023*asym,.36))/h;
      float n2=oval(p,c+vec3(.34,.054+.05*asym,-.157),vec3(.22,.253,.221))/h;
      float n3=oval(p,c+vec3(.255,-.20,.175),vec3(.169,.19,.183))/h;
      float n4=oval(p,c+vec3(.07,.273,.23),vec3(.146,.16,.16))/h;
      float n=min(min(n1,n2),min(n3,n4))+.066*(noise.r-.5)+.03*sin(p.y*26.+p.z*15.);
      float wrap=sin(39.*n+noise.r*6.+noise.a*1.8);
      float edge=line(n-1.,.062);
      float core=1.-smoothstep(.86,1.04,n);
      vec3 lobe=mix(vec3(.39,.127,.375),vec3(.82,.48,.58),noise.r);
      lobe+=vec3(.056,.044,.038)*wrap+.07*noise.g;
      lobe*=1.19-.56*pow(min(1.,n),3.);
      lobe+=.22*line(n-.88,.028);
      tissue=mix(tissue,lobe,core*tz);
      tissue*=1.-.43*line(n-1.05,.072)*tz;
      tissue+=vec3(.35,.23,.265)*edge*tz;
      relief+=.20*core*(-d.x+.5*d.y);
    }
    tissue*=1.-.34*line(outerZone-1.,.06);
    tissue+=vec3(.11,.12,.16)*line(outerZone-1.07,.023);
    float strands=sin(94.*r+7.*noise.r+2.*noise.g+P.y*14.);
    float gland=smoothstep(.64,.89,noise.a);
    tissue*=relief*(.94+.52*(noise.g-.5)+.21*(noise.b-.5)+.082*strands-.27*gland);
    tissue+=.055*line(noise.a-.7,.072);
    // Fibrous capsule and urethral mucosal margin follow the actual boundaries.
    tissue*=.68+.32*smoothstep(0.,.11,min(r,1.-r));
    tissue=mix(tissue,vec3(.40,.75,.74),smoothstep(.962,.99,r));
    tissue+=.28*line(r-.972,.007);
    tissue=mix(tissue,vec3(.82,.68,.52),1.-smoothstep(.008,.041,r));
    tissue*=.98-.46*line(r-.054,.018);
    return tissue;
  }
  void main(){
    vec3 n=normalize(N);
    if(n.z<0.)n=-n;
    float light=.44+.68*max(0.,dot(n,vec3(-.38,.49,.78)));
    float fresnel=pow(1.-abs(n.z),2.);
    float gloss=pow(max(0.,dot(n,normalize(vec3(-.32,.43,.91)))),34.);
    vec2 q=vec2(P.x+.27*P.z,P.y-.71*P.z);
    vec4 grain=texture2D(grainMap,q*.78);
    float f=grain.r-.5,detail=grain.g-.5;
    vec3 color;
    float alpha=opacity;
    #ifdef SECTION
      color=prostate(grain)*(.79+.21*light);
    #endif
    #ifdef MUSCLE
      float band=st.x+.026*f;
      float fiber=sin(92.*band+9.*grain.r+3.*grain.g+P.y*7.);
      color=mix(vec3(.027,.225,.214),vec3(.14,.47,.389),grain.r);
      color*=.93+.18*fiber+.5*detail;
      color+=vec3(.40,.44,.38)*(line(band-.075,.042)+.63*line(band-.91,.028));
      color=mix(color,vec3(.49,.746,.59),1.-smoothstep(.06,.18,band));
      color+=.08*grain.b;
    #endif
    #ifdef MUCOSA
      float folds=sin(86.*st.x+5.*sin(P.y*4.+14.*st.x)+3.*grain.r);
      color=vec3(.055,.24,.23)*(.92+f+.26*folds+.2*detail)*light+.14*gloss;
    #endif
    #ifdef COAT
      color=vec3(.038,.192,.217)*(.91+.37*f+.18*detail)*light;
      color+=vec3(.14,.34,.32)*fresnel+.085*gloss;
    #endif
    #ifdef CHANNEL
      color=vec3(.023,.04,.063)*(.56+light+.21*f);
      color+=.045*gloss;
    #endif
    #ifdef GLASS
      vec3 edge=vec3(.14,.74,.82);
      float thread=sin(st.x*100.+8.*grain.r+P.y*4.);
      color=mix(vec3(.025,.105,.158),edge,fresnel);
      color+=gloss*.55+edge*(.062*thread+.095*f);
      alpha*=glass*(.115+.76*fresnel+.58*gloss)+.057*fresnel;
      alpha*=.32+.68*smoothstep(.11,.38,abs(P.x));
    #endif
    #ifdef POOL
      float w=st.x*(1.-st.x);
      float rim=min(w*2.,1.-st.y);
      float glint=sin(st.y*53.+f*1.2+st.x*11.);
      float pulse=fract(st.y*2.8+travel-.12*abs(2.*st.x-1.));
      color=mix(vec3(.81,.332,.04),vec3(.86,.594,.16),st.y);
      color*=.67+.25*st.y+.39*w+.065*f+.099*glint*smoothstep(.5,1.,st.y);
      color+=vec3(.41,.31,.16)*line(rim-.046,.029);
      color+=vec3(.52,.42,.24)*line(pulse-.17,.13)*stream*(1.-smoothstep(.03,.27,st.y));
      alpha*=volume*(.89+.11*line(rim,.05));
    #endif
    #ifdef STREAM
      float d=abs(st.x-.5)*2.;
      float arc=(P.y-.72)*2.15+travel;
      float head=line(fract(arc-.281*d)-.17,.111);
      float trail=(1.-smoothstep(.14,.94,fract(arc)))*line(d,.28);
      float flank=1.-smoothstep(.72,1.,d);
      color=mix(vec3(.894,.343,.027),vec3(1.,.895,.519),max(head,trail));
      color+=.52*vec3(.64,.67,.26)*head;
      alpha*=stream*flank*(.53+.47*max(head,trail))*smoothstep(.0,.055,st.y);
    #endif
    #ifdef PLANE
      float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
      color=vec3(.38,.95,.93);
      alpha*=.084+.89*line(border,.008);
    #endif
    #ifdef EDGE
      color=vec3(.59,.98,.86);
      alpha*=.9;
    #endif
    if(mono) color=vec3(dot(color,vec3(.213,.715,.072)));
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;let te;function Fe(e){te??=Ce();const t={grainMap:{value:te},mono:{value:!1}};for(const i of["opacity","growth","morph","stream","travel","glass","volume"])t[i]={value:0};return new fe({vertexShader:Ne,fragmentShader:Ge,uniforms:t,defines:{[e.toUpperCase()]:1},side:ge,transparent:!0,forceSinglePass:!0,depthWrite:!["pool","stream","glass","plane","edge"].includes(e)})}const V=I.lerp,S=(...e)=>new Y(...e);function Re(e,t){const i=t?e.growth:0,s=e.voiding,a=e.residual?.47:0,n=t?Math.pow(s,1.65)*(1-a):1-Math.pow(1-s,1.68),u=e.stream*(t?1-.27*i:1)*(1-p(n,.84,.984)),l=1.45*Math.min(.135,e.t)*18+e.transit*(t?.67:1.62);return{g:i,drained:n,stream:u,travel:l}}const Ve=new Y;class Oe extends Me{getVertexPosition(t,i){const{position:s,grown:a}=this.geometry.attributes;return i.fromBufferAttribute(s,t).lerp(Ve.fromBufferAttribute(a,t),this.material.uniforms.morph.value)}}function Ue(e,t){const i=new H,s=new H,a={};i.add(s);const n=new xe;n.add(i);const u=e.map(o=>{const r=new Oe(o.shape,Fe(o.kind));return r.name=o.name,r.frustumCulled=!1,r.renderOrder={coat:0,mucosa:1,channel:1,muscle:2,section:2,pool:3,stream:4,glass:5,plane:6,edge:7}[o.kind],r.userData.site=o.site,r.userData.kind=o.kind,s.add(r),{...o,mesh:r}});function l({view:o}){const{axial:r,section:c,glass:d,mono:m,close:h,focus:k,frameHeight:b,frameWidth:y}=o,{g:f,drained:v,stream:A,travel:F}=Re(o,t),R=p(r,.025,.38);for(const{mesh:J,kind:je,part:T,front:ce}of u){let L=1;T==="axial"?L=R:T==="guide"?L=c:T==="flow"?L=A>0?1-R:0:(T==="bladder"||T==="upper")&&(L=1-R),ce&&(L*=R),J.visible=L>0;const P=J.material.uniforms;P.morph.value=T==="bladder"?v:f,P.growth.value=f,P.opacity.value=L,P.glass.value=d,P.mono.value=m,P.volume.value=1-p(v,.86,.997),P.stream.value=A,P.travel.value=F}const K=p(o.t,.705,.88),ne=Math.min(b*.82/2.4,y*.81/1.78)*(1+.17*K),oe=Math.min(b*.86/1.72,y*.85/1.85),se=Math.min(b*.79/1.28,y*.86/1.62),j=V(V(ne,oe,h),se,r),ie=V(V(.79,.13,h)-.47*K,w,r);s.rotation.x=r*1.405,s.scale.setScalar(j),s.position.copy(S(0,-ie,.09*r)).applyQuaternion(s.quaternion).multiplyScalar(j);const Q=N(35,Math.PI,v),le={bladder:Q[0].lerp(Q[1],.55),neck:N(3,0,v)[0],prostate:S(.788,w,U(w,f).z),transition:S(.32+.125*f,w,.15),nodules:S(.32+.125*f,w,.15),urethra:S(-U(-.45,f).rx,-.45,U(-.45,f).z),outcome:N(27,Math.PI,v)[0].multiply(S(.65,1,1))};a[k]=le[k].applyQuaternion(s.quaternion).multiplyScalar(j).add(s.position)}return{variant:t,macro:{group:i,targets:a,update:l},scene:n,micro:{group:new H}}}function Ie(e,t,i,s){const a=new we;for(const n of s){const u=(e-n.x)/n.sw,l=(i-t-n.y)/n.sh;if(u<0||u>1||l<0||l>1)continue;a.setFromCamera(new ze(2*u-1,2*l-1),n.camera);const o=n.sample.macro.group.children[0].children.filter(d=>d.visible&&d.userData.site&&d.userData.kind!=="glass"&&d.material.uniforms.opacity.value>.35),r=a.intersectObjects(o,!1)[0];if(!r)return;const c=r.object.worldToLocal(r.point.clone());if(c.y>x-.1&&c.y<x+.22)return"neck";if(r.object.userData.kind==="section"&&c.y>-.25){const d=r.object.material.uniforms.growth.value;return Math.hypot((Math.abs(c.x)-.315-.184*d)/(.196+.384*d),(c.y-.175)/(.332+.167*d),(c.z-.124)/(.274+.275*d))<1.06?d>.28?"nodules":"transition":"prostate"}return r.object.userData.site}}function qe(e){const t=Ee(),i=[0,1].map(n=>Ue(t,n)),s=ue(e,{specimens:i,showRing:()=>!1,showMarker:()=>!0,point:()=>S(),pick:Ie});function a(n,u){const l=n.mode==="pair",o=l&&matchMedia("(max-width:600px)").matches,r=e.clientWidth/(l&&!o?2:1)/(e.clientHeight/(o?2:1)),c=Math.max(2.3,3.04/r);s({...n,frameHeight:c,frameWidth:r*c},u)}return a.pick=s.pick,a}const Z=document.getElementById("residual"),re=new URLSearchParams(location.search);re.get("lang")==="en"&&(document.documentElement.lang="en");Z.checked=re.get("residual")!=="0";function Ze({frame:e,dict:t,panes:i,mono:s,mode:a,$:n,write:u}){const{focus:l,chapter:o}=e;e.residual=Z.checked;const r=o===3&&!e.residual;i.forEach((h,k)=>{const b=r&&k?t.empty:t.scales[o][k];u(h.querySelector(".scale"),b)});const[c,d]=t[l];n("anatomy").parentElement.dataset.tone=s?"neutral":o===1?"zone":o>1?"inside":"under",u(n("anatomy"),a==="ref"&&l==="nodules"?t.transition[0]:c);let m=r?t.complete:d;a==="ref"&&(m=t.healthy[l]??d),a==="case"&&l==="urethra"&&(m=t.caseFlow),u(n("description"),m),n("structure").value!==l&&(n("structure").value=l),Z.disabled=a==="ref"}de({createViewer:qe,seconds:ae,chapters:W,frameAt:Pe,tr:Be,en:Ae,describe:Ze,panWhenZoomed:!0,selectionTime:e=>ee[e]??0,tapTime:(e,t)=>ee[t]??W.find(i=>i>e+.001)??(e<1?1:0)});Z.onchange=()=>document.getElementById("glass").dispatchEvent(new Event("input"));
