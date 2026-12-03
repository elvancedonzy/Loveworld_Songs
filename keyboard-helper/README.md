# Keyboard Helper

A page for a keyboardist who plays in **C** and **C#** and uses the keyboard's **transpose** button for every other key.

Pick a song, pick the key the singer is singing in, and it tells you:

- which of your two keys to finger in (C or C#), whichever needs the smaller transpose
- what to dial on the transpose button (at most 5 semitones either way; only the "Only use C" setting can go to -6 for F#)
- the song's chords in that key, above the lyrics

## Which key do we play in?

The key **the singer sings in on the day**. The key on the recording is only a starting point (the dot on the key buttons). Play in the singer's key, and tell the band the real key, not the one you finger in.

## Use it

There are three pages, linked by the row of buttons at the top:

- `index.html` (Helper): the song, the singer's key, the answer and the chords. The address holds the song (`index.html#song=<title>`), so a song can be linked and the phone Back button returns from the song list. Orange chords are "mixed in"; tap the name under the chord to see it on `chords.html`.
- `learn.html` (Learn the chords): how to read the numbers, plus the piano tutorial videos.
- `chords.html` (Chord cheat sheet): notes, keyboard pictures, sound and a quiz for the extra chords (uses `chords-engine.js`, tested by `node keyboard-helper/chords-test.js`). A chord can be linked, for example `chords.html#b7` (`1/3` is `#1-3`, `#4dim` is `#s4dim`). In C, flat chords are spelled the same on both pages (b7 is Bb).

It also works offline once opened over https or localhost: `sw.js` caches the pages, and `manifest.json` lets a phone add it to the home screen. Bump `VERSION` in `sw.js` when you change the page files.

Open `index.html` from a web server, for example `python -m http.server --directory keyboard-helper`, then visit `http://localhost:8000`. The page needs `engine.js` and `songs-data.js` beside it, so it won't work if you only copy `index.html`.

## Add or change songs

Each song is one file in `charts/`:

```json
{
  "title": "Faithful And Just",
  "file": "songs/F/Faithful And Just.txt",
  "key": "A#",
  "keyNote": "Shown above the lyrics.",
  "confidence": "low",
  "source": "Where the key and chords came from",
  "progressions": { "*": "1 4 6m 5", "CHORUS": "4 1 5 6m" }
}
```

- `key` is the key on the recording, written with sharps (`A#`, not `Bb`). For a song that sounds minor, give its relative major (Am sounds like C).
- Chords are **numbers**, so one chart works in every key: `1 4 6m 5`, `b7`, `1/3`, `5sus4`. `*` is the default for any section without its own entry. Sections match the labels in the song file (`VERSE 1` falls back to `VERSE`).
- `confidence`: `high` shows the **Estimated** badge (the key was estimated from the live recording; the chords are not checked by ear), `medium` and `low` show **Draft**. The **Checked** badge is only for a chart with `"earChecked": true`, which someone sets after checking the chords by ear.
- Repeat marks like `(x4)` can go in a progression; they show as a small "repeat x4" label, not a chord. `|` is a bar line.

Then rebuild the page data and run the tests:

```bash
node keyboard-helper/build.js
node keyboard-helper/test.js
node keyboard-helper/chords-test.js
```

`songs-data.js` is generated. Don't edit it by hand. `build.js` stops with a problem list if a key is not one of the sharp names, a chord is not valid, a title is repeated or the confidence is not high/medium/low.

## How the first charts were made

No one publishes chords for these songs, so the key and a draft chord loop were measured from the Loveworld Singers' own recordings: a silent analyser listened to about 3 minutes of the playing video, nothing was downloaded. The **key** readings agree across the whole clip. The **chords** are rougher (a choir over drums is hard to read), so they're marked `low` and need checking by ear.
