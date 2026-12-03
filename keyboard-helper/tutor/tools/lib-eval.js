// Evaluation library: tutor-number parsing, oracle key, song-level metrics.
const fs = require('fs'), path = require('path');
const { analyze, _int, NAMES } = require('./analyze.js');
const ROOT = path.join(__dirname, '..');

// 8 TEST songs fixed before any tuning (mixed: 3 stated, 1 modulating, 1 poor-audio, minor-ish, plain loops). Never inspected until the final run.
const TEST = ['beautiful', 'holy-is-the-lamb', 'mighty-is-our-king', 'god-of-love', 'the-father-in-me', 'you-are-the-christ', 'lord-eternal', 'no-god-greater-than-you'];
const MODULATING = ['resounding-praise', 'i-love-you-lord-3', 'the-father-in-me', 'my-precious-lord'];

const slugs = () => fs.readdirSync(path.join(ROOT, 'frames')).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
const loadFrames = s => JSON.parse(fs.readFileSync(path.join(ROOT, 'frames', s + '.json'))).frames;
const loadGT = s => JSON.parse(fs.readFileSync(path.join(ROOT, 'ground-truth', s + '.json')));
const loadOld = s => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'live', 'results', s + '.json'))); } catch (e) { return null; } };

// ---- tutor number parsing. Fold: major 2/3/6 -> 2m/3m/6m (the reader's six-chord world), slash -> root, qualities dropped. b7 kept.
const TOK = /^(b?[1-7])(m7|m|maj7|add9|sus4|sus2|sus|7|9|6)*(\/[b#]?[1-7])?$/;
function foldTok(tok) {
  const m = TOK.exec(tok); if (!m) return null; let d = m[1];
  const minor = /m(?!aj)/.test(tok.replace(/\/.*/, '').slice(d.length));
  if (d === 'b7') return 'b7';
  if (d === '7' || d[0] === 'b') return null;
  if (d === '2' || d === '3' || d === '6') return d + 'm';
  return minor && (d === '1' || d === '4' || d === '5') ? d : d; // 1m/4m/5m in the major scale: treated as plain (5m7 = 5)
}
function foldLabel(l) { return l === '2' ? '2m' : l === '3' ? '3m' : l === '6' ? '6m' : l; }
function segTokens(s) {
  s = s.replace(/\([^)]*\)/g, ' ').replace(/\.\.\./g, ' / ').replace(/;/g, ' / ');
  const segs = []; for (const part of s.split(/\s\/\s|\/\s|\s\/(?=\s)/)) { const toks = part.trim().split(/\s+/).map(foldTok).filter(Boolean); if (toks.length) segs.push(toks); }
  return segs;
}
function tutorNumbers(gt) {
  const loops = [], segs = [], vocab = new Set();
  if (gt.loopChords) { const lc = String(gt.loopChords).split(';'); for (const l of lc) for (const s of segTokens(l)) { const c = _int.collapse(s); if (c.length >= 2) loops.push(c); } }
  for (const v of Object.values(gt.sectionChords || {})) for (const s of segTokens(String(v))) { const c = _int.collapse(s); if (c.length >= 2) segs.push(c); }
  for (const b of gt.boxSamples || []) { const num = String(b.number || '').trim().split(/\s+/)[0]; const t = foldTok(num); if (t) vocab.add(t); }
  for (const s of loops.concat(segs)) s.forEach(x => vocab.add(x));
  const grams3 = new Set(), grams2 = new Set();
  const addG = (seq, cyc) => { const q = cyc ? seq.concat(seq.slice(0, 2)) : seq; for (let i = 0; i + 3 <= q.length; i++) if (q[i] !== q[i + 1] && q[i + 1] !== q[i + 2]) grams3.add(q.slice(i, i + 3).join(' ')); const q2 = cyc ? seq.concat(seq.slice(0, 1)) : seq; for (let i = 0; i + 2 <= q2.length; i++) if (q2[i] !== q2[i + 1]) grams2.add(q2.slice(i, i + 2).join(' ')); };
  loops.forEach(l => addG(l, true)); segs.forEach(s => addG(s, false));
  let loop = loops[0] || segs.find(s => s.length >= 3) || null;
  return { loops, segs, vocab, grams3, grams2, loop, usable: vocab.size >= 3 && (grams3.size > 0) };
}

// ---- reader output -> folded sequence
function foldSeq(labels) { return labels.map(foldLabel); }
function histShare(seq) { const h = {}; seq.forEach(x => h[x] = (h[x] || 0) + 1 / seq.length); return h; }
function ngrams(seq, n) { const s = new Set(); for (let i = 0; i + n <= seq.length; i++) s.add(seq.slice(i, i + n).join(' ')); return s; }
function loopRecovery(loop, seq) {
  if (!loop) return { full: null, frac: null };
  const L = loop.length, n = L >= 3 ? 3 : 2; const g = ngrams(seq, n); const cyc = loop.concat(loop.slice(0, n - 1)); let hit = 0, tot = 0;
  for (let i = 0; i < L; i++) { tot++; if (g.has(cyc.slice(i, i + n).join(' '))) hit++; }
  let full = 0; const s = seq.join(' ') + ' '; for (let r = 0; r < L; r++) { const rot = loop.slice(r).concat(loop.slice(0, r)).join(' ') + ' '; if ((' ' + s).indexOf(' ' + rot) >= 0) full = 1; }
  return { full, frac: hit / tot };
}
function chordMetrics(res, tut) {
  const seq = foldSeq(res.chordsPerWindow.map(w => w.chord)); const col = _int.collapse(seq);
  const sh = histShare(seq); const rv = new Set(Object.keys(sh).filter(k => sh[k] >= 0.08));
  const tv = tut.vocab; let inter = 0; rv.forEach(x => { if (tv.has(x)) inter++; });
  const jac = inter / (rv.size + tv.size - inter || 1);
  const rg3 = ngrams(col, 3), rg2 = ngrams(col, 2);
  let h3 = 0; tut.grams3.forEach(g => { if (rg3.has(g)) h3++; });
  let h2p = 0; rg2.forEach(g => { if (tut.grams2.has(g)) h2p++; });
  const lr = loopRecovery(tut.loop, col);
  return { jac, rec3: tut.grams3.size ? h3 / tut.grams3.size : 0, prec2: rg2.size ? h2p / rg2.size : 0, loopFull: lr.full, loopFrac: lr.frac, n3: rg3.size, nSeq: col.length };
}
// histogram overlap + 3-gram recall -> used only for the oracle
function oracleScore(res, tut) {
  const seq = foldSeq(res.chordsPerWindow.map(w => w.chord)); const col = _int.collapse(seq);
  const sh = histShare(seq); const th = {}; let tn = 0; for (const s of tut.loops.concat(tut.segs)) for (const x of s) { th[x] = (th[x] || 0) + 1; tn++; }
  let ov = 0; for (const k in th) ov += Math.min(sh[k] || 0, th[k] / tn);
  const rg3 = ngrams(col, 3), rg2 = ngrams(col, 2); let h3 = 0, h2 = 0; tut.grams3.forEach(g => { if (rg3.has(g)) h3++; }); tut.grams2.forEach(g => { if (rg2.has(g)) h2++; });
  return 0.4 * ov + 0.3 * (tut.grams3.size ? h3 / tut.grams3.size : 0) + 0.3 * (tut.grams2.size ? h2 / tut.grams2.size : 0);
}
// oracle tonic: fixed once, computed with the baseline (piano-reader) labels for all 12 tonics
const PANEL = [{}, { wm: 1, comp: 'sqrt', win: 3, hop: 3, shift: 1 }, { wm: 0.5, h: 0.3, win: 2.5, hop: 2.5, shift: 0.5 }];
function computeOracle(panel) {
  panel = panel || PANEL; const out = {};
  for (const s of slugs()) {
    const tut = tutorNumbers(loadGT(s)); if (!tut.usable) { out[s] = null; continue; }
    const fr = loadFrames(s); const sc = new Array(12).fill(0);
    for (const cfg of panel) for (let k = 0; k < 12; k++) sc[k] += oracleScore(analyze(fr, Object.assign({}, cfg, { key: k })), tut) / panel.length;
    const o = sc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    out[s] = { tonic: o[0][1], score: +o[0][0].toFixed(3), margin: +(o[0][0] - o[1][0]).toFixed(3), second: o[1][1], all: sc.map(x => +x.toFixed(4)) };
  }
  return out;
}
const relation = (a, o) => { const d = ((a - o) % 12 + 12) % 12; return d === 0 ? 'exact' : d === 7 ? 'fifth-up' : d === 5 ? 'fourth-up(fifth-down)' : d === 9 ? 'relative-minor-tonic' : d === 3 ? 'relative-major-of-oracle?' : 'other'; };

// ---- full evaluation of a config on a set of songs. cfg = analyze params (key estimation uses none of the tutor data).
function evalSong(s, cfg, oracle, cache) {
  const tut = tutorNumbers(loadGT(s)); const fr = (cache && cache[s]) || loadFrames(s);
  const est = analyze(fr, cfg);
  const o = oracle[s];
  const r = { slug: s, key: est.keyPc, keyMargin: est.keyMargin, conf: est.confidence, meanConf: est.meanConf };
  if (!o) return r;
  r.oracle = o.tonic; r.keyOk = est.keyPc === o.tonic ? 1 : 0; r.rel = relation(est.keyPc, o.tonic);
  r.rank = est.keyRanking ? est.keyRanking.indexOf(NAMES[o.tonic]) + 1 : null; r.rr = r.rank ? 1 / r.rank : null;
  const at = chordMetrics(analyze(fr, Object.assign({}, cfg, { key: o.tonic })), tut); r.at = at;
  // chance reference: the same measure with the 11 wrong tonics
  const wr = []; for (let k = 0; k < 12; k++) if (k !== o.tonic) wr.push(chordMetrics(analyze(fr, Object.assign({}, cfg, { key: k })), tut));
  const avg = f => wr.reduce((a, x) => a + (f(x) || 0), 0) / wr.length;
  r.wrong = { jac: avg(x => x.jac), rec3: avg(x => x.rec3), prec2: avg(x => x.prec2), loopFrac: avg(x => x.loopFrac), loopFull: avg(x => x.loopFull) };
  // chord metrics when the reader's OWN key is used (end-to-end)
  r.own = chordMetrics(est, tut);
  return r;
}
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
function summarize(rows) {
  const ok = rows.filter(r => r.oracle !== undefined);
  const rel = {}; ok.forEach(r => rel[r.rel] = (rel[r.rel] || 0) + 1);
  const S = {
    n: ok.length, keyAcc: mean(ok.map(r => r.keyOk)), mrr: mean(ok.map(r => r.rr)), rel,
    jac: mean(ok.map(r => r.at.jac)), rec3: mean(ok.map(r => r.at.rec3)), prec2: mean(ok.map(r => r.at.prec2)), loopFull: mean(ok.map(r => r.at.loopFull).filter(x => x !== null)), loopFrac: mean(ok.map(r => r.at.loopFrac).filter(x => x !== null)),
    jacW: mean(ok.map(r => r.wrong.jac)), rec3W: mean(ok.map(r => r.wrong.rec3)), prec2W: mean(ok.map(r => r.wrong.prec2)), loopFracW: mean(ok.map(r => r.wrong.loopFrac)), loopFullW: mean(ok.map(r => r.wrong.loopFull)),
    n3: mean(ok.map(r => r.at.n3)), nSeq: mean(ok.map(r => r.at.nSeq)),
    ownJac: mean(ok.map(r => r.own.jac)), ownRec3: mean(ok.map(r => r.own.rec3)), ownLoopFrac: mean(ok.map(r => r.own.loopFrac).filter(x => x !== null))
  };
  S.chordLift = ((S.jac - S.jacW) + (S.rec3 - S.rec3W) + (S.prec2 - S.prec2W) + (S.loopFrac - S.loopFracW)) / 4;
  S.chordRaw = (S.jac + S.rec3 + S.prec2 + S.loopFrac) / 4;
  return S;
}
module.exports = { TEST, MODULATING, slugs, loadFrames, loadGT, loadOld, tutorNumbers, computeOracle, PANEL, evalSong, summarize, relation, foldLabel, foldTok, chordMetrics, mean, ROOT };
