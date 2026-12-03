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

## Choir reader (version 3) - offline tuning on the 33 choir recordings

`reader.js` is now the choir reader (the piano reader is kept as `reader.v2.js`; `tools/verify-reader.js` shows `tools/analyze.js` reproduces it exactly).
`tools/analyze.js` is the same analysis code that is embedded in `reader.js` (`node tools/build-reader.js` rebuilds it). Method, rounds, failures: `tuning-log.md`.
Per-song outputs: `results-choir-<slug>.json` (33 files: reader key, candidates, oracle key if known, collapsed chord numbers at the reader key and at the oracle key, loops, confidence).

### Accuracy you may claim (vs the tutor-number oracle key; the oracle itself is noisy, see tuning-log.md)
| | key == oracle | top-2 contains oracle | chord vocabulary Jaccard | tutor 3-grams recalled | tutor loop recovered (3-gram frac, at oracle key) | same, at the reader's own key |
|---|---|---|---|---|---|---|
| chance | 8% | 17% | 46% | 12% | 15% | |
| old live method | 17% (tune), 0/4 test | | 66% | 27% | 39% | |
| piano reader v2 | 39% tune / 50% test (4/8) | | 71 / 79% | 50 / 58% | 67 / 74% | 45 / 42% |
| choir reader v3 (final) | 44% tune / 39% nested CV / 50% test (4/8); 45% on all 31 | 58% | 70 / 72% | 43 / 52% | 60 / 67% | 46 / 37% |
Claim: **keys: about 45% exact, 58% within the top two; a wrong key is almost always a fifth or fourth away. The margin does not predict which. Chord loops: about 60% of the tutor's loop is
found when the key is right, about 40% end to end. v3 is NOT clearly better than the piano reader on the choir (one song on key, slightly lower raw chord agreement); it is
better than the old live method (key 17%, loop 39%).**

### Procedure for the measuring agent (about 96 unmeasured songs, and re-measuring the 372 measured ones)
1. Own Chrome tab (not the user's), YouTube watch page, no ads. Paste `reader.js` through a Trusted Types policy:
   `const p=trustedTypes.createPolicy('x',{createScript:s=>s}); (0,eval)(p.createScript(SRC));`
2. `__khStart(2, 30, 210)` (30-210 s at 2x, silent). Poll `__kh2.status` until `'done'`; each call must stay under about 40 s. Fresh page load per song.
3. `const r = __khAnalyze3({})` (no key). Record: `r.key`, `r.keyCandidates` (top 3), `r.collapsedSequence`, `r.loops`, `r.chordShare`, `r.meanConf`, `r.period`, `r.segmentKeys`, `r.confidence`.
   Optionally `JSON.stringify(__khFrames())` to save frames (same format as `frames/<slug>.json`) so the song can be re-analysed offline without re-listening.
4. Labels to write on the web page:
   - key: always "estimate, low confidence" (`very-low` if `confidence.key` says so: thin or silent audio, meanConf < 0.5). Show the top-2 candidates; never present it as measured.
   - loops: "draft" (`draft+` when a repeat period was found and the top loop repeats >= 3 times). Numbers are relative to the reader key; if the key is wrong the numbers are shifted
     (a fifth-off key turns 1 4 5 into 4 b7 1-like patterns).
   - Do not overwrite an existing measured loop or key from an earlier measurement with this output, and do not use it to overrule a tutor video's stated key.
5. If `segmentKeys` show two or more consecutive 45 s blocks on another key, flag "possible key change" (informational only, blocks are noisy).
6. Skip recordings with long silence in the 30-210 s window (count seconds with energy < 25% of the median: `silentSeconds` in the results files).
7. Re-measuring the 372 measured songs: only add the reader output as a second opinion (`readerKey`, `readerCandidates`, `readerLoop`), and mark a song "keys agree" when the stored key equals reader key or a candidate.

### Limits (be explicit with the user)
- Flat choir chroma + no bass information: a window is a coin weighted by a few percent; the key cannot be confirmed by the audio alone.
- Fifth/fourth confusion (12 of 31) and relative-minor confusion are not solved by anything tried (11 methods, see log).
- Tutor and choir are often in different keys; numbers, not letters, are what carry over. The tutor often plays 3 and 6 as major; the reader reports them as 3m / 6m.
- Modulating songs (resounding-praise, i-love-you-lord-3, the-father-in-me, my-precious-lord) are read as one key; the blocks hint at a change only weakly.
- No hand-labelled choir seconds exist, so every accuracy above is against a derived oracle. Hand-labelling 10-15 choir songs second by second would be the best next step.
