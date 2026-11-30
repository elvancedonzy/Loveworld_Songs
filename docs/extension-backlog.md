# Extension backlog — ideas from the video-verification work

Issues noticed while rebuilding song files from their YouTube lyric videos (started 2026-11-29). Status says whether each one has been built into `loveworld-lyrics-extension/extension/content.js` yet.

## 1. loveworldlyrics.com SPA site chrome in scrapes — DONE (2026-11-30)

**What we saw:** loveworldlyrics.com was rewritten as a client-side SPA. A page fetched before the lyrics mount gives only the wrapper ("Loveworld Lyrics Plus App is here...", search bar, nav). This produced 208+ bad-save files (see `docs/deleted-bad-saves.md`).

**Fix:** the lyrics-site extractor now bails out when the extracted body matches the SPA shell markers, with a message telling the user to wait and retry instead of dumping the chrome into the panel.

## 2. All-caps lyric bodies — NOT YET BUILT

**What we saw:** when lyrics come in all capitals (overlays, some lyric-video exports, the "Precious Lord" paste), the extension keeps them in caps, which is right for section labels but wrong for lyric lines.

**Idea:** a stanza where most non-label lines are ALL CAPS and longer than a couple of words gets title-cased before output, while a small list of divine names/titles (Lord, Jesus, Holy, God, King, Mighty, Alpha, Omega, Ancient of Days, Rock of Ages, Most High, Everlasting King, Father, Son, Spirit) keeps its capitals. Section labels stay untouched.

**Why it's not built yet:** the risk/benefit didn't clear the bar for an untested change. Only ~2 of the 1,065 song files in the repo actually have shouting-caps lyric bodies (the rest are normal case already, so this would mostly be a no-op for local files); it only matters for reading a live loveworldlyrics.com page whose site styling happens to show lyrics in caps. Shipping it without testing against several real pages risked a regression for no real gain this round.

## 3. Sections arrive as single `<p>` with no line breaks — NOT YET BUILT

**What we saw:** on some loveworldlyrics.com pages, the site's `<p class="whitespace-pre-line">` contains an entire section as one unwrapped string with word-joined lines — no `<br>`, no inner newlines.

**Idea:** when a stanza paragraph is long (>80 chars) and has no newlines, try to re-line it — split before a capital word that follows a lowercase letter and isn't right after a comma, keep multi-word proper names intact (a short gazetteer: "Alpha and Omega", "Rock of Ages", etc.), and fall back to leaving the paragraph alone if the heuristic produces lines shorter than 2 words on average.

**Why it's not built yet:** this is a true heuristic with real false-positive risk (it would need a decent test suite before shipping), and it only matters for the live site extractor — none of the batch song-file work this round needed it, since those files already had real line breaks.

## 4. No stanza separation (one block, has line breaks) — PARTIALLY SOLVED, by hand not by the extension

**What we saw:** a file with line breaks inside a stanza but no blank lines between stanzas reads as one giant stanza, so the extension classifies the whole song as "Verse 1".

**What we did instead:** rather than guessing stanza breaks in the extension, the video-verification passes (see commits from 2026-11-29 and 2026-11-30) rewrote the affected files by hand/agent, adding the real section labels and blank lines from what's actually sung in each song's YouTube video. ~650 song files have been through this by the end of round 3. An extension-side heuristic (insert a break every 4 lines) remains a fallback worth having for whatever hasn't been through a video pass yet, but it's lower priority now that the real fix (reading the actual video) is doing the heavy lifting.

## 5. Live arrangements don't always match the lyrics-site version

**What we saw:** Be Free's official lyrics-site text and its Healing Streams video performance are different arrangements — extra sections, dropped verses. Not an extension bug; a content fact. When this happens, the song file now reflects the video (closer to how the song is actually sung in service), per the user's direction.

**Possible extension idea, not built:** a "Studio / Live" toggle in the copy panel when both versions are known. Not pursued — no clean way to store two arrangements per song file without doubling the repo's song count.

## 6. Section labels on screen vs. in the file

Not an extension issue. When rebuilding files from a video overlay, labels are assigned from the usual song shape: first new material = Verse 1, repeating hook = Chorus, declaration/altar-call block = Bridge, short closing chant = Vamp/Tag. The extension's existing auto-classifier (`classifySections`) already does the equivalent job for files with no labels at all.

## 7. Sections written down more than once (round-3 bug, now avoided by instruction + dedup script)

**What we saw:** in the big batch verification workflow, several agents wrote a repeated section's lyrics into the file as many times as the video sang it (e.g. a 3x-repeated chorus became three copies in the file), instead of writing it once and letting the extension handle slide repetition.

**Not an extension bug** — the extension already treats a repeated identical section correctly when it appears once in the source; the bug was in how the file-authoring agents were instructed. Fixed by (a) tightening the agent prompt to say explicitly "write each section once" and (b) a one-time cleanup script (`scripts/dedup-stanzas.js` — see note below) that collapsed verbatim-repeated stanza blocks in ~45 files that had already been written with the bug.
