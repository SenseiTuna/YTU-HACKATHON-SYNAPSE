import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
import {publicLinks} from '../scripts/package-assets.mjs';
import {portableAssets,portablePosters,smallerStill} from '../scripts/portable-assets.mjs';

test('web builds share reference geometry without changing public image URLs', async () => {
  const link=portableAssets({convertStills:false});
  const chunk=()=>({
    type:'chunk', code:'export const mesh="'+ 'A'.repeat(1000) +'";',
    imports:[], exports:['mesh'], dynamicImports:[],
  });
  const graph=()=>({
    'assets/cortex.js':chunk(),
    'assets/view.png':{type:'asset',source:Buffer.from('unchanged')},
  });
  const tr=graph(), en=graph();
  await link(tr,false);
  await link(en,true);
  assert.equal(en['assets/cortex.js'].code, 'export * from "../../assets/cortex.js";\n');
  assert.notEqual(tr['assets/cortex.js'].code,en['assets/cortex.js'].code);
  assert.equal(en['assets/view.png'].source.toString(),'unchanged');
});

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

test('portable no-script and WebGL posters retain every RGBA value and use local links in both languages',async()=>{
  const read=(name:string)=>readFile('public/'+name);
  const replacements=await portablePosters(read);
  assert.equal(replacements.size,5);
  const pixels=(data:Buffer)=>sharp(data).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(const [name,{path,source}] of replacements){
    const original=await read(name);
    const a=await pixels(original),b=await pixels(source);
    assert.ok(source.length<original.length && a.data.equals(b.data));
    assert.deepEqual([a.info.width,a.info.height],[b.info.width,b.info.height]);
    for(const english of [true,false]){
      const images=new Set<string>();
      const url=publicLinks('"./'+name+'"',english,'https://example.org/',images,replacements);
      assert.equal(url,'"'+(english?'../':'./')+path+'"');
      assert.ok(images.has(name));
    }
  }
});

test('shared static dependencies may have different chunk names without rewriting data or translated strings',async()=>{
  const link=portableAssets();
  const js=(code:string,imports:string[]=[])=>({type:'chunk',code,imports,exports:['a'],dynamicImports:[]});
  const graph=(tag:string)=>({
    'assets/core.js':js('export const a=()=>new Array(100).fill("data to share");'),
    ['assets/scene-'+tag+'.js']:js('import {a} from "./core.js";export const scene=()=>a().length;',['assets/core.js']),
    ['assets/plate-'+tag+'.js']:js('export {scene} from "./scene-'+tag+'.js";export const stable="identical";',['assets/scene-'+tag+'.js']),
    'assets/view.js':js('import {scene} from "./plate-'+tag+'.js";export const current=scene();',['assets/plate-'+tag+'.js']),
    'assets/label.js':js('import {scene} from "./plate-'+tag+'.js";export const label="./plate-'+tag+'.js";',['assets/plate-'+tag+'.js']),
    'assets/dynamic.js':{...js('export const inspect=()=>import("./core.js").then(m=>m.a);'),dynamicImports:['assets/core.js']},
  });
  const english=graph('en');
  await link(graph('tr'),false);
  await link(english,true);
  assert.equal(english['assets/view.js'].code,'export * from "../../assets/view.js";\n');
  assert.match(english['assets/label.js'].code,/label="\.\/plate-en\.js"/);
  assert.match(english['assets/dynamic.js'].code,/inspect/);
});
