// node keyboard-helper/chords-test.js
const CH = require('./chords-engine.js');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : (fail++, console.log('FAIL ' + name + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)));
}
const N = (t, h) => CH.chordNotes(t, h).names.join(' ');
const T = [
  ['1', 'C', 'C E G'], ['6m', 'C', 'A C E'], ['5sus4', 'C', 'G C D'], ['5sus4', 'C#', 'G# C# D#'],
  ['1sus2', 'C', 'C D G'], ['1sus4', 'C', 'C F G'], ['4add9', 'C', 'F A C G'], ['1add9', 'C#', 'C# F G# D#'],
  ['1add6', 'C', 'C E G A'], ['1maj7', 'C', 'C E G B'], ['4maj7', 'C#', 'F# A# C# F'], ['2m7', 'C', 'D F A C'],
  ['57', 'C', 'G B D F'], ['6m7', 'C#', 'A# C# F G#'], ['b7', 'C', 'Bb D F'], ['b7', 'C#', 'B D# F#'],
  ['b3', 'C', 'Eb G Bb'], ['b6', 'C', 'Ab C Eb'], ['4m', 'C', 'F Ab C'], ['2', 'C', 'D F# A'],
  ['3', 'C', 'E G# B'], ['6', 'C#', 'A# D F'], ['#4dim', 'C', 'F# A C'], ['1aug', 'C', 'C E G#'],
  ['7dim', 'C', 'B D F'], ['1/3', 'C', 'E C G'], ['1/3', 'C#', 'F C# G#'], ['4/1', 'C', 'C F A'],
  ['5/4', 'C', 'F G B D'], ['5/7', 'C', 'B G D'], ['4/6', 'C', 'A F C'], ['b2', 'C#', 'D F# A'], ['b2', 'C', 'Db F Ab']
];
T.forEach(([t, h, w]) => eq(t + ' in ' + h, N(t, h), w));
eq('bad token', CH.chordNotes('x9', 'C'), null);
eq('bad quality', CH.parse('1blah'), null);
eq('bad home', CH.chordNotes('1', 'D'), null);
eq('scale 4 in C#', CH.scaleNote(4, 'C#'), 'F#');
eq('1add9 keys stay on 2 octaves', ['C', 'C#'].every(h => ['1add9', '4add9', 'b7', '57', '6m7', '1maj7'].every(t =>
  CH.chordNotes(t, h).pos.every(p => p >= 0 && p <= 23))), true);
eq('slash bass is lowest key', CH.chordNotes('1/3', 'C').pos, [4, 12, 19]);
eq('midi 1 in C', CH.chordMidi('1', 'C'), [48, 52, 55]);
// Same letters as the helper page (engine.js) for the root of a chord, in both homes
const KH = require('./engine.js');
['1', '4', '5', '6m', 'b7', 'b3', 'b6', '4m', '2', '3', '6', 'b2', '#4dim', '7dim', '1/3', '5/7'].forEach(t => ['C', 'C#'].forEach(h => {
  const root = CH.chordNotes(t, h).names[0], helper = KH.chordToLetters(t, h).replace(/(m|dim)?(\/.*)?$/, '');
  if (!t.includes('/')) eq('root matches helper ' + t + ' in ' + h, root, helper.replace(/dim|m$/, ''));
}));
eq('b7 in C is Bb on both pages', [CH.chordNotes('b7', 'C').names[0], KH.chordToLetters('b7', 'C')], ['Bb', 'Bb']);
// Quiz distractors compare by sounding notes
eq('1add6 sounds like 6m7', CH.pitchSet('1add6', 'C'), CH.pitchSet('6m7', 'C'));
eq('4/1 sounds like 4/6', CH.pitchSet('4/1', 'C'), CH.pitchSet('4/6', 'C'));
eq('1 and 4 differ', CH.pitchSet('1', 'C') === CH.pitchSet('4', 'C'), false);
eq('pitchSet bad', CH.pitchSet('x9', 'C'), null);
// Anchors
eq('slug 1/3', CH.slug('1/3'), '1-3'); eq('slug #4dim', CH.slug('#4dim'), 's4dim');
['1/3', '#4dim', 'b7', '5sus4'].forEach(t => eq('slug same on both pages ' + t, CH.slug(t), KH.chordSlug(t)));
console.log(pass + ' passed' + (fail ? ', ' + fail + ' FAILED' : ''));
process.exit(fail ? 1 : 0);
