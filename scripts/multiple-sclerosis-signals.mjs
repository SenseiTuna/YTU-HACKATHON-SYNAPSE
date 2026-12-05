import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Measure the yellow endpoint indicators in decoded final-cut frames.
// Each pair is ordered [healthy, demyelinated]. No state is read from the model.
const width = 1160, height = 660;
const video = fileURLToPath(new URL('../models/multiple-sclerosis/media/silent.mp4', import.meta.url));
const checks = [
  {seconds:5, bottom:[false,false], top:[false,false]},
  {seconds:7, bottom:[true,true], top:[false,false]},
  {seconds:14, bottom:[false,false], top:[true,false]},
  {seconds:18, bottom:[false,false], top:[true,true]},
  {seconds:20, bottom:[false,false], top:[false,false]},
  {seconds:22, bottom:[true,true], top:[false,false]},
  {seconds:33, bottom:[false,false], top:[true,false]},
];

function goldPixels(rgb, panel, startY) {
  let count = 0;
  for (let y = startY; y < startY + 75; y++) {
    for (let x = panel * width / 2; x < (panel + 1) * width / 2; x++) {
      const p = (y * width + x) * 3;
      if (rgb[p] > 185 && rgb[p+1] > 150 && rgb[p+1] > rgb[p+2] + 50) count++;
    }
  }
  return count;
}

for (const check of checks) {
  const rgb = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-loglevel','error','-ss',String(check.seconds),'-i',video,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1',
  ], {maxBuffer:width*height*3+65536});
  assert.equal(rgb.length, width*height*3);
  for (const [side, startY] of [['bottom',height-75],['top',0]]) {
    const counts = [0,1].map(panel => goldPixels(rgb,panel,startY));
    counts.forEach((count,i) => assert(check[side][i] ? count > 300 : count < 25,
      JSON.stringify({seconds:check.seconds,side,panel:i,expectedLit:check[side][i],count})));
  }
}
console.log('PASS decoded MP4 endpoint states at '+checks.map(c => c.seconds).join(', ')+' seconds.');
