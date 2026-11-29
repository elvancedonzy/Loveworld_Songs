# Deleted bad SPA saves

Log of song files removed because they held only loveworldlyrics.com's single-page-app placeholder text ("Loveworld Lyrics Plus App is here...", "Lyrics being written out. Our catalogue updates in the background...") instead of lyrics. The catalogue rows for these songs stay in place — most say "No lyrics on the site yet" in their status column — so next time the scraper runs and the site serves real lyrics, the files will be re-created with the correct content.

## Why they existed

The lyrics site was rewritten as a client-side single-page application after the catalogue was built. When `scraper.py` fetches a song page, it captures the HTML before the JavaScript has loaded the lyrics, and the result is the wrapper markup. Running `scraper.py` again on a song whose lyrics have since been published will produce a real file — the scraper only overwrites files that are "not valid" by its own check.

## What to do when a bad save appears

1. Grep for the marker: `grep -rl "Lyrics being written out\|Loveworld Lyrics Plus App is here" songs/`
2. Delete the matching files.
3. The catalogue row stays — nothing to change there.
4. If the song's lyrics really are on the site now, re-run `scraper.py` and the real file comes back.

## Batch deletions so far

### Round 1 — PRs #6 and #8 (2026-11-29)

Three one-off bad saves removed in earlier work:

- `songs/L/Loveworld Ministry Of Music — Find Lyrics, Songs, Videos, Loveworld Music Lyrics, Pastor Chris Live Unending Praise & Live Streams.txt` (loveworldmusic.org home page)
- `songs/S/Search & Download Loveworld Songs &.txt` (loveworldlyrics.com search view)
- `songs/F/Freely - Chookar.txt` (SPA placeholder)

### Round 2 — bulk delete 2026-11-29 (commit b24df18)

208 files, all with the "Lyrics being written out..." / "Loveworld Lyrics Plus App is here..." placeholder.

