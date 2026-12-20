import {tube,mix,junctionCap} from './geometry.js';
import {cordX,cordArtery,confluence} from './anatomy.js';
import {smooth} from './narrative.js';

// Distended tracks in the moving frame of the cord, (cranial, lateral, anterior).
// Each row begins on the posterior upper pole and ends on a common collector.
// Irregular returning bends distinguish the plexus from a bundle of parallel tubes.
const tracks=[
  [[-.37,-.23,-.16],[-.114,-.234,.015],[.068,-.44,.105],[.25,-.41,.19],
    [.406,-.235,.275],[.56,-.29,.315],[.71,-.546,.301],[.912,-.49,.242],
    [1.03,-.242,.24],[1.24,-.281,.302],[1.34,-.46,.325],[1.56,-.444,.268],
    [1.748,-.207,.248],[1.931,-.267,.198],[2.105,-.212,.134]],
  [[-.41,-.12,-.25],[-.11,-.243,-.152],[.12,-.455,-.086],[.26,-.575,.071],
    [.462,-.61,.165],[.556,-.496,.093],[.592,-.265,.006],[.793,-.262,-.009],
    [.953,-.546,-.052],[1.043,-.683,.082],[1.253,-.63,.156],[1.39,-.348,.095],
    [1.549,-.291,-.005],[1.708,-.429,-.03],[1.881,-.363,.012],[2.105,-.212,.134]],
  [[-.38,.072,-.23],[-.086,.126,.01],[.143,.253,.144],[.259,.452,.183],
    [.438,.438,.255],[.61,.205,.26],[.789,.245,.317],[.841,.5,.342],
    [.989,.586,.277],[1.16,.461,.26],[1.207,.215,.353],[1.395,.215,.331],
    [1.545,.423,.288],[1.759,.385,.164],[1.916,.178,.225],[2.14,.131,.105]],
  [[-.45,.181,-.3],[-.156,.283,-.106],[.099,.454,-.032],[.37,.602,.015],
    [.523,.477,.016],[.635,.329,.051],[.748,.551,.121],[.92,.7,.032],
    [1.129,.624,.003],[1.277,.365,.093],[1.405,.437,.106],[1.45,.595,.02],
    [1.633,.626,-.09],[1.78,.392,-.095],[2.14,.131,.105]],
  [[-.435,-.03,-.325],[-.142,-.131,-.24],[.13,-.29,-.243],[.365,-.186,-.331],
    [.525,.022,-.397],[.644,-.168,-.341],[.807,-.433,-.248],[1.013,-.326,-.291],
    [1.154,-.051,-.292],[1.375,-.084,-.248],[1.509,-.327,-.252],[1.669,-.161,-.212],
    [1.896,-.058,-.109],[2.105,-.212,.134]],
  [[-.31,.146,-.146],[-.095,.171,-.147],[.199,.145,-.226],[.396,.36,-.12],
    [.563,.361,-.153],[.753,.073,-.194],[.923,.121,-.23],[1.029,.396,-.214],
    [1.241,.414,-.132],[1.376,.158,-.123],[1.622,.027,-.07],[1.745,.19,-.111],
    [1.916,.101,-.086],[2.14,.131,.105]],
];

function local([y,x,z]) { return [x+cordX(y),y,z]; }

function track(index,full) {
  const nodes=tracks[index];
  return nodes.map(([y,x,z],k)=>{
    const s=smooth(y,-.22,.51)*(1-smooth(y,1.52,2.23));
    const atBranch=k===nodes.length-1;
    const side=index<2?-1:index<4?1:0;
    const factor=full?1:1-.62*s;
    const dx=full||atBranch?0:side*s*.062;
    const yy=full?y:mix(y,mix(nodes[0][0],nodes.at(-1)[0],k/(nodes.length-1)),s*.55);
    return local([yy,x*factor+dx,z*(1-(full?0:.43*s))]);
  });
}

export function network(group,m) {
  const veins=tracks.map((_,i)=>{
    function radius(full) {
      return u=>{
        const swell=smooth(u,.04,.254)*(1-smooth(u,.813,1));
        const base=(i<4?.042:.032)*(.74+.26*smooth(u,0,.16));
        const bulge=(i<4?.071:.046)*(.79+.18*sinLoop(u,i));
        return base+(full?bulge*(.31+.69*swell):.003*sinLoop(u,i));
      };
    }
    return tube(group,i%2?m.deep:m.vein,'plexus',track(i,false),radius(false),108,14,
      {points:track(i,true),radius:radius(true)});
  });
  function sinLoop(u,i) {
    return Math.sin(u*25+i)*.69+Math.cos(50*u+i*.62)*.31;
  }
  junctionCap(group,m.vein,'vein',confluence,.099);
  junctionCap(group,m.artery,'artery',cordArtery,.044);
  for(const i of [0,2]) {
    const from=local(tracks[i].at(-1));
    const fork=[from,[i===0?.431:.709,2.254,i===0?.016:.009],confluence];
    junctionCap(group,m.vein,'plexus',from,.055);
    tube(group,m.vein,'plexus',fork,u=>mix(.054,.073,u),20,12,{points:fork,radius:u=>mix(.067,.083,u)});
  }
  // Short communicating veins join named knots rather than floating beside a tube.
  const bridges=[
    [0,4,1,5,.115],[0,9,1,11,-.03],[1,8,4,6,.035],[4,4,5,5,-.015],
    [4,9,5,10,.044],[2,6,3,6,.031],[2,11,3,9,.011],[3,4,5,3,-.018],
    [3,11,5,8,.035],[0,12,4,10,-.059],[2,3,5,2,-.028],
  ];
  for(const [a,b,c,d,bow] of bridges) {
    const path=full=>{
      const p=track(a,full)[b], q=track(c,full)[d];
      return [p,[mix(p[0],q[0],.47),mix(p[1],q[1],.52)+bow,mix(p[2],q[2],.54)-.036],q];
    };
    tube(group,m.deep,'plexus',path(false),.021,16,8,{points:path(true),radius:.044});
  }
  const artery=tube(group,m.artery,'artery',[cordArtery,...[
    [2.144,-.026,.197],[1.849,-.032,.168],[1.593,.036,.147],[1.372,.003,.187],
    [1.14,-.048,.158],[.864,-.016,.135],[.631,.035,.162],[.427,-.023,.183],
    [.236,-.057,.147],[.069,-.008,.075],[-.127,-.016,-.068],[-.33,-.048,-.139],
    [-.453,-.058,-.158],
  ].map(local)],u=>.044-.009*u,108,12);
  return {artery,veins};
}
