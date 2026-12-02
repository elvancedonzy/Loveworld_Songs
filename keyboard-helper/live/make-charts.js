// node keyboard-helper/live/make-charts.js
// Turns live/results/*.json into charts/<slug>.json. Never overwrites a hand-made chart
// (one without "generated": true) or a chart for the same lyrics file.
const fs = require('fs'), path = require('path');
const here = path.join(__dirname, '..'), repo = path.join(here, '..');
const res = path.join(__dirname, 'results'), out = path.join(here, 'charts');
const hand = new Set();
for (const f of fs.readdirSync(out).filter(f => f.endsWith('.json'))) {
  const c = JSON.parse(fs.readFileSync(path.join(out, f), 'utf8'));
  if (!c.generated) hand.add(c.file);
}
let made = 0, skipped = 0, nolyrics = 0;
for (const f of fs.readdirSync(res).filter(f => f.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(res, f), 'utf8'));
  if (r.status !== 'ok' || !r.key || !r.loop) { skipped++; continue; }
  if (hand.has(r.songFile)) { skipped++; continue; }
  if (!fs.existsSync(path.join(repo, r.songFile))) { nolyrics++; continue; }
  const loop = r.loop.split(';')[0].replace(/\s*x\d+\s*$/i, '').trim();
  if (!loop) { skipped++; continue; }
  const chart = {
    title: r.title, file: r.songFile, key: r.key,
    keyNote: r.note || '', confidence: r.confidence || 'low',
    source: 'Measured from the Loveworld Singers live recording on YouTube (' + r.videoId + '), ' + r.secs + ' seconds listened to, 2026-12',
    generated: true,
    heard: { loops: r.loop.split(';').map(x => x.replace(/\s*x\d+\s*$/i, '').trim()).filter(Boolean).slice(0, 3), seq: (r.seq || '').trim() },
    progressions: { '*': loop }
  };
  fs.writeFileSync(path.join(out, r.slug + '.json'), JSON.stringify(chart, null, 2) + '\n');
  made++;
}
console.log('charts made: ' + made + ', skipped: ' + skipped + ', no lyrics file: ' + nolyrics);
