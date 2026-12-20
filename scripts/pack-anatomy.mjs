// Rebuild the offline anatomy bundles using only Node, from the pinned Human-Atlas data.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import source from './anatomy-source.json' with { type: 'json' };

const cache = '.qa/human';
const out = 'public/anatomy';
mkdirSync(cache, { recursive: true });
mkdirSync(out, { recursive: true });
for (const [path, sha] of Object.entries(source.files)) {
  const file = join(cache, basename(path));
  if (!existsSync(file)) {
    const res = await fetch('https://raw.githubusercontent.com/slorksmo/Human-Atlas/' + source.revision + '/' + path);
    if (!res.ok) throw Error(path + ' ' + res.status);
    writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
  }
  const data = readFileSync(file);
  const hash = createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex');
  if (sha !== hash) throw Error('Source mismatch: ' + file);
}
const text = name => readFileSync(join(cache, name), 'utf8');
writeFileSync(join(out, 'credits.txt'), [
  'Vitruvian | Anatomy / Anatomi',
  'Geometry, English names and source identifiers adapted from Human-Atlas:',
  'https://github.com/slorksmo/Human-Atlas/tree/' + source.revision,
  'Changes by Vitruvian: regrouped selected structures by system, repacked and quantized geometry, added lighting, materials, Turkish labels and atlas navigation.',
  'Coordinates are for reference visualization. The two source bodies differ in coverage and are not patient scans.',
  'Vitruvian mirrors the female brain layer on X so its labelled hemispheres follow the body convention. The study bundles reuse selected meshes with illustrative tissue shading.',
  'Vitruvian adds five optional turquoise direction guides and one short reconstructed left optic nerve segment marked by a turquoise band. These overlays are separate from the original geometry and are hidden during quizzes. Study previews are temporary.',
  'The two general views combine preview.bin and overview meshes reduced with meshoptimizer. Individual systems and the full-detail control load the original packed layers. Loading stills are renders of the same reference models.',
  'Supplementary bones and leg muscles in the female view are separate layers from other reference bodies.',
  'Original credits and adaptation notes follow. The upstream Arabic interface is not included here.',
  '', text('ATTRIBUTION.md'), '', text('LICENSE'),
].join('\n'));

// Preserve original IDs. Some source display groups follow similar words in unrelated structures.
function layer({ system, name }) {
  if (system === 'cardiac' && /^(third|fourth|left lateral|right lateral) ventricle$|^interventricular foramen$/i.test(name)) return 'nervous';
  if (system === 'skeletal' && /fibularis|tibialis|subscapularis|levator scapulae/i.test(name)) return 'muscular';
  if (system === 'skeletal' && /iliotibial tract/i.test(name)) return 'connective';
  if (system === 'sensory' && /retinaculum/i.test(name)) return 'connective';
  if (system === 'sensory' && /choroid plexus/i.test(name)) return 'nervous';
  if (system === 'sensory' && /lacrimal bone/i.test(name)) return 'skeletal';
  if (system === 'muscular' && /papillary muscle .*ventricle/i.test(name)) return 'cardiac';
  if (system === 'venous' && /^hepatovenous segment/i.test(name)) return 'digestive';
  return system;
}

