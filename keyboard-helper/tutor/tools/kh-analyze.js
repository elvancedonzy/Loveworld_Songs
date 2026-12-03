// Paste into javascript_tool after the capture says status "done", then call __khAnalyze().
window.__khAnalyze = function () {
  const NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const secs = Object.keys(__kh.frames).map(Number).sort((a, b) => a - b);
  if (secs.length < 60) return { error: 'only ' + secs.length + ' seconds captured; capture again' };
  const norm = a => { const s = Math.sqrt(a.reduce((x, y) => x + y * y, 0)) || 1; return a.map(x => x / s); };
  const fr = secs.map(s => { const f = __kh.frames[s]; return norm(Array.from(f.c, x => x / f.n)); });
  const sum = chunk => norm(chunk.reduce((a, f) => a.map((x, i) => x + f[i]), new Array(12).fill(0)));
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const corr = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12, mb = b.reduce((x, y) => x + y) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db); };
  // Best key for a stretch of chroma. Minor results are folded to the relative major (that is what the keyboard page stores).
  const keyOf = chunk => {
    const tot = sum(chunk), all = [];
    for (let t = 0; t < 12; t++) { const rot = p => p.map((_, i) => p[(i - t + 12) % 12]); all.push({ major: NAMES[t], s: corr(tot, rot(MAJ)), minor: false, tonic: NAMES[t] }, { major: NAMES[(t + 3) % 12], s: corr(tot, rot(MIN)), minor: true, tonic: NAMES[t] + 'm' }); }
    all.sort((a, b) => b.s - a.s); return { best: all[0], runnerUp: all[1] };
  };
  const overall = keyOf(fr);
  const windows = []; for (let i = 0; i < fr.length; i += 45) windows.push(secs[i] + 's: ' + keyOf(fr.slice(i, i + 45)).best.major + ' ' + keyOf(fr.slice(i, i + 45)).best.s.toFixed(2));
  // Chords: the six diatonic triads of that major key, 3-second blocks, loops of 3-4 chords that repeat
  const tonicMajor = NAMES.indexOf(overall.best.major);
  const sc = [0, 2, 4, 5, 7, 9, 11], defs = [['1', 0, 'M'], ['2m', 1, 'm'], ['3m', 2, 'm'], ['4', 3, 'M'], ['5', 4, 'M'], ['6m', 5, 'm']];
  const tmpl = (root, q) => { const a = new Array(12).fill(0); a[root % 12] = 1; a[(root + (q === 'M' ? 4 : 3)) % 12] = 0.8; a[(root + 7) % 12] = 0.9; return a; };
  const lab = f => { let L = '', bs = -9; for (const [n, d, q] of defs) { const s = corr(f, tmpl((tonicMajor + sc[d]) % 12, q)); if (s > bs) { bs = s; L = n; } } return L; };
  const raw = fr.map(lab);
  const blocks = []; for (let i = 0; i + 3 <= raw.length; i += 3) { const c = {}; raw.slice(i, i + 3).forEach(x => c[x] = (c[x] || 0) + 1); blocks.push(Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]); }
  const col = blocks.filter((x, i) => i === 0 || x !== blocks[i - 1]);
  const grams = {}; for (const n of [3, 4]) for (let i = 0; i + n <= col.length; i++) { const g = col.slice(i, i + n).join(' '); grams[g] = (grams[g] || 0) + 1; }
  const share = {}; raw.forEach(x => share[x] = (share[x] || 0) + 1);
  return {
    secondsCaptured: secs.length,
    keyAsMajor: overall.best.major, keyCorrelation: +overall.best.s.toFixed(2),
    soundsMinorAs: overall.best.minor ? overall.best.tonic : null, runnerUp: overall.runnerUp.major + (overall.runnerUp.minor ? ' (from ' + overall.runnerUp.tonic + ')' : '') + ' ' + overall.runnerUp.s.toFixed(2),
    keyByWindow: windows, chordShareSeconds: share, collapsedBlocks: col.join(' '),
    topLoops: Object.entries(grams).filter(e => e[1] >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 8)
  };
};
'defined __khAnalyze'
