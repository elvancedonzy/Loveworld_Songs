// Paste into javascript_tool on a YouTube watch page, then call __khStart(20, 200, 1).
// Listens silently (analyser only, nothing reaches the speakers) and stores one chroma bucket per second of the song.
window.__khStart = function (START, END, RATE) {
  const v = document.querySelector('video.html5-main-video') || document.querySelector('video');
  const S = window.__kh = { frames: {}, status: 'waiting for ad to end', n: 0, err: null, sr: 0, done: false };
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser(); an.fftSize = 16384; an.smoothingTimeConstant = 0;
    ctx.createMediaElementSource(v).connect(an);
    S.sr = ctx.sampleRate;
    const buf = new Float32Array(an.frequencyBinCount), pc = new Int16Array(an.frequencyBinCount).fill(-1), w = new Float32Array(an.frequencyBinCount);
    for (let i = 1; i < buf.length; i++) { const f = i * ctx.sampleRate / an.fftSize; if (f >= 70 && f <= 2000) { pc[i] = ((Math.round(12 * Math.log2(f / 440) + 69) % 12) + 12) % 12; w[i] = f < 200 ? 1.2 : 1; } }
    let started = false;
    const tick = () => {
      const ad = !!document.querySelector('.ad-showing');
      if (ad) { const sk = document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button'); if (sk) sk.click(); S.status = 'ad playing'; return; }
      if (!started) { started = true; v.muted = false; v.currentTime = START; v.playbackRate = RATE; ctx.resume().then(() => v.play()); S.status = 'capturing'; return; }
      if (v.paused || v.currentTime < START - 1) return;
      if (v.currentTime >= END) { v.pause(); S.status = 'done'; S.done = true; clearInterval(S.timer); return; }
      an.getFloatFrequencyData(buf);
      const c = new Float64Array(12);
      for (let i = 1; i < buf.length; i++) if (pc[i] >= 0) c[pc[i]] += Math.pow(10, buf[i] / 20) * w[i];
      const sec = Math.floor(v.currentTime);
      const b = S.frames[sec] || (S.frames[sec] = { c: new Float64Array(12), n: 0 });
      for (let k = 0; k < 12; k++) b.c[k] += c[k]; b.n++; S.n++;
    };
    S.timer = setInterval(tick, 100);
  } catch (e) { S.err = String(e); S.status = 'error'; }
  return { ok: !S.err, err: S.err, ad: !!document.querySelector('.ad-showing'), durationSeconds: Math.round(v.duration) };
};
'defined __khStart'
