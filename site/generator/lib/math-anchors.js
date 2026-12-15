// The published anchors of the math reference pages: every entry's note key
// (`killing-vector`, `conv-signature`, `guide-greek-alphabet`), which is its
// id on the Formulary or Notation page (build-math-pages.js). M13 holds them to
// validate/math-anchors.baseline.json, so published links can't break
// silently.
import { promises as fs } from 'node:fs';
import path from 'node:path';

// Mirror build.js's slugifyHeading: an entry's key is its heading's slug.
export function slugifyHeading(s) {
  return s.toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

const FILES = [['formulary.md', ''], ['conventions.md', 'conv-'], ['guide.md', 'guide-']];

/** Every shared math entry's key, in file order. */
export async function sharedMathAnchors(contentDir) {
  const out = [];
  for (const [file, prefix] of FILES) {
    let text;
    try { text = await fs.readFile(path.join(contentDir, '_language', 'math', file), 'utf8'); } catch { continue; }
    for (const m of text.matchAll(/^## (.+)$/gm)) out.push(prefix + slugifyHeading(m[1].trim()));
  }
  return out;
}
