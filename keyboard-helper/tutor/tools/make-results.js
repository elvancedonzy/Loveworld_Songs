// writes ../results-choir-<slug>.json for all 33 choir recordings with the final reader
const L = require('./lib-eval.js'), { analyze, NAMES } = require('./analyze.js'), fs = require('fs'), path = require('path');
const oc = JSON.parse(fs.readFileSync(path.join(__dirname, 'oracle-c.json')));
let n = 0;
for (const s of L.slugs()) {
  const fr = L.loadFrames(s), gt = L.loadGT(s), tut = L.tutorNumbers(gt), r = analyze(fr, {});
  const ks = Object.keys(fr).map(Number).sort((a, b) => a - b); const E = ks.map(k => fr[k].reduce((a, b) => a + b, 0)); const med = E.slice().sort((a, b) => a - b)[E.length >> 1];
  const lowSecs = ks.filter((k, i) => E[i] < 0.25 * med);
  const o = oc[s]; let atOracle = null;
  if (o) { const ro = analyze(fr, { key: o.tonic }); atOracle = { key: NAMES[o.tonic], sequence: ro.collapsedSequence, loops: ro.loops }; }
  const out = {
    slug: s, reader: 'choir reader v3 (tools/analyze.js)', window: { fromSecond: ks[0], toSecond: ks[ks.length - 1] + 1 },
    key: r.key, keyCandidates: r.keyCandidates, keyMargin: +r.keyMargin.toFixed(4),
    oracleKey: o ? NAMES[o.tonic] : null, oracleStrength: o ? (o.margin >= 1 ? 'strong' : 'weak') : null, oracleMembersAgree: o ? o.agree : null,
    keyAgreesWithOracle: o ? r.keyPc === o.tonic : null, tutorKey: gt.tutorKey || null, oldKey: (L.loadOld(s) || {}).key || null,
    modulating: L.MODULATING.includes(s), segmentKeys: r.segmentKeys,
    sequenceAtReaderKey: r.collapsedSequence, loopsAtReaderKey: r.loops, sequenceAtOracleKey: atOracle,
    tutor: { loop: tut.loop, loopChords: gt.loopChords || null, confidence: gt.confidence },
    chordShare: Object.fromEntries(Object.entries(r.chordShare).map(([k, v]) => [k, +v.toFixed(2)])), meanConf: r.meanConf, repeatPeriodSeconds: r.period || null,
    confidence: r.confidence, silentSeconds: lowSecs.length, silentSecondsFirst: lowSecs.slice(0, 5),
    note: 'key is a candidate only (about 45% exact vs the tutor-number oracle, 58% in the top two; mostly off by a fifth/fourth when wrong). Loops are drafts: numbers are relative to the reader key, so a wrong key shifts them.'
  };
  fs.writeFileSync(path.join(L.ROOT, 'results-choir-' + s + '.json'), JSON.stringify(out, null, 1)); n++;
}
console.log('wrote', n);
