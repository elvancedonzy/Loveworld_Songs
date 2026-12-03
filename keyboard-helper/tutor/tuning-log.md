# Tuning log: making the audio reader read the CHOIR (offline, saved frames)

Data: `frames/<slug>.json` (33 choir recordings, 180 one-second chroma frames each, 30-209 s). Everything here is node, no browser.
Code: `tools/analyze.js` (the reader), `tools/lib-eval.js` + `tools/evaluate.js` (metrics), `tools/tune.js` (grid + nested CV),
`tools/verify-reader.js`, `tools/oracle*.js`, `tools/make-oracle-c.js`, `tools/train-key.js`, `tools/lm-key.js`, `tools/build-reader.js`, `tools/make-results.js`.

## Data quality (before anything else)
No NaN / negative values; all 33 files have 180 frames. Low-energy seconds (< 25% of the song's median energy): mostly the intro
(glorious-god 30-69, the-father-in-me 31-63, glorious-icon 30-55, no-god-greater 30-48, worthy-is-the-lamb-3 30-54),
a stretch at 182-187 in resounding-praise (the task said ~166-171; in these frames 166-171 are normal), single dropouts elsewhere
(`tools/quality.js`). No broadband (drum) spikes: no second is above 3x the median except one in the-father-in-me.
The main problem is not dropouts but the chroma itself: it is almost flat (normalised entropy 0.92-0.97 of the maximum), so a few
percent of contrast decide every label.

## Verification
`tools/analyze.js` with `{preset:'baseline'}` reproduces the piano reader (`reader.v2.js` = the old reader.js): key identical on 33/33
songs and 3960/3960 window labels identical (`node tools/verify-reader.js`).

## Protocol
- TEST (8, fixed before tuning, not looked at until the end): beautiful, holy-is-the-lamb, mighty-is-our-king, god-of-love,
  the-father-in-me (modulating), you-are-the-christ, lord-eternal, no-god-greater-than-you.
- TUNE: the other 25. amazing-god (no chord numbers at all) and glorious-god (the tutor gives only "6 7 1 / 1 4 / ..." with no loop) have no usable
  tutor numbers, so 23 songs are scored. Selection = grid search on the 23; the reported "CV" is a NESTED 6-fold CV (the config is chosen on 5 folds
  and scored on the 6th); learned models are leave-one-song-out.
- Objective J = (key accuracy + MRR of the oracle tonic)/2 + 2 x chord lift, where chord lift = mean of (Jaccard, 3-gram recall, bigram precision,
  loop 3-gram fraction) at the oracle key minus the same measure at the 11 wrong tonics (controls for sequences that are just long and flickery).

## The oracle key is itself the weakest part (important)
Oracle = the tonic whose reader-labelled chord numbers best match the tutor's numbers. With the baseline labels alone it was very unstable:
three different labellers (baseline, whitened/3 s, 2.5 s/h 0.3) agreed with each other on only 5-8 of 23 songs. I therefore used a combined oracle
`tools/oracle-c.json` = z(number match over a panel of 3 labellers) + z(matched filter: how well the tutor's loop, at any chord length 2-8 s, phase and
rotation, explains the soft chord-score time series per 36 s). The two members agree on only 6/23 tune songs; 17 of 31 songs have a "strong" oracle
(z margin >= 1). Cross-check against an independent letter: the oracle equals the tutor's stated key on only 5/21 songs (choir and tutor often sit in
different keys). So key accuracy below is accuracy against a noisy target; the true figure could be higher or lower. A second oracle,
`oracle-f.json`, adds the final reader to the panel (circular, flatters this reader family: baseline key accuracy on tune goes 39 -> 43.5% just from that change).

## Rounds (TUNE set, 23 songs, oracle-c; key = exact tonic match; chord numbers at the oracle key)
| round | change | key acc (MRR) | chord (jac / 3-gram recall / loop frac / lift) | verdict |
|---|---|---|---|---|
| 0 | baseline = piano reader v2 (h 0.4, win 1.5, shift 0.5, six chords, key by chord fit) | 39.1% (0.60) | 70.9 / 49.7 / 66.7 / 24.1 (chance 53.6 / 19.4 / 23.9) | start. Old live method: key == oracle on 17.4% (4/23); its own numbers jac 65.6, recall 26.9 |
| 1 | preprocessing: harmonic suppression 0/0.2/0.4/0.6, sqrt/log compression, subtract song-mean chroma (0.5, 1), drop energy spikes | 34.8-39.1% | no config beats baseline robustly; h=0 gives 43.5% key on oracle-c but lower chord lift | FAILED. Chroma is flat; any extra transformation removes contrast. h stays 0.4 (piano finding, chords not worse) |
| 2 | key statistic: mean best corr (baseline) vs top-50%, median, best-minus-others gap, chord-coverage percentile, path mean, "1 4 5 prior", Krumhansl profile, profile+fit combos | 30-43.5% | n/a | FAILED / noise. Profile alone 30% (a fifth off, like the old method); all fit variants within one song of each other |
| 3 | window 1.5-4 s, hop 1-3 s, read shift 0/0.5/1 s, Viterbi change penalty 0-0.3, minimum run 1-2 | key unchanged | recall falls as the sequence is smoothed (38 -> 17-27 distinct 3-grams); lift best at the baseline 1.5/1.5/0.5 | FAILED. Smoothing makes sequences cleaner but loses true 3-grams; shift 0.5 confirmed |
| 4 | LEARNED key: softmax regression over the 12 tonics on [fit, share of 1 2m 3m 4 5 6m, profile corr] (z-scored per song), leave-one-song-out | LOSO 17-39% (fit alone 39%) | n/a | FAILED. More features = worse; 23 songs cannot learn it |
| 5 | chord-number bigram language model learned from the tutor's loops of the OTHER songs, added to the fit (LOSO) | 4-43% (weight 0.5: 43.5%, 1: 30%, 2: 9%) | n/a | FAILED (hurts as the weight grows) |
| 6 | loop comb: detect the repeat period (6-36 s) from self-similarity, blend each second 50% with the same phase of the neighbouring repeat | 43.5% (0.62) | 70.9 / 45.9 / 61.2 / 24.1 | tiny gain (one song on key). Kept (few parameters) but not demonstrably better |
| 7 | vocabulary: add b7; add major 2, 3, 6; add dominant-7 shapes | 39-43.5% | b7 only: lift 26.9 (the tutor uses b7 in 5 songs); adding major 2/3/6 does not help (lift 25.7-27) | b7 kept. Raw recall is slightly lower because of one more label |
| 8 | key ensembles (several window/suppression settings, 3 segments, + profile) | 35-39% | n/a | FAILED, same as the single fit |
| 9 | calibration: is the key margin predictive? (31 songs) | margin >= 0.01: 38% correct; < 0.005: 56% | n/a | NO. The margin carries no information on correctness, so no key confidence above "low" is honest |
| 10 | loop recovery by folding the chord labels at the detected period | n/a | tutor-loop 3-gram recovery 3.4% (period found for 9/23 songs) | FAILED, removed |

