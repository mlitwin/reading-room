#!/usr/bin/env node
// Emit per-chapter markdown from a manuscript JSON pair + correspondences.
// See Plans/manuscript-format-plan.md.
//
// Reads:  content/{text_slug}/manuscript.{latin,english}.json
//         content/{text_slug}/correspondences.json
// Writes: site/generator/.build/manuscript-md/{text_slug}/book{N}-{NN}.md
//
// The output is a build artifact (Decision 2): gitignored, regenerated on
// every build, byte-for-byte the same as today's authored markdown during
// the transition period. After cutover the existing
// content/{text_slug}/book*.md sources move to a gitignored location and
// the build feeds the downstream stages (build-concordance, build.js) off
// the output here.
//
// Usage:
//   node build-manuscript-md.js --text=ovid-metamorphoses [--out=<dir>]

import { readFile, readdir, mkdir, writeFile, unlink } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { ManuscriptSchema } from './schema/manuscript.schema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..', '..');
const DEFAULT_OUT_ROOT = join(__dirname, '.build', 'manuscript-md');

function emitYamlFrontmatter(section, locator, episodes = []) {
  const lines = ['---'];
  if (section.title) lines.push(`title: "${section.title.replace(/"/g, '\\"')}"`);
  if (section.line_range) lines.push(`lines: [${section.line_range[0]}, ${section.line_range[1]}]`);
  if (locator) lines.push(`locator: "${locator.replace(/"/g, '\\"')}"`);
  // The episodes beginning on this page (JSON is YAML): build.js groups the
  // contents by them.
  if (episodes.length) lines.push(`episodes: ${JSON.stringify(episodes)}`);
  lines.push('---');
  return lines.join('\n');
}

const ROMAN = [['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90],
  ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]];
function roman(n) {
  let out = '';
  for (const [sym, val] of ROMAN) while (n >= val) { out += sym; n -= val; }
  return out;
}

// A section's citation from its manuscript's `cite` pattern ("Met. {book}.{lines}"
// → "Met. 1.452–477"), or null when the manuscript has no pattern or the pattern
// needs a line range the section lacks.
export function citeSection(pattern, section) {
  return citeRange(pattern, section, section);
}

// A run of sections cited as one ("The Garden IV–VIII"); the numbered field
// spans first to last.
export function citeRange(pattern, first, last) {
  const section = first;
  if (!pattern || !section) return null;
  if (pattern.includes('{lines}') && !section.line_range) return null;
  const [book, chapter = ''] = section.path.split('.');
  const lastChapter = last.path.split('.')[1] ?? '';
  const span = (f) => (lastChapter && lastChapter !== chapter ? `${f(chapter)}–${f(lastChapter)}` : f(chapter));
  const a = section.line_range?.[0];
  const b = (last.line_range ?? section.line_range ?? [])[1];
  return pattern
    .replace('{book}', book)
    .replace('{lines}', a === b ? `${a}` : `${a}–${b}`)
    .replace('{chapter_roman}', chapter ? span((c) => roman(Number(c))) : '')
    .replace('{chapter}', span((c) => String(Number(c))));
}

const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The anchor a folded section's lines carry on its host page ("the-garden-v").
function foldAnchor(pattern, section) {
  return slugify(citeSection(pattern, section) ?? section.label);
}

// Old page → new place for every folded section: { "book1-05.html":
// "book1-04.html#the-garden-v" }. build.js writes a redirect stub at each.
export function foldRedirects(english) {
  const out = {};
  for (const s of english.sections) {
    if (!s.fold_into) continue;
    out[chapterFilename(s.path).replace(/\.md$/, '.html')] =
      `${chapterFilename(s.fold_into).replace(/\.md$/, '.html')}#${foldAnchor(english.cite, s)}`;
  }
  return out;
}

