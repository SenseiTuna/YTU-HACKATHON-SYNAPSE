import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Group, Vector3 } from 'three';
import type { Region, Variant, View } from './Disc';
import { Distribution } from './Distribution';
import { Spine } from './Spine';
import { clamp, ease } from './geometry';

export type {Region,Variant,View} from './Disc';
export interface RadiculopathyModelProps {region:Region;view:View;variant:Variant;phase:number;labels:boolean}
type Label={id:string;latin:string;tr:string;right?:boolean;bottom?:boolean;middle?:boolean};
export function radiculopathyAnchors(region:Region,view:View):Label[] {
  const lumbar=region==='lumbar';
  if(view==='distribution')return lumbar?[
    {id:'skin-proximal',latin:'Crus',tr:'bacağın dış yüzü'},
    {id:'skin-distal',latin:'Dorsum pedis',tr:'ayak sırtı',right:true,bottom:true},
  ]:[
    {id:'skin-proximal',latin:'Antebrachium',tr:'önkolun radyal tarafı'},
    {id:'skin-distal',latin:'Pollex',tr:'başparmak',right:true,bottom:true},
  ];
  const root:Label={id:'root',latin:lumbar?'Radix L5':'Radix C6',tr:lumbar?'aşağı seyreden L5 kökü':'çıkan C6 kökü',right:true,bottom:true};
  if(view==='sagittal')return [{id:'disc',latin:'Discus intervertebralis',tr:'omurlar arası disk'},root];
  return [
    {id:'annulus',latin:'Anulus fibrosus',tr:'fibröz halka'},
    {id:'nucleus',latin:'Nucleus pulposus',tr:'jelatinöz çekirdek',bottom:true},
    {id:'foramen',latin:'Foramen intervertebrale',tr:'omurlar arası delik',right:true},
    ...(lumbar?[{id:'exiting',latin:'Radix L4',tr:'çıkan L4 kökü',right:true,middle:true}]:[]),
    root,
  ];
}
const xmlns='http://www.w3.org/2000/svg';
function svgNode<K extends keyof SVGElementTagNameMap>(tag:K, attrs:Record<string,string>) {
  const node=document.createElementNS(xmlns,tag);
  for(const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
  return node;
}
interface LabelElements { label:Label; leader:SVGPathElement; dot:SVGCircleElement; box:SVGGElement; width:number }
function StructureLabels({root,view,region}: {root:RefObject<Group|null>;view:View;region:Region}) {
  const {gl,invalidate}=useThree();
  const elements=useRef<LabelElements[]>([]);
  const projected=useMemo(()=>new Vector3(),[]);
  useEffect(()=>{
    const host=gl.domElement.parentElement;
    if(!host)return;
    const overlay=svgNode('svg',{width:'100%',height:'100%',role:'img','aria-label':'Anatomik yapılar'});
    Object.assign(overlay.style,{position:'absolute',inset:'0',pointerEvents:'none'});
    elements.current=radiculopathyAnchors(region,view).map(label=>{
      const leader=svgNode('path',{stroke:'#93b9b7','stroke-width':'1',fill:'none'});
      const dot=svgNode('circle',{r:'2.2',fill:'#c8f2df'});
      const box=svgNode('g',{});
      const width=17+6.5*Math.max(label.latin.length,label.tr.length+2);
      box.appendChild(svgNode('rect',{width:String(width),height:label.tr?'37':'24',rx:'3',fill:'#10252e','fill-opacity':'.93'}));
      const text=svgNode('text',{'font-family':'system-ui,sans-serif','font-size':'11.5',fill:'#e8f3ef'});
      const a=svgNode('tspan',{x:'8',y:'16'});a.textContent=label.latin;text.appendChild(a);
      if(label.tr) {
        const b=svgNode('tspan',{x:'8',y:'31',fill:'#c3d6d1'});
        b.textContent='('+label.tr+')';text.appendChild(b);
      }
      box.appendChild(text);overlay.append(leader,dot,box);
      return {label,leader,dot,box,width};
    });
    host.appendChild(overlay);invalidate();
    return ()=>{overlay.remove();elements.current=[];};
  },[gl,view,region,invalidate]);
  useFrame(({size,camera})=>{
    for(const {label,leader,dot,box,width} of elements.current) {
      const point=root.current?.getObjectByName('anchor:'+label.id);
      if(!point)continue;
      point.getWorldPosition(projected).project(camera);
      const x=(projected.x+1)*size.width*.5, y=(1-projected.y)*size.height*.5;
      const pad=size.width>500?15:5;
      const bx=label.right?size.width-width-pad:pad, height=label.tr?37:24;
      const by=label.middle ? size.height*.5-height*.5 : label.bottom ? size.height-height-pad : pad;
      const tip=Math.min(bx+width-7,Math.max(x,bx+7));
      box.setAttribute('transform','translate('+bx+','+by+')');
      leader.setAttribute('d','M '+x+' '+y+' L '+tip+' '+(label.bottom?by:by+height));
      dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));
    }
  });
  return null;
}
export function Model({region,view,variant,phase,labels}:RadiculopathyModelProps) {
  const root=useRef<Group>(null);
  const t=clamp(phase),affected=variant==='affected';
  const amount=affected?(view==='sagittal'?1:ease(t/.86)):0;
  return <group ref={root} name={'radiculopathy:'+region}>
    {view==='distribution'
      ?<Distribution region={region} affected={affected} phase={t}/>
      :<Spine region={region} amount={amount} sagittal={view==='sagittal'}/>}
    {labels && <StructureLabels root={root} view={view} region={region}/>}
  </group>;
}
export {Model as RadiculopathyModel};
