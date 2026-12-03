// Choir chord reader (version 3, tuned offline on saved choir frames - see tuning-log.md). Paste into the console of a YouTube watch page.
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
  window.__khStart = function (RATE, START, END) {
    const v = document.querySelector('video.html5-main-video') || document.querySelector('video');
    const S = window.__kh2 = { f: {}, status: 'init', err: null, done: false, dur: v.duration };
    try {
      const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 32768; an.smoothingTimeConstant = 0;
      ctx.createMediaElementSource(v).connect(an); S.sr = ctx.sampleRate; // NOT connected to ctx.destination: silent
      const N = an.frequencyBinCount, buf = new Float32Array(N), pc = new Int16Array(N).fill(-1), band = new Int8Array(N);
      for (let i = 1; i < N; i++) { const f = i * ctx.sampleRate / an.fftSize; if (f >= 50 && f <= 2000) { const m = 12 * Math.log2(f / 440) + 69; pc[i] = ((Math.round(m * 3) % 36) + 36) % 36; band[i] = f < 260 ? 1 : 0; } }
      let started = false;
      S.timer = setInterval(() => {
        if (document.querySelector('.ad-showing')) { const sk = document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern'); if (sk) sk.click(); S.status = 'ad'; return; }
        if (!started) { started = true; v.muted = false; v.currentTime = START || 0; v.playbackRate = RATE || 2; ctx.resume().then(() => v.play()); S.status = 'capturing'; return; }
        if (v.ended || v.currentTime >= v.duration - 0.5 || (END && v.currentTime >= END)) { v.pause(); S.status = 'done'; S.done = true; clearInterval(S.timer); return; }
        if (v.paused) return;
        an.getFloatFrequencyData(buf);
        const k = Math.floor(v.currentTime * 2); const b = S.f[k] || (S.f[k] = { full: new Float64Array(36), bass: new Float64Array(36), n: 0 });
        for (let i = 1; i < N; i++) if (pc[i] >= 0) { const a = Math.pow(10, buf[i] / 20); b.full[pc[i]] += a; if (band[i]) b.bass[pc[i]] += a; }
        b.n++;
      }, 100);
    } catch (e) { S.err = String(e); S.status = 'error'; }
    return { err: S.err, dur: v.duration };
  };

// Offline chord/key reader for choir recordings. Works on saved frames: {"30":[12 chroma],...} (one 12-vector per second,
// index 0 = C) or an array indexed by second. Browser-safe (no node APIs). Same code is embedded in ../reader.js.
//
// analyze(frames, params) -> { key, keyMargin, keyRanking, chordsPerWindow, collapsedSequence, loops, confidence, ... }
// params.key (tonic name or pc 0-11) forces the key; params.preset = 'baseline' reproduces reader.js v2 (the piano reader).
(function (root) {
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const KEYPC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const SH = { M: [[0, 1], [4, .8], [7, .9]], m: [[0, 1], [3, .8], [7, .9]], M7: [[0, 1], [4, .8], [7, .9], [11, .6]], m7: [[0, 1], [3, .8], [7, .9], [10, .6]], add9: [[0, 1], [4, .8], [7, .9], [2, .5]], madd9: [[0, 1], [3, .8], [7, .9], [2, .5]], D7: [[0, 1], [4, .8], [7, .9], [10, .6]], sus4: [[0, 1], [5, .8], [7, .9]] };
  // vocabularies: label, semitone offset of the root from the tonic, shape list. Every shape of a label counts as that label.
  const NAT = [[0, 'M'], [2, 'm'], [4, 'm'], [5, 'M'], [7, 'M'], [9, 'm']], NATL = ['1', '2m', '3m', '4', '5', '6m'];
  const QSET = { M: ['M', 'M7', 'add9', 'm', 'm7'], m: ['m', 'm7', 'madd9'] };
  function vocab(kind) {
    const v = NAT.map((n, i) => ({ label: NATL[i], off: n[0], shapes: QSET[n[1]] }));
    if (kind === 'ext') { // adds the major triads the tutor plays on 2, 3, 6 and the b7 major
      v.push({ label: '2', off: 2, shapes: ['M', 'D7'] }, { label: '3', off: 4, shapes: ['M', 'D7'] }, { label: '6', off: 9, shapes: ['M', 'D7'] }, { label: 'b7', off: 10, shapes: ['M', 'add9'] });
    } else if (kind === 'ext1') { v.push({ label: 'b7', off: 10, shapes: ['M', 'add9'] }); }
    else if (kind === 'ext36') { v.push({ label: '3', off: 4, shapes: ['M', 'D7'] }, { label: '6', off: 9, shapes: ['M', 'D7'] }); }
    return v;
  }
  const DEF = {
    h: 0.4, win: 1.5, shift: 0.5, hop: 1.5,        // reader v2
    comp: 'none', compk: 1,                          // 'none' | 'sqrt' | 'log' (log(1 + x/(compk*median)))
    wm: 0, ws: 0,                                    // subtract wm x song-mean chroma; ws=1 also divides by song std per pitch class
    drop: 0,                                         // drop seconds whose energy is > drop x median (0 = off) or flatness above threshold
    lam: 0,                                          // Viterbi change penalty (0 = argmax per window)
    vocab: 'ext1',
    keyMethod: 'fit', keyStat: 'mean', kq: 0.85,                                // 'fit' | 'profile' | 'combo' | 'learned'
    kw: 0.5, wfit: null,
    minRun: 1, comb: 1, combw: 0.5, pthr: 0.15,
    prior: 0,                                        // weight of a chord-number prior on 1 4 5 in the key fit
    keyPrior: null
  };
  const BASELINE = { vocab: 'six', comb: 0 }; // = piano reader.js v2 (verified identical, tools/verify-reader.js)
  const PRESETS = { baseline: BASELINE };

  const norm = a => { let s = 0; for (const x of a) s += x * x; s = Math.sqrt(s) || 1; return a.map(x => x / s); };
  const corr = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12, mb = b.reduce((x, y) => x + y) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db || 1); };
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

  // ---- frames -> per-second array (null where missing)
  function toArray(frames) {
    if (Array.isArray(frames)) return frames.map(f => (f ? Array.from(f.full || f) : null));
    const ks = Object.keys(frames).map(Number); const last = Math.max.apply(null, ks); const A = [];
    for (let k = 0; k <= last; k++) A.push(frames[k] ? Array.from(frames[k]) : null);
    return A;
  }

  // ---- preprocessing: compression, whitening, drop, harmonic suppression, unit norm. Returns per-second vectors.
  function prep(A, P) {
    let X = A.map(f => (f && f.length === 12 && f.every(isFinite) ? f.slice() : null));
    const valid = X.filter(Boolean);
    if (P.comp !== 'none' && valid.length) {
      const med = median([].concat.apply([], valid)) || 1e-9;
      X = X.map(f => f && f.map(x => P.comp === 'sqrt' ? Math.sqrt(x) : Math.log(1 + x / (P.compk * med))));
    }
    if (P.drop) { // drop seconds with broadband energy spikes (drums) or near silence
      const E = X.map(f => f ? f.reduce((a, b) => a + b, 0) : 0); const med = median(E.filter(e => e > 0));
      X = X.map((f, i) => (f && E[i] <= P.drop * med && E[i] >= 0.2 * med) ? f : null);
    }
    const V = X.filter(Boolean);
    if ((P.wm || P.ws) && V.length) {
      const mu = new Array(12).fill(0), sd = new Array(12).fill(0);
      for (const f of V) for (let i = 0; i < 12; i++) mu[i] += f[i] / V.length;
      for (const f of V) for (let i = 0; i < 12; i++) sd[i] += (f[i] - mu[i]) ** 2 / V.length;
      X = X.map(f => f && f.map((x, i) => (x - P.wm * mu[i]) / (P.ws ? (Math.sqrt(sd[i]) || 1) : 1)));
      if (P.ws) { /* z-scored: shift so values stay meaningful for clamping below */ }
    }
    const sup = c => { const o = c.slice(); for (let p = 0; p < 12; p++) o[(p + 7) % 12] -= P.h * c[p]; return o.map(x => Math.max(0, x)); };
    return X.map(f => f ? norm(sup(f.map(x => Math.max(0, x)))) : null);
  }
  // loop comb: find the song's repeat period (6-36 s) from the self-similarity of the frames and average each second with the same
  // phase of the neighbouring repeats (+-K periods). Denoises loop-based songs; weaker neighbours (w) so a changing section still shows.
  function periodOf(F, P) {
    const X = F.map(f => { if (!f) return null; const m = f.reduce((a, b) => a + b) / 12; return norm(f.map(x => x - m)); });
    const lo = P.pmin || 6, hi = P.pmax || 36, sim = [];
    for (let tau = lo; tau <= hi; tau++) { let c = 0, n = 0; for (let t = 0; t + tau < X.length; t++) if (X[t] && X[t + tau]) { let d = 0; for (let i = 0; i < 12; i++) d += X[t][i] * X[t + tau][i]; c += d; n++; } sim.push(n > 20 ? c / n : -1); }
    const base = sim.reduce((a, b) => a + b, 0) / sim.length, mx = Math.max.apply(null, sim);
    if (mx - base < (P.pthr === undefined ? 0.12 : P.pthr)) return { tau: 0, sim: mx, base };
    let k = 0; while (sim[k] < mx - 0.05 * Math.abs(mx)) k++; // smallest lag that is nearly as good as the best
    return { tau: lo + k, sim: sim[k], base };
  }
  function combFilter(F, P) {
    if (!P.comb) return { F, tau: 0 };
    const pr = periodOf(F, P); if (!pr.tau) return { F, tau: 0, sim: pr.sim };
    const out = F.map((f, t) => { if (!f) return f; const acc = f.slice(); for (let k = 1; k <= P.comb; k++) for (const u of [t - k * pr.tau, t + k * pr.tau]) if (F[u]) for (let i = 0; i < 12; i++) acc[i] += P.combw * F[u][i]; return norm(acc); });
    return { F: out, tau: pr.tau, sim: pr.sim };
  }
  const rawSum = (A) => { const t = new Array(12).fill(0); for (const f of A) if (f) { const n = norm(f); for (let i = 0; i < 12; i++) t[i] += n[i]; } return t; };

  // ---- window classification for a fixed tonic. Returns per-window score vectors (plain label -> best template correlation).
  function windows(F, P) {
    // F: per-second vectors. Half-second grid: frame k = F[floor(k/2)] (this is what reader.js sees: half-second frames).
    const H = []; for (let s = 0; s < F.length; s++) { H.push(F[s]); H.push(F[s]); }
    const dur = Math.floor(H.length / 2); const out = [];
    for (let t = 0; t + P.hop <= dur + 0.01; t += P.hop) {
      const c = t + P.shift, a = (c - P.win / 2) * 2, b = (c + P.win / 2) * 2;
      const f = new Array(12).fill(0); let n = 0;
      for (let k = Math.max(0, Math.floor(a)); k < Math.min(H.length, Math.ceil(b)); k++) if (H[k]) { for (let i = 0; i < 12; i++) f[i] += H[k][i]; n++; }
      if (n) out.push({ t: +t.toFixed(2), f: norm(f), n });
    }
    return out;
  }
  function candidates(keyPc, kind) {
    const cands = [];
    for (const v of vocab(kind)) for (const q of v.shapes) { const root = (keyPc + v.off) % 12, t = new Array(12).fill(0); for (const [iv, w] of SH[q]) t[(root + iv) % 12] = w; cands.push({ plain: v.label, q, t }); }
    return cands;
  }
  function score(W, keyPc, P) {
    const cands = candidates(keyPc, P.vocab); const labels = []; for (const c of cands) if (labels.indexOf(c.plain) < 0) labels.push(c.plain);
    const S = W.map(w => { const best = {}; for (const c of cands) { const s = corr(w.f, c.t); if (!(c.plain in best) || s > best[c.plain]) best[c.plain] = s; } return labels.map(l => best[l]); });
    return { labels, S };
  }
  function decode(S, lam) {
    const n = S.length; if (!n) return [];
    const m = S[0].length;
    if (!lam) return S.map(r => r.indexOf(Math.max.apply(null, r)));
    const V = [S[0].slice()], B = [];
    for (let i = 1; i < n; i++) {
      const row = [], bp = [];
      for (let j = 0; j < m; j++) { let best = -1e9, bk = 0; for (let k = 0; k < m; k++) { const v = V[i - 1][k] - (k === j ? 0 : lam); if (v > best) { best = v; bk = k; } } row.push(best + S[i][j]); bp.push(bk); }
      V.push(row); B.push(bp);
    }
    let j = V[n - 1].indexOf(Math.max.apply(null, V[n - 1])); const path = new Array(n); path[n - 1] = j;
    for (let i = n - 1; i > 0; i--) { j = B[i - 1][j]; path[i - 1] = j; }
    return path;
  }
  function minRunFilter(path, minRun) {
    if (minRun <= 1) return path; const p = path.slice(); let changed = true, guard = 0;
    while (changed && guard++ < 20) { changed = false; let i = 0; while (i < p.length) { let j = i; while (j + 1 < p.length && p[j + 1] === p[i]) j++; if (j - i + 1 < minRun && (i > 0 || j + 1 < p.length)) { const left = i > 0 ? p[i - 1] : null, right = j + 1 < p.length ? p[j + 1] : null; const v = left !== null ? left : right; for (let k = i; k <= j; k++) p[k] = v; changed = true; } i = j + 1; } }
    return p;
  }
  const collapse = arr => arr.filter((x, i) => i === 0 || x !== arr[i - 1]);
  function loopsOf(seq) {
    const grams = {}; for (const n of [3, 4]) for (let i = 0; i + n <= seq.length; i++) { const g = seq.slice(i, i + n).join(' '); grams[g] = (grams[g] || 0) + 1; }
    return Object.entries(grams).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 4).map(x => ({ loop: x[0], count: x[1] }));
  }

  // labels for one tonic: returns {labels, path:[label per window], conf:[best score], t:[]}
  function labelAtKey(W, keyPc, P) {
    const { labels, S } = score(W, keyPc, P);
    const path = minRunFilter(decode(S, P.lam), P.minRun);
    return { labels, S, path, seq: path.map(j => labels[j]), conf: S.map((r, i) => r[path[i]]), best: S.map(r => Math.max.apply(null, r)), t: W.map(w => w.t) };
  }

  function keyScores(F, W, P, A) {
    const fits = [];
    for (let k = 0; k < 12; k++) {
      const L = labelAtKey(W, k, P);
      let s = L.best.reduce((a, b) => a + b, 0) / (L.best.length || 1);
      if (P.keyStat === 'top50') { const b = L.best.slice().sort((x, y) => y - x); const m = Math.ceil(b.length / 2); s = b.slice(0, m).reduce((x, y) => x + y, 0) / m; }
      else if (P.keyStat === 'median') s = median(L.best);
      else if (P.keyStat === 'gap') s = L.S.reduce((a, r, i) => a + (L.best[i] - (r.reduce((x, y) => x + y, 0) - L.best[i]) / (r.length - 1)), 0) / (L.S.length || 1);
      else if (P.keyStat === 'cover') { const m = L.labels.length; let t = 0; for (let j = 0; j < m; j++) { const col = L.S.map(r => r[j]).sort((x, y) => x - y); t += col[Math.floor(col.length * P.kq)] || 0; } s = t / m; }
      else if (P.keyStat === 'pathmean') s = L.conf.reduce((a, b) => a + b, 0) / (L.conf.length || 1);
      if (P.prior) { const sh = {}; L.seq.forEach(x => sh[x] = (sh[x] || 0) + 1 / L.seq.length); s += P.prior * ((sh['1'] || 0) + 0.5 * (sh['4'] || 0) + 0.5 * (sh['5'] || 0)); }
      fits.push(s);
    }
    return fits;
  }
  function profileScores(F) {
    const tot = new Array(12).fill(0); for (const f of F) if (f) for (let i = 0; i < 12; i++) tot[i] += f[i];
    const sc = new Array(12).fill(-9); // major tonic scores: major profile at t, or minor profile at t-3 (relative)
    for (let t = 0; t < 12; t++) {
      const rot = p => p.map((_, i) => p[(i - t + 12) % 12]);
      const maj = corr(tot, rot(MAJ)), min = corr(tot, rot(MIN)); // min: tonic t minor -> relative major (t+3)
      sc[t] = Math.max(sc[t], maj); sc[(t + 3) % 12] = Math.max(sc[(t + 3) % 12], min);
    }
    return sc;
  }
  // features per candidate tonic for the learned key model: [fit, share of 1,2m,3m,4,5,6m, profile corr]
  const FEATL = ['1', '2m', '3m', '4', '5', '6m'];
  function keyFeatures(F, W, P) {
    const prof = profileScores(F), feats = [];
    for (let k = 0; k < 12; k++) {
      const L = labelAtKey(W, k, P); const n = L.seq.length || 1; const sh = {};
      L.seq.forEach(x => { x = x === '2' ? '2m' : x === '3' ? '3m' : x === '6' ? '6m' : x; sh[x] = (sh[x] || 0) + 1 / n; });
      feats.push([L.best.reduce((a, b) => a + b, 0) / n].concat(FEATL.map(c => sh[c] || 0), [prof[k]]));
    }
    return feats;
  }
  const zcols = M => { const nf = M[0].length, out = M.map(r => r.slice()); for (let j = 0; j < nf; j++) { const col = zs(M.map(r => r[j])); for (let i = 0; i < M.length; i++) out[i][j] = col[i]; } return out; };
  const zs = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; const s = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) || 1; return a.map(x => (x - m) / s); };

  function analyze(frames, params) {
    const P = Object.assign({}, DEF, params && params.preset ? PRESETS[params.preset] : {}, params || {});
    const A = toArray(frames);
    let F = prep(A, P); const cf = combFilter(F, P); F = cf.F;
    const W = windows(F, P);
    let fits = null, prof = null, ranking = null, keyPc;
    if (P.key !== undefined && P.key !== null) keyPc = typeof P.key === 'number' ? P.key : KEYPC[P.key];
    else {
      fits = keyScores(F, W, P, A);
      prof = P.keyMethod === 'fit' ? null : profileScores(F);
      let sc;
      if (P.keyMethod === 'profile') sc = prof;
      else if (P.keyMethod === 'combo') { const a = zs(fits), b = zs(prof); sc = a.map((x, i) => (1 - P.kw) * x + P.kw * b[i]); }
      else if (P.keyMethod === 'custom' && P.keyFn) sc = P.keyFn({ F, W, P, fits, A, labelAtKey: k => labelAtKey(W, k, P), profile: profileScores(F) });
      else if (P.keyMethod === 'learned' && P.keyW) { const Z = zcols(keyFeatures(F, W, P)); sc = Z.map(r => r.reduce((a, x, j) => a + x * (P.keyW[j] || 0), 0)); }
      else if (P.keyMethod === 'ens') { // ensemble: z-scored key fits from several window/suppression settings (+ optional 3 segments)
        const members = P.ens || [{}]; sc = new Array(12).fill(0);
        for (const m of members) { const Q = Object.assign({}, P, m); const FF = combFilter(prep(A, Q), Q).F; const WW = windows(FF, Q); const z = zs(keyScores(FF, WW, Q, A)); z.forEach((x, i) => sc[i] += x); if (P.seg) { const n = WW.length, th = Math.floor(n / P.seg); for (let g = 0; g < P.seg; g++) { const z2 = zs(keyScores(FF, WW.slice(g * th, (g + 1) * th), Q, A)); z2.forEach((x, i) => sc[i] += x / P.seg); } } }
        if (P.kw) { const pz = zs(profileScores(F)); pz.forEach((x, i) => sc[i] += P.kw * members.length * x); } }
      else sc = fits;
      ranking = sc.map((s, i) => ({ k: i, s })).sort((x, y) => y.s - x.s);
      keyPc = ranking[0].k;
    }
    let segmentKeys = null;
    if (P.key === undefined || P.key === null) { // key per 45 s block (a modulation shows as two or more consecutive blocks agreeing on another key)
      segmentKeys = []; const per = Math.max(1, Math.round((P.segLen || 45) / P.hop));
      for (let a = 0; a + per / 2 <= W.length; a += per) { const sub = W.slice(a, a + per); if (sub.length < per / 2) break; const f = keyScores(F, sub, P, A); const o = f.map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]); segmentKeys.push({ from: sub[0].t, to: sub[sub.length - 1].t + P.hop, key: NAMES[o[0][1]], margin: +(o[0][0] - o[1][0]).toFixed(3) }); }
    }
    const L = labelAtKey(W, keyPc, P);
    const names = L.seq; const collapsedSequence = collapse(names);
    const share = {}; names.forEach(x => share[x] = (share[x] || 0) + 1 / names.length);
    const meanConf = L.conf.length ? L.conf.reduce((a, b) => a + b, 0) / L.conf.length : 0;
    const margin = ranking ? ranking[0].s - ranking[1].s : null;
    const loops = loopsOf(collapsedSequence);
    // Confidence labels. The key margin was NOT predictive of correctness on 31 songs (tuning log round 9), so the key is always 'low'
    // (about 45% exact, 58% in the top two, the other candidates being mostly a fifth or fourth away); 'very-low' for thin audio.
    // Loops are 'draft'; 'draft+' if a repeat period was found and the top loop repeats >= 3 times.
    const thin = meanConf < 0.5 || W.length < 60;
    const confidence = { key: thin ? 'very-low' : 'low', chords: thin ? 'very-low' : 'draft', loops: (cf.tau && loops.length && loops[0].count >= 3) ? 'draft+' : 'draft' };
    return {
      key: NAMES[keyPc], keyPc, keyMargin: margin, keyRanking: ranking && ranking.map(r => NAMES[r.k]), keyScores: ranking && ranking.map(r => +r.s.toFixed(3)),
      chordsPerWindow: names.map((c, i) => ({ t: L.t[i], chord: c, conf: +L.conf[i].toFixed(2) })), collapsedSequence, loops,
      chordShare: share, period: cf.tau, periodSim: cf.sim === undefined ? null : +cf.sim.toFixed(2), segmentKeys, keyCandidates: ranking && ranking.slice(0, 3).map(r => NAMES[r.k]), meanConf: +meanConf.toFixed(2), confidence, params: P
    };
  }

  const api = { analyze, DEF, BASELINE, PRESETS, NAMES, KEYPC, _int: { combFilter, periodOf, keyFeatures, zcols, toArray, prep, windows, labelAtKey, keyScores, profileScores, collapse, loopsOf, zs, vocab, candidates, corr, norm, score, decode } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.__khChoir = api;
})(typeof window !== 'undefined' ? window : globalThis);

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
