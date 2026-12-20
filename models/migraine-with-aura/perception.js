// Perceived field in each eye; units below are drawing coordinates, not visual degrees.
export function createPerception(canvas) {
  const ctx=canvas.getContext('2d');
  const base=document.createElement('canvas');base.width=600;base.height=260;
  const g=base.getContext('2d');
  function polygon(points,fill) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();
  }
  function line(points,color,width=1) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  // A fixed coastal view supplies landmarks on either side of central fixation.
  const sky=g.createLinearGradient(0,0,0,176);sky.addColorStop(0,'#2f5362');sky.addColorStop(1,'#d5d2ac');
  g.fillStyle=sky;g.fillRect(0,0,600,260);
  g.fillStyle='#e7d2ac';g.beginPath();g.arc(408,58,23,0,2*Math.PI);g.fill();
  polygon([[0,115],[58,89],[91,105],[155,66],[184,81],[226,46],[273,86],[307,64],[368,108],[415,91],[452,111],[509,75],[542,92],[600,61],[600,175],[0,175]],'#7f9991');
  polygon([[0,127],[44,110],[88,123],[130,99],[172,114],[235,85],[271,116],[317,99],[356,129],[406,117],[450,133],[510,96],[551,118],[600,94],[600,172],[0,172]],'#506e70');
  const water=g.createLinearGradient(0,145,0,260);water.addColorStop(0,'#93b9ae');water.addColorStop(1,'#284d59');
  g.fillStyle=water;g.fillRect(0,144,600,116);
  for(let j=0;j<14;j++)for(let i=0;i<8;i++){
    const x=(i*83+j*47)%615-15,y=147+j*7;
    line([[x,y],[x+10+j*.8,y-1],[x+21+j,y]],j%3?'#779c97':'#aec3af',1.1);
  }
  polygon([[0,190],[42,174],[80,172],[125,142],[157,145],[184,141],[219,158],[250,167],[269,178],[197,182],[131,186],[62,205],[0,215]],'#304848');
  // Lighthouse and keeper's house, with high-contrast stripes at left of fixation.
  polygon([[143,144],[150,70],[166,70],[176,147]],'#eee1bf');
  polygon([[147,103],[169,103],[171,117],[146,117]],'#855e52');
  polygon([[150,69],[150,57],[166,57],[166,69]],'#263e42');
  g.fillStyle='#f4dba1';g.fillRect(154,59,8,8);
  polygon([[146,55],[158,43],[170,55]],'#4b4d49');
  line([[144,71],[172,71]],'#374947',4);line([[157,44],[157,38]],'#304444',1.5);
  polygon([[103,150],[103,131],[139,128],[141,146]],'#c6bda2');polygon([[98,132],[112,118],[139,120],[144,129]],'#78574f');
  g.fillStyle='#425554';g.fillRect(113,135,5,7);g.fillRect(126,133,5,7);
  polygon([[376,182],[396,182],[388,186],[380,186]],'#28474a');polygon([[386,179],[386,155],[375,180]],'#ece0c5');
  polygon([[495,204],[527,205],[518,211],[503,210]],'#233b40');polygon([[511,202],[511,159],[492,201]],'#d9c6a7');
  polygon([[511,165],[526,201],[513,201]],'#eee1c9');
  polygon([[0,231],[56,216],[74,219],[106,211],[120,216],[148,211],[183,216],[168,229],[117,239],[74,260],[0,260]],'#293e3e');
  function eye(cx,cy,s,open,index,caption) {
    ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);
    ctx.lineWidth=1.25;ctx.strokeStyle='#b3c9c7';ctx.fillStyle='#233d46';ctx.beginPath();
    ctx.moveTo(-13,0);ctx.quadraticCurveTo(-1,open?-10:6,13,0);ctx.quadraticCurveTo(0,9,-13,0);ctx.fill();ctx.stroke();
    if(open){ctx.fillStyle='#9bc8c4';ctx.beginPath();ctx.arc(0,0,4.4,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#13242c';ctx.beginPath();ctx.arc(0,0,2.2,0,Math.PI*2);ctx.fill();}
    ctx.restore();
    if(caption){ctx.fillStyle='#ccdedb';ctx.font='12px system-ui';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(caption,cx+16*s,cy);}
  }
  function aura(t,amplitude,progress){
    // The jagged positive edge moves away from fixation. A zone of missing detail
    // follows on its central side; the unaffected hemifield stays untouched.
    const rx=15+239*progress, ry=8+111*progress, cx=295,cy=131;
    const edge=[],inner=[],n=32;

    for(let i=0;i<=n;i++){
      const a=-1.16+2.32*i/n, tooth=i%2===0?1.055:.968;
      edge.push([cx-rx*Math.cos(a)*tooth,cy+ry*Math.sin(a)*tooth]);
      const innerScale=.47+.13*Math.abs(Math.sin(a));
      inner.push([cx-rx*Math.cos(a)*innerScale,cy+ry*Math.sin(a)*innerScale]);
    }
    ctx.save();ctx.globalAlpha=amplitude;
    ctx.beginPath();edge.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));inner.slice().reverse().forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();
    const fog=ctx.createLinearGradient(cx-rx,30,cx,180);fog.addColorStop(0,'rgba(45,58,64,.96)');fog.addColorStop(1,'rgba(106,120,122,.85)');
    ctx.fillStyle=fog;ctx.fill();
    ctx.beginPath();edge.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.lineJoin='miter';ctx.strokeStyle='#354751';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='#fff3ce';ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();edge.forEach(([x,y],i)=>{const px=x*.91+cx*.09,py=y*.91+cy*.09;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});
    ctx.lineWidth=2.2;ctx.strokeStyle='#e7d8ff';ctx.stroke();ctx.restore();
  }
  return function draw(state,amplitude,progress){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return null;
    const dpr=Math.min(2,devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(pw/w,0,0,ph/h,0,0);ctx.clearRect(0,0,w,h);
    const stack=w<193 && h>=112;
    const rowHeight=stack ? h/2 : h;
    const top=Math.max(20,Math.min(32,rowHeight*.23)), gap=Math.max(4,Math.min(12,w*.022));
    const ww=Math.min(stack?w-2*gap:(w-3*gap)/2,(rowHeight-top-6)*600/260),hh=ww*260/600;
    const left=stack?(w-ww)/2:(w-ww*2-gap)/2;
    const firstY=top+Math.max(0,(rowHeight-top-6-hh)*.35);
    const windows=[];
    for(let i=0;i<2;i++){
      const x=stack?left:left+i*(ww+gap), y=stack?firstY+i*rowHeight:firstY;
      const open=state.eyeView==='both'||state.eyeView===(i===0?'left':'right');
      const caption=state.labeled&&ww>82?(state.lang==='en'?['Left eye','Right eye']:['Sol göz','Sağ göz'])[i]:'';
      eye(x+ww/2-(caption?22:0),y-top*.48,Math.min(1.05,Math.max(.63,ww/140)),open,i,caption);
      windows.push({x:x/w,y:y/h,width:ww/w,height:hh/h});
      ctx.save();ctx.translate(x,y);ctx.scale(ww/600,hh/260);
      ctx.beginPath();ctx.roundRect(0,0,600,260,18);ctx.clip();
      if(open){
        ctx.drawImage(base,0,0);
        if(amplitude>0)aura(state.t,amplitude,progress);
        ctx.strokeStyle='#faf7e6';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(294,130);ctx.lineTo(306,130);ctx.moveTo(300,124);ctx.lineTo(300,136);ctx.stroke();
      }else{ctx.fillStyle='#13252d';ctx.fillRect(0,0,600,260);}
      ctx.restore();
    }
    canvas.dataset.windows=JSON.stringify(windows);canvas.dataset.band=String(amplitude);
    const visible=windows[state.eyeView==='right'?1:0];
    return {x:visible.x*w+.28*ww,y:visible.y*h+hh*.48};
  };
};
