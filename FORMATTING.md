# Song file formatting guide

This is the house style for every song file in `songs/`. The scraper, the extension, and anyone editing files by hand all follow it.

## File shape

```
TITLE: <Song name exactly as the site shows it>
URL: <The loveworldlyrics.com or loveworldmusic.org URL>

SECTION LABEL

Line one of the stanza
Line two of the stanza

NEXT SECTION LABEL

Line one of the next stanza
```

- The `TITLE:` and `URL:` lines come first, then a blank line, then the body.
- Every section starts with a label in **UPPERCASE** on its own line.
- A blank line separates the label from the stanza, and a blank line separates stanzas.
- Never use trailing colons on labels (write `VERSE 1`, not `Verse 1:`).

## Section labels

Use these labels, in capitals:

- `INTRO`
- `VERSE 1`, `VERSE 2`, ... (numbered)
- `PRE-CHORUS` (or `PRE-CHORUS 2` for a second one)
- `CHORUS` (or `CHORUS 2`)
- `BRIDGE`
- `REFRAIN` — use when the song's live arrangement calls one, distinct from the chorus
- `VAMP` — short repeated hook
- `TAG` — short tail added after the chorus
- `MODULATION` — key-change cue on its own line
- `OUTRO`
- `ENDING`
- `MEDLEY` — for tracklists only (song-of-songs files with timestamps)

The extension's auto-classifier handles refrains and vamps when those labels aren't present, but it does the right thing more often when they are.

## Line breaks

**One line in the file = one phrase the song-leader sings as a unit.** The YouTube lyric videos are the reference — they are the way the song is sung in services.

Match the overlay's line breaks for most lines. When a short tail phrase follows a main phrase and the two together finish one thought, combine them onto one line with a SPACE between them (no period, no comma). That keeps the ProPresenter slide readable as whole thoughts instead of hanging fragments.

Example from Freely:

```
If I could afford to pay for everything
You gave to me
It'd still be with all the wealth You gave me freely
If I were to estimate or quantify
The value of Your love
It'd still be with all the wisdom You gave me
```

- "If I could afford to pay for everything" and "You gave to me" stay as two lines — each is a full clause of the hypothetical.
- "It'd still be with all the wealth" and "You gave me freely" are joined with just a space — the second half completes the first.
- Same pattern on the next thought: "It'd still be with all the wisdom You gave me".

When in doubt, keep the separate lines — the combining is optional and only earns its keep when the tail is short (2–4 words) and the sentence feels incomplete without it.

Use commas only where the sung sentence has an in-breath pause (for vocatives like "Father of love, You truly are"), not for the tail-join above.

## Capitalisation

- Section labels are UPPERCASE.
- Lyric lines use sentence case: first letter of the line capitalised, lowercase inside, UNLESS a word is:
  - a name of God or a divine title (Lord, Jesus, Father, Son, Spirit, Holy, King, God, Almighty)
  - an attribute capitalised as a divine title in use (Ancient of Days, Alpha and Omega, Rock of Ages, Most High, Everlasting King, Prince of Peace, Mighty God, Lamb of God)
  - the pronoun You/Your/Yours/Yourself when it refers to God
- Keep the lyrics-site spelling when the site is the authority (watch for scrape artefacts like `You 're` with a leading space — fix those to `You're`).

## Repeats

The extension handles repeated choruses — a chorus that is sung three times is written once in the file and the extension slide-duplicates it. Only write a repeat into the file when the lyric genuinely differs between passes (a chorus with a new tag added at the end, for example).

Dedup when the scrape captured the whole song twice (common with the old `.lyrics-scroll` layout — once per-line, once joined). When the file's non-blank lines contain each lyric line two or more times with no real reason, collapse to one copy.

