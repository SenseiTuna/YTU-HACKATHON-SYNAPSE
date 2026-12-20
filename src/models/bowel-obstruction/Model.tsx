import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Group, Vector3 } from 'three';
import { CutWall } from './CutWall';
import { IntraluminalContents, Accumulation } from './Contents';
import { Adhesion, Mesentery, ParietalSurface } from './Mesentery';
import { Overview } from './Overview';
import { clamp } from './geometry';
import type { Variant } from './anatomy';

export type { Variant } from './anatomy';
export type View='organ'|'section';
export interface BowelObstructionModelProps {view:View;variant:Variant;phase:number;accumulation:number;labels:boolean}
type Label={id:string;latin:string;tr:string;right?:boolean;bottom?:boolean};
export function anchorsFor(view:View,variant:Variant):Label[] {
  if(view==='organ')return [
    {id:'small-bowel',latin:'Intestinum tenue',tr:'ince bağırsak'},
    {id:'mesentery',latin:'Mesenterium',tr:'bağırsak askısı',right:true,bottom:true},
  ];
  const labels:Label[]=[
    {id:'proximal',latin:'Proksimal ans',tr:'',bottom:true},
    {id:'distal',latin:'Distal ans',tr:'',bottom:true,right:true},
    {id:'lumen',latin:'Lumen',tr:'iç boşluk'},
  ];
  if(variant==='mechanical')labels.push({id:'band',latin:'Yapışıklık bandı',tr:'',right:true});
  return labels;
}
const xmlns='http://www.w3.org/2000/svg';
function svgNode<K extends keyof SVGElementTagNameMap>(tag:K, attrs:Record<string,string>) {
  const node=document.createElementNS(xmlns,tag);
  for(const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
  return node;
}
interface LabelElements { label:Label; leader:SVGPathElement; dot:SVGCircleElement; box:SVGGElement; width:number }
function StructureLabels({root,view,variant}: {root:RefObject<Group|null>;view:View;variant:Variant}) {
  const {gl,invalidate}=useThree();
  const elements=useRef<LabelElements[]>([]);
  const projected=useMemo(()=>new Vector3(),[]);
  useEffect(()=>{
    const host=gl.domElement.parentElement;
    if(!host)return;
    const overlay=svgNode('svg',{width:'100%',height:'100%',role:'img','aria-label':'Anatomik yapılar'});
    Object.assign(overlay.style,{position:'absolute',inset:'0',pointerEvents:'none'});
    elements.current=anchorsFor(view,variant).map(label=>{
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
  },[gl,view,variant,invalidate]);
  useFrame(({size,camera})=>{
    for(const {label,leader,dot,box,width} of elements.current) {
      const point=root.current?.getObjectByName('anchor:'+label.id);
      if(!point)continue;
      point.getWorldPosition(projected).project(camera);
      const x=(projected.x+1)*size.width*.5, y=(1-projected.y)*size.height*.5;
      const pad=size.width>500?15:5;
      const bx=label.right?size.width-width-pad:pad, height=label.tr?37:24;
      const by=label.bottom?size.height-height-pad:pad;
      const tip=Math.min(bx+width-7,Math.max(x,bx+7));
      box.setAttribute('transform','translate('+bx+','+by+')');
      leader.setAttribute('d','M '+x+' '+y+' L '+tip+' '+(label.bottom?by:by+height));
      dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));
    }
  });
  return null;
}
export function Model({view,variant,phase,accumulation,labels}:BowelObstructionModelProps) {
  const root=useRef<Group>(null);
  const time=clamp(phase), amount=variant==='mechanical'?clamp(accumulation):0;
  return <group ref={root} name="bowel-obstruction">
    {view==='organ'?<Overview/>:<group name={'section:'+variant}>
      <ParietalSurface/>
      <Mesentery variant={variant} amount={amount}/>
      <CutWall variant={variant} phase={time} accumulation={amount}/>
      {variant!=='healthy' && <Accumulation amount={variant==='ileus'?1:amount} variant={variant}/>}
    {variant==='mechanical' && <Adhesion/>}
      <IntraluminalContents variant={variant} phase={time}/>
    </group>}
    {labels && <StructureLabels root={root} view={view} variant={variant}/>}
  </group>;
}
export { Model as BowelObstructionModel };
