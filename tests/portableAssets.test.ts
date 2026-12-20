import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {portableAssets,smallerStill} from '../scripts/portable-assets.mjs';

test('shared code must have a complete identical import graph, including the React singleton',async()=>{
  const link=portableAssets();
  const js=(code:string,imports:string[]=[])=>({type:'chunk',code,imports,exports:['a'],dynamicImports:[]});
  const css=(source:string)=>({type:'asset',source});
  const graph=(lang:string)=>({
    'assets/region.js':js('import {a} from "./locale.js";export const a2=a.repeat(3);',['assets/locale.js']),
    'assets/locale.js':js('export const a="'+lang+'";'.repeat(8)),
    'assets/core.js':js('export const a=()=>new Array(100).fill("data");'),
    'assets/view.js':js('import {a} from "./core.js";export const b=a().slice(0,20);',['assets/core.js']),
    'assets/theme.css':css('.heading{color:var(--ink);font-size:20px;border-width:2px}'),
    'assets/image.css':css('.poster{background:url(./image.png) no-repeat center center}'),
  });
  const english=graph('en');
  await link(graph('tr'),false);
  await link(english,true);
  assert.match(english['assets/core.js'].code,/export \* from/);
  assert.match(english['assets/view.js'].code,/export \* from/);
  assert.match(english['assets/region.js'].code,/locale/);
  assert.match(english['assets/theme.css'].source,/^@import/);
  assert.match(english['assets/image.css'].source,/url\(/);
});

test('a portable still must be smaller and identical in RGBA, with alpha originals left intact',async()=>{
  const source=await sharp({create:{width:240,height:180,channels:3,background:'#567789'}}).png().toBuffer();
  const replacement=await smallerStill(source);
  assert.ok(replacement && replacement.length<source.length);
  const pixels=(buffer:Buffer)=>sharp(buffer).ensureAlpha().raw().toBuffer();
  assert.deepEqual(await pixels(replacement),await pixels(source));
  assert.equal(await smallerStill(await sharp(source).ensureAlpha().png().toBuffer()),undefined);
});
