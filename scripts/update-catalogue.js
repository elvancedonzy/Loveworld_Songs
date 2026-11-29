// Update catalogue.csv rows for the songs we just reformatted by re-parsing
// each song file through the extension and refilling the derived columns
// (section labels, slides, one-line slides, groups).
// Pass the list of slugs as JSON on stdin.
const fs = require('fs'), path = require('path');
var document = { title: '', querySelector: () => null, querySelectorAll: () => [] };
eval(fs.readFileSync(process.argv[2], 'utf8'));
const slugsToUpdate = new Set(JSON.parse(fs.readFileSync(0, 'utf8')));
const root = 'C:/Users/elvis/OneDrive/Desktop/Loveworld Songs/';
const cataloguePaths = [root + 'catalogue.csv', root + 'loveworld-songs-skill/data/catalogue.csv'];

// Build slug -> song-file lookup by reading every file's URL header.
const songFiles = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : /\.txt$/i.test(e.name) && songFiles.push(p); } })(root + 'songs/');
const slugToFile = new Map();
for (const f of songFiles) {
  try {
    const t = fs.readFileSync(f, 'utf8').split('\r\n').join('\n');
    const m = t.match(/^URL:\s*(.+)$/m);
    if (m) {
      const u = m[1].trim();
      const sm = u.match(/\/song\/([^\/\s?]+)/);
      if (sm) slugToFile.set(sm[1], f);
    }
  } catch (e) {}
}

function parseFile(file) {
  const raw = fs.readFileSync(file, 'utf8').split('\r\n').join('\n');
  const fileObj = parseSongFile(raw, path.basename(file, '.txt'));
  const p = parseLoveworldMusicLyrics(fileObj.raw);
  const secs = (p.hasLabels && p.sections && p.sections.length) ? p.sections : classifySections(p.stanzas || []);
  const pp = formatForProPresenter(secs, { maxLines: 4, mode: 'song' });
  const slides = pp.split('\n\n').map(s => s.trim()).filter(Boolean);
  const oneLineSlides = slides.filter(s => s.split('\n').filter(l => !/^\[/.test(l)).filter(Boolean).length === 1).length;
  const distinctGroups = [...new Set((secs || []).map(x => x.group.replace(/\s*\d+$/, '')))];
  return {
    labels: p.hasLabels ? 'from site' : 'auto-detected',
    slides: slides.length,
    oneLineSlides,
    groups: distinctGroups.join(' / ')
  };
}

const updated = []; const notFound = [];
for (const catPath of cataloguePaths) {
  const text = fs.readFileSync(catPath, 'utf8').split('\r\n').join('\n');
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i];
    // Parse the first few CSV columns (simple comma-split, this file is well-formed)
    const cols = row.split(',');
    if (cols.length < 8) continue;
    const slug = cols[1];
    if (!slugsToUpdate.has(slug)) continue;
    const file = slugToFile.get(slug);
    if (!file) { if (!notFound.includes(slug)) notFound.push(slug); continue; }
    try {
      const r = parseFile(file);
      // Rebuild row: #,slug,url,status,section labels,slides,one-line slides,groups,note
      // Preserve everything else exactly.
      const newRow = [cols[0], cols[1], cols[2], cols[3], r.labels, r.slides, r.oneLineSlides, r.groups, cols.slice(8).join(',')].join(',');
      if (newRow !== row) { lines[i] = newRow; if (!updated.find(x => x.file === catPath && x.slug === slug)) updated.push({ file: catPath, slug, before: row.slice(0, 80), after: newRow.slice(0, 80) }); }
    } catch (e) {
      console.error('error on ' + slug + ': ' + e.message);
    }
  }
  // Write to temp next to the file, then rename atomically to avoid OneDrive lock issues.
  const tmp = catPath + '.tmp';
  fs.writeFileSync(tmp, lines.join('\n'));
  try { fs.renameSync(tmp, catPath); }
  catch (e) {
    // If rename failed (locked), fall back to rewriting once more after a short delay via sync wait.
    const start = Date.now(); while (Date.now() - start < 2000) {} // busy wait 2s
    try { fs.renameSync(tmp, catPath); } catch (e2) { console.error('could not replace ' + catPath + ': ' + e2.message); }
  }
}

console.log('Updated ' + updated.length + ' rows across 2 catalogue files.');
for (const u of updated) console.log('  ' + path.basename(path.dirname(u.file)) + '/' + path.basename(u.file) + '  ' + u.slug);
if (notFound.length) console.log('\nSlugs not found in songs/: ' + notFound.join(', '));
