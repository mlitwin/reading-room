// The mathematical texts' shared reference pages, study pages of the
// Mathematical Physics collection (like the Latin Reader's Guide):
//
//   docs/_language/math/formulary/index.html   the Formulary: every shared
//     concept, in the Formulary's own order, with an alphabetical index
//   docs/_language/math/notation/index.html    Notation: the Notation Guide
//     (reading formulas), then the Conventions Reference
//
// Entries are the notes the texts open in place (loadSharedMathNotes in
// build.js). Each entry's anchor is its note key (`killing-vector`,
// `conv-signature`, `guide-greek-alphabet`): stable, published URLs that
// validate M13 holds to a baseline. A link from one entry to another becomes
// a link to its anchor, on this page or the other, so the pages read without
// popovers.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FORMULARY_HTML_PATH = '_language/math/formulary/index.html';
export const NOTATION_HTML_PATH = '_language/math/notation/index.html';

const pageOf = (key) => (key.startsWith('conv-') || key.startsWith('guide-') ? 'notation' : 'formulary');

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// <button class="note-link" popovertarget="note-X">…</button> → a link to X's
// anchor, here or on the other page.
function noteButtonsToLinks(html, here) {
  return html.replace(
    /<button class="note-link" type="button" popovertarget="note-([^"]+)">([\s\S]*?)<\/button>/g,
    (_, key, label) => `<a href="${pageOf(key) === here ? '' : `../${pageOf(key)}/index.html`}#${key}">${label}</a>`,
  );
}

function entryHtml(key, e, here, relocate, h = 'h2') {
  return `<section class="math-entry" id="${key}">
<${h}>${escapeHtml(e.title)}</${h}>
${noteButtonsToLinks(relocate(e.html), here)}
</section>`;
}

function indexHtml(keys, entries) {
  const items = [...keys]
    .sort((a, b) => entries[a].title.localeCompare(entries[b].title))
    .map((k) => `<li><a href="#${k}">${escapeHtml(entries[k].title)}</a></li>`)
    .join('\n');
  return `<nav class="math-index" aria-label="Entries">\n<ul>\n${items}\n</ul>\n</nav>`;
}

/** Bodies of the two pages. `relocate` shifts book-root-relative hrefs here. */
export function renderMathPageBodies(shared, relocate) {
  const { entries } = shared;
  const out = {};
  if (shared.formulary) {
    const f = shared.formulary;
    out.formulary = `<div class="math-intro">${noteButtonsToLinks(relocate(f.introHtml), 'formulary')}</div>
${indexHtml(f.keys, entries)}
${f.keys.map((k) => entryHtml(k, entries[k], 'formulary', relocate)).join('\n')}`;
  }
  if (shared.guide || shared.conventions) {
    const part = (p) => `<section class="math-part" id="${p === shared.guide ? 'reading' : 'conventions'}">
<h2>${escapeHtml(p.title)}</h2>
<div class="math-intro">${noteButtonsToLinks(relocate(p.introHtml), 'notation')}</div>
${indexHtml(p.keys, entries)}
${p.keys.map((k) => entryHtml(k, entries[k], 'notation', relocate, 'h3')).join('\n')}
</section>`;
    out.notation = [shared.guide, shared.conventions].filter(Boolean).map(part).join('\n');
  }
  return out;
}

export async function buildMathPages({ shared, outDir, applyTemplate, pageTpl, relocateNoteLinks, collectionFor }) {
  const assetPrefix = '../../../';
  // Book-root-relative hrefs (docs/<book>/…) are two levels shallower than
  // these pages (docs/_language/math/<page>/).
  const bodies = renderMathPageBodies(shared, (html) => relocateNoteLinks(html, '../../'));
  const built = [];
  for (const [id, body] of Object.entries(bodies)) {
    const htmlPath = id === 'formulary' ? FORMULARY_HTML_PATH : NOTATION_HTML_PATH;
    const title = id === 'formulary' ? shared.formulary.title : 'Notation';
    const collection = collectionFor(htmlPath);
    const crumbs = [`<a href="${assetPrefix}index.html">Library</a>`];
    if (collection) crumbs.push(`<a href="${assetPrefix}${escapeHtml(collection.html_path)}">${escapeHtml(collection.title)}</a>`);
    crumbs.push(`<span class="here">${escapeHtml(title)}</span>`);
    const html = applyTemplate(pageTpl, {
      title: escapeHtml(title),
      headerClass: ' math-reference',
      body,
      assetPrefix,
      breadcrumb: `<nav class="breadcrumb">${crumbs.join('<span class="sep">›</span>')}</nav>`,
      latinPronunciation: '',
    });
    const dir = join(outDir, '_language', 'math', id);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), html);
    built.push({ id, title, htmlPath });
  }
  return built;
}
