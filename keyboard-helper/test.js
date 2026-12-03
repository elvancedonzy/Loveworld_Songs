// node keyboard-helper/test.js
const KH = require('./engine.js');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : (fail++, console.log('FAIL ' + name + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)));
}

// The table promised to the user: singer's key -> [play in, transpose]
const TABLE = { C: ['C', 0], 'C#': ['C#', 0], D: ['C#', 1], 'D#': ['C#', 2], E: ['C#', 3], F: ['C#', 4], 'F#': ['C#', 5],
  G: ['C', -5], 'G#': ['C', -4], A: ['C', -3], 'A#': ['C', -2], B: ['C', -1] };
for (const k of Object.keys(TABLE)) {
  const p = KH.plan(k);
  eq('plan ' + k, [p.play, p.transpose], TABLE[k]);
}
eq('flat names', [KH.plan('Eb').play, KH.plan('Eb').transpose], ['C#', 2]);
eq('Bb', [KH.plan('Bb').play, KH.plan('Bb').transpose], ['C', -2]);
eq('bad key', KH.plan('H'), null);
eq('no transpose past 5', Math.max(...Object.keys(TABLE).map(k => Math.abs(KH.plan(k).transpose))), 5);

// Only-C mode: everything folds into -6..+5 on white-key shapes
const onlyC = k => KH.plan(k, { onlyC: true });
eq('onlyC D', [onlyC('D').play, onlyC('D').transpose], ['C', 2]);
eq('onlyC F#', [onlyC('F#').play, onlyC('F#').transpose], ['C', -6]);
eq('onlyC G', [onlyC('G').play, onlyC('G').transpose], ['C', -5]);
eq('onlyC range', Object.keys(TABLE).every(k => { const t = onlyC(k).transpose; return t >= -6 && t <= 5; }), true);

// Roland's worked example: song in E, fingering C shapes needs +4
eq('E from C is +4', ((KH.keyIndex('E') - 0) + 12) % 12, 4);

// Chord numbers -> letters
const prog = (s, h) => KH.progressionToLetters(s, h);
eq('C basic', prog('1 5 6m 4', 'C'), ['C', 'G', 'Am', 'F']);
eq('C# basic', prog('1 5 6m 4', 'C#'), ['C#', 'G#', 'A#m', 'F#']);
eq('C# third is F', prog('3m 2m', 'C#'), ['Fm', 'D#m']);
eq('flat seven in C', prog('b7 1', 'C'), ['Bb', 'C']);
eq('flat seven in C#', prog('b7', 'C#'), ['B']);
eq('slash', prog('1/3 4/1', 'C'), ['C/E', 'F/C']);
eq('extensions', prog('5sus4 2m7 4add9', 'C'), ['Gsus4', 'Dm7', 'Fadd9']);
eq('bars pass through', prog('| 1 | 4 |', 'C'), ['|', 'C', '|', 'F', '|']);
eq('bad home passes through', KH.chordToLetters('1', 'D'), '1');
eq('7 in C#', prog('7', 'C#'), ['C']);

// Repeat markers and mixed-in chords
eq('repeat marker', ['(x4)', '(x11)', '(X2)'].map(KH.isRepeat), [true, true, true]);
eq('not repeat', ['x4', '(x)', '1'].map(KH.isRepeat), [false, false, false]);
eq('repeat is not mixed', ['(x4)', '|'].map(KH.isMixed), [false, false]);
eq('plain chords', ['1', '4', '5', '6m', '2m', '3m', '5sus4', '1add9', '4maj7', '57', '2m7', '6m7', '3m7', '1sus2'].map(KH.isMixed), Array(14).fill(false));
eq('mixed chords', ['1m7', '4m7', '17', '5maj7', '3m6', '6m6', '3m9', '19', 'b7', '1/3', '5/7', '#4dim', '2', '3', '6', '4m', '1aug', '7dim'].map(KH.isMixed), Array(18).fill(true));
eq('slug', [KH.chordSlug('1/3'), KH.chordSlug('#4dim'), KH.chordSlug('b7')], ['1-3', 's4dim', 'b7']);
eq('repeat passes through letters', prog('1 (x4)', 'C'), ['C', '(x4)']);

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