songs/A/Adonia.txt
songs/A/All Powerful - Sophiya.txt
songs/A/All the Praise.txt
songs/A/Amazing Things - Dcn Conrad.txt
songs/A/April Communion Service Instrumental.txt
songs/A/April Communion Service Offerring Instrumental.txt
songs/A/As the Morning Dew.txt
songs/A/Associates of the Heavenly Pantheon - Vashuan.txt
songs/A/August Communion Service Instrumental.txt
songs/B/Blessed be your Name.txt
songs/C/Christ is on the Way Tru South & Christian K.txt
songs/C/Christmas Instrumental - Loveworld Orchestra.txt
songs/C/Christmas Song.txt
songs/C/Christmas, a Time of Joy.txt
songs/D/Day 1 Offering Instrumental.txt
songs/D/Dear Lord Jesus - Obi Shine.txt
songs/D/Deepest Deep Meditation.txt
songs/E/Endless Praise.txt
songs/E/Enthralled by Your Love.txt
songs/E/Enthralled.txt
songs/E/Eternal Immortal - Pst Saki.txt
songs/E/Everlasting Father.txt
songs/E/Every Tribe and Tongue Shall Worship You.txt
songs/E/Extraordinary Strategist You Are.txt
songs/F/Father in ME- Several Languages.txt
songs/F/Father's Love Reaveled.txt
songs/F/Finishing Strong.txt
songs/F/For your Name is Greatly to be Praised Hslhs Day 3.txt
songs/F/Forever Grateful - Sylvia.txt
songs/F/Forever More.txt
songs/F/Forever O Lord - Chookar.txt
songs/F/Forever True - Sammy.txt
songs/F/Forever your Reign.txt
songs/F/Fullness of God - Maya.txt
songs/G/Give Your Heart To Jesus.txt
songs/G/Giver of Life - Loveworld Orchestra.txt
songs/G/Glorious Life - Obi Shine & Loveworld Singers.txt
songs/G/Glorious Wonder.txt
songs/G/Glory to the King - Loveworld Singers & Obi Shine.txt
songs/G/God Of Mercy And Grace.txt
songs/G/God from Age to Age.txt
songs/G/God of Heaven and Earth Anthem Loveworld Lyrics.txt
songs/G/God of Heaven and Earth January Communion Service.txt
songs/G/God of Heaven and Earth March Global Communion Service.txt
songs/G/God of Heaven and Earth Praise Night 20.txt
songs/G/God of all Creations.txt
songs/G/God of all Grace Maya and Eli-j.txt
songs/G/God of all Possibilities.txt
songs/G/Great Deliverer.txt
songs/G/Great is Thy Faithfulness.txt
songs/G/Great, Great God.txt
songs/H/Halleluyah Chant (Orchestra).txt
songs/H/Halleluyah Worship Chant (Christmas).txt
songs/H/Happy Birthday Pastor Chris.txt
songs/H/Happy Birthday to You.txt
songs/H/He Did it all for Me.txt
songs/H/He Did it all for You.txt
songs/H/He's the Joy You Need.txt
songs/H/Heart of Worship - Lerato & Falon (LW Singers SA).txt
songs/H/Heaven Father - Pastor Saki.txt
songs/H/Heavens Declare - Maya.txt
songs/H/His Name is Jesus - Blessing & Daverock - Christmas Eve Service.txt
songs/H/Holy Spirit Is Here.txt
songs/H/How Great You Are - Sammie.txt
songs/I/I Am Grateful that You Came.txt
songs/I/I Am that I Am - Jennifer.txt
songs/I/I Did it all for You.txt
songs/I/I Exalt You.mp3.txt
songs/I/I Exalt You.txt
songs/I/I Found Hope When I Found You.txt
songs/I/I Lift my Voice.txt
songs/I/I Praise your Name - Ruthney & Loveworld Singers.txt
songs/I/I Will Extol Thee my God.txt
songs/I/I Worship You Today.txt
songs/I/I'm Satfisfied in your Love - Pastor Ruthney.txt
songs/I/I'm the Light.txt
songs/I/In His Presence.txt
songs/I/Instrumental Global Thanks Giving.txt
songs/I/Instrumental for Praise Night 27 Offering.txt
songs/I/Instrumental.txt
songs/I/Instrumentals Play for Offering.txt
songs/I/It Was all for You.txt
songs/I/It is Done Unto You.txt
songs/J/Jan Com Service Instrumental.txt
songs/J/Jesus is Coming Again.txt
songs/J/Joy To The World, The Saviour Is Born.txt
songs/L/Lcaa Dance Team.txt
songs/L/Liquid Love.txt
songs/L/Lord Jesus - Obi Shine.txt
songs/L/Lord Jesus Savior of the World.txt
songs/L/Lord You Reign - Israel Osho.txt
songs/L/Lord You Reign - Simeon Rich.txt
songs/L/Lord You Reign.txt
songs/L/Lord your Presence is in This Place.txt
"songs/L/Loveworld Orchestra 3 Lyrics & Audio Download \342\200\224 Loveworld Singers  Loveworld Lyrics +.txt"
"songs/L/Loveworld Orchestra Instrumental Play Lyrics & Audio Download \342\200\224 Loveworld Singers  Loveworld Lyrics +.txt"
"songs/L/Loveworld Singers Renditions \342\200\224 6-Song Compilation Lyrics & Audio Download \342\200\224 Loveworld Singers  Loveworld Lyrics +.txt"
songs/M/March Communion Service Intrumatal Play.txt
songs/M/Medley - Thank You Lord Loveworld Lyrics.txt
songs/M/Medley 10 - Loveworld Singers.txt
songs/M/Medley 19.txt
songs/M/Medley 21.txt
songs/M/Medley 22.txt
songs/M/Medley 24 (HSLHS October 2026 Rendition).txt
songs/M/Medley 3 - Loveworld Singers.txt
songs/M/Medley 7 - Loveworld Singers.txt
songs/M/Medley.txt
songs/M/Merry Christ.txt
songs/M/Merry Christmas to You and You.txt
songs/M/Mighty is our King - Alex.txt
songs/M/More Than a Wonder to Me - Jennifer and Obi Shine.txt
songs/M/My Alabaster Box - Maya.txt
songs/M/My Everything.txt
songs/M/My Life Honours You - Oge.txt
songs/M/My Life Honours You.txt
songs/N/No God Greater Than You- Mikayla.txt
songs/N/No Name (healing Streams).txt
songs/O/Oblation Of Praise.txt
songs/O/Oblations of Praise - Israel Osho & Lw Singers.txt
songs/O/October Praise Service Medley - Loveworld Orchestra.txt
songs/O/October Praise Service Medley - Loveworld Singers.txt
songs/O/Offering Instrumental - June 2026 Global Communion Service.txt
songs/O/Offering Instrumental Day 2.txt
songs/O/Offering Instrumental Day 3.txt
songs/O/Offering Instrumental Play.txt
songs/O/Offering Instrumental Pn24 and Loveworld Singers.txt
songs/O/Offering Instrumental.txt
songs/O/Offering Orchestra Play.txt
songs/O/Oh How Marvellous Dsa.txt
songs/O/Oh Lord My God.txt
songs/O/One Name Has all Power in Mandarin.txt
songs/O/Only You Are God.txt
songs/O/Orchestra (Praise Night 29).txt
songs/O/Orchestra Play for Offering Pn26.txt
songs/O/Orchestra Play.txt
songs/O/Overwhelmed (live Performance).txt
songs/P/People of Light.txt
songs/P/Praise Night 14 - Orchestra.txt
songs/P/Praise Night 15 Musical.txt
songs/P/Praise Night 20 Instrumental.txt
songs/P/Praise Night 25 Offering Instrumental.txt
songs/P/Psalms.txt
songs/R/Reachout World Theme Song - Loveworld Singers.txt
songs/R/Resound Praise.txt
songs/R/Riding with the Lord Loveworld Lyrics.txt
songs/R/Righteousness And Salvation.txt
songs/R/Run Run - Jennifer.txt
songs/S/Sept Comm Instrumental.txt
songs/S/So I Praise.txt
songs/S/Somebody Knows- Eli-j.txt
songs/S/Song of Heaven - Uche.txt
songs/S/Song of Victory.txt
songs/S/Sound the Alarm.txt
songs/S/Started with You - Eli-j.txt
songs/S/Started with You - Loveworld Singers.txt
songs/S/Strong and Mighty - Faith _ Loveworld Singers.txt
songs/S/Strong and Powerful - Noble.txt
songs/S/Sweet Holy Spirit Simeon Rich and Maya.txt
songs/T/Thank You For The Miracles Today.txt
songs/T/Thank You Lord Jesus.txt
songs/T/Thank You for all You've Done for Me.txt
songs/T/Thank You for your Boundless Love and Grace.txt
songs/T/Thank You for your Love.txt
songs/T/The Ageless God.txt
songs/T/The Fountain of Living Waters and Loveworld Singers.txt
songs/T/The Genesis of all Creation.txt
songs/T/The Joy Within my Soul Loveworld Orchestra.txt
songs/T/The Lord is Present Here.txt
songs/T/The Most High.txt
songs/T/The One.txt
songs/T/The Perfect Place for your Miracle.txt
songs/T/The Presence Of The Lord Is Here (Rejoice).txt
songs/T/The Prince of Peace.txt
songs/T/The Savior.txt
songs/T/The Splendor of your Majesty Lord.txt
songs/T/The Throne Room.txt
songs/T/There's No Other Name.txt
songs/T/To God be the Glory.txt
songs/T/Tommorow.txt
songs/T/Truth and Grace - Vashuan.txt
songs/U/Unrivaled Authority - Chookar.txt
songs/V/Victorious-god-treasure.txt
songs/V/Victwe Triumph.txt
songs/W/We Are your Instruments of Praise.txt
songs/W/We Celebrate.txt
songs/W/We Glory in His Birth.txt
songs/W/We Hail from Diety - Oge - Loveworld Singers.txt
songs/W/We Have Won.txt
songs/W/We Sing Praise - Sammy Mcauley & Loveworld Singers.txt
songs/W/What Manner of Love.txt
songs/W/What a Privilege Rita Soul and Lw Orchestra.txt
songs/W/Wherever You Are.txt
songs/W/Who Is Like Unto You.txt
songs/W/With Lifted Hands - Oh Righteous God.txt
songs/W/With my Voice Lifted High Sa Group.txt
songs/W/Worship Christ The King.txt
songs/Y/You Are So Powerful.txt
songs/Y/You Are The Only One Like You (Orchestra).txt
songs/Y/You Are the Great and Mighty God.txt
songs/Y/You Are the King of Kings.txt
songs/Y/You Are the One - Eli-j & Jennifer Jude.txt
songs/Y/You Rule.txt
songs/Y/You're More Than Enough For Me.txt
songs/Y/You're in the Right Place of His Power.txt
songs/Y/Your Miracle is Sure.txt
songs/Y/Your Name Is Higher Lord Jesus.txt
songs/Y/Your Will New.txt
songs/Y/Your Word Is Sure.txt
