// Key maths for a keyboardist who plays in C and C# and uses the keyboard's transpose button.
// Pure functions, no DOM: the page and the tests both load this file.
(function (root) {
  var SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var HOMES = { 'C': 0, 'C#': 1 };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11];

  function wrap12(n) { return ((n % 12) + 12) % 12; }
  // Fold a semitone count into -6..+5, the range most keyboards allow.
  function fold(n) { return wrap12(n + 6) - 6; }

  // 'C', 'C#', 'Db', 'Eb' ... -> 0..11, or -1 when it isn't a key name.
  function keyIndex(name) {
    var m = /^([A-Ga-g])([#b]?)$/.exec(String(name || '').trim());
    if (!m) return -1;
    var base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()];
    return wrap12(base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0));
  }

  // The singer's key -> which of your two keys to finger in, and what to dial on the transpose button.
  // onlyC: stay on the white-key shapes and just transpose further.
  function plan(singerKey, opts) {
    var t = keyIndex(singerKey);
    if (t < 0) return null;
    var homes = opts && opts.onlyC ? ['C'] : ['C', 'C#'];
    var best = null;
    for (var i = 0; i < homes.length; i++) {
      var tr = fold(t - HOMES[homes[i]]);
      if (!best || Math.abs(tr) < Math.abs(best.transpose)) best = { play: homes[i], transpose: tr };
    }
    return { sounds: SHARPS[t], play: best.play, transpose: best.transpose };
  }

  // Chord symbols are written as numbers so one chart works in every key:
  //   1  4  5  6m  2m7  b7  1/3  5sus4  4add9
  // '|' and any other token pass through untouched.
  var CHORD_RE = /^([b#]?)([1-7])([^\/]*)(?:\/([b#]?)([1-7]))?$/;

  function noteFor(home, acc, degree) {
    var semis = wrap12(HOMES[home] + MAJOR[degree - 1] + (acc === 'b' ? -1 : acc === '#' ? 1 : 0));
    return (acc === 'b' && home === 'C' ? FLATS : SHARPS)[semis];
  }

  function chordToLetters(token, home) {
    var m = CHORD_RE.exec(token);
    if (!m || !(home in HOMES)) return token;
    var out = noteFor(home, m[1], +m[2]) + m[3];
    if (m[5]) out += '/' + noteFor(home, m[4], +m[5]);
    return out;
  }

  function progressionToLetters(text, home) {
    return String(text || '').split(/\s+/).filter(Boolean).map(function (t) { return chordToLetters(t, home); });
  }

  // A repeat marker in a chart, like (x4). Not a chord.
  function isRepeat(t) { return /^\(x\d+\)$/i.test(t); }

  // "Mixed in" = not one of the plain chords of the key. Plain: 1 4 5 (with sus/add/6), 1maj7 4maj7 57 (the 5 with a 7),
  // 2m 6m (with sus/add9/7), 3m (with sus4/7). Anything with a b, a # or a slash bass is mixed in. Repeat marks and bars are not chords.
  var PLAIN_RE = /^(?:(?:1|4|5)(?:sus[24]?|add[269]|6)?|1maj7|4maj7|57|(?:2m|6m)(?:sus[24]?|add9|7)?|3m(?:sus4|7)?)$/;
  function isMixed(t) { return !(isRepeat(t) || t === '|' || PLAIN_RE.test(t)); }

  // Page anchor on chords.html: '1/3' -> '1-3', '#4dim' -> 's4dim'.
  function chordSlug(t) { return String(t).replace(/\//g, '-').replace(/#/g, 's'); }

  var api = { isRepeat: isRepeat, isMixed: isMixed, chordSlug: chordSlug, plan: plan, keyIndex: keyIndex, chordToLetters: chordToLetters, progressionToLetters: progressionToLetters, SHARPS: SHARPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KH = api;
})(typeof window !== 'undefined' ? window : this);
