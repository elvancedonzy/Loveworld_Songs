# tutor/: teaching the audio chord reader from the piano tutor videos

The tutor (LOVEWORLD MUSIC TUTORIAL CENTER) shows a MIDI window with a chord-name box. That box was read by eye on
paused frames (11-20 points per video, key-relative) and used as the answer key. The reader was tuned on 4 videos and
tested on 3 it had never seen. Method and every round: `learning-log.md`.

## Accuracy (exact plain-chord match to the tutor's chord box; 1 2m 3m 4 5 6m, add9/7th/slash = their plain chord)

| set | old reader (tools/kh-analyze.js) | reader.js | near-miss allowed |
|---|---|---|---|
| TRAIN: in-your-image, you-sit-above-the-cherubim, glorious-god, beautiful (58 pts) | 55.2% | **79.3%** | 93.1% |
| HELD-OUT: most-worthy-king-of-kings, the-greatest-lord, holy-god (34 pts) | 50.0% | **73.5%** (91 / 70 / 62 per video) | 94.1% |

Near miss = 1<->4 or two chords that share two notes (1-6m, 1-3m, 4-2m, 4-6m, 5-3m).
With 34 held-out points the real figure is roughly 60-85%. The 75% held-out target was missed by 1.5 points.
Key found from the audio: 7 of 7 tutor keys correct (small margins), vs 4 of 7 for the old profile-only method (it picked the key a fifth too high).

## How to run it

1. Open the YouTube watch page in Chrome (Premium, no ads), open the console tool, paste `reader.js`.
2. `__khStart(2, 0)` listens silently at 2x (analyser only; nothing reaches the speakers; nothing is downloaded).
3. When `__kh2.status === 'done'`:
   `__khAnalyze2({ key: 'G', sections: [['Verse', 60], ['Chorus', 120]] })`
   - `key` optional (tonic of the major key, flats or sharps). Without it the reader picks the key whose six chords fit best.
   - `sections` optional chapter list; without it the whole song is one section.
   Returns `{ key, keyConfidence, keyNote, sections:[{name,start,end,chords:'1 4 5 ...',loops,meanConf}], chordShare, timeline }`.
   `labelAt(t)` gives the chord for any video time. `meanConf` is the average template correlation (below ~0.5 = talking or
   unclear, treat as unknown; about 0.75-0.8 on clean piano).
4. If a page refuses `eval` (YouTube Trusted Types), create a policy first: `trustedTypes.createPolicy('x',{createScript:s=>s})`.

## What it does (and what helped)

tuning estimate (no effect here, all recordings are on pitch) + **0.5 s forward offset** (the picture leads the sound) +
**harmonic suppression** (take 0.4 x each note away from the note a fifth above; +14 points, the biggest single gain) +
1.5 s windows + only the six diatonic chords of the key, each with triad / maj7 / add9 / m7 shapes folded to the plain chord.
Things that did not help: bass-register chroma (overtones fool it), chromatic roots, novelty subtraction, learned classifiers on 58 points.

## What it still gets wrong

Confusions left: 6m<->1 (Dm7 = F6 notes), 4<->2m (Bb add9 holds Gm's notes), 5<->4, 4/6m, 3m->1. The tutor plays 7th, add9 and slash voicings, which share notes
between chords; pitch classes alone cannot separate them. About one label in four is wrong, usually a near neighbour. Labels are good to about +/- 1 s.

## Files

- `reader.js` the reader (capture + analysis in one paste).
- `reference/<slug>.json` the chord-name-box readings (t, name as shown, number, plain) for the 7 videos with a key.
- `results-<slug>.json` for all 8 tutor videos: reader chords per chapter/section next to what the tutor said, the reference points with agreement, key estimate, caveats.
  (amazing-god has no reference points; two spot checks showed Db and Gb maj7, so its key is Db, not the C in the ground-truth file.)
- `learning-log.md` the rounds with scores. `ground-truth/`, `matches.json`, `tools/` are the earlier files and were not touched.
- Sequences in `results-*.json` are drafts: the reader hears every repeat of a loop and flickers on single chords, the tutor names each loop once.

## Round 2 and choir results

- Tutor keys: 7 of 7 found; amazing-god ground-truth key fixed to Db. Fresh held-out and enlarged train were NOT completed (see learning-log.md); scores above are still round 1.
- Choir (5 live recordings): keys agree with the tutor on 2 of 5 (in-your-image G, most-worthy C); others differ (tutor may transpose, or choir is hard). Loops agree well on 1 of 5.
- Verdict for ~468 choir recordings: keys YES (with ear check when keyNote margin < 0.05), loops PARTLY/NO (draft only).

## Procedure for the measuring agent (per song)

1. Open the watch page in Chrome (own tab, no ads). On youtube.com paste reader.js through a Trusted Types policy:
   `const p=trustedTypes.createPolicy('x',{createScript:s=>s}); (0,eval)(p.createScript(SRC));`
2. `__khStart(2, 30, 210)` (30-210 s at 2x, silent), poll `__kh2.status` until `'done'` (calls must stay under ~40 s). Fresh page load per song.
3. `__khAnalyze2({})` with no key. Record: key, keyConfidence, keyNote (runner-up and margin; margin < 0.05 = needs ear check),
   sections[0].chords, sections[0].loops, meanConf (below ~0.5 = unreliable), chordShare, old key, and whether key == old key.
4. Report loops as "draft"; do not overwrite an existing measured loop unless meanConf >= 0.7 and the loop repeats >= 3 times.
