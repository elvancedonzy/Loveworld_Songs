// Oracle v2: matched-filter. For each candidate tonic, how well does the TUTOR's chord loop (numbers) explain the soft chord-score time
// series, allowing any chord duration (2-8 s), phase, rotation, per 36 s segment. Independent of hard labels.
const L = require('./lib-eval.js'), { _int, NAMES, DEF } = require('./analyze.js'), fs = require('fs'), path = require('path');
function series(fr, cfg, k) {
  const P = Object.assign({}, DEF, { win: 2, hop: 1, shift: 0.5, vocab: 'ext1' }, cfg); const A = _int.toArray(fr); const F = _int.prep(A, P); const W = _int.windows(F, P);
  const { labels, S } = _int.score(W, k, P); return { labels, S, t: W.map(w => w.t) };
}
function oracleFor(s, cfg, segLen = 36) {
  const tut = L.tutorNumbers(L.loadGT(s)); if (!tut.usable) return null; const fr = L.loadFrames(s);
  const pats = tut.loops.concat(tut.segs).filter(p => p.length >= 2 && p.length <= 8);
  const sc = [];
  for (let k = 0; k < 12; k++) {
    const { labels, S, t } = series(fr, cfg, k); const idx = {}; labels.forEach((l, i) => idx[L.foldLabel(l)] = idx[L.foldLabel(l)] ?? i); // '2m' etc
    // exc[i][j] = excess corr of chord j over the mean at window i
    const exc = S.map(r => { const m = r.reduce((a, b) => a + b) / r.length; return r.map(x => x - m); });
    const nseg = Math.floor(S.length / segLen) || 1; let tot = 0, cnt = 0;
    for (let g = 0; g < nseg; g++) {
      const a = g * segLen, b = Math.min(S.length, a + segLen); let best = -1e9;
      for (const p of pats) { const ids = p.map(c => idx[c]); if (ids.some(x => x === undefined)) continue;
        for (const d of [2, 3, 4, 6, 8]) for (let ph = 0; ph < d; ph++) for (let rot = 0; rot < p.length; rot++) {
          let sum = 0, n = 0; for (let i = a; i < b; i++) { const q = Math.floor((i - a + ph) / d) % p.length; sum += exc[i][ids[(q + rot) % p.length]]; n++; }
          if (n && sum / n > best) best = sum / n; } }
      if (best > -1e9) { tot += best; cnt++; }
    }
    sc.push(cnt ? tot / cnt : -1);
  }
  const o = sc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  return { tonic: o[0][1], score: +o[0][0].toFixed(4), margin: +(o[0][0] - o[1][0]).toFixed(4), second: o[1][1], all: sc.map(x => +x.toFixed(4)) };
}
module.exports = { oracleFor };
if (require.main === module) {
  const cfgs = [{}, { h: 0.2, win: 3 }, { h: 0.4, comp: 'sqrt', wm: 0.5 }];
  const outs = cfgs.map(c => { const o = {}; for (const s of L.slugs()) o[s] = oracleFor(s, c); return o; });
  const songs = L.slugs().filter(s => outs[0][s]);
  const comb = {};
  for (const s of songs) { const sc = new Array(12).fill(0); outs.forEach(o => { const m = Math.max(...o[s].all), mn = Math.min(...o[s].all); o[s].all.forEach((x, k) => sc[k] += (x - mn) / (m - mn || 1) / outs.length); });
    const o = sc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]); comb[s] = { tonic: o[0][1], score: +o[0][0].toFixed(3), margin: +(o[0][0] - o[1][0]).toFixed(3), second: o[1][1], members: outs.map(x => x[s].tonic), all: sc.map(x => +x.toFixed(4)) }; }
  for (const s of L.slugs()) if (!comb[s]) comb[s] = null;
  fs.writeFileSync(path.join(__dirname, 'oracle2.json'), JSON.stringify(comb, null, 1));
  let ab = 0, ac = 0, bc = 0; const tn = songs.filter(s => !L.TEST.includes(s));
  for (const s of tn) { if (outs[0][s].tonic === outs[1][s].tonic) ab++; if (outs[0][s].tonic === outs[2][s].tonic) ac++; if (outs[1][s].tonic === outs[2][s].tonic) bc++; }
  console.log('pairwise member agreement (tune songs)', ab, ac, bc, 'of', tn.length);
  for (const s of tn) console.log(s.padEnd(32), NAMES[comb[s].tonic].padEnd(3), 'margin', comb[s].margin, 'members', comb[s].members.map(k => NAMES[k]).join(','));
}
