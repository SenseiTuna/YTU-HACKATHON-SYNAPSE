import * as T from 'three';
import {put} from './surface.js';

// One original scene, painted once. The two views share every texel and
// differ only in the light transfer applied on the GPU.
export function landscape() {
  const canvas=document.createElement('canvas');
  canvas.width=1536;
  canvas.height=384;
  const c=canvas.getContext('2d');
  let seed=73;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function gradient(y,h,colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function polygon(color,...points) {
    c.fillStyle=color;
    c.beginPath();
    for(const p of points)c.lineTo(...p);
    c.closePath();
    c.fill();
  }
  function rect(color,x,y,w,h){
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function disk(color,x,y,r) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  rect(gradient(0,255,['#2d527d','#91b9cd','#ffd69b','#fb9571']),0,0,1536,260);
  const light=c.createRadialGradient(952,155,24,952,155,191);
  light.addColorStop(0,'#fff2b5');light.addColorStop(1,'#ffcc8a00');
  disk(light,952,155,193);
  disk('#ffffe8',952,155,35);
  for(let i=0;i<90;i++){
    const x=random()*1536,y=25+random()*104,w=24+random()*177;
    polygon('#ffebc329',[x,y],[x+w*.59,y-4-random()*7],[x+w,y+3],[x+w*.18,y+4]);
  }
  for(let i=0;i<3;i++){
    const path=[[0,265]];
    let walk=0;
    for(let x=0;x<=1540;x+=4){
      walk=walk*.95+(random()-.5)*9;
      const h=180+i*24+17*Math.cos(x/68+i)+24*Math.sin(x/136+i*.48)+walk;
      path.push([x,h]);
    }
    polygon(['#827d92','#485774','#23334c'][i],...path,[1540,265]);
  }
  for(let i=0;i<156;i++){
    const x=1536*random(),w=7+random()*23,h=5+random()*26;
    if(x>636&&x<1090)continue;
    rect('#232e43',x,253-h,w,h);
    for(let k=0;k<3;k++)rect(random()>.46?'#ffc066':'#425168',x+k*w/3,255-h,3,4);
  }
  rect(gradient(252,132,['#8cb8bb','#3e7890','#163958']),0,252,1536,132);
  for(let i=0;i<1050;i++) {
    const y=254+random()*128,x=random()*1536;
    rect(random()>.45?'#e9ffd746':'#04253451',x,y,3+random()*(y-231)*.36,random()*2);
  }
  for(let i=0;i<195;i++) {
    const y=254+random()*130;
    rect(random()>.5?'#fffacdbb':'#ffb9769c',940+(random()-.5)*(y-210),y,6+random()*27,1+random()*2);
  }
  const dark='#101d30';
  polygon(dark,[0,216],[138,246],[263,256],[311,278],[439,290],[581,335],[0,407]);
  polygon(dark,[1536,222],[1439,246],[1392,278],[1320,298],[1120,367],[1536,399]);
  for(let i=0;i<28;i++){
    const x=random()*250,y=250+x*.13,h=40+random()*115;
    polygon(dark,[x-30,y],[x-8,y-h*.66],[x-14,y-h*.53],[x,y-h],[x+22,y-h*.34],[x+9,y-h*.4],[x+29,y]);
  }
  // A high-contrast striped lighthouse, railings and two sails survive small screens.
  c.save();
  c.translate(371,294);
  polygon('#f6edc1',[-49,0],[-29,-181],[29,-181],[49,0]);
  for(let k=0;k<2;k++){
    const y=-52-k*78,w=45-k*9;
    polygon('#b64638',[-w,y],[w,y],[w-5,y-36],[-w+5,y-36]);
  }
  polygon('#33436188',[-49,0],[-29,-180],[-4,-180],[-3,0]);
  for(const y of [-156,-113,-75,-35])rect(dark,-6,y,10,17);
  rect(dark,-44,-190,88,13);
  rect(dark,-27,-227,54,38);
  rect('#fff4bd',-19,-220,38,24);
  rect(dark,-3,-224,6,38);
  polygon(dark,[-34,-226],[0,-249],[34,-226]);
  rect(dark,-2,-260,4,20);
  rect(dark,-46,-204,92,3);
  for(let i=-4;i<=4;i++)rect(dark,i*11,-204,2,16);
  c.restore();
  function sail(x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    polygon(dark,[-84,0],[68,0],[45,18],[-58,18]);
    rect(dark,-5,-152,5,158);
    polygon('#fff3d0',[-12,-138],[-12,-11],[-86,-11]);
    polygon('#f6a458',[5,-114],[62,-13],[6,-13]);
    c.restore();
  }
  sail(731,318,1);sail(1203,282,.58);
  for(let i=0;i<7;i++){
    const x=560+random()*250,y=49+random()*48;
    polygon(dark,[x-14,y-5],[x,y],[x+12,y-5],[x,y+5]);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.minFilter=T.LinearMipmapLinearFilter;
  return texture;
}

export function vision(scene,palette,texture) {
  const mat=new T.ShaderMaterial({
    uniforms:{picture:{value:texture},mono:palette.mono,cloud:palette.cloud},
    transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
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
    `,
  });
  return put(scene,new T.PlaneGeometry(1,1),mat,'vision',42);
}
