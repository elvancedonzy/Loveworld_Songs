// Tutor-trained audio chord reader (version 2). Paste into javascript_tool on a YouTube watch page.
//
//   1. __khStart(2, 0, 210)       (rate, start second, optional end second) listens silently (analyser only, nothing reaches the speakers) and stores a
//                                 36-bin (3 bins per semitone) chroma every half second, full band and bass band.
//   2. wait until __kh2.status === 'done'
//   3. __khAnalyze2({key:'G', sections:[['Verse',60],['Chorus',120]]})
//        key       optional tonic of the major key ('G', 'Ab', ...). If left out the reader estimates it from chord fit
//                  (the keyboard page stores the relative major for minor songs).
//        sections  optional [name, startSecond] list (YouTube chapters); the whole song is one section if left out.
//
// What the reader does (all learned on the tutor videos, see learning-log.md):
//   - tuning correction: finds which third of a semitone the recording sits on and re-centres the chroma on it
//   - harmonic suppression: removes 0.4 x each pitch class from the pitch class a fifth above (the 3rd overtone),
//     which fixes the classic "E minor read as B" and "C add9 read as G" mistakes
//   - short window: 1.5 s centred half a second after the time stamp (the picture leads the sound by ~0.5 s)
//   - chord vocabulary: the six diatonic chords of the key (1 2m 3m 4 5 6m) each with triad / maj7 / add9 / m7 shapes
//     (and m / m7 on the major degrees so 5m7 still counts as "5"); every shape maps to the plain number chord.
//   - bass-only chroma is NOT used: on these piano recordings it made things worse (see the log).
(function () {
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const KEYPC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const SC = [0, 2, 4, 5, 7, 9, 11], NAT = ['M', 'm', 'm', 'M', 'M', 'm'];
  const SHAPES = { M: [[0, 1], [4, .8], [7, .9]], m: [[0, 1], [3, .8], [7, .9]], M7: [[0, 1], [4, .8], [7, .9], [11, .6]], m7: [[0, 1], [3, .8], [7, .9], [10, .6]], add9: [[0, 1], [4, .8], [7, .9], [2, .5]], madd9: [[0, 1], [3, .8], [7, .9], [2, .5]] };
  const QSET = { M: ['M', 'M7', 'add9', 'm', 'm7'], m: ['m', 'm7', 'madd9'] };
  const CFG = { h: 0.4, win: 1.5, shift: 0.5, hop: 1.5 };
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  const norm = a => { let s = 0; for (const x of a) s += x * x; s = Math.sqrt(s) || 1; return a.map(x => x / s); };
  const corr = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12, mb = b.reduce((x, y) => x + y) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db || 1); };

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

  // frames: array indexed by half-second, each null or {full:Float64Array(36)}
  function analyze(frames, opts) {
    opts = opts || {};
    const P = Object.assign({}, CFG, opts.cfg || {});
    // tuning
    const e = [0, 0, 0]; for (const f of frames) if (f) for (let i = 0; i < 36; i++) e[i % 3] += f.full[i];
    const r = e.indexOf(Math.max(...e)), off = r === 0 ? 0 : (r === 1 ? 1 : -1);
    const c12 = v => { const c = new Array(12).fill(0); for (let p = 0; p < 12; p++) c[p] = v[((3 * p + off) % 36 + 36) % 36] + 0.5 * (v[((3 * p + off - 1) % 36 + 36) % 36] + v[((3 * p + off + 1) % 36 + 36) % 36]); return c; };
    const hc = c => { const o = c.slice(); for (let p = 0; p < 12; p++) o[(p + 7) % 12] -= P.h * c[p]; return o.map(x => Math.max(0, x)); };
    const F = frames.map(f => f ? norm(hc(c12(f.full))) : null);
    const rawF = frames.map(f => f ? norm(c12(f.full)) : null);
    // key
    let keyName, keyConf = null, keyNote = null;
    if (opts.key && KEYPC[opts.key] !== undefined) { keyName = opts.key; keyNote = 'given'; }
    else {
      // Key = the one whose six chords explain the audio best (mean best-template correlation over the song).
      // On the 7 tutor videos this picked the tutor's key 7/7; the plain Krumhansl profile picked the dominant
      // (a fifth too high) on 3/7, so it is only reported as a second opinion.
      const fits = [];
      for (let k = 0; k < 12; k++) { const r = analyze(frames, Object.assign({}, opts, { key: NAMES[k], sections: null })); fits.push({ k: NAMES[k], s: r.timeline.reduce((a, x) => a + x.conf, 0) / (r.timeline.length || 1) }); }
      fits.sort((a, b) => b.s - a.s); keyName = fits[0].k; keyConf = +fits[0].s.toFixed(3);
      const tot = new Array(12).fill(0); for (const f of rawF) if (f) for (let i = 0; i < 12; i++) tot[i] += f[i];
      const all = []; for (let t = 0; t < 12; t++) { const rot = p => p.map((_, i) => p[(i - t + 12) % 12]); all.push({ pc: t, s: corr(tot, rot(MAJ)) }, { pc: (t + 3) % 12, s: corr(tot, rot(MIN)), minor: NAMES[t] + 'm' }); }
      all.sort((a, b) => b.s - a.s);
      keyNote = 'estimated from chord fit; runner-up ' + fits[1].k + ' (margin ' + (fits[0].s - fits[1].s).toFixed(3) + ', margins under 0.05 deserve an ear check); profile method says ' + NAMES[all[0].pc] + (all[0].minor ? ' (sounds minor, from ' + all[0].minor + ')' : '');
    }
    const keyPc = KEYPC[keyName];
    // candidates
    const cands = [];
    for (let d = 0; d < 6; d++) for (const q of QSET[NAT[d]]) { const root = (keyPc + SC[d]) % 12, t = new Array(12).fill(0); for (const [iv, w] of SHAPES[q]) t[(root + iv) % 12] = w; cands.push({ plain: String(d + 1) + (NAT[d] === 'm' ? 'm' : ''), q, t }); }
    const win = (a, b) => { const f = new Array(12).fill(0); let n = 0; for (let k = Math.max(0, Math.floor(a)); k < Math.min(F.length, Math.ceil(b)); k++) if (F[k]) { for (let i = 0; i < 12; i++) f[i] += F[k][i]; n++; } return { f: norm(f), n }; };
    const classify = (c) => { const w = win((c - P.win / 2) * 2, (c + P.win / 2) * 2); if (!w.n) return null; const sc = cands.map(x => ({ x, s: corr(w.f, x.t) })).sort((a, b) => b.s - a.s); return { plain: sc[0].x.plain, q: sc[0].x.q, s: sc[0].s, margin: sc[0].s - (sc.find(y => y.x.plain !== sc[0].x.plain) || { s: 0 }).s }; };
    // label at video time t (what the picture shows at t sounds ~0.5 s later)
    const labelAt = t => classify(t + P.shift);
    const dur = Math.floor(frames.length / 2);
    const secs = (opts.sections && opts.sections.length ? opts.sections : [['Whole song', 0]]).map((s, i, a) => ({ name: s[0], start: s[1], end: i + 1 < a.length ? a[i + 1][1] : dur }));
    const timeline = [];
    for (let t = 0; t + P.hop <= dur + 0.01; t += P.hop) { const l = labelAt(t); if (l) timeline.push({ t: +t.toFixed(1), plain: l.plain, q: l.q, conf: +l.s.toFixed(2), margin: +l.margin.toFixed(2) }); }
    const collapse = arr => arr.filter((x, i) => i === 0 || x !== arr[i - 1]);
    const sections = secs.map(s => {
      const tl = timeline.filter(x => x.t >= s.start && x.t < s.end);
      const seq = collapse(tl.map(x => x.plain));
      const grams = {}; for (const n of [3, 4]) for (let i = 0; i + n <= seq.length; i++) { const g = seq.slice(i, i + n).join(' '); grams[g] = (grams[g] || 0) + 1; }
      return { name: s.name, start: s.start, end: s.end, chords: seq.join(' '), loops: Object.entries(grams).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 4), meanConf: tl.length ? +(tl.reduce((a, x) => a + x.conf, 0) / tl.length).toFixed(2) : null };
    });
    const share = {}; timeline.forEach(x => share[x.plain] = (share[x.plain] || 0) + 1);
    return { reader: 'tutor-reader v2', key: keyName, keyConfidence: keyConf, keyNote, tuningThirdOfSemitone: off, secondsCaptured: dur, sections, chordShare: share, labelAt, timeline };
  }
  window.__khAnalyze2 = function (opts) {
    if (!window.__kh2) return { error: 'run __khStart first' };
    const ks = Object.keys(__kh2.f).map(Number); const last = Math.max(...ks); const fr = []; for (let k = 0; k <= last; k++) fr.push(__kh2.f[k] ? { full: __kh2.f[k].full } : null);
    return analyze(fr, opts);
  };
  window.__khAnalyzeFrames = analyze; // for stored frames (used by the lab)
})();
'defined __khStart, __khAnalyze2';