function emitSpan(tok) {
  // Round-trip stash: multi-candidate spans stored their original
  // data-matches verbatim so the emitter can reproduce it exactly. Phase 1
  // back-port leaves __data_matches off the schema; phase 2 will replace
  // the field with a clean candidates[] array.
  const matchesAttr = tok.__data_matches
    ?? `${tok.lemma_id}:${tok.parses.join(',')}`;
  let out = `<span data-matches="${matchesAttr}"`;
  if (tok.pos_hint) out += ` data-pos="${tok.pos_hint}"`;
  if (tok.stanza) out += ` data-stanza="${tok.stanza}"`;
  if (tok.selected_lemma_id) out += ` data-selected-lemma="${tok.selected_lemma_id}"`;
  if (tok.selected_by) out += ` data-selected-by="${tok.selected_by}"`;
  out += `>${tok.surface}</span>`;
  return out;
}

// Editorial selections must name one of the token's own readings. The
// concordance builder silently drops a selection that matches no candidate
// (so C4 can't see it), and the reader would show a tab that doesn't exist —
// fail here instead. Returns ["line N "surface": sel not in [ids]", …].
export function straySelections(manuscript) {
  const out = [];
  for (const line of manuscript.lines) {
    for (const tok of line.tokens) {
      if (tok.kind !== 'word' || !tok.selected_lemma_id) continue;
      const ids = String(tok.__data_matches ?? tok.lemma_id).split(';').map((p) => p.split(':')[0]);
      if (!ids.includes(tok.selected_lemma_id)) {
        out.push(`line ${line.n} "${tok.surface}": ${tok.selected_lemma_id} not in [${ids.join(', ')}]`);
      }
    }
  }
  return out;
}

function emitToken(tok) {
  switch (tok.kind) {
    case 'word':  return emitSpan(tok);
    case 'punct': return tok.text;
    case 'ws':    return tok.text ?? ' ';
    default:      throw new Error(`unknown token kind: ${tok.kind}`);
  }
}

// Render a single line's tokens. The existing markdown convention is to
// separate adjacent <span>s with two literal spaces; the source data has
// either a {ws} token or an explicit {text:"  "} ws token between them.
// We don't insert any padding here — the round-trip relies on those
// inter-word ws tokens already living in the line.tokens stream.
export function renderLine(line) {
  return line.tokens.map(emitToken).join('');
}

// Emit one chapter's markdown. `latinSection` may be undefined for a movement
// that exists only in the facing language (e.g. Marvell's The Garden stanzas
// V–VIII, which Hortus omits) — in that case we page off the English section
// and emit no latin-passage block. `facingHeading` labels the facing-language
// block ("Translation" for a real translation, "The Garden" for a parallel
// poem); it comes from the english manuscript's top-level `facing_heading`, and
// names a translation's disclosure row.
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A facing poem's own lines (Marvell's The Garden), as verse — one block per
// line with its number, like the Latin. A prose translation has no lines.
function renderFacingVerse(englishLines, id) {
  const out = [`<div class="facing-verse"${id ? ` id="${id}"` : ''}>`];
  for (const line of englishLines) {
    const text = line.tokens.map((t) => t.text ?? t.surface ?? '').join('');
    out.push(`<span class="verse-line" data-n="${line.n}">${escapeHtml(text)}</span>`);
  }
  out.push('</div>');
  return out.join('\n');
}

// A closed <details> for one kind of secondary matter. The body is markdown
// (or an HTML block); the blank lines let markdown-it render it inside.
function secondary(kind, summary, body, lang) {
  return [
    `<details class="secondary" data-kind="${kind}"${lang ? ` lang="${lang}"` : ''}>`,
    `<summary>${escapeHtml(summary)}</summary>`,
    '', body, '',
    '</details>', '',
  ];
}

// An episode's heading as the reader shows it: "VI", or "II.I" for one the
// tradition counts in another book.
export function episodeNumeral(ep) {
  return ep.book ? `${ep.book}.${ep.numeral}` : ep.numeral;
}

// The rubric set before an episode's first verse, as the manuscripts set the
// Lactantian titles in red between the verses. Its id is the contents' link.
function episodeRubric(ep) {
  return `<p class="episode-rubric" id="episode-${ep.line}"><span class="episode-title" lang="la">` +
    `<span class="episode-numeral">${escapeHtml(episodeNumeral(ep))}.</span> ${escapeHtml(ep.title)}</span>` +
    (ep.english ? `<span class="episode-english">${escapeHtml(ep.english)}</span>` : '') + '</p>';
}

