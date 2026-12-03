// node tools/tune.js '{"base":{...},"grid":{"h":[0.2,0.4]},"obj":"J","top":8}'  -- grid search on TUNE songs only, with nested 6-fold CV.
const L = require('./lib-eval.js'), fs = require('fs'), path = require('path');
const oracle = JSON.parse(fs.readFileSync(path.join(__dirname, process.env.ORACLE || 'oracle-c.json')));
const spec = JSON.parse(process.argv[2]); const base = spec.base || {}, grid = spec.grid || {}, obj = spec.obj || 'J', top = spec.top || 8;
const songs = L.slugs().filter(s => !L.TEST.includes(s) && oracle[s]);
const cache = {}; for (const s of songs) cache[s] = L.loadFrames(s);
const keys = Object.keys(grid); let cfgs = [{}];
for (const k of keys) { const n = []; for (const c of cfgs) for (const v of grid[k]) n.push(Object.assign({}, c, { [k]: v })); cfgs = n; }
if (!keys.length) cfgs = [{}];
const J = S => obj === 'key' ? (S.keyAcc + S.mrr) / 2 : obj === 'chord' ? S.chordLift : obj === 'keyacc' ? S.keyAcc + 0.1 * S.mrr : (S.keyAcc + S.mrr) / 2 + 2 * S.chordLift;
const t0 = Date.now();
const R = cfgs.map(c => { const cfg = Object.assign({}, base, c); return { c, rows: songs.map(s => L.evalSong(s, cfg, oracle, cache)) }; });
const nf = 6, fold = songs.map((_, i) => i % nf);
for (const r of R) r.S = L.summarize(r.rows);
const pc = x => (100 * x).toFixed(1);
R.sort((a, b) => J(b.S) - J(a.S));
console.log(`songs ${songs.length}  configs ${cfgs.length}  ${((Date.now() - t0) / 1000).toFixed(0)}s  obj=${obj}`);
for (const r of R.slice(0, top)) console.log(JSON.stringify(r.c).padEnd(60), 'J', J(r.S).toFixed(3), '| key', pc(r.S.keyAcc), 'mrr', r.S.mrr.toFixed(2), '| jac', pc(r.S.jac), 'rec3', pc(r.S.rec3), 'prec2', pc(r.S.prec2), 'loop', pc(r.S.loopFrac), '/', pc(r.S.loopFull), 'lift', pc(r.S.chordLift), 'n3', r.S.n3.toFixed(0), '| e2e rec', pc(r.S.ownRec3));
// nested CV: choose best cfg on 5 folds' songs, score the held-out fold; pool the held-out rows
const held = [];
for (let f = 0; f < nf; f++) {
  const tr = R.map(r => ({ r, S: L.summarize(r.rows.filter((_, i) => fold[i] !== f)) })).sort((a, b) => J(b.S) - J(a.S))[0];
  tr.r.rows.forEach((row, i) => { if (fold[i] === f) held.push(row); });
}
const H = L.summarize(held);
console.log('NESTED 6-FOLD CV  key', pc(H.keyAcc), 'mrr', H.mrr.toFixed(2), '| jac', pc(H.jac), 'rec3', pc(H.rec3), 'prec2', pc(H.prec2), 'loop', pc(H.loopFrac), '/', pc(H.loopFull), 'lift', pc(H.chordLift), '| chance jac', pc(H.jacW), 'rec', pc(H.rec3W), '| e2e rec', pc(H.ownRec3), 'rel', JSON.stringify(H.rel));
if (spec.save) fs.writeFileSync(spec.save, JSON.stringify(R[0].c));
