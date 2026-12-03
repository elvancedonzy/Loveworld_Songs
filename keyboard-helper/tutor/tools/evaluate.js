// node tools/evaluate.js [--set tune|test|all] [--cfg '{"h":0.4}'] [--detail] [--oracle path]
// Metrics A-C over the choir songs with the oracle-key procedure. TEST songs are only included with --set test|all.
const L = require('./lib-eval.js'), fs = require('fs'), path = require('path');
const { NAMES } = require('./analyze.js'), { _int } = require('./analyze.js');
const args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const set = opt('--set', 'tune'); const cfg = args.includes('--baseline') ? { preset: 'baseline' } : JSON.parse(opt('--cfg', '{}')); const detail = args.includes('--detail');
const oracle = JSON.parse(fs.readFileSync(opt('--oracle', path.join(__dirname, 'oracle-c.json'))));
const songs = L.slugs().filter(s => set === 'all' || (set === 'test') === L.TEST.includes(s));
const pc = x => (100 * x).toFixed(1).padStart(5);
function oldMethod(rows) { // the OLD live measurement: key by Krumhansl profile; its own numbers (relative to its own key)
  const ok = rows.filter(r => r.oracle !== undefined); let hit = 0, have = 0, rel = {}; const ch = { jac: [], rec3: [], loopFrac: [] };
  for (const r of ok) { const o = L.loadOld(r.slug); if (!o || !o.key) continue; have++; const k = require('./analyze.js').KEYPC[o.key]; if (k === r.oracle) hit++; rel[L.relation(k, r.oracle)] = (rel[L.relation(k, r.oracle)] || 0) + 1;
    const tut = L.tutorNumbers(L.loadGT(r.slug)); const seq = String(o.seq || '').split(/\s+/).map(L.foldTok).filter(Boolean);
    const res = { chordsPerWindow: seq.map((c, i) => ({ chord: c })) }; const m = L.chordMetrics(res, tut); ch.jac.push(m.jac); ch.rec3.push(m.rec3); ch.loopFrac.push(m.loopFrac || 0); }
  return { n: ok.length, have, keyAcc: hit / ok.length, rel, jac: L.mean(ch.jac), rec3: L.mean(ch.rec3), loopFrac: L.mean(ch.loopFrac) };
}
const rows = songs.map(s => L.evalSong(s, cfg, oracle));
const S = L.summarize(rows);
if (detail) for (const r of rows) { if (r.oracle === undefined) { console.log(r.slug.padEnd(32), 'no usable ground truth (key ' + NAMES[r.key] + ')'); continue; }
  console.log(r.slug.padEnd(32), 'est', NAMES[r.key].padEnd(3), 'oracle', NAMES[r.oracle].padEnd(3), r.keyOk ? 'OK ' : '   ', r.rel.padEnd(22), 'rank', r.rank, '| jac', pc(r.at.jac), 'rec3', pc(r.at.rec3), 'prec2', pc(r.at.prec2), 'loop', r.at.loopFull, pc(r.at.loopFrac), '| wrong-key avg jac', pc(r.wrong.jac), 'rec3', pc(r.wrong.rec3), 'nSeq', r.at.nSeq); }
console.log(`\nset=${set} n=${S.n} cfg=${JSON.stringify(cfg)}`);
console.log('KEY  acc', pc(S.keyAcc), '%  MRR', S.mrr.toFixed(2), ' relations', JSON.stringify(S.rel));
console.log('CHORD (oracle key)  jaccard', pc(S.jac), ' 3gram recall', pc(S.rec3), ' bigram precision', pc(S.prec2), ' loop 3gram frac', pc(S.loopFrac), ' loop full', pc(S.loopFull), ' distinct 3grams', S.n3.toFixed(1));
console.log('CHANCE (11 wrong tonics) jaccard', pc(S.jacW), ' recall', pc(S.rec3W), ' prec2', pc(S.prec2W), ' loopFrac', pc(S.loopFracW), ' loopFull', pc(S.loopFullW), ' => chord lift', pc(S.chordLift));
console.log('END-TO-END (reader own key) jaccard', pc(S.ownJac), ' recall', pc(S.ownRec3), ' loop frac', pc(S.ownLoopFrac));
const od = oldMethod(rows); console.log('OLD live method: key coverage', od.have + '/' + od.n, ' key==oracle', pc(od.keyAcc), '% ', JSON.stringify(od.rel), '| its own numbers: jaccard', pc(od.jac), ' recall', pc(od.rec3), ' loop frac', pc(od.loopFrac));