function emitChapter(latinSection, englishSection, latinLines, facingHeading, cites = {}, englishLines = [], folded = [], episodes = []) {
  const frontmatterSection = latinSection ?? englishSection;
  // Locator: the Latin's citation, then the facing poem's where it has one of
  // its own ("Hortus 7–19 · The Garden II"), spanning any sections folded in
  // ("The Garden IV–VIII"); a translation has none.
  const lastEnglish = folded.length ? folded[folded.length - 1].section : englishSection;
  const locator = [citeSection(cites.latin, latinSection),
    englishSection && cites.english ? citeRange(cites.english, englishSection, lastEnglish) : null]
    .filter(Boolean).join(' · ');
  const lines = [emitYamlFrontmatter(frontmatterSection, locator, episodes), ''];
  const rubricAt = new Map(episodes.map((ep) => [ep.line, ep]));

  if (latinLines.length > 0) {
    // One block per verse, carrying its line number: a wrapped verse keeps a
    // hanging indent and the margin numbers every fifth line (04-popover.css).
    // `id="l{n}"` is the line's anchor (a `text:` link's "Read in context").
    // The wrapper has no data-matches, so the span parsers skip it.
    lines.push('<div class="latin-passage">');
    for (const line of latinLines) {
      if (rubricAt.has(line.n)) lines.push(episodeRubric(rubricAt.get(line.n)));
      lines.push(`<span class="verse-line" id="l${line.n}" data-n="${line.n}">${renderLine(line)}</span>`);
    }
    lines.push('</div>', '');
  } else if (englishSection) {
    // Facing-language-only movement: name the absence of a Latin counterpart.
    lines.push('*No Latin counterpart in Hortus.*', '');
  }

  // Secondary matter (ux-standards.md): everything on a passage page that
  // isn't the Latin — its English, the notes on the passage — is a closed
  // disclosure the reader opens (site/reader/secondary.js remembers each kind).
  // On a page with no Latin, the English is the text itself.
  if (englishSection?.translation) {
    const text = englishLines.length > 0 ? renderFacingVerse(englishLines) : englishSection.translation;
    if (latinLines.length > 0) {
      // A facing poem with its own citation is a parallel poem (The Garden II);
      // without one, a translation.
      const own = citeSection(cites.english, englishSection);
      lines.push(...secondary(own ? 'parallel' : 'translation', own ?? facingHeading, text, 'en'));
    } else {
      lines.push(`## ${facingHeading}`, '', text, '');
    }
  }
  // Facing lines with no Latin of their own, read here (fold_into): one
  // closed continuation row, each section's lines under its own anchor.
  if (folded.length) {
    const first = folded[0].section;
    const last = folded[folded.length - 1].section;
    const label = (citeRange(cites.english, first, last) ?? first.label) +
      (first.fold_label ? ` — ${first.fold_label}` : '');
    const body = folded.map(({ section, lines: fl }) => (fl.length
      ? renderFacingVerse(fl, foldAnchor(cites.english, section))
      : section.translation ?? '')).join('\n\n');
    lines.push(...secondary('continuation', label, body, 'en'));
  }
  if (latinSection?.notes) {
    lines.push(...secondary('notes', 'Notes on the passage', latinSection.notes));
  }

  return lines.join('\n');
}

export function chapterFilename(path) {
  // path "1.01" → "book1-01.md"
  const [book, chapter] = path.split('.');
  return `book${book}-${chapter}.md`;
}

