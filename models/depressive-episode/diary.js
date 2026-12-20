import * as T from 'three';
import {drawing,mesh} from './forms.js';
import {entry} from './narrative.js';

// A screen-aligned diary is composited inside each WebGL viewport. It stays
// legible during zoom and is part of a canvas recording without the HTML deck.
const mint='#8df5d9',lilac='#cbb9ff',gold='#ffd18e',paper='#e3f5f3',ink='#0a202d';
function round(c,x,y,w,h,r,fill,stroke,width=1){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function line(c,color,w,...pts){
  c.lineCap=c.lineJoin='round';c.lineWidth=w;c.strokeStyle=color;c.beginPath();
  pts.forEach(([x,y])=>c.lineTo(x,y));c.stroke();
}

function bubble(c,x,y,r,state,focus,broken){
  c.save();c.translate(x,y);c.scale(r,r);
  c.fillStyle=ink;c.strokeStyle=paper;
  c.lineWidth=.055;
  c.beginPath();c.roundRect(-1,-.616,2,1.23,.418);c.fill();c.stroke();
  c.beginPath();c.moveTo(-.57,.566);c.lineTo(-.876,.908);c.lineTo(-.12,.58);c.fill();
  line(c,paper,.054,[-.57,.614],[-.876,.908],[-.12,.614]);
  if(focus==='evening'||focus==='sleep'){
    dot(c,-.06,0,.391,gold);dot(c,.088,-.1,.341,ink);
    dot(c,.38,-.167,.056,gold);dot(c,.2,.172,.045,gold);
    if(broken){
      for(const i of [-1,1]){
        line(c,lilac,.063,[i*.557,-.293],[i*.741,-.412]);
        line(c,lilac,.063,[i*.6,-.01],[i*.805,-.01]);
        line(c,lilac,.063,[i*.54,.271],[i*.732,.405]);
      }
    }
  }else{
    if(state.lowMood){
      for(const [x,y,r] of [[-.66,-.016,.158],[-.468,-.123,.209],[-.302,-.016,.158]])dot(c,x,y,r,lilac);
      for(let i=0;i<3;i++)line(c,lilac,.047,[-.63+i*.16,.213],[-.665+i*.16,.308]);
    }else{
      dot(c,-.483,0,.19,gold);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
        line(c,gold,.052,[-.483+dx*.27,dy*.27],[-.483+dx*.365,dy*.365]);
      }
    }
    const heart=new Path2D('M.445 .317 C.27 .17 .094 .068 .094 -.135 C.094 -.36 .34 -.414 .445 -.216 C.561 -.414 .813 -.36 .813 -.134 C.813 .068 .6 .17 .445 .317Z');
    c.strokeStyle=mint;c.lineWidth=.063;c.stroke(heart);
    if(!state.lowInterest){c.fillStyle=mint;c.fill(heart);}
  }
  c.restore();
}

function planner(c,b,day,affected,selected){
  const {x,y,w,h,cols,rows}=b;
  const cw=w/cols,ch=h/rows;
  const r=Math.min(cw,ch);
  round(c,x-3,y-9,w+6,h+12,7,'#0b1c2a','#527581',1.35);
  round(c,x-2,y-9,w+4,8,4,'#48878a');
  for(let k=0;k<cols;k++){
    const cx=x+(k+.5)*cw;
    round(c,cx-2,y-13,4,10,2,paper,ink,.8);
  }
  for(let d=1;d<=21;d++){
    const i=cols===7?(d-1)%7:Math.floor((d-1)/7);
    const j=cols===7?Math.floor((d-1)/7):(d-1)%7;
    const ox=x+i*cw,oy=y+j*ch;
    const filled=d<=day,active=d===(selected??day);
    const e=entry(d,affected);
    round(c,ox+1.25,oy+1.25,cw-2.5,ch-2.5,3,filled?'#203c4b':'#132b39',active?gold:null,1.7);
    if(!filled)continue;
    const a=ox+cw*.21,z=ox+cw*.79,t=oy+ch*.255,mid=ox+cw*.5;
    if(e.interrupted){
      for(let i=0;i<3;i++)line(c,lilac,r*.079,[a+(z-a)*i*.384,t],[a+(z-a)*(i*.384+.232),t]);
    }else line(c,lilac,r*.079,[a,t],[z,t]);
    const cy=oy+ch*.621;
    if(e.handedIn){
      line(c,mint,.115*r,[mid-r*.211,cy],[mid-r*.057,cy+.13*r],[mid+r*.202,cy-.14*r]);
    }else{
      c.beginPath();c.arc(mid,cy,r*.128,0,Math.PI*2);
      c.lineWidth=.055*r;c.strokeStyle='#95afc0';c.stroke();
    }
  }
}

export function diary(scene,affected,mono){
  const {ctx:c,map}=drawing(1024,1024);
  const overlay=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{image:{value:map},mono},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D image; uniform bool mono; varying vec2 st;
      void main(){
        vec4 px=texture2D(image,st);
        if(mono)px.rgb=vec3(dot(px.rgb,vec3(.2126,.7152,.0722)));
        gl_FragColor=px;
        #include <colorspace_fragment>
      }`,
  }),0,0,0);
  overlay.frustumCulled=false;
  overlay.renderOrder=100;
  let old='',bounds,balloon;
  return {
    update(view,head){
      const {wide,day,focus,selected,ratio}=view;
      const H=480,W=H*ratio;
      const bw=wide?Math.min(W*.26,H*.56):Math.min(W*.77,422);
      const x=wide?W-bw-16:(W-bw)/2;
      const y=wide?H*.17:H*.739;
      bounds={x,y,w:bw,h:wide?H*.767:H*.24,cols:wide?3:7,rows:wide?7:3,W,H};
      const r=Math.min(49,W*.095);
      const hx=head.x*W,hy=head.y*H;
      const bx=Math.min((wide?x-19:W)-r,hx+r*1.59);
      const by=Math.max(r*1.049,hy-r*1.126);
      balloon=hx>0&&hx<W&&hy>0&&hy<y+(wide?H*.66:0)?{x:bx,y:by,r}:null;
      const completed=view.instant<.177?0:day;
      const key=[Math.round(bx),Math.round(by),!!balloon,completed,focus,ratio,selected].join('|');
      if(key===old)return;
      old=key;
      c.setTransform(1024/W,0,0,1024/H,0,0);c.clearRect(0,0,W,H);
      planner(c,bounds,completed,affected,selected);
      if(balloon)bubble(c,bx,by,r,entry(day,affected),focus,affected&&completed>0);
      map.needsUpdate=true;
    },
    hit(sx,sy,view){
      const {W,H,x,y,w,h,cols,rows}=bounds;
      const px=sx*W,py=sy*H;
      if(balloon&&Math.abs(px-balloon.x)<balloon.r*1.06&&Math.abs(py-balloon.y)<balloon.r*.78){
        return {key:view.instant<.38?view.focus:px<balloon.x?'mood':'interest'};
      }
      if(px>x&&py>y&&px<x+w&&py<y+h){
        const i=Math.floor((px-x)*cols/w),j=Math.floor((py-y)*rows/h);
        const day=1+(cols===7?j*7+i:i*7+j);
        return day<=view.day&&view.instant>=.177?{key:'calendar',day}:{key:'calendar'};
      }
    },
  };
}
