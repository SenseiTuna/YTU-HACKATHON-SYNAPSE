import assert from 'node:assert/strict';
import test from 'node:test';
import { deposits, flowPoint, jetOpening, leafletLandmark, leaflets, openingAt } from '../src/models/aortic/aorticGeometry.ts';
import { phaseAt } from '../src/atlas/cardiacCycle.ts';
import { diagramPosition, ejecting } from '../src/atlas/valveClock.ts';
import { Vector3, Line3 } from 'three';
import { caseReferences } from '../src/systems/caseReferences.ts';
import { practicals } from '../src/systems/practicals.ts';
import { organCases } from '../src/v2/organCatalog.ts';
import type { BufferAttribute } from 'three';

// The final mesh row is the free margin, in commissure-to-commissure order.
function margin(attribute: BufferAttribute, columns: number) {
  return Array.from({ length: columns + 1 }, (_, i) => {
    const index = attribute.count - columns - 1 + i;
    return [attribute.getX(index), attribute.getY(index), attribute.getZ(index)];
  });
}

test('three seams coapt in diastole and only the leaflet opening changes at peak', () => {
  const areas: number[] = [];
  for (const variant of ['healthy', 'diseased'] as const) {
    const cusps = leaflets(variant);
    const closed = cusps.map(({ sheet }) => margin(sheet.getAttribute('position') as BufferAttribute, 80));
    closed.forEach((edge, i) => {
      for (let j = 40; j <= 80; j++) {
        const a = edge[j], b = closed[(i + 1) % 3][80 - j];
        assert.ok(Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) < 0.00001);
      }
    });
    const contour = cusps.flatMap(({ sheet }) =>
      margin(sheet.morphAttributes.position[0] as BufferAttribute, 80));
    const doubleArea = contour.reduce((sum, [x,,z], i) => {
      const next = contour[(i + 1) % contour.length];
      return sum + x * next[2] - z * next[0];
    }, 0);
    areas.push(Math.abs(doubleArea) / 2);
    for (const {sheet, edge} of cusps) { sheet.dispose(); edge.dispose(); }
  }
  assert.ok(areas[1] > 0 && areas[0] > 2 * areas[1]);
  assert.equal(openingAt(0), 0);
  assert.equal(openingAt(0.5), 1);
  assert.equal(openingAt(1), 0);
});

test('an ejected packet goes from ventricle to aorta and passes a narrower throat', () => {
  const widths: number[] = [];
  for (const variant of ['healthy', 'diseased'] as const) {
    const throat: number[] = [];
    for (let lane = 0; lane < 10; lane++) {
      let previousY = -Infinity;
      for (let frame = 0; frame <= 100; frame++) {
        const point = flowPoint(frame / 100, lane, variant, 1);
        assert.ok(point.y > previousY);
        if (point.y >= 0 && point.y <= 0.25) throat.push(Math.hypot(point.x, point.z));
        previousY = point.y;
      }
    }
    widths.push(Math.max(...throat));
  }
  assert.ok(widths[1] > 0 && widths[1] < widths[0] / 2);
});

test('the aortic animation and the diagram agree across the wrap and both closed intervals',()=>{
  for(let i=0;i<=1000;i++){
    const t=i/1000;
    assert.equal(phaseAt(diagramPosition(t)),ejecting(t)?'pumping':'filling');
    if(!ejecting(t)) assert.equal(jetOpening(openingAt(t)),0);
  }
  assert.equal(diagramPosition(0),diagramPosition(1));
});

test('the deposit marker stays on a calcified vertex and the commissures and free rim are spared',()=>{
  const cusps=leaflets('diseased');
  for(const [i,{sheet,edge}] of cusps.entries()){
    const uv=sheet.getAttribute('uv');
    let marked=false;
    for(let k=0;k<uv.count;k++){
      const u=uv.getX(k), v=uv.getY(k);
      const amount=deposits(u,v,i);
      if (v>=.9 || u<.06 || u>.94) assert.equal(amount,0);
      if(i!==2 || amount<.35) continue;
      const start = new Vector3().fromBufferAttribute(sheet.getAttribute('position'),k);
      if(start.distanceTo(leafletLandmark('diseased',0))>1e-6) continue;
      const end = new Vector3().fromBufferAttribute(sheet.morphAttributes.position[0],k);
      for(const time of [.27,.5,.72,1]){
        const position = start.clone().lerp(end,openingAt(time));
        assert.ok(position.distanceTo(leafletLandmark('diseased',time))<1e-6);
      }
      marked=true;
    }
    if(i===2) assert.ok(marked);
    sheet.dispose(); edge.dispose();
  }
});

test('the jet fits inside each moving free edge, including the enlarged cell markers',()=>{
  for(const variant of ['healthy','diseased'] as const){
    const cusps=leaflets(variant);
    for(const o of [.25,.3,.5,.75,1]){
      const vertices=cusps.flatMap(({sheet})=>Array.from({length:80},(_,k)=>{
        const i=sheet.getAttribute('position').count-81+k;
        return new Vector3().fromBufferAttribute(sheet.getAttribute('position'),i)
          .lerp(new Vector3().fromBufferAttribute(sheet.morphAttributes.position[0],i),o).setY(0);
      }));
      const edges=vertices.map((p,i)=>new Line3(p,vertices[(i+1)%vertices.length]));
      const tmp=new Vector3();
      for(let lane=0;lane<10;lane++) for(let step=0;step<=100;step++){
        const p=flowPoint(step/100,lane,variant,o);
        if(p.y<0 || p.y>.58) continue;
        p.y=0;
        let inside=false;
        for(const edge of edges){
          const {start:a,end:b}=edge;
          if ((a.z>p.z)!==(b.z>p.z) && p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x) inside=!inside;
          assert.ok(edge.closestPointToPoint(p,true,tmp).distanceTo(p)>.035*jetOpening(o)+.038);
        }
        assert.ok(inside);
      }
    }
    for(const {sheet,edge} of cusps){ sheet.dispose(); edge.dispose(); }
  }
});

test('each normal reference resolves to a known case and a region with the requested mesh',()=>{
  for(const [key,r] of Object.entries(caseReferences)){
    assert.ok(organCases.some(c=>c.id===key),key);
    const region=practicals.find(p=>p.id===r!.region);
    assert.ok(region,key);
    if(r?.mesh) assert.equal(region.items.filter(item=>item.ids.includes(r.mesh!)).length,1,key);
  }
});
