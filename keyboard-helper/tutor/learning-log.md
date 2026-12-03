# Learning log: teaching the audio chord reader to name chords like the tutor

Goal: make the silent audio reader agree with what the piano tutor (LOVEWORLD MUSIC TUTORIAL CENTER) really plays.
Ground truth = the chord-name box of the MIDI window in each video (read by eye from paused frames), converted to number
chords in the key he plays in. 20 points were read from the first video, 11-16 from the others (blank boxes and
single-note / interval boxes were skipped). Files: `reference/<slug>.json`.

Scoring = exact plain-chord match (1 2m 3m 4 5 6m). add9 / 7ths / slash chords count as their plain chord
("C add9 / E" in C = 1). A "near miss" is a pair that shares two notes (1-6m, 1-3m, 4-2m, 4-6m, 5-3m) or 1-4.

Sets
- TRAIN (tuned on): in-your-image, you-sit-above-the-cherubim, glorious-god, beautiful. 58 reference points.
- HELD-OUT (never tuned on): most-worthy-king-of-kings, the-greatest-lord, holy-god. 34 reference points.
  (holy-god: the tutor never says the key; F was inferred from his chord boxes Dm7 / Gm / C / Bb add9 / F/A and his spoken "1 2 6 5".)

| round | change | TRAIN exact / with near | what happened |
|---|---|---|---|
| 0 | baseline: kh-analyze.js logic, six plain triads, 1 s labels, 3 s majority blocks, key forced to the tutor's key | 55.2% / 81.0% | confusions: 6m->1 (5), 4->1 (5), 5->4 (3), 2m->4 (3). One video (beautiful) only 31%. Held-out measured at the same time: 50.0% / 76.5% |
| 1 | new capture (36-bin chroma, 3 bins per semitone, fftSize 32768); tuning estimate; centred 1-2 s windows; **time offset**: read the audio 0.5 s AFTER the picture's time stamp | about 60-64% | the offset mattered (accuracy peaks at +0.5 to +1 s, falls off fast either side, chords here change every 1-2 s, so 3 s blocks straddle two chords). Tuning correction did nothing: all 7 recordings are exactly on pitch (offset 0). Block lengths 2-3 s similar, 1 s slightly worse, 6 s much worse (40%) |
| 2 | bass-register chroma (50-260 Hz) added to the score (soft weight, hard "root = loudest bass note" gate, with and without harmonic removal) | 45-77% (never better than without) | FAILED. The bass band on these piano videos is full of overtones of the left hand chord, so it points at the 5th as often as the root (e.g. E minor read as B). Dropped. |
| 3 | **harmonic suppression**: subtract 0.4 x each pitch class from the pitch class a fifth above it (3rd overtone) before matching | 77.6% / 91.4% | the big win, +14 points. Fixes E min read as G/B, C add9 read as G. 0.3-0.5 all work (74-77%). Also removing the 5th overtone (major third) or the 7th overtone: no gain, slightly worse |
| 4 | chord vocabulary: (a) all 7 degrees x 8 qualities incl. chromatic roots: 41-48% (many look-alikes, e.g. 4 add9 vs 1) FAILED; (b) six diatonic roots only, each with triad / maj7 / add9 / m7 shapes mapped to the plain number: 77.6%; (c) plus m / m7 on the major degrees so a Cm7 in F (5m7) still counts as "5": 79.3% | **79.3% / 93.1%** | (c) kept. sus4 and dominant-7 shapes added nothing (74-76%) |
| 5 | tried and rejected: novelty (subtract the previous window) 51-79% (best = no subtraction); learned classifiers (centroid / softmax regression on key-relative chroma, leave-one-video-out) 53% / 41% (too little data, much worse than the hand templates) | no gain | the hand-built templates + harmonic suppression stay |

Final reader (tutor/reader.js): tuning, harmonic suppression 0.4, 1.5 s window centred 0.5 s after the time stamp, six diatonic chords with
triad/maj7/add9/m7 shapes, no bass. Config frozen before looking at the held-out set.

## Honest scores (exact plain-chord agreement with the tutor's chord box)

| set | baseline (old reader) | final reader | near-miss allowed |
|---|---|---|---|
| TRAIN (4 videos, 58 pts) | 55.2% | 79.3% (46/58): in-your-image 85, cherubim 73, glorious-god 100, beautiful 63 | 93.1% |
| HELD-OUT (3 videos, 34 pts) | 50.0% (17/34) | 73.5% (25/34): most-worthy 91, greatest-lord 70, holy-god 62 | 94.1% |
| all 7 videos (92 pts) | 53.3% | 77.2% (71/92) | |

