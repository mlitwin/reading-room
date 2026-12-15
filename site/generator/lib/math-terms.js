// Defined terms, linked at first use (development/mathematical-physics-
// unification.md M11). On a page of a mathematical text, the first use of a
// phrase naming a Formulary entry (content/_language/math/terms.json) should
// open that entry in place: a [phrase](note:key) link. Skipped: the entry's
// own defining page, a page that already links the entry anywhere, and text
// inside math, code, links, headings, HTML or front matter.
import fs from 'node:fs';
import path from 'node:path';

// Blank out what isn't linkable prose, keeping offsets.
function mask(src) {
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  return src
    .replace(/^---\n[\s\S]*?\n---\n/, blank)
    .replace(/```[\s\S]*?```/g, blank)
    .replace(/\$\$[\s\S]*?\$\$/g, blank)
    .replace(/(?<!\\)\$[^$\n]*\$/g, blank)
    .replace(/`[^`\n]*`/g, blank)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<[^>\n]+>/g, blank)
    // A contents list ("1. [Chapter](…): summary") summarizes; it isn't prose.
    .replace(/^\d+\. \[.*$/gm, blank)
    .replace(/\[[^\]\n]*\]\([^)\n]*\)/g, blank)
    .replace(/^#{1,6} .*$/gm, blank)
    // A term in bold is being defined right here.
    .replace(/\*\*[^*\n]+\*\*/g, blank);
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// "Flows" is as often a verb as a noun.
const NO_PLURAL = new Set(['flow']);

// The phrases of each entry, plurals added, longest first overall.
export function termPatterns(terms) {
  const out = [];
  for (const [key, phrases] of Object.entries(terms)) {
    if (key.startsWith('_')) continue;
    for (const p of phrases) {
      const forms = new Set([p, p.endsWith('s') || NO_PLURAL.has(key) ? null : `${p}s`].filter(Boolean));
      for (const f of forms) out.push({ key, phrase: f });
    }
  }
  return out.sort((a, b) => b.phrase.length - a.phrase.length);
}

// A phrase at a word boundary, not part of a hyphenated compound
// ("metric-free") and not followed by more letters.
// Uses that name something else: the causal "time orientation" isn't the
// orientation of a manifold.
const NOT_AFTER = { orientation: ['time '] };

function matchesOf(masked, phrase, key) {
  const re = new RegExp(`(?<![\\w\\-–’'])${escapeRe(phrase)}(?![\\w\\-–])`, 'gi');
  const out = [];
  for (let m; (m = re.exec(masked));) {
    const before = masked.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    if ((NOT_AFTER[key] ?? []).some((w) => before.endsWith(w))) continue;
    out.push({ index: m.index, length: m[0].length });
  }
  return out;
}

/** The first unlinked use of each entry on a page: [{ key, phrase, index, line }].
 *  Entries with longer phrases claim their spans first; each entry then takes
 *  its earliest use, in any of its forms, that no other entry has claimed. */
export function unlinkedFirstUses(src, patterns, { skip = new Set() } = {}) {
  const masked = mask(src);
  const linked = new Set([...src.matchAll(/\]\(note:([a-z0-9-]+)\)/g)].map((m) => m[1]));
  const keys = [...new Set(patterns.map((p) => p.key))];  // longest phrase first, from termPatterns
  const out = [];
  for (const key of keys) {
    if (linked.has(key) || skip.has(key)) continue;
    const hits = patterns.filter((p) => p.key === key)
      .flatMap((p) => matchesOf(masked, p.phrase, key))
      .sort((x, y) => x.index - y.index || y.length - x.length);
    const hit = hits.find((h) => !out.some((o) => h.index < o.index + o.length && o.index < h.index + h.length));
    if (!hit) continue;
    out.push({ key, phrase: src.slice(hit.index, hit.index + hit.length), index: hit.index, length: hit.length,
      line: src.slice(0, hit.index).split('\n').length });
  }
  return out;
}

/** The page with each first use linked. */
export function linkFirstUses(src, uses) {
  let out = src;
  for (const u of [...uses].sort((a, b) => b.index - a.index)) {
    out = `${out.slice(0, u.index)}[${out.slice(u.index, u.index + u.length)}](note:${u.key})${out.slice(u.index + u.length)}`;
  }
  return out;
}

/** Every first use left unlinked on the pages of the mathematical texts. */
export function allUnlinkedFirstUses(contentDir, matter) {
  const terms = JSON.parse(fs.readFileSync(path.join(contentDir, '_language', 'math', 'terms.json'), 'utf8'));
  const patterns = termPatterns(terms);
  const defining = definingPages(contentDir);
  const out = [];
  const walk = function* (dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) yield* walk(p);
      else if (e.name.endsWith('.md')) yield p;
    }
  };
  for (const book of fs.readdirSync(contentDir).sort()) {
    const index = path.join(contentDir, book, 'index.md');
    if (book.startsWith('_') || !fs.existsSync(index) || !matter(fs.readFileSync(index, 'utf8')).data.conventions) continue;
    for (const file of walk(path.join(contentDir, book))) {
      const rel = path.relative(contentDir, file);
      const src = fs.readFileSync(file, 'utf8');
      if (matter(src).data.notes) continue;
      const skip = new Set([...defining].filter(([, p]) => p === rel).map(([k]) => k));
      for (const u of unlinkedFirstUses(src, patterns, { skip })) out.push({ file: rel, ...u, src });
    }
  }
  return out;
}

/** Entry key → the content path of its defining page (the last .md link in its Formulary text). */
export function definingPages(contentDir) {
  const file = path.join(contentDir, '_language', 'math', 'formulary.md');
  const text = fs.readFileSync(file, 'utf8');
  const out = new Map();
  const parts = text.split(/^## /m).slice(1);
  for (const part of parts) {
    const title = part.split('\n')[0].trim();
    const key = title.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
    const links = [...part.matchAll(/\]\(([^)#]+\.md)(?:#[^)]*)?\)/g)].map((m) => m[1]);
    if (links.length) out.set(key, path.relative(contentDir, path.resolve(path.dirname(file), links[links.length - 1])));
  }
  return out;
}
