// Merge captured raw-frame chunks into tutor/frames/<slug>.json
// usage: node merge-frames.js <slug> <videoId> <dur> <start> <end>
//   chunk files: tutor/frames/chunks/<slug>.*.json, either {"<sec>":[12 numbers]} or {"int":1,"start":s,"rows":[[12 ints (x1e4)]|null,...]}
// Writes {"slug","videoId","start","rate":2,"frames":{"<sec>":[12]},"dur"} and verifies seconds start..end-1 each have 12 numbers.
const fs = require('fs'), path = require('path');
const [slug, videoId, dur, start, end] = process.argv.slice(2);
if (!slug || !end) { console.error('usage: node merge-frames.js <slug> <videoId> <dur> <start> <end>'); process.exit(2); }
const root = path.join(__dirname, '..', 'frames'), cdir = path.join(root, 'chunks');
const frames = {};
for (const f of fs.readdirSync(cdir).filter(f => f.startsWith(slug + '.') && f.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(cdir, f), 'utf8'));
  if (j.int) j.rows.forEach((r, i) => { if (r) frames[j.start + i] = r.map(x => x / 1e4); });
  else for (const k of Object.keys(j)) if (j[k]) frames[k] = j[k];
}
const s0 = +start, e0 = +end, bad = [];
for (let s = s0; s < e0; s++) { const r = frames[s]; if (!r || r.length !== 12 || r.some(x => typeof x !== 'number' || !isFinite(x))) bad.push(s); }
const keys = Object.keys(frames).map(Number);
const extra = keys.filter(k => k < s0 || k >= e0);
extra.forEach(k => delete frames[k]);
const ordered = {}; Object.keys(frames).map(Number).sort((a, b) => a - b).forEach(k => ordered[k] = frames[k]);
const out = { slug, videoId, start: s0, rate: 2, frames: ordered, dur: +dur };
fs.writeFileSync(path.join(root, slug + '.json'), JSON.stringify(out));
const n = Object.keys(ordered).length;
console.log(`${slug}: ${n} seconds (expected ${e0 - s0}), missing/bad: ${bad.length ? bad.join(',') : 'none'}, dropped extra: ${extra.length}`);
process.exit(bad.length ? 1 : 0);
