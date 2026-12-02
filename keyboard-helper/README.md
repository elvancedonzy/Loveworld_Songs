# Keyboard Helper

A page for a keyboardist who plays in **C** and **C#** and uses the keyboard's **transpose** button for every other key.

Pick a song, pick the key the singer is singing in, and it tells you:

- which of your two keys to finger in (C or C#), whichever needs the smaller transpose
- what to dial on the transpose button (never more than 5 semitones)
- the song's chords in that key, above the lyrics

## Which key do we play in?

The key **the singer sings in on the day**. The key on the recording is only a starting point (the dot on the key buttons). Play in the singer's key, and tell the band the real key, not the one you finger in.

## Use it

Also open `chords.html` (a teaching page for the extra chords; uses `chords-engine.js`, tested by `node keyboard-helper/chords-test.js`).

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
- `confidence` is `high` only when someone has checked the chords by ear.

Then rebuild the page data and run the tests:

```bash
node keyboard-helper/build.js
node keyboard-helper/test.js
```

`songs-data.js` is generated. Don't edit it by hand.

## How the first charts were made

No one publishes chords for these songs, so the key and a draft chord loop were measured from the Loveworld Singers' own recordings: a silent analyser listened to about 3 minutes of the playing video, nothing was downloaded. The **key** readings agree across the whole clip. The **chords** are rougher (a choir over drums is hard to read), so they're marked `low` and need checking by ear.
