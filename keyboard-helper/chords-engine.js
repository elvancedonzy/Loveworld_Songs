// Chord maths for the "Chords you don't know yet" page.
// Number chord (1, b7, 5sus4, 1/3 ...) -> semitones -> note names with sharps.
// Pure functions, no DOM: chords.html and chords-test.js both load this file.
(function (root) {
  var SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var HOMES = { 'C': 0, 'C#': 1 };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11];
  // Semitones above the chord's root. 14 = the 9th (an octave and a tone up).
  var QUALITIES = {
    '': [0, 4, 7], 'm': [0, 3, 7], 'sus2': [0, 2, 7], 'sus4': [0, 5, 7],
    'add9': [0, 4, 7, 14], 'add6': [0, 4, 7, 9], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
    '7': [0, 4, 7, 10], 'dim': [0, 3, 6], 'aug': [0, 4, 8]
  };
  var RE = /^([b#]?)([1-7])([^\/]*)(?:\/([b#]?)([1-7]))?$/;

  function wrap12(n) { return ((n % 12) + 12) % 12; }
  function accShift(a) { return a === 'b' ? -1 : a === '#' ? 1 : 0; }
  function degreeSemis(acc, deg) { return MAJOR[deg - 1] + accShift(acc); }

  function parse(token) {
    var m = RE.exec(String(token || '').trim());
    if (!m || !(m[3] in QUALITIES)) return null;
    return { acc: m[1], degree: +m[2], quality: m[3], bassAcc: m[4] || '', bassDegree: m[5] ? +m[5] : 0 };
  }

  // -> { names: ['C','E','G'], pos: [0,4,7], bass: -1 | keyPosition } for a home key ('C' or 'C#').
  // names run left hand to right hand. pos are key numbers on a 2-octave keyboard (0 = low C, 23 = top B).
  // Slash chord: the bass note comes first, low; the chord sits in the upper octave.
  function chordNotes(token, home) {
    var c = parse(token);
    if (!c || !(home in HOMES)) return null;
    var rootPc = wrap12(HOMES[home] + degreeSemis(c.acc, c.degree));
    var offs = QUALITIES[c.quality];
    var pcs = offs.map(function (o) { return wrap12(rootPc + o); });
    var names, pos, bass = -1;
    if (c.bassDegree) {
      var bassPc = wrap12(HOMES[home] + degreeSemis(c.bassAcc, c.bassDegree));
      var upper = [];
      pcs.forEach(function (pc) { if (pc !== bassPc && upper.indexOf(pc) < 0) upper.push(pc); });
      names = [SHARPS[bassPc]].concat(upper.map(function (pc) { return SHARPS[pc]; }));
      bass = bassPc;
      pos = [bassPc].concat(upper.map(function (pc) { return 12 + pc; }));
    } else {
      names = pcs.map(function (pc) { return SHARPS[pc]; });
      pos = offs.map(function (o) { var p = rootPc + o; return p > 23 ? p - 12 : p; });
    }
    return { names: names, pos: pos, bass: bass };
  }

  // MIDI numbers for playing it (bass an octave lower than the chord).
  function chordMidi(token, home) {
    var n = chordNotes(token, home);
    if (!n) return null;
    return n.pos.map(function (p, i) { return (n.bass >= 0 && i === 0 ? 36 : 48) + p; });
  }

  // 1..7 -> note name in a home key (plain scale).
  function scaleNote(degree, home) { return SHARPS[wrap12(HOMES[home] + MAJOR[degree - 1])]; }

  var api = { parse: parse, chordNotes: chordNotes, chordMidi: chordMidi, scaleNote: scaleNote, QUALITIES: QUALITIES, SHARPS: SHARPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KHChords = api;
})(typeof window !== 'undefined' ? window : this);
