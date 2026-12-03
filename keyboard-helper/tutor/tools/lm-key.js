// does a chord-number bigram language model (from the tutor's loops of the OTHER songs) help key selection?  LOSO over TUNE songs.
const L = require('./lib-eval.js'), fs = require('fs'), path = require('path');
const { analyze, _int } = require('./analyze.js');
const oracle = JSON.parse(fs.readFileSync(path.join(__dirname, 'oracle-c.json')));
const songs = L.slugs().filter(s => !L.TEST.includes(s) && oracle[s]);
const cfgs = JSON.parse(process.argv[2] || '[{}]'); const alphas = JSON.parse(process.argv[3] || '[0,0.5,1,2]');
const tut = {}; songs.forEach(s => tut[s] = L.tutorNumbers(L.loadGT(s)));
const VOC = ['1', '2m', '3m', '4', '5', '6m', 'b7'];
function lm(excl) { const c = {}, u = {}; for (const s of songs) { if (s === excl) continue; for (const sq of tut[s].loops.concat(tut[s].segs)) { const q = sq.concat(tut[s].loops.includes(sq) ? [sq[0]] : []); for (let i = 0; i + 1 < q.length; i++) { const k = q[i] + '>' + q[i + 1]; c[k] = (c[k] || 0) + 1; u[q[i]] = (u[q[i]] || 0) + 1; } } }
  return (a, b) => Math.log(((c[a + '>' + b] || 0) + 0.3) / ((u[a] || 0) + 0.3 * VOC.length)); }
const zs = _int.zs;
for (const cfg of cfgs) {
  const data = songs.map(s => { const P = Object.assign({}, analyze({}, { key: 0 }).params, cfg); const A = _int.toArray(L.loadFrames(s)); const F = _int.prep(A, P); const W = _int.windows(F, P);
    const fit = [], seqs = []; for (let k = 0; k < 12; k++) { const Lb = _int.labelAtKey(W, k, P); fit.push(Lb.best.reduce((a, b) => a + b, 0) / Lb.best.length); seqs.push(_int.collapse(Lb.seq.map(L.foldLabel))); } return { fit, seqs }; });
  for (const al of alphas) { let ok = 0, rr = 0;
    songs.forEach((s, i) => { const f = lm(s); const ll = data[i].seqs.map(q => { let t = 0; for (let j = 0; j + 1 < q.length; j++) t += f(q[j], q[j + 1]); return t / Math.max(1, q.length - 1); });
      const a = zs(data[i].fit), b = zs(ll); const sc = a.map((x, k) => x + al * b[k]); const t = oracle[s].tonic; const rank = sc.filter(x => x > sc[t]).length + 1; if (rank === 1) ok++; rr += 1 / rank; });
    console.log(JSON.stringify(cfg).padEnd(50), 'alpha', al, 'LOSO key', (100 * ok / songs.length).toFixed(1), 'mrr', (rr / songs.length).toFixed(2)); }
}
