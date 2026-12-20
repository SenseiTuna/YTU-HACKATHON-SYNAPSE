import * as T from 'three';
import {events,arousal,smooth} from './narrative.js';
import {drawing,mesh} from './forms.js';

const paper='#ebfff6',glow='#8cf3d8',alarm='#ffb46e',violet='#cdb6ff',ink='#09202e',faint='#486678';
const {PI,sin,cos,min,max}=Math;
function stroke(c,color,r,points){
  c.beginPath();
  for(const p of points)c.lineTo(...p);
  c.lineWidth=r;c.strokeStyle=color;c.lineCap=c.lineJoin='round';c.stroke();
}
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();
}
function panel(c,x,y,w,h,r,color,border,width=1){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  c.strokeStyle=border;c.lineWidth=width;c.stroke();
}
function burst(c,x,y,size){
  const points=[];
  for(let i=0;i<=24;i++){
    const r=size*(i%2?.555:1),a=PI*i/12;
    points.push([x+r*cos(a),y+r*sin(a)]);
  }
  stroke(c,alarm,.098*size,points);
  dot(c,x,y,.319*size,alarm);
}
function bubble(c,x,y,r,danger,thought,above=false){
  c.save();
  c.translate(x,y);c.scale(r,r);
  if(thought){
    for(const [x,y,r] of [[-.34,-.05,.556],[.023,-.318,.56],[.391,-.076,.513],[.27,.212,.428],[-.172,.153,.507]]){
      dot(c,x,y,r+.047,paper);
    }
    for(const [x,y,r] of [[-.34,-.05,.556],[.023,-.318,.56],[.391,-.076,.513],[.27,.212,.428],[-.172,.153,.507]])dot(c,x,y,r,ink);
    dot(c,-.726,.619,.109,paper);dot(c,-.947,.814,.064,paper);
  }else{
    panel(c,-.936,-.688,1.872,1.381,.424,ink,paper,.047);
    if(above)c.scale(1,-1);
    c.fillStyle=ink;c.beginPath();c.moveTo(-.597,-.624);c.lineTo(-.795,-.973);c.lineTo(-.108,-.64);c.fill();
    stroke(c,paper,.049,[[-.577,-.687],[-.796,-.978],[-.15,-.687]]);
    if(above)c.scale(1,-1);
  }
  if(danger)burst(c,0,thought?-.058:0,.521);
  else{
    for(let j=0;j<2;j++)stroke(c,glow,.075,Array.from({length:51},(_,i)=>[-.612+i*.024,.129*sin(i*.159)-.119+j*.247]));
  }
  c.restore();
}

function clock(c,x,y,r,phase){
  dot(c,x,y,r+1,paper);dot(c,x,y,r-1.2,ink);
  for(let i=0;i<12;i++)dot(c,x+.801*r*cos(i*PI/6),y+.801*r*sin(i*PI/6),1.13,paper);
  const a=phase*PI*2;
  stroke(c,glow,2.66,[[x-.35*r,y-.253*r],[x,y],[x+.597*r*sin(a),y-.597*r*cos(a)]]);
  dot(c,x,y,2.4,paper);
}
function minutes(c,W,view){
  const t=min(1,view.instant/.464);
  const y=397,x=.178*W,w=W*.751;
  clock(c,.093*W,378,min(.055*W,24),t*.61);
  stroke(c,faint,1.4,[[x,y],[x+w,y]]);
  for(let i=0;i<=16;i++)stroke(c,faint,1.5,[[x+w*i/16,y],[x+w*i/16,y+(i%4?4:8)]]);
  const line=[];
  for(let i=0;i<=90;i++){
    const u=i*t/90;
    line.push([x+u*w,y-5-48*arousal(.464*u)]);
  }
  stroke(c,glow,3.576,line);
  const [px,py]=line.at(-1);
  c.lineTo(px,y);c.lineTo(x,y);c.fillStyle='#67dfc924';c.fill();
  dot(c,px,py,5.49,paper);
}

