import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, ShaderLib } from 'three';
import { skinRegion } from '../src/systems/pathology/skinRegion.ts';
import { surfaceMaterial } from '../src/systems/pathology/surface.ts';
import type { Tissue } from '../src/systems/pathology/types.ts';

test('regional skin cuts interpolate the shading and keep the requested side of the atlas', () => {
  for(const region of ['arm','back','head'] as const) {
    const g=new BufferGeometry();
    const xyz=region==='arm'?[-.18,1.15,0,-.18,1.15,.01,-.15,1.15,0]
      :region==='head'?[0,1.43,0,.01,1.43,0,0,1.39,0]:[0,1.09,0,.01,1.09,0,0,1.12,0];
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setAttribute('shade',new Float32BufferAttribute([0,0,1],1));
    g.setIndex([0,1,2]);
    skinRegion(g,region);
    assert.equal(g.getIndex()?.count,6);
    const shade=g.getAttribute('shade');
    assert.equal(shade.count,4);
    assert.equal([...shade.array].filter(n=>n>0&&n<1).length,2);
    g.computeBoundingBox();
    if(region==='arm')assert.ok(g.boundingBox!.max.x<-.168);
    if(region==='head')assert.ok(g.boundingBox!.min.y>1.409);
    if(region==='back')assert.ok(g.boundingBox!.max.y<1.106);
    g.dispose();
  }
});

const tissues: Tissue[] = [
  'bone','cartilage','artery','vein','nerve','muscle','organ','lung','brain','fat','tendon',
  'mucosa','skin','eye','duct','kidney','liver','heart','gland','blood','lesion',
];

function compile(material: ReturnType<typeof surfaceMaterial>) {
  const shader = {...ShaderLib.standard, uniforms: {} as Record<string, {value: any}>};
  material.onBeforeCompile(shader as never, {} as never);
  return shader;
}

test('atlas finishes preserve clinical tint, use source-space detail and release their shared volume', () => {
  const list = tissues.map(surfaceMaterial);
  const shared = compile(list[0]).uniforms.vtGrain.value;
  let releases = 0;
  shared.addEventListener('dispose', () => releases++);
  assert.equal(new Set(list.map(m=>m.color.getHex())).size, tissues.length);
  for (const material of list) {
    const shader = compile(material);
    assert.equal(material.side, DoubleSide);
    assert.ok(material.vertexColors);
    assert.equal(shader.uniforms.vtGrain.value, shared);
    assert.ok(shader.vertexShader.includes('vtRest = restPosition'));
    assert.ok(shader.vertexShader.includes('vtShade = shade'));
    assert.ok(shader.fragmentShader.includes('#include <color_fragment>'));
    assert.ok(shader.fragmentShader.includes('diffuseColor.rgb *= cavity'));
    assert.equal(material.customProgramCacheKey(),list[0].customProgramCacheKey());
    assert.ok(material.roughness > 0 && material.roughness < 1);
  }
  list[0].dispose();
  list[0].dispose();
  assert.equal(releases,0);
  for(const material of list.slice(1)) material.dispose();
  assert.equal(releases,1);
});

test('surface grain follows the resting specimen even after deformation', () => {
  const mat = surfaceMaterial('muscle');
  const {uniforms} = compile(mat);
  const geom = new BufferGeometry();
  geom.setAttribute('position', new Float32BufferAttribute([0,0,0, .2,0,0],3));
  geom.setAttribute('restPosition', new Float32BufferAttribute([0,0,0, 0,.2,0],3));
  mat.onBeforeRender({} as never,{} as never,{} as never,geom,{} as never,{} as never);
  assert.equal(uniforms.vtAxis.value.y, 1);
  assert.equal(geom.getAttribute('position').getX(1), Math.fround(.2));
  mat.dispose();
  geom.dispose();
});