**As of v1.4.0, the extension does this for you when it reads a saved file.** If a file has the same multi-line stanza written down two or more times in a row with no new label between (the mistake a hand or agent rewrite can make when a video sings a section several times), the extension keeps just the first copy automatically — you don't have to catch it yourself before committing. It only collapses stanzas of 2+ lines (a short one-line ad-lib like "Hallelujah" is never merged), and only when there's no label between the copies, so a genuine second verse that happens to share wording with an earlier one is never touched. This is file-reading behaviour only — a live loveworldlyrics.com page that actually shows a stanza repeated is left exactly as the site has it, since that's the real page content, not an authoring mistake.

## Cue markers to drop

Remove lines that are performance cues, not lyrics:

- `Talking:` / `Spoken:`
- `Solo:`, `All:`, `Men:`, `Women:`, `Alto:`, `Soprano:` as standalone lines or line prefixes (keep them only when a SOLO vs ALL split is the only way to show call-and-response, and then use SOLO / ALL as section labels in capitals on their own line)
- `(Call)` / `(Response)` / `Call:` / `Resp:` / `RESP.` in parentheses or as prefixes
- `(x2)` / `(Repeat)` / `twice` / `(2x)` / `Repeat 3x` — the slide duplicator handles repetition
- `(Instrumental)` / `(Interlude)` mid-stanza
- `MORE CHRISTMAS SONGS/CAROLS`, `Download`, `Play this song`, `LYRICS`, `Copy`, `Notice a mistake...`, `Report an issue`, `Loveworld Songs 2024 Renditions` — site chrome that slipped through

## Bad SPA saves

When the scraper picks up the loveworldlyrics.com SPA before the lyrics mount, the body is the shell ("Loveworld Lyrics Plus App is here...", "Lyrics being written out. Our catalogue updates in the background...", "All 1501 songs", "DAY 1 DAY 2 DAY 3"). Those files are deleted. See `docs/deleted-bad-saves.md` for the list of ones removed so far. The scraper will re-fetch them next time the site serves real lyrics.

## Extension behaviour (as of v1.2.0)

- Reads `TITLE:` / `URL:` header lines.
- Splits body on blank lines into stanzas; a stanza that opens with a section label on its own line is split so the label becomes its own node.
- Section labels are recognised with or without trailing colons, in any case.
- `SOLO`, `ALL`, `MEN`, `WOMEN`, and other one-line capitals-only cues inside a song are kept as labels in the panel but don't end up on slides.
- Chorus repetition is handled by the extension — don't write a chorus more than once unless the lyrics differ.
- Section groups mapped to ProPresenter: Verse 1-8, Chorus, Pre-Chorus, Bridge, Tag, Ending, Intro, Outro, Vamp, Instrumental, Misc.

## catalogue.csv

Every song has a row in `catalogue.csv` (and a copy in `loveworld-songs-skill/data/catalogue.csv`). Columns:

```
#,slug,url,status,section labels,slides,one-line slides,groups,note
```

- `status`: `OK`, `No lyrics on the site yet`, or an error description.
- `section labels`: `from site` if the song file has section labels, `auto-detected` if the extension classified without labels.
- `slides`: the number of slides the extension emits at 4 lines per slide.
- `one-line slides`: how many of those slides are a single lyric line (want this low).
- `groups`: the distinct section-group names, slash-separated, e.g. `Verse / Chorus / Bridge`.
- `note`: free text.

When a song file is edited, the derived columns (section labels / slides / one-line slides / groups) are rebuilt by passing the file through `parseSongFile` → `parseLoveworldMusicLyrics` → `formatForProPresenter` in `loveworld-lyrics-extension/extension/content.js`. There's a helper script at `scripts/update-catalogue.js` (TODO: move from the scratchpad when ready).

## Workflow when editing a song

1. Find the YouTube lyric video.
2. Step through it and read the overlay at each line change.
3. Rewrite the file using the rules above — complete phrases per line, labels, dedup.
4. Re-parse through the extension to confirm the groups and slide count look right.
5. Refresh the catalogue row with the new slides/groups/labels.
6. Commit with a message naming the song.