function calendar(c,W,view,affected){
  const x=.046*W,w=.908*W/6;
  const current=(view.days-.07)/7;
  const shown=min(6,current+.023);
  for(let i=0;i<6;i++){
    const past=i<current;
    const px=x+i*w+2;
    panel(c,px,333,w-4,77,5,past?'#102c3c':'#0b1a26',past?'#7096a5':'#304554',1.37);
    panel(c,px,333,w-4,8,3,past?'#608796':'#304657','#3d6572');
    for(const dx of [.25,.75])panel(c,px+(w-4)*dx-2,327,4,10,2,paper,ink,.6);
    for(let day=1;day<=7;day++){
      const tx=x+w*(i+(day-.5)/7);
      stroke(c,past?'#85a9ba':'#344e60',1.3,[[tx,344],[tx,347.5]]);
    }
  }
  if(view.reports){
    const line=[[x+3,381]];
    const tx=d=>x+w*(d+.16)/7;
    for(const d of events[+affected])if(view.days>=d){
      line.push([tx(d)-w*.116,381],[tx(d),351],[tx(d)+w*.116,381]);
    }
    line.push([max(x+w*shown,line.at(-1)[0]),381]);
    stroke(c,alarm,3.4,line);
    for(const d of events[+affected])if(view.days>=d)dot(c,tx(d),351,3.396,paper);
    if(affected&&view.days>2){
      const path=[];
      for(let i=0;i<=300;i++){
        const p=.17+i*(shown-.17)/300;
        path.push([x+p*w,396+4.53*sin(p*24)]);
      }
      stroke(c,violet,2.8,path);
    }
  }
  const now=x+w*shown;
  stroke(c,paper,1.36,[[now,344],[now,406]]);
}

// The chronology, self-report and context are screen-aligned layers in the
// same WebGL canvas, so the silent recording needs no overlaid HTML.
export function timeline(scene,affected,mono){
  const {ctx:c,map}=drawing(1536,1024);
  const m=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{image:{value:map},mono},transparent:true,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 st;uniform sampler2D image; uniform bool mono;
      void main(){
        vec4 color=texture2D(image,st);
        if(mono)color.rgb=vec3(dot(color.rgb,vec3(.213,.715,.072)));
        gl_FragColor=color;
        #include <colorspace_fragment>
      }`,
  }),0,0,0);
  m.frustumCulled=false;m.renderOrder=120;
  let talk=null,old='';
  return {
    draw(view,head){
      const {transition:u,ratio,instant:t,reports,days}=view;
      const W=432*ratio;
      const key=[t,view.zoom,view.pan,view.panX,view.yaw,ratio,reports].join();
      if(old===key)return;
      old=key;
      c.setTransform(1536/W,0,0,1024/432,0,0);c.clearRect(0,0,W,432);
      talk=null;
      if(u<1){
        c.globalAlpha=1-smooth(u,0,.475);
        minutes(c,W,view);
        if(reports&&t>.118){
          const x=W*.826,y=247,r=min(56,W*.12);
          c.globalAlpha*=smooth(t,.118,.21);
          const danger=affected&&t<.41;
          bubble(c,x,y,r*(.915+.078*view.effort),danger,false);
          talk={x,y,r};
        }
      }
      if(u>0){
        c.globalAlpha=smooth(u,.5,1);
        calendar(c,W,view,affected);
        if(reports){
          const acute=events[+affected].some(d=>days>=d&&days<d+2.41);
          if(acute||affected){
            const r=min(43,W*.087);
            const x=Math.min(W-r*1.2,Math.max(r*1.24,head.x*W+1.39*r));
            const y=Math.min(273,Math.max(1.5*r,head.y*432-1.08*r));
            bubble(c,x,y,r,true,!acute,true);
            talk={x,y,r};
          }
        }
      }
      c.globalAlpha=1;
      map.needsUpdate=true;
    },
    hit(x,y,view){
      const W=432*view.ratio;
      if(y>.758){
        if(view.chapter<2)return 'settling';
        if(y>.895&&affected)return 'worry';
        return x<.222?'single':'recurring';
      }
      if(talk&&Math.abs(talk.x-x*W)<talk.r&&Math.abs(talk.y-y*432)<talk.r)
        return view.chapter<2?'fear':view.days<4?'single':view.days<21?'recurring':'worry';
      if(view.chapter<2&&x>.708)return 'heart';
    },
  };
}
