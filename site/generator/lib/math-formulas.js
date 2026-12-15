// The formulas in a markdown page: `$…$` inline and `$$…$$` display, outside
// code. For the math lints, which need each formula with its line number.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

/** @returns {Array<{ line: number, tex: string, display: boolean, text: string }>}
 *  `text` is the source line the formula starts on, for line-level marks
 *  such as "(no sum)" in the prose after it. */
export function extractFormulas(markdown) {
  const out = [];
  const lines = markdown.split('\n');
  let inFence = false;
  let display = null; // { line, parts } while inside a multi-line $$ block
  lines.forEach((raw, i) => {
    const n = i + 1;
    if (/^\s*(```|~~~)/.test(raw)) { inFence = !inFence; return; }
    if (inFence) return;
    let s = raw.replace(/`[^`]*`/g, (m) => ' '.repeat(m.length));
    if (display) {
      const end = s.indexOf('$$');
      if (end < 0) { display.parts.push(s); return; }
      display.parts.push(s.slice(0, end));
      out.push({ line: display.line, tex: display.parts.join('\n').trim(), display: true, text: lines[display.line - 1] });
      display = null;
      s = s.slice(end + 2);
    }
    // Scan the rest of the line for $$…$$ and $…$.
    let j = 0;
    while (j < s.length) {
      if (s[j] === '\\' ) { j += 2; continue; }
      if (s.startsWith('$$', j)) {
        const end = s.indexOf('$$', j + 2);
        if (end < 0) { display = { line: n, parts: [s.slice(j + 2)] }; return; }
        out.push({ line: n, tex: s.slice(j + 2, end).trim(), display: true, text: raw });
        j = end + 2;
        continue;
      }
      if (s[j] === '$') {
        let k = j + 1;
        while (k < s.length && (s[k] !== '$' || s[k - 1] === '\\')) k++;
        if (k < s.length) out.push({ line: n, tex: s.slice(j + 1, k), display: false, text: raw });
        j = k + 1;
        continue;
      }
      j++;
    }
  });
  return out;
}

// Every formula in the books that declare `conventions` (the mathematical
// texts) and in their shared layer, _language/math/ (the Formulary):
// Array<{ book, file (repo-relative), line, tex, display, text }>.
export async function collectMathFormulas(contentDir) {
  const out = [];
  const shared = path.join(contentDir, '_language', 'math');
  try { await fs.access(shared); } catch { return collectBooks(contentDir, out); }
  for (const file of await walk(shared)) await collectFile(file, '_language/math', contentDir, out);
  await collectFormulaCards(path.join(shared, 'formulas.json'), contentDir, out);
  await collectBridges(path.join(shared, 'correspondences.json'), contentDir, out);
  await collectSymbols(path.join(shared, 'symbols.json'), contentDir, out);
  return collectBooks(contentDir, out);
}

// Each formula card's renderings (formulas.json), located by formula id and
// tab label.
async function collectFormulaCards(file, contentDir, out) {
  let raw;
  try { raw = await fs.readFile(file, 'utf8'); } catch { return; }
  const lines = raw.split('\n');
  for (const [id, f] of Object.entries(JSON.parse(raw))) {
    if (id.startsWith('_')) continue;
    for (const r of f.renderings ?? []) {
      const line = 1 + lines.findIndex((l) => l.includes(JSON.stringify(r.tex).slice(1, -1)));
      out.push({ book: '_language/math', file: `${path.relative(path.dirname(contentDir), file)} (${id}, ${r.label})`, line, tex: r.tex, display: true, text: '' });
    }
  }
}

async function collectFile(file, book, contentDir, out) {
  const raw = await fs.readFile(file, 'utf8');
  const body = matter(raw).content;
  const offset = raw.split('\n').length - body.split('\n').length;
  for (const f of extractFormulas(body)) {
    out.push({ book, file: path.relative(path.dirname(contentDir), file), ...f, line: f.line + offset });
  }
}

async function collectBooks(contentDir, out) {
  for (const entry of (await fs.readdir(contentDir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const index = path.join(contentDir, entry.name, 'index.md');
    let front;
    try { front = matter(await fs.readFile(index, 'utf8')).data; } catch { continue; }
    if (!front.conventions) continue;
    const start = out.length;
    for (const file of await walk(path.join(contentDir, entry.name))) await collectFile(file, entry.name, contentDir, out);
    for (const f of out.slice(start)) f.labels = front.conventions.labels ?? [];
  }
  return out;
}

async function walk(dir) {
  const out = [];
  for (const e of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

// Each correspondence's bridge formula (correspondences.json).
async function collectBridges(file, contentDir, out) {
  let raw;
  try { raw = await fs.readFile(file, 'utf8'); } catch { return; }
  const lines = raw.split('\n');
  for (const c of JSON.parse(raw).correspondences ?? []) {
    if (!c.bridge) continue;
    const line = 1 + lines.findIndex((l) => l.includes(`"id": "${c.id}"`));
    out.push({ book: '_language/math', file: `${path.relative(path.dirname(contentDir), file)} (${c.id})`, line, tex: c.bridge, display: true, text: '' });
  }
}

// Each symbol meaning's formula (symbols.json).
async function collectSymbols(file, contentDir, out) {
  let raw;
  try { raw = await fs.readFile(file, 'utf8'); } catch { return; }
  for (const [set, sym] of Object.entries(JSON.parse(raw))) {
    if (set.startsWith('_')) continue;
    for (const m of sym.meanings ?? []) {
      out.push({ book: '_language/math', file: `${path.relative(path.dirname(contentDir), file)} (${set}, ${m.id})`, line: 1, tex: m.tex, display: true, text: '' });
    }
  }
}