// Each part has its own bounding box. Store three uint16 coordinates, three snorm8
// normals and a local curvature term per vertex, then delta-coded triangle indices.
function encode(p, chunk, mirrorX) {
  const count = p.vertexCount;
  const pos = new Float32Array(chunk.buffer, chunk.byteOffset + p.positions, count * 3);
  const normals = new Int16Array(chunk.buffer, chunk.byteOffset + p.normals, count * 3);
  const index = new Uint32Array(chunk.buffer, chunk.byteOffset + p.indices, p.indexCount);
  const buf = Buffer.alloc(10 * count + index.length * (count > 65535 ? 4 : 2));
  const [min, max] = p.bounds;
  // The pinned HRA brain has its left-labelled hemisphere at negative X, opposite
  // the eyes, optic nerves and rest of this body. Reflect normals and winding too.
  if (mirrorX) {
    for (let i=0; i<index.length; i+=3) [index[i+1],index[i+2]]=[index[i+2],index[i+1]];
  }
  const curve = new Float32Array(count), degree = new Uint32Array(count);
  let prev = 0;
  for (let i = 0; i < index.length; i++) {
    const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1];
    if (a >= count) throw Error('Bad index for ' + p.id);
    const dx = pos[b*3] - pos[a*3], dy = pos[b*3+1] - pos[a*3+1], dz = pos[b*3+2] - pos[a*3+2];
    const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
    if (d > 1e-9) {
      curve[a] += (dx*normals[a*3] + dy*normals[a*3+1] + dz*normals[a*3+2]) / (32767*d);
      degree[a]++;
    }
    if (count > 65535) buf.writeUInt32LE((a - prev) >>> 0, count * 10 + i * 4);
    else buf.writeUInt16LE((a - prev) & 65535, count * 10 + i * 2);
    prev = a;
  }
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) {
      const t = (pos[i*3+j] - min[j]) / (max[j] - min[j] || 1);
      const flip = mirrorX && j===0;
      buf.writeUInt16LE(Math.min(65535, Math.max(0, Math.round((flip ? 1-t : t)*65535))), i*6+j*2);
      buf.writeInt8(Math.round(normals[i*3+j]*(flip ? -127 : 127)/32767), count*6+i*4+j);
    }
    const c = curve[i] / (degree[i] || 1);
    buf[count*6+i*4+3] = Math.round(255 * Math.max(0.42, Math.min(1, 0.94 - c * 1.32)));
  }
  return buf;
}

for (const sex of ['male', 'female']) {
  const data = JSON.parse(text(sex === 'male' ? 'atlas.json' : 'atlas-female.json'));
  const chunks = data.chunks.map(c => gunzipSync(readFileSync(join(cache, basename(c.gzip)))));
  const parts = [];
  const dir = join(out, sex);
  mkdirSync(dir, { recursive: true });
  for (const [system, group] of Object.entries(Object.groupBy(data.parts, layer))) {
    const packed = group.map(p => {
      const { id, name, conceptId, vertexCount, indexCount } = p;
      const bounds = p.bounds.flat().map(x => Number(x.toFixed(7)));
      const mirrorX = sex==='female' && system==='brain';
      if (mirrorX) [bounds[0],bounds[3]] = [-bounds[3],-bounds[0]];
      parts.push({ id, name, conceptId, system, vertexCount, indexCount, bounds });
      return encode(p, chunks[p.chunk], mirrorX);
    });
    writeFileSync(join(dir, system + '.bin'), gzipSync(Buffer.concat(packed), { level: 9 }));
  }
  const groups = data.concepts.filter(c => c.elements.length > 1);
  // BodyParts3D's compound heart omits the ventricular wall (a separate mesh).
  const heart = groups.find(g => g.name.toLowerCase() === 'heart');
  const wall = parts.find(p => p.name === 'Wall of ventricle');
  if (heart && wall && !heart.elements.includes(wall.id)) heart.elements.push(wall.id);
  // The male dataset lists bronchial and vascular trees by side. Keep a single
  // search target for both lungs, without inventing a lung surface.
  const sides = groups.filter(g => /^(right|left) lung$/i.test(g.name));
  if (sides.length === 2 && !groups.some(g => g.name.toLowerCase() === 'lungs')) {
    groups.push({ id: 'vitruvian-lungs', name: 'Lungs', elements: [...new Set(sides.flatMap(g => g.elements))] });
  }
  writeFileSync(join(dir, 'index.json'), JSON.stringify({ source: data.version, parts, groups }));
  console.log(sex, parts.length, 'meshes,', data.triangles, 'triangles');
}
