// node --experimental-strip-types scripts/pack-practicals.mjs
// Copy the exact encoded meshes. Visiting a single region needs neither full body manifest nor system files.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { practicals } from '../src/systems/practicals.ts';
import { layerSize } from '../src/systems/geometry.ts';
import { cardiacPack } from '../src/systems/heartCycle.ts';

const root = 'public/anatomy';
const out = root + '/study';
const requested = new Set(process.argv.slice(2));
const studies = [...practicals,cardiacPack];
for (const id of requested) {
  if (!studies.some(station=>station.id===id)) throw Error('Unknown study '+id);
}
mkdirSync(out, { recursive:true });
for (const body of ['male','female']) {
  const dir = root + '/' + body + '/';
  const { parts } = JSON.parse(readFileSync(dir + 'index.json', 'utf8'));
  const needed = studies.filter(p=>p.body===body && (!requested.size || requested.has(p.id)));
  if (!needed.length) continue;
  const ids = new Set(needed.flatMap(p=>p.items.flatMap(s=>s.ids)));
  const slices = new Map();
  for (const [system, group] of Object.entries(Object.groupBy(parts,p=>p.system))) {
    if (!group.some(p=>ids.has(p.id))) continue;
    const bytes = gunzipSync(readFileSync(dir+system+'.bin'));
    let at = 0;
    for (const part of group) {
      const end = at + layerSize(part);
      if (ids.has(part.id)) slices.set(part.id, bytes.subarray(at,end));
      at = end;
    }
    if (at !== bytes.byteLength) throw Error('Layer length mismatch ' + system);
  }
  for (const p of needed) {
    if (!/^[a-z][a-z0-9-]*$/.test(p.id) || !p.items.length) throw Error('Invalid study '+p.id);
    const include = p.items.flatMap(s=>s.ids);
    if (include.some(id=>!slices.has(id)) || new Set(include).size!==include.length) throw Error('Check specimen ids: '+p.id);
    const data = parts.filter(part=>include.includes(part.id));
    const meta = Buffer.from(JSON.stringify(data));
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(meta.byteLength);
    const pack = gzipSync(Buffer.concat([prefix,meta,...data.map(part=>slices.get(part.id))]),{level:9});
    writeFileSync(out+'/'+p.id+'.bin',pack);
    console.log(p.id, data.length, 'meshes,', pack.length, 'bytes');
  }
}
