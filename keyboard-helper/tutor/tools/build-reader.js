// builds ../reader.js = capture (as reader v2) + tools/analyze.js embedded verbatim + wrappers. Run: node tools/build-reader.js
const fs = require('fs'), path = require('path');
const core = fs.readFileSync(path.join(__dirname, 'analyze.js'), 'utf8').replace(/^\/\/.*\n/gm, m => m); // keep comments
const head = `// Choir chord reader (version 3, tuned offline on saved choir frames - see tuning-log.md). Paste into the console of a YouTube watch page.
//
//   1. __khStart(2, 30, 210)   (rate, start second, end second) listens silently (analyser only, nothing reaches the speakers) and stores
//                              a 36-bin chroma (3 bins per semitone) every half second.
//   2. wait until __kh2.status === 'done'
//   3. __khAnalyze3({})        -> { key, keyCandidates, keyMargin, confidence, collapsedSequence, loops, chordShare, chordsPerWindow, segmentKeys, ... }
//        opts.key   optional tonic ('G', 'Ab'...) to force the key (then numbers are relative to it)
//      __khFrames() returns the stored per-second 12-chroma frames ({"30":[12 values, index 0 = C],...}) = the format of tutor/frames/<slug>.json.
//      __khAnalyze2(opts) is kept as an alias with the old return shape (sections[0].chords / loops / meanConf) for older callers.
//
// What it does (tools/analyze.js is the same code; every decision is in tuning-log.md):
//   - per second: 3-bin sums -> 12 chroma, harmonic suppression 0.4 (remove the 3rd overtone), unit norm
//   - loop comb: finds the song's repeat period (6-36 s) and blends each second 50% with the same phase of the neighbouring repeat
//   - chord labels every 1.5 s (window 1.5 s, read 0.5 s after the time stamp): 1 2m 3m 4 5 6m b7 (triad / maj7 / add9 / m7 shapes folded)
//   - key = the tonic whose chords fit the audio best. HONEST LIMIT: about 45% exact vs the tutor-number oracle, 58% in the top two;
//     errors are mostly a fifth/fourth away. The margin does not tell you when it is wrong. Treat key as a candidate, loops as a draft.
(function () {
`;
const tail = `
  const A = window.__khChoir;
  window.__khFrames = function () {
    const S = window.__kh2; if (!S) return null; const out = {}, by = {};
    for (const k of Object.keys(S.f)) { const sec = Math.floor(Number(k) / 2); (by[sec] = by[sec] || []).push(S.f[k]); }
    for (const sec of Object.keys(by)) { const c = new Array(12).fill(0); let n = 0;
      for (const b of by[sec]) { const m = b.n || 1; for (let p = 0; p < 12; p++) c[p] += (b.full[3 * p] + b.full[(3 * p + 1) % 36] + b.full[(3 * p + 35) % 36]) / m; n++; }
      out[sec] = c.map(x => +(x / n).toFixed(5)); }
    return out;
  };
  window.__khAnalyze3 = function (opts) { const fr = window.__khFrames(); if (!fr) return { error: 'run __khStart first' }; return A.analyze(fr, opts || {}); };
  window.__khAnalyzeFrames3 = (frames, opts) => A.analyze(frames, opts || {});
  window.__khAnalyze2 = function (opts) { const r = window.__khAnalyze3(opts); if (r.error) return r;
    return { reader: 'tutor-reader v3 (choir-tuned)', key: r.key, keyConfidence: r.keyMargin, keyNote: 'candidates ' + (r.keyCandidates || []).join(', ') + '; key is low confidence (about 45% exact, 58% top-two)',
      sections: [{ name: 'Whole song', chords: r.collapsedSequence.join(' '), loops: r.loops.map(l => [l.loop, l.count]), meanConf: r.meanConf }], chordShare: r.chordShare, timeline: r.chordsPerWindow, confidence: r.confidence, segmentKeys: r.segmentKeys }; };
})();
'defined __khStart, __khAnalyze3, __khAnalyze2, __khFrames';
`;
const capture = fs.readFileSync(path.join(__dirname, 'capture-snippet.js'), 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'reader.js'), head + capture + '\n' + core + tail);
console.log('reader.js written', (head + capture + core + tail).length, 'bytes');
