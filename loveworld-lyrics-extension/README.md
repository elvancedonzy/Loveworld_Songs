# Loveworld → ProPresenter

A Chrome extension that turns a Loveworld song page (loveworldlyrics.com, loveworldmusic.org, or a saved song file on GitHub), a Rhapsody of Realities devotional (thedevotionals.com.ng, flatimes.com) or a Google Docs prayer outline into text ready for ProPresenter's **File → Import → Text from clipboard**.

## Install

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and choose the `extension` folder.
3. After pulling an update, press the **↻ reload** button on the extension card.

## Use

Open a song page and click the floating button, check the labels in the panel, then press **Copy**. In ProPresenter, use **File → Import → Text from clipboard** with "Line Break" as the delimiter and 2 delimiters per slide.

**Song files on GitHub.** The button also appears on any `.txt` file inside a `songs/` folder on github.com (for example `songs/T/The Only Mediator.txt` in this project's repository, or a fork of it), and on the raw view of that file. It reads the file's `TITLE:` line for the title and formats the rest the same way as the live page, including removing doubled copies and joining one-line paragraphs into stanzas. A saved file has no styling, so a one-line paragraph written in capitals is read as a label, the way the site styles its labels. A song that writes a lyric line or a medley title in capitals then gets that line on its own slide (2 of the 1,048 songs checked). GitHub changes pages without reloading, so the button shows up or disappears as you click between folders and files. After updating, press **↻ reload** on the extension card so Chrome picks up the new github.com access.

The output has a blank line between slides and a group label (Verse 1–8, Chorus, Pre-Chorus, Bridge, Tag, Ending, Intro, Outro, Vamp, Instrumental, Misc) on the first slide of each group. Slides hold up to 4 lines; you can change this in the panel.

## How loveworldlyrics.com songs are cleaned up

The site's lyric data is often messy. The extension handles:

- **Songs printed twice**: a line-by-line copy plus a grouped copy, in either order, with labels on one or both. It keeps the copy with more labels, or the grouped copy if they tie.
- **Labeled copy then unlabeled replay**: a labeled copy followed by an unlabeled replay in sung order, or by a copy whose blocks carry their own "Verse 1" lines. It keeps one copy.
- **Whole song printed 2–4 times**: it keeps one pass.
- **Line-by-line songs**: lines are joined into blocks, so slides get up to 4 lines instead of one.
- **Label on the stanza's first line**: when a stanza opens with a section word on its own line (e.g. `Chorus` or `Verse:` with the lyrics on the next line and no blank line between), the label is split off so the lyrics after it form a labelled section. Songs saved from loveworldmusic.org and many current loveworldlyrics.com files arrive that way.
- **Bad SPA saves on GitHub**: a song file (or raw file view) whose body is loveworldlyrics.com's single-page-app loading chrome ("Loveworld Lyrics Plus App is here...", "Lyrics being written out...") — captured by a scrape taken before the real lyrics mounted — is recognised and reported with a clear message instead of being read as a tiny, garbled song.
- **A stanza written down once per time it's sung**: when a saved file repeats an identical multi-line stanza back to back with no new label between (e.g. a 3×-repeated chorus written as three copies in a row — this happens when a file is rebuilt from a video that sings a section more than once), reading the file keeps just one copy; ProPresenter repeats the group on its own. This only applies to saved files — a live loveworldlyrics.com page that genuinely shows a stanza more than once is left exactly as the site has it.
- **Label notes**: notes like "TAKEN TWICE", "x2", "(once)", "FOUR TIMES", "In Harmony" and "VERSE END" become the right group (VERSE END → Ending).
- **Slash labels**: labels such as "REFRAIN/PAN" are read as labels.
- **Refrain**: a "REFRAIN" label becomes Chorus. If the song also has a Chorus label, it becomes Bridge, or Vamp when Bridge is taken too.
- **Unlabeled opening**: lines before the site's first label become Verse 1, or Intro when the site labels a Verse 1 later.
- **ALL-CAPS lines**: a short all-caps line on its own is read as a medley song title, unless it comes right after a section label or repeats in the song. Then it's a lyric line sung in capitals and stays in its section. The same goes for the only such line in a labelled song when it sits mid-section (not opening the song, with no label after it); a medley has several titles, so medleys keep theirs.
- **Unnumbered "VERSE" labels**: when no verse label has a number, a verse sung again with the same words keeps its first number, and the different verses are numbered in order.
- **One label**: a song with a single label is trusted when that label is its first line, e.g. a song labelled only "CHORUS".
- **Chorus sung with words added** (songs with no labels): when no stanza repeats word for word, stanzas of 2+ lines where one contains every word of the other, and they share at least 80% of their words, are treated as the chorus. A swapped word (verses that differ only by a name) doesn't count, and the rule is skipped if it would leave no verse.
- **Not handled**: when the site labels only some parts, unlabeled stanzas keep the label before them, so a verse after a labelled chorus is shown as Chorus. Relabel it in the panel.
- **Singer and voice cues**: lines like "Solo:", "RESP.", "Alto/Tenor", "Pst Saki:", "Adlib: …:" and "VERSE 1 <singer>" are removed from the slides.
- **Repeat notes**: "Repeat" or "x2" on its own line, and "2x" or "(x3)" at the end of a lyric line, are removed.
- **Too many verses**: no more than Verse 8, since ProPresenter's groups stop there. A repeated stanza keeps its first verse number.

A section is only dropped as a duplicate when nearly every word in it already appears in the copy being kept, so real lyrics are not lost.

## Tests

From this folder:

```sh
python tests/run_tests.py
```

This runs 88 offline checks against `extension/content.js` and exits 1 if any fail. It needs Python 3 and [Node.js](https://nodejs.org) on Windows, macOS or Linux; on macOS without Node it uses the built-in JavaScriptCore. On macOS and Linux, `sh tests/run-tests.sh` does the same. The test lines are invented placeholders, not real lyrics.

`reports/` holds the results of checking every song page on loveworldlyrics.com: status, slide counts and any flags. It contains no lyrics.
