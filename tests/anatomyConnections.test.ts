import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3, Triangle, Ray } from 'three';
import { practicals } from '../src/systems/practicals.ts';
import { connections, endpoints, members, visibleConnections } from '../src/systems/connections/index.ts';
import { readSpecimen } from '../src/systems/geometry.ts';
import { specimen } from './practicePicking.ts';

test('each connection reaches its own source meshes, with no intervening structure on the axis',()=>{
  const verified=new Set<string>();
  for(const station of practicals){
    const ids=new Set(station.items.flatMap(i=>i.ids));
    const links=visibleConnections(ids);
    if (!links.length) continue;
    const parts=specimen(station);
    for(const link of links) {
      const [begin,end]=endpoints(link);
      const ray=new Ray(begin,end.clone().sub(begin).normalize());
      const len=begin.distanceTo(end), tri=new Triangle(),out=new Vector3();
      assert.ok(len>0 && len<.005);
      const expected=new Set(members(link));
      for(const {part,positions,indices} of parts){
        const target=expected.has(part.id);
        const point=part.id===link.to?end:begin;
        let min=Infinity;
        for (let j=0;j<indices.length;j+=3){
          tri.a.fromArray(positions,indices[j]*3);
          tri.b.fromArray(positions,indices[j+1]*3);
          tri.c.fromArray(positions,indices[j+2]*3);
          if(target) min=Math.min(min,point.distanceTo(tri.closestPointToPoint(point,out)));
          else if (ray.intersectTriangle(tri.a,tri.b,tri.c,false,out))
            assert.ok(begin.distanceTo(out)>len,link.id+' crosses '+part.id);
        }
        if(!target)continue;
        assert.ok(min<link.path[part.id===link.to?1:0][3],link.id+' misses '+part.id);
        const subset=new Set(ids);
        subset.delete(part.id);
        assert.ok(!visibleConnections(subset).includes(link));
        expected.delete(part.id);
      }
      assert.equal(expected.size,0);
      verified.add(link.id);
    }
  }
  assert.deepEqual(verified,new Set(connections.map(link=>link.id)));
  assert.deepEqual(connections.filter(l=>l.kind==='surface').map(l=>l.id),['left-optic-nerve-chiasm']);
});

test('quick views retain all parts and original coordinates at under one quarter of the transfer size',()=>{
  const root='public/anatomy/';
  const files=readdirSync(root+'quick').filter(f=>f.endsWith('.bin'));
  assert.ok(files.length>0);
  for(const file of files){
    const station=practicals.find(s=>s.id+'.bin'===file)!;
    const ids=station.items.flatMap(s=>s.ids);
    const compressed=readFileSync(root+'quick/'+file);
    const full=readFileSync(root+'study/'+file);
    assert.ok(compressed.byteLength<=full.byteLength*.25,file);
    const quick=readSpecimen(Uint8Array.from(gunzipSync(compressed)).buffer,ids);
    const originals=specimen(station);
    for(const {batch:{positions,spans}} of quick) for(const {part,vertex} of spans) {
      const source=originals.find(s=>s.part.id===part.id)!;
      assert.deepEqual(part.bounds,source.part.bounds);
      assert.equal(part.system,source.part.system);
      assert.ok(part.indexCount>0 && part.indexCount<=source.part.indexCount);
      const key=(array:Float32Array,i:number)=>array[i*3]+','+array[i*3+1]+','+array[i*3+2];
      const points=new Set<string>();
      for(let i=0;i<source.part.vertexCount;i++)points.add(key(source.positions,source.vertex+i));
      for(let i=0;i<part.vertexCount;i++)assert.ok(points.has(key(positions,vertex+i)),part.id);
    }
  }
});
