# Live recordings: measuring keys and chord loops

- `live-videos.json`: songs that have a Loveworld Singers live video (468 to chart, from `channel-videos.tsv`). Fields: slug, title, songFile, videoId, matchType (check `fuzzy` ones), alternates.
- `results/<slug>.json`: one file per song once measured (key, corr, windows, loop, confidence). A song is done when its file exists. To resume, measure the next songs in `live-videos.json` order that have no file in `results/`.
- Method: silent in-page listener on the video (nothing reaches the speakers, nothing is downloaded), 20-200 s at rate 2, key by profile correlation, loops from 6 diatonic triad templates. Keys are reliable; loops are drafts.
- Everything here is draft data: check by ear before trusting.
