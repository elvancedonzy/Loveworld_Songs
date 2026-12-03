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
