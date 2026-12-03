// Learned key model: softmax regression over the 12 tonics on z-scored features. LOSO over the TUNE songs (TEST never touched).
// node tools/train-key.js '{"cfgs":[{...labeller cfg...}],"lam":[0.1,1],"cols":[0,1,2,...]}'
const L = require('./lib-eval.js'), fs = require('fs'), path = require('path');
const { analyze, _int } = require('./analyze.js');
const oracle = JSON.parse(fs.readFileSync(path.join(__dirname, process.env.ORACLE || 'oracle-c.json')));
const spec = JSON.parse(process.argv[2] || '{}');
const songs = L.slugs().filter(s => !L.TEST.includes(s) && oracle[s]);
function feats(s, cfg) { const P = Object.assign({}, analyze({}, {key:0}).params, cfg); const A = _int.toArray(L.loadFrames(s)); const F = _int.prep(A, P); const W = _int.windows(F, P); return _int.zcols(_int.keyFeatures(F, W, P)); }
function train(Zs, ys, lam, nf, iters = 400, lr = 0.1) {
  const w = new Array(nf).fill(0);
  for (let it = 0; it < iters; it++) {
    const g = new Array(nf).fill(0);
    Zs.forEach((Z, n) => { const sc = Z.map(r => r.reduce((a, x, j) => a + x * w[j], 0)); const m = Math.max(...sc); const e = sc.map(x => Math.exp(x - m)); const S = e.reduce((a, b) => a + b); for (let k = 0; k < 12; k++) { const p = e[k] / S; for (let j = 0; j < nf; j++) g[j] += ((k === ys[n] ? 1 : 0) - p) * Z[k][j]; } });
    for (let j = 0; j < nf; j++) w[j] += lr * (g[j] / Zs.length - lam * w[j]);
  }
  return w;
}
const pick = (Z, cols) => Z.map(r => cols.map(j => r[j]));
for (const cfg of spec.cfgs || [{}]) {
  const Zall = songs.map(s => feats(s, cfg)); const ys = songs.map(s => oracle[s].tonic);
  for (const cols of spec.cols || [[0, 1, 2, 3, 4, 5, 6, 7]]) for (const lam of spec.lam || [0.1]) {
    const Zc = Zall.map(Z => pick(Z, cols)); let ok = 0, rr = 0;
    songs.forEach((s, i) => { const tr = songs.map((_, j) => j).filter(j => j !== i); const w = train(tr.map(j => Zc[j]), tr.map(j => ys[j]), lam, cols.length); const sc = Zc[i].map(r => r.reduce((a, x, j) => a + x * w[j], 0)); const rank = sc.filter(x => x > sc[ys[i]]).length + 1; if (rank === 1) ok++; rr += 1 / rank; });
    const wAll = train(Zc, ys, lam, cols.length);
    console.log(JSON.stringify(cfg).padEnd(45), 'cols', cols.join(''), 'lam', lam, 'LOSO key', (100 * ok / songs.length).toFixed(1), 'mrr', (rr / songs.length).toFixed(2), 'w', wAll.map(x => x.toFixed(2)).join(' '));
  }
}