export async function buildManuscriptMd(textSlug, outDir, contentDir = join(REPO_ROOT, 'content', textSlug)) {
  const latinPath = join(contentDir, 'manuscript.latin.json');
  const englishPath = join(contentDir, 'manuscript.english.json');

  const latin = JSON.parse(await readFile(latinPath, 'utf8'));
  const english = JSON.parse(await readFile(englishPath, 'utf8'));

  // Schema validate ahead of emission — fail fast on a malformed manuscript.
  const stripDataMatches = (m) => ({
    ...m,
    lines: m.lines.map((ln) => ({
      ...ln,
      tokens: ln.tokens.map(({ __data_matches, ...rest }) => rest),
    })),
  });
  const lValidation = ManuscriptSchema.safeParse(stripDataMatches(latin));
  if (!lValidation.success) {
    throw new Error(`latin manuscript schema validation failed:\n${
      lValidation.error.issues.slice(0, 5)
        .map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')
    }`);
  }
  const stray = straySelections(latin);
  if (stray.length) {
    throw new Error(`latin manuscript: selected_lemma_id not among the token's readings:\n  ${
      stray.slice(0, 5).join('\n  ')}`);
  }
  const eValidation = ManuscriptSchema.safeParse(english);
  if (!eValidation.success) {
    throw new Error(`english manuscript schema validation failed`);
  }

  const facingHeading = english.facing_heading ?? 'Translation';
  const englishByPath = new Map(english.sections.map((s) => [s.path, s]));
  const latinByPath = new Map(latin.sections.map((s) => [s.path, s]));
  // Group latin lines by their section path.
  const linesBySection = new Map();
  for (const line of latin.lines) {
    if (!linesBySection.has(line.section)) linesBySection.set(line.section, []);
    linesBySection.get(line.section).push(line);
  }
  // Stable line order: by `n` ascending within each section.
  for (const arr of linesBySection.values()) arr.sort((a, b) => a.n - b.n);
  const englishLinesBySection = new Map();
  for (const line of [...english.lines].sort((a, b) => a.n - b.n)) {
    if (!englishLinesBySection.has(line.section)) englishLinesBySection.set(line.section, []);
    englishLinesBySection.get(line.section).push(line);
  }

  // Page off the union of latin + english chapter paths, in path order, so a
  // movement present in only one language still gets a page.
  const chapterPaths = new Set();
  for (const s of latin.sections) if (s.level === 'chapter') chapterPaths.add(s.path);
  for (const s of english.sections) if (s.level === 'chapter') chapterPaths.add(s.path);
  const orderedPaths = [...chapterPaths].sort();

  // Sections read on another page (fold_into) get no page of their own.
  const foldedInto = new Map();
  for (const s of english.sections) {
    if (!s.fold_into) continue;
    if (latinByPath.has(s.path)) throw new Error(`english ${s.path}: fold_into, but it has Latin of its own`);
    if (!foldedInto.has(s.fold_into)) foldedInto.set(s.fold_into, []);
    foldedInto.get(s.fold_into).push({ section: s, lines: englishLinesBySection.get(s.path) ?? [] });
  }

  await mkdir(outDir, { recursive: true });
  const written = [];
  for (const path of orderedPaths) {
    const latinSection = latinByPath.get(path);
    const lines = linesBySection.get(path) ?? [];
    const englishSection = englishByPath.get(path);
    if (lines.length === 0 && !englishSection) continue;
    if (englishSection?.fold_into && !latinSection) continue;
    const md = emitChapter(latinSection, englishSection, lines, facingHeading,
      { latin: latin.cite, english: english.cite }, englishLinesBySection.get(path) ?? [],
      foldedInto.get(path) ?? [],
      (latin.episodes ?? []).filter((ep) => lines.some((l) => l.n === ep.line)));
    const outPath = join(outDir, chapterFilename(path));
    await writeFile(outPath, md, 'utf8');
    written.push(outPath);
  }
  // Chapter files this run didn't write are stale (a section folded or
  // removed): delete them, or the build would keep rendering the old page.
  for (const name of await readdir(outDir)) {
    if (/^book\d+-\w+\.md$/.test(name) && !written.includes(join(outDir, name))) {
      await unlink(join(outDir, name));
    }
  }
  return written;
}

async function main() {
  const { values } = parseArgs({
    options: {
      text: { type: 'string' },
      out: { type: 'string' },
    },
  });
  if (!values.text) {
    console.error('Usage: build-manuscript-md.js --text=<slug> [--out=<dir>]');
    process.exit(2);
  }
  const outDir = values.out ?? join(DEFAULT_OUT_ROOT, values.text);
  const written = await buildManuscriptMd(values.text, outDir);
  console.log(`wrote ${written.length} chapter markdown files to ${outDir}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.stack ?? err);
    process.exit(2);
  });
}