Held-out target (>= 75%) was missed by 1.5 points and the train target (>= 80%) by 0.7; the near-miss targets (>= 90%) were met on both.
With 34 held-out points one point is about 3 percentage points, so 73.5% means "somewhere between about 60 and 85".

## What still goes wrong (confusions, final reader)
- TRAIN: 6m read as 4 (2) or 1 (2); 5 read as 4 (2); others single. HELD-OUT: 4 read as 2m (2), 6m read as 1 (2).
- Root cause: the tutor plays 7th / add9 / slash voicings. Dm7 (D F A C) holds the same four notes as F6, C add9 / E looks like Em, Bb add9 holds Gm's notes. From the pitch classes alone a 6m7 and a 1 add6 (or 4 add9 and 2m7) are the same chord, and the bass register could not break the tie (round 2).
- Timing: a label is only meaningful to about +/- 1 s (chords change every 1-2 s), so about 5-10 of the "errors" sit on a chord change.

## Key estimation
The plain Krumhansl profile picked the key a fifth too high in 3 of 7 videos (C read as G, F read as C). Choosing the key whose six chords fit the audio best
(mean best-template correlation) found the tutor's key 7 of 7 (margins small, 0.01-0.05, so still worth an ear check). That is what reader.js does when no key is given.

## Round 2 (coordinator's follow-up) - what was and was not done

Done:
- ground-truth/amazing-god.json tutorKey fixed C -> Db (chord box showed Db and Gb maj7).
- The cherubim point at t=34 (Eb min 11: Eb Gb Ab Bb Db) stays flagged "ambiguous" in reference/you-sit-above-the-cherubim.json; it can be read as 5m or as a 2m/4 voicing in Ab. Treat it as unscored (it is 1 of 58 train points, so dropping it moves train by about 0.5 points).
- reader.js: END parameter added to __khStart (`__khStart(2, 0, 210)`), and the key-estimate path (no `key` given) is the same code that produced the 7/7 key result.
- Trusted Types: on youtube.com `eval` is blocked. Documented workaround: `const p=trustedTypes.createPolicy('x',{createScript:s=>s}); (0,eval)(p.createScript(SRC))`. The choir runs below were run this way from a stored copy of reader.js (same code, comments trimmed).
- Choir recordings tested (5 songs, see below).

NOT done (honest): the enlarged TRAIN set and the fresh 3-video HELD-OUT. Captured resounding-praise (UH1JR1Wvhzs) and read its chord box, but the box is blank for most of the video and the song leaves C: readings F, Fadd9, G (5th), Dm7, C, Cadd9, then Bb, G7sus2sus4 and Gm7. That is a key change or borrowed chords, so it is a poor reference and was not used. No re-tune was done and no new held-out score exists. The round-1 numbers (train 79.3/93.1, held-out 73.5/94.1) are still the only scored numbers.
Also not reproduced: the round-1 scores were not re-run from the pasted file in this round; only the choir analysis was.

## Choir live recordings (5 songs, 2x, silent capture)

| song | old key | new key | tutor key | keys agree |
|---|---|---|---|---|
| in-your-image | D | G | G | yes |
| most-worthy-king-of-kings | (old) | C | C | yes |
| you-sit-above-the-cherubim | D | G | Ab | no (a semitone off; tutor may transpose) |
| glorious-god | A | A | F | no (tutor may transpose) |
| beautiful | (old) | F# (low confidence) | C | no |

Keys were stable across 45 s windows but margins are often under 0.05.
Loops: most-worthy-king-of-kings agrees well with the tutor numbers; in-your-image, beautiful and cherubim agree poorly. Bigram precision against the tutor sat at about 35-46%, close to chance.
Fixes tried (4, no gain): stronger/weaker harmonic suppression, longer windows, drum/low-peakiness frame rejection, median smoothing of the label sequence.
Why: a choir with band and drums blurs the chroma; tutor numbers are for a piano arrangement that may be in another key and voicing.

Verdict: keys - yes, usable, flag any song whose margin is under 0.05 for an ear check. Loops - no/partly: treat as a rough draft (about 1 song in 5 matches the tutor).
