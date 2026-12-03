---
name: loveworld-chord-reader
description: Read the key and number chords (1 4 5 6m) of a Loveworld song from a YouTube recording or piano tutorial, using the silent in-browser audio reader in keyboard-helper/tutor, then score it against the tutor's own chords and iterate. Use when asked to measure, re-measure, check or improve chords/keys for the keyboard helper, or to learn from a tutor video.
---

# Loveworld chord reader

Everything lives in `keyboard-helper/tutor/`. Read `tutor/README.md` (how to run, accuracy, known errors), `tutor/learning-log.md` and `tutor/tuning-log.md` (what was tried) before changing anything.

## Measure one song
1. Open the video in the built-in browser tab `seed`; skip any ad; keep audio silent (the analyser is not connected to the speakers).
2. Paste `tutor/reader.js`, run `__khStart(2, 30, 210)`, wait for `status === 'done'`, then `__khAnalyze2({...})`.
3. Write `live/results/<slug>.json` with the same fields as existing files (`key`, `loop`, `seq`, `confidence`). Choir recordings: confidence is `low` (key right about 45% of the time; fifth/fourth and relative-minor are the usual errors).
4. Never overwrite an existing result. Never overrule a key the tutor states.

## Learn from a tutor video
Ground truth = his MIDI chord-name box, spoken numbers in captions, chapters (`tutor/ground-truth/`). He often plays in a different key than the choir, so compare numbers, not letters. Score with `tutor/tools/evaluate.js`; if it misses, change one thing at a time and log it in `tuning-log.md`.

## After measuring
From the repo root: `node keyboard-helper/live/make-charts.js`, `node keyboard-helper/build.js`, `node keyboard-helper/test.js`; commit only `keyboard-helper/` (never `changelog.txt`).

## Rules
No lyrics anywhere. Don't buy or bypass the creator's paid PDFs. Don't touch `scraper.py` or `songs/`. Push only when asked; never merge the PR.
