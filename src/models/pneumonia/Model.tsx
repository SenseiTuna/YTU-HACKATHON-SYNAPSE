import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Vector3 } from 'three';
import { Alveoli } from './Alveoli';
import { LungOverview } from './LungOverview';
import { unit } from './geometry';

export type PneumoniaView = 'organ' | 'micro';
export interface PneumoniaModelProps {
  view: PneumoniaView;
  /** One tidal cycle: zero at end expiration, one half at end inspiration. */
  phase: number;
  /** Local consolidation, independent of respiration. */
  disease: number;
  /** Continuous capillary transit in turns. */
  perfusion: number;
  labels: boolean;
}

interface NamedAnchor { id: string; latin: string; turkish: string; right: boolean; vertical: 'top'|'bottom' }
export const pneumoniaAnchors: Record<PneumoniaView, NamedAnchor[]> = {
  organ: [
    {id:'pulmo-dexter',latin:'Pulmo dexter',turkish:'sağ akciğer',right:false,vertical:'top'},
    {id:'lobus-inferior',latin:'Lobus inferior',turkish:'alt lob',right:false,vertical:'bottom'},
  ],
  micro: [
    {id:'bronchiolus-respiratorius',latin:'Bronchiolus respiratorius',turkish:'respiratuvar bronşiyol',right:false,vertical:'top'},
    {id:'alveoli-pulmonis',latin:'Alveoli pulmonis',turkish:'akciğer hava keseleri',right:false,vertical:'bottom'},
    {id:'capillaries',latin:'Alveoler kapiller ağ',turkish:'',right:true,vertical:'bottom'},
  ],
};
const ns='http://www.w3.org/2000/svg';
function createSvg<K extends keyof SVGElementTagNameMap>(tag:K, attributes:Record<string,string>) {
  const node=document.createElementNS(ns,tag);
  Object.entries(attributes).forEach(([key,value])=>node.setAttribute(key,value));
  return node;
}
function Labels({root,view}: {root: React.RefObject<Group|null>; view:PneumoniaView}) {
  const {gl}=useThree();
  const nodes=useRef<{a: NamedAnchor; line:SVGPathElement; dot:SVGCircleElement; box:SVGGElement; width:number}[]>([]);
  useEffect(()=>{
    const host=gl.domElement.parentElement;
    if(!host)return;
    const svg=createSvg('svg',{width:'100%',height:'100%',role:'img','aria-label':'Anatomi etiketleri'});
    Object.assign(svg.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'visible'});
    nodes.current=pneumoniaAnchors[view].map(a=>{
      const line=createSvg('path',{stroke:'#91b9ba','stroke-width':'1',fill:'none'});
      const dot=createSvg('circle',{r:'2.4',fill:'#c8f2e5'});
      const box=createSvg('g',{});
      const text=createSvg('text',{'font-family':'system-ui, sans-serif','font-size':'11.5','font-weight':'500',fill:'#e7f1ed'});
      const top=createSvg('tspan',{x:'8',y:'16'});top.textContent=a.latin;text.appendChild(top);
      if(a.turkish){
        const bottom=createSvg('tspan',{x:'8',y:'31',fill:'#b5c8c7'});bottom.textContent='('+a.turkish+')';text.appendChild(bottom);
      }
      box.appendChild(text); svg.append(line,dot,box);
      const width=Math.max(a.latin.length,a.turkish.length+2)*6.1+16;
      const rect=createSvg('rect',{rx:'3',width:String(width),height:a.turkish?'38':'25',fill:'#0b202a','fill-opacity':'.92'});
      box.insertBefore(rect,text);
      return {a,line,dot,box,width};
    });
    host.appendChild(svg);
    return ()=>{svg.remove();nodes.current=[];};
  },[gl,view]);
  useFrame(({camera,size})=>{
    if(!root.current)return;
    for(const {a,line,dot,box,width} of nodes.current){
      const anchor=root.current.getObjectByName('anchor:'+a.id);
      if(!anchor)continue;
      const p=anchor.getWorldPosition(new Vector3()).project(camera);
      const x=(p.x+1)*size.width/2,y=(1-p.y)*size.height/2;
      const pad=size.width<500?6:16;
      const bx=a.right?size.width-width-pad:pad;
      const by=a.vertical==='top'?pad:size.height-(a.turkish?38:25)-pad;
      const tipX=Math.max(bx+8,Math.min(x,bx+width-8));
      const tipY=by+(a.vertical==='top'?(a.turkish?38:25):0);
      box.setAttribute('transform','translate('+bx+','+by+')');
      line.setAttribute('d','M '+x+' '+y+' L '+tipX+' '+tipY);
      dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));
    }
  });
  return null;
}
export function Model({view,phase,disease,perfusion,labels}:PneumoniaModelProps) {
  const root=useRef<Group>(null);
  return <group ref={root} name="pneumonia">
    {view==='organ'?<LungOverview phase={unit(phase)} disease={unit(disease)}/>
      :<Alveoli phase={unit(phase)} disease={unit(disease)} perfusion={Number.isFinite(perfusion)?perfusion:0}/>}
    {labels && <Labels root={root} view={view}/>}
  </group>;
}
export { Model as PneumoniaModel };
