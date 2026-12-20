import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Group, Vector3 } from 'three';
import { ColonOverview } from './ColonOverview';
import { Segment, sensoryOrigin, sensoryScale } from './ColonSection';
import { SensoryRoute } from './SensoryRoute';
import { clamp } from './geometry';

export type IbsView = 'organ'|'motion'|'sensation';
export type IbsVariant = 'healthy'|'affected'|'pair';
export interface IbsModelProps { view:IbsView; phase:number; labels:boolean; variant?:IbsVariant }

type Label = {id:string; latin:string; tr:string; right?:boolean; bottom?:boolean};
export const ibsAnchors:Record<IbsView, Label[]> = {
  organ: [
    {id:'colon',latin:'Colon',tr:'kalın bağırsak'},
    {id:'descending',latin:'Colon descendens',tr:'inen kolon',right:true,bottom:true},
  ],
  motion: [
    {id:'lumen',latin:'Lumen',tr:'iç boşluk'},
    {id:'muscle',latin:'Tunica muscularis',tr:'kas tabakası',right:true,bottom:true},
  ],
  sensation: [
    {id:'plexus',latin:'Enterik sinir ağı',tr:'',bottom:true},
    {id:'afferent',latin:'Duyusal iletim yolu',tr:'',right:true},
    {id:'drg',latin:'Ganglion spinale',tr:'',right:true,bottom:true},
  ],
};
const xmlns='http://www.w3.org/2000/svg';
function svgNode<K extends keyof SVGElementTagNameMap>(tag:K, attrs:Record<string,string>) {
  const node=document.createElementNS(xmlns,tag);
  for(const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
  return node;
}
interface LabelElements { label:Label; leader:SVGPathElement; dot:SVGCircleElement; box:SVGGElement; width:number }
function StructureLabels({root,view}: {root:RefObject<Group|null>;view:IbsView}) {
  const {gl,invalidate}=useThree();
  const elements=useRef<LabelElements[]>([]);
  const projected=useMemo(()=>new Vector3(),[]);
  useEffect(()=>{
    const host=gl.domElement.parentElement;
    if(!host)return;
    const overlay=svgNode('svg',{width:'100%',height:'100%',role:'img','aria-label':'Anatomik yapılar'});
    Object.assign(overlay.style,{position:'absolute',inset:'0',pointerEvents:'none'});
    elements.current=ibsAnchors[view].map(label=>{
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
  },[gl,view,invalidate]);
  useFrame(({size,camera})=>{
    for(const {label,leader,dot,box,width} of elements.current) {
      // In a pair, retain labels on the corresponding left/right specimen.
      const specimen=root.current?.getObjectByName(label.right?'ibs:affected':'ibs:healthy');
      const point=specimen?.getObjectByName('anchor:'+label.id) ?? root.current?.getObjectByName('anchor:'+label.id);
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
function Specimen({view,phase,affected}: {view:'motion'|'sensation';phase:number;affected:boolean}) {
  const sensory=view==='sensation';
  return <group name={affected?'ibs:affected':'ibs:healthy'}>
    <group position={sensory?sensoryOrigin:[0,0,0]} scale={sensory?sensoryScale:1}>
      <Segment phase={phase} affected={affected} sensory={sensory}/>
    </group>
    {sensory && <SensoryRoute phase={phase} affected={affected}/>}
  </group>;
}
export function Model({view,phase,labels,variant='pair'}:IbsModelProps) {
  const root=useRef<Group>(null);
  const t=clamp(phase), offset=view==='motion'?.74:.93;
  return <group ref={root} name="ibs">
    {view==='organ'?<ColonOverview/>:variant==='pair'?<>
      <group position={[-offset,0,0]}><Specimen view={view} phase={t} affected={false}/></group>
      <group position={[offset,0,0]}><Specimen view={view} phase={t} affected/></group>
    </>:<Specimen view={view} phase={t} affected={variant==='affected'}/>}
    {labels && <StructureLabels root={root} view={view}/>}
  </group>;
}
export {Model as IbsModel};
