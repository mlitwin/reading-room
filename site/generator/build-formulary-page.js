// The Formulary page: docs/_language/math/formulary/index.html, the shared
// concepts and formulas of the mathematical texts on one page (the entries
// the texts open in place as note popovers). A study page of the Mathematical
// Physics collection, like the Latin Reader's Guide.
//
// Entries keep the Formulary's own order (roughly the order the tensor book
// develops them), with an alphabetical index on top. A link from one entry to
// another becomes an in-page anchor, so the page reads without popovers.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FORMULARY_HTML_PATH = '_language/math/formulary/index.html';

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// <button class="note-link" popovertarget="note-X">…</button> → <a href="#X">…</a>
function noteButtonsToAnchors(html) {
  return html.replace(
    /<button class="note-link" type="button" popovertarget="note-([^"]+)">([\s\S]*?)<\/button>/g,
    (_, key, label) => `<a href="#${key}">${label}</a>`,
  );
}

/**
 * @param {{ title: string, introHtml: string, entries: Record<string, { title: string, html: string }> }} formulary
 *   Entry and intro HTML follow the book-root link convention (relative to
 *   docs/<book>/); relocate() shifts it to this page.
 */
export function renderFormularyBody(formulary, relocate) {
  const keys = Object.keys(formulary.entries);
  const index = [...keys]
    .sort((a, b) => formulary.entries[a].title.localeCompare(formulary.entries[b].title))
    .map((k) => `<li><a href="#${k}">${escapeHtml(formulary.entries[k].title)}</a></li>`)
    .join('\n');
  const entries = keys.map((k) => {
    const e = formulary.entries[k];
    return `<section class="formulary-entry" id="${k}">
<h2>${escapeHtml(e.title)}</h2>
${noteButtonsToAnchors(relocate(e.html))}
</section>`;
  }).join('\n');
  return `<div class="formulary-intro">${relocate(formulary.introHtml)}</div>
<nav class="formulary-index" aria-label="Entries">
<ul>
${index}
</ul>
</nav>
${entries}`;
}

export async function buildFormularyPage({ formulary, outDir, applyTemplate, pageTpl, relocateNoteLinks, collection }) {
  const assetPrefix = '../../../';
  // Book-root-relative hrefs (docs/<book>/…) are two levels shallower than
  // this page (docs/_language/math/formulary/).
  const body = renderFormularyBody(formulary, (html) => relocateNoteLinks(html, '../../'));
  const crumbs = [`<a href="${assetPrefix}index.html">Library</a>`];
  if (collection) crumbs.push(`<a href="${assetPrefix}${escapeHtml(collection.html_path)}">${escapeHtml(collection.title)}</a>`);
  crumbs.push(`<span class="here">${escapeHtml(formulary.title)}</span>`);
  const html = applyTemplate(pageTpl, {
    title: escapeHtml(formulary.title),
    headerClass: ' formulary',
    body,
    assetPrefix,
    breadcrumb: `<nav class="breadcrumb">${crumbs.join('<span class="sep">›</span>')}</nav>`,
    latinPronunciation: '',
  });
  const dir = join(outDir, '_language', 'math', 'formulary');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), html);
}
