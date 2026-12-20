// Optional preparation of alternate encodes. Source recordings are never overwritten.
// FFMPEG_PATH must point to a build with libx264, libvpx-vp9 and libvmaf.
// Run on original captures only. Review the accepted entries of the generated
// index, not the entire output folder, which also contains rejected trials.
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const invoke = promisify(execFile);
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
const out = '.qa/optimized-clips';
const source = readFileSync('src/v2/InlineModel.tsx','utf8');
const paths = new Set([...source.matchAll(/['"]((?:\.\.\/\.\.\/|\.\/)[^'"]+\.(?:webm|mp4))(?:\?url)?['"]/g)]
  .map(m=>m[1].replace(/^\.\.\/\.\.\//,'').replace(/^\.\//,'public/')));
if (!paths.size) throw Error('No case recordings found');
for (const path of paths) {
  if (!/^(?:[\w-]+\/)+[\w.-]+\.(webm|mp4)$/.test(path)) throw Error('Invalid clip path: '+path);
}
const jobs = [...paths].map(path=>({path, bytes:statSync(path).size})).sort((a,b)=>b.bytes-a.bytes);
const index = {};
const report = [];
const hash = path=>createHash('sha256').update(readFileSync(path)).digest('hex');
mkdirSync(out,{recursive:true});

async function run(args) {
  const {stderr} = await invoke(ffmpeg,['-hide_banner','-nostdin','-nostats',...args],{
    windowsHide:true,maxBuffer:16*1024*1024,
  });
  return stderr;
}

function timestamps(log, id) {
  return [...log.matchAll(new RegExp('showinfo@'+id+'.*? pts_time:([0-9.-]+)','g'))].map(m=>Number(m[1]));
}

async function compress({path, bytes}) {
  const target = join(out,path);
  mkdirSync(dirname(target),{recursive:true});
  const webm = path.endsWith('.webm');
  // Some full-range VP9 captures decode in FFmpeg but fail in Chrome. Convert
  // their actual sample range, not just the metadata, before encoding.
  const probe=webm ? await run(['-i',path,'-frames:v','1','-f','null','-']) : '';
  const full=probe.split('Stream mapping:')[0].includes('yuv420p(pc');
  const range='scale=in_range=full:out_range=limited';
  const normalize=full?['-vf',range,'-color_range','tv']:[];
  const codec = webm
    ? ['-c:v','libvpx-vp9','-deadline','good','-cpu-used','2','-row-mt','1','-tile-columns','1','-b:v','0','-crf','30']
    : ['-c:v','libx264','-preset','medium','-crf','23','-movflags','+faststart'];
  const log = await run(['-y','-threads','2','-i',path,'-map','0:v:0','-an','-map_metadata','-1',
    ...normalize,...codec,'-g','96','-fps_mode','passthrough','-threads','4','-pix_fmt','yuv420p',target]);
  if (log.includes('Audio:')) throw Error('Refusing to replace a recording with audio: '+path);
  const optimized = statSync(target).size;
  if (optimized > bytes*.90) return {path,bytes,optimized,accepted:false};

  // Compare every decoded frame. A high mean score cannot hide a dropped or retimed frame.
  const analysis = await run(['-threads','2','-i',target,'-threads','2','-i',path,'-filter_complex_threads','2',
    '-filter_complex','[0:v]showinfo@out=checksum=0,split[a][b];[1:v]'+(full?range+',':'')+'showinfo@src=checksum=0,split[c][d];[a][c]ssim[s];[b][d]libvmaf=n_threads=2[v]',
    '-map','[s]','-map','[v]','-f','null','-']);
  const ssim = Number(analysis.match(/SSIM .*?All:([0-9.]+)/)?.[1]);
  const vmaf = Number(analysis.match(/VMAF score: ([0-9.]+)/)?.[1]);
  const a = timestamps(analysis,'src'), b = timestamps(analysis,'out');
  if (!a.length || !b.length || !Number.isFinite(ssim+vmaf)) {
    throw Error('Cannot validate frame timing, SSIM or VMAF: '+path+'\n'+analysis.slice(-1600));
  }
  const durations = [...analysis.matchAll(/Duration: ([\d:.]+),/g)].map(m=>m[1]);
  const timing = durations.length===2 && durations[0]===durations[1] &&
    a.length===b.length && a.every((t,i)=>Math.abs(t-b[i])<.002);
  const accepted = timing && ssim>=.985 && vmaf>=95;
  if (accepted) index[path]={sourceSha256:hash(path),optimizedSha256:hash(target)};
  return {path,bytes,optimized,ssim,vmaf,frames:a.length,timing,accepted};
}

const queue = jobs.filter(job=>job.bytes>=300000);
async function worker() {
  while(queue.length) {
    const job = queue.shift();
    const result = await compress(job);
    report.push(result);
    console.log(JSON.stringify(result));
  }
}
await Promise.all(Array.from({length:3},worker));
const sum = jobs.reduce((n,j)=>n+j.bytes,0);
const saved = report.filter(m=>m.accepted).reduce((n,j)=>n+j.bytes-j.optimized,0);
writeFileSync(join(out,'report.json'), JSON.stringify(report.sort((a,b)=>a.path.localeCompare(b.path)),null,2)+'\n');
writeFileSync(join(out,'index.json'), JSON.stringify(Object.fromEntries(Object.entries(index).sort()),null,2)+'\n');
console.log(JSON.stringify({clips:jobs.length,accepted:Object.keys(index).length,before:sum,after:sum-saved,saved}));
