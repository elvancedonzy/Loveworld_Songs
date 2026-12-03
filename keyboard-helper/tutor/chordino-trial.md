# Chordino / open-source key estimator trial (9 songs)

## What was and was not tested
- Chordino (vamp): NOT tested. `pip install vamp` failed to build on Windows (no wheel); the Chordino plugin binary is also not available via pip. No workaround attempted.
- Fallback actually run: librosa 1.0.1 (venv in a scratch dir outside the repo). Harmonic part, chroma_cqt mean over 30-210 s, key by profile correlation: Krumhansl-Schmuckler (KS) and Temperley (TM). Not madmom/essentia, and no chord decoding.
- Audio: yt-dlp, live-recording video IDs from live/live-videos.json, sections 30-210 s only. 9 of 10 attempted downloaded (god-of-love failed: ffmpeg error; not retried). Nothing played aloud.
- Songs were chosen for having a stated tutor key plus a results-choir file, in list order, not hand-picked by outcome.

## Per song (keys as major-equivalent tonic; "m" = tool said minor)
| song | tutor key | oracle (strength) | our reader | librosa KS | librosa TM |
|---|---|---|---|---|---|
| bountiful-tree-of-righteousness | A | C# (strong) | A | E | A |
| dateless-love | A | D (strong) | A | A | A |
| eternity-is-set-in-my-heart | G | G (weak) | G | G | G |
| holy-is-the-lamb | E | E (weak) | E | E | E |
| how-excellent-is-your-name | C | G# (strong) | G# | A#m | C# |
| lord-over-all | G | G (strong) | G | G | G |
| most-worthy-king-of-kings | C | C (strong) | C | C | C |
| no-god-greater-than-you | G | C (strong) | G | G | G |
| you-are-the-christ | B | D (strong) | B | G#m | B |

## Accuracy (exact tonic, n = 9)
| estimator | vs tutor key | vs oracle key |
|---|---|---|
| our reader | 8/9 (miss: how-excellent, G# vs C, a major sixth off) | 5/9 (+2 fifth up, 1 relative minor, 1 other) |
| librosa TM | 8/9 (miss: how-excellent, C# vs C, a semitone off) | 4/9 (+2 fifth up, 1 fourth up, 1 relative minor, 1 other) |
| librosa KS | 7/9 (bountiful E vs A = fifth error; how-excellent A#m = other) | not scored |

Relative-minor errors vs tutor: KS you-are-the-christ G#m is the relative minor of B, so it counts as a relative-minor slip if minor-equivalent is credited (B). Counting by major-equivalent it matched; the exact-minor label did not. TM had none.

## Verdict
No evidence that the open-source estimator beats the in-browser choir reader on key: they tie vs the tutor key (8/9 each) and the reader is equal or slightly ahead vs the oracle. Caveats: 9 songs, the oracle is noisy and these songs were partly used in tuning the reader (so the reader is flattered), and real Chordino was not run. Not worth adopting on this evidence.