Final = rounds 6 + 7: h 0.4, window 1.5 s, hop 1.5 s, read 0.5 s late, vocabulary 1 2m 3m 4 5 6m b7, loop comb (K=1, weight 0.5, period threshold 0.15), key by mean best-template fit.
The nested CV picked this config most often among 64 candidates (h, comb, vocab, key statistic, window, hop).
Per-30-45 s key blocks (`segmentKeys`) were added as information only; blocks are too noisy to call a modulation (margins 0.001-0.04), though resounding-praise
reads G, G#, A in consecutive blocks, which is the tutor's F, F#, G pattern a tone up.

## Numbers (key accuracy = reader's own key == oracle tonic; chord metrics at the oracle key)
| set | method | key acc | MRR | jaccard | 3-gram recall | loop 3-gram frac | loop recovered whole | end-to-end loop frac (own key) |
|---|---|---|---|---|---|---|---|---|
| TUNE n=23, in-sample | baseline (piano reader) | 39.1% | 0.60 | 70.9 | 49.7 | 66.7 | 60.9 | 44.9 |
| TUNE n=23, in-sample | final | 43.5% | 0.60 | 70.1 | 43.0 | 60.4 | 60.9 | 45.6 |
| TUNE nested 6-fold CV | final family | 39.1% | 0.58 | 70.8 | 42.3 | 60.7 | 60.9 | - |
| TEST n=8, run once | baseline | 50.0% (4/8) | 0.66 | 79.2 | 58.2 | 74.1 | 50.0 | 42.3 |
| TEST n=8, run once | final | 50.0% (4/8) | 0.66 | 71.5 | 51.6 | 67.0 | 50.0 | 36.5 |
| ALL 31 (post hoc) | baseline | 41.9% | 0.62 | 73.1 | 51.9 | 68.7 | 58.1 | 44.2 |
| ALL 31 (post hoc) | final | 45.2% (14/31) | 0.62 | 70.5 | 45.2 | 62.1 | 58.1 | 43.2 |
| chance (11 wrong tonics, ALL 31) | final vocabulary | 1/12 = 8% | | 46.3 | 12.5 | 15.4 | 10.0 | |
| OLD live method (key by Krumhansl) | | 17.4% tune; 0/4 on test (key present for 4 of 8) | | 65.6 (tune) | 26.9 | 38.6 | | |

With oracle-f (the final reader inside the oracle panel; circular) the final key accuracy is 47.8% on tune and 50% on test; baseline 43.5% / 50%.
Key relations on ALL 31 (final): exact 14, a fifth up 6, a fourth up 6, relative minor 2, other 3. The top-2 candidates contain the oracle on 58%.

Honest reading: the final reader is NOT demonstrably better than the piano reader on the choir. The differences are one song on key (tune 39 -> 43.5, test 50 -> 50)
and the raw chord agreement is slightly LOWER for the final (extra b7 label, comb). Both are far above chance on chord agreement (recall 45-50% vs 12-20%, loop 62-69% vs 15-24%)
and far above the old live method on key (42-45% vs 17%) and on its own numbers, but neither is good enough to treat as a measurement.

## What is limiting it
1. The chroma is almost flat (choir + reverb, 3 bins/semitone sums, 1 s frames, no bass separation); a window is decided by a few percent of contrast. Whitening, log/sqrt, spike dropping and ensembles added no information.
2. The key is only defined by the tonic of the chord numbers. Songs with 1 4 5 / 6m 4 1 loops give two near-equal chord sets (the key and the key a fifth/fourth away), and nothing in the pitch-class content separates them (learned weights, language-model prior and the margin all failed). 12 of 31 estimates are a fifth or fourth off.
3. The target is noisy: the tutor and the choir are often in different keys and the tutor's numbers are partial (loops named once, 3 and 6 played major, slash chords). The oracle labellers agree with each other on about 25-35% of songs, so the measured key accuracy has a low ceiling.
4. Flicker: the reader hears every repeat; sequences are 60-80 chords per song for a 4-8 chord loop, and smoothing removes real chords as fast as noise.
5. What would probably help and cannot be done on these frames: bass-band chroma (separate low register) and finer pitch resolution (tuning), or hand-labelled choir seconds to train/validate on.
