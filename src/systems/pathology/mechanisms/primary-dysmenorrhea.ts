import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type P, Tissue, cells, E, L, bell, rand, cos, sin, PI} from './shared/g05.ts';

function build(root:T.Group){
  const body=new Tissue(),tract=new Tissue();
  const wall=(s:number,u:number,v:number,k:number):P=>{
    const dome=Math.sqrt(Math.max(0,1-Math.max(0,(u-.854)/.146)**2));
    const cavity=(.099+1.28*E(u,.35,.869))*dome;
    const muscle=.543+.683*E(u,.22,.62)-.616*E(u,.69,.88);
    const x=(cavity+(.236+muscle)*v*dome)*(1-.183*k*E(u,.26,.79));
    const y=-2.16+3.72*u+.53*v*E(u,.8,1)-.147*v*bell(u/.069)+k*.108*sin(PI*u);
    return [s*x,y,.042+.051*sin(PI*v)+.022*sin(26*v+13*u)];
  };
  for(const s of [-1,1]){
    body.surface(82,39,0xba6460,(u,v,k)=>wall(s,u,.23+.77*v,k),0xa84b50,.091);
    body.surface(81,16,0xea9e83,(u,v,k)=>wall(s,u,.23*v,k),0xd77867);
    body.surface(78,32,0xb76764,(u,v,k)=>{
      const [x,y,z]=wall(s,u,1,k),a=v*PI/2;
      return [x*cos(a),y,z-.66*Math.abs(x)*sin(a)];
    });
    body.tube(0xf5bea0,(u,k)=>wall(s,u,.012,k),.043,85,8);
    body.tube(0xe1987e,(u,k)=>wall(s,u,1,k),.044,85,8);
    for(let j=0;j<22;j++){
      const v=.247+j*.033;
      body.tube(j%3?0xd68273:0x9f4c51,(u,k)=>{
        const [x,y,z]=wall(s,u,v+.016*sin(22*u+j),k);
        return [x,y,z+.014];
      },u=>.018*sin(PI*u),65,6);
    }
    for(let i=0;i<11;i++){
      const t=.314+.05*i;
      body.tube(0x9c3641,(u,k)=>{
        const [x,y,z]=wall(s,t+.008*sin(27*u+i),.407-.338*u,k);
        return [x,y,z+.038+.014*cos(27*u+i)];
      },(_u,k)=>.019*(1-.19*k),36,6);
    }
    body.tube(0xb83e41,(u,k)=>{
      const [x,y,z]=wall(s,.314+.5*u,.407,k);
      return [x,y,z+.024];
    },(_u,k)=>.043-.014*k,45,9);
  }
  tract.duct(u=>[0,-2.11-.47*u,-.06],.218,.162);
  tract.mount(root,'Vaginal fornix and upper vagina');
  const flex=body.mount(root,'Myometrium, endometrium, spiral vessels and cervix');
  const shedding=cells(root,'Menstrual blood and fragments',29,0x9a2d39,13);
  return (t:number)=>{
    const k=E(t,.154,.54)*(1-E(t,.58,.951));flex(k);
    for(let i=0;i<29;i++){
      const u=.47+.385*rand(i),s=i%2?1:-1;
      const f=E(t,.01+.4*rand(71+i),.817+.378*rand(39+i)),p=wall(s,u,0,k);
      const y=L(p[1],-2.59,E(f,.18,1));
      const canal=E(-y,.54,.91)*(1-E(-y,2.16,2.3));
      const r=(.045+.037*rand(81+i))*(1-E(f,.964,1))*(1-.422*canal);
      const x=(p[0]-s*.61*r)*(1-E(f,0,.34))+(.026-.018*canal)*sin(11*f+i);
      shedding(i,[x,y,.113],r,r*1.4,r*.73,i+f*4);
    }
  };
}

export const mechanism:Mechanism={
  title:["Adet sırasında rahim kasılması","Uterine contraction during menstruation"],kind:'function',
  note:["Tek kasılma ve gevşeme döngüsü büyütülmüştür. Ağrı şiddeti modelden ölçülemez. Her kramp kan akımının azaldığı anlamına gelmez.","One contraction and relaxation cycle is exaggerated. The model cannot measure pain. A cramp does not always mean reduced blood flow."],
  sources:[["MSD Manual · Dysmenorrhea","https://www.msdmanuals.com/professional/gynecology-and-obstetrics/abnormal-uterine-bleeding/dysmenorrhea"]],
  eye:[0.11,0.07,1],center:[0,0,0],size:[5.45,5.43],
  steps:[
    {at:0,title:["Adet başlangıcı","Menstruation begins"],
      text:["Rahmin iç tabakasının işlevsel bölümü dökülmeye başlar. Altındaki kas tabakası miyometriyumdur.","The functional layer of the endometrium starts to shed. The muscle underneath is the myometrium."],
      point:[0.8948,1.417,0.085]},
    {at:0.25,title:["Yerel uyarı","Local signalling"],
      text:["Dökülen endometriyumdan salınan prostaglandinler kasılmayı güçlendirebilir.","Prostaglandins released by shedding endometrium can strengthen contractions."],
      point:[-0.94,0.734,0.148]},
    {at:0.5,title:["Güçlü kasılma","Strong contraction"],
      text:["Miyometriyumun kasılması boşluğun şeklini değiştirir ve kramp şeklinde ağrıya katkıda bulunabilir.","Myometrial contraction changes the shape of the cavity and can contribute to cramping pain."],
      point:[1.3285,0.596,0.1361]},
    {at:0.75,title:["Servikse geçiş","Passage into the cervix"],
      text:["Kan ve dökülen doku rahim boşluğundan servikal kanala ilerler.","Blood and shed tissue pass from the uterine cavity into the cervical canal."],
      point:[0.001,-1.14,0.146]},
    {at:1,title:["Gevşeme","Relaxation"],
      text:["Bu kasılma gevşer. Adet içeriğinin vajinaya doğru çıkışı sürer ve yeni kramplar olabilir.","This contraction subsides. Menstrual flow towards the vagina continues and cramps can recur."],
      point:[0.0859,-2.1398,0.086]},
  ],
  build,
};
