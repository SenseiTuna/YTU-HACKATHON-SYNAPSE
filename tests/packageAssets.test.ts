import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepPublic, mediaBase, publicLinks } from '../scripts/package-assets.mjs';

test('hybrid media is opt-in per resource and works under a nested HTTPS path',()=>{
  const remote=mediaBase('https://example.test/preview');
  assert.equal(remote,'https://example.test/preview/');
  for(const bad of ['http://example.test/','https://user@example.test/','https://example.test/?token=value','file:///tmp/'])
    assert.throws(()=>mediaBase(bad));
  const images=new Set<string>();
  const source='"./evidence/ibs/silent.webm" "./models/arrhythmia/media/" "./models/dvt/media/" "./models/coronary/index.html"';
  assert.equal(publicLinks(source,true,remote,images),
    '"https://example.test/preview/evidence/ibs/silent.webm" "../models/arrhythmia/media/" "https://example.test/preview/models/dvt/media/" "./models/coronary/index.html"');
  assert.equal(publicLinks(source,false,'',images),source);
  assert.match(publicLinks(source,true,'',images),/^"\.\.\/evidence\/ibs\/silent.webm"/);
  assert.ok(keepPublic('models/arrhythmia/media/healthy.png',true,images));
  assert.ok(!keepPublic('evidence/ibs/comparison.png',false,images));
});

test('hybrid keeps both local reference overviews, all studies and the no-script posters',()=>{
  const images=new Set<string>();
  const template='<video poster="./models/dvt/media/affected.png" src="./models/dvt/media/local.mp4"></video>';
  assert.match(publicLinks(template,true,'',images),/poster="\.\.\/models\/dvt\/media\/affected.png"/);
  for(const id of ['female','male']){
    for(const file of [id+'/index.json',id+'/preview.bin','overview/'+id+'.bin','study/eye-female.bin','quick/eye-female.bin','credits.txt'])
      assert.ok(keepPublic('anatomy/'+file,true,images),file);
    assert.ok(!keepPublic('anatomy/'+id+'/skeletal.bin',true,images));
    assert.ok(keepPublic('anatomy/'+id+'/skeletal.bin',false,images));
  }
  assert.ok(keepPublic('models/dvt/media/affected.png',true,images));
  assert.ok(!keepPublic('models/dvt/media/local.mp4',true,images));
  assert.ok(keepPublic('models/dvt/media/local.mp4',false,images));
});
