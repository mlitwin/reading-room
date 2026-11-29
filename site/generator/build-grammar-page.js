// Build the Latin Reader's Guide — the compact reference for the terms the
// reader's word popovers use — emitted to docs/_language/{language}/guide/index.html.
// The parse-code glossary from grammar.json. Pronunciation lives in the texts'
// Study hub (build.js guideNotesDict), not here.
// The page's old home, _language/{language}/grammar/, becomes a redirect stub.
//
// Per the plan: no intermediate markdown file. We render straight from the
// structured grammar source, grouped by its `sections` (lib/grammar-guide.js):
// each section a part of the page, each category or term within it a block,
// each value an entry with its label, abbreviation, and gloss; an
// abbreviation key closes the page. Internal cross-references
// (<a href="note:X">) are rewritten to in-page anchors so the reader can
// jump between related terms without involving the popover machinery.

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { guideSections } from './lib/grammar-guide.js';

// Mirror the slugifier used by extractNotes()/grammarNotesDict() so an "in-page
// id" matches the slug downstream code references.
function slugify(s) {
  return String(s).toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// grammar.json glosses use <a href="note:X">…</a> to link sibling values.
// Rewrite to in-page anchors keyed by the same slug. Because we emit ids for
// BOTH the short value id and the slugified label, links that target either
// alias resolve to the same anchor in the page.
function rewriteCrossRefs(html) {
  return String(html).replace(
    /<a\s+href="note:([^"]+)">/g,
    (_, slug) => `<a href="#${slug}">`
  );
}

/**
 * Render the HTML body of the grammar reference. Caller wraps in the page
 * template. Returns the string starting with the <nav class="grammar-toc">
 * and ending with the last category section.
 */
// Render the "Allen & Greenough: §N" line for a value's agRefs, if any, as
// bare `ag:` links; buildGrammarPage resolves them (resolveAgLinks) into
// in-flow popover links with a fallback href into the Reference Grammar.
function renderAgRefs(val) {
  if (!Array.isArray(val.agRefs) || val.agRefs.length === 0) return '';
  const links = val.agRefs.map((id) => `<a href="ag:${escapeHtml(id)}">§${escapeHtml(id)}</a>`);
  return `<p class="grammar-agref">Allen &amp; Greenough: ${links.join(', ')}</p>`;
}

// Empty anchors for every other note-key an entry answers to, so a
// cross-ref to either alias (`note:nom`, `note:nominative`) lands on it.
// Not `hidden`: a browser won't scroll to an element that isn't rendered.
function aliasAnchors(primary, keys) {
  return [...new Set(keys.map(escapeHtml))]
    .filter((k) => k && k !== primary)
    .map((k) => `<span id="${k}" class="grammar-alias-anchor"></span>`)
    .join('');
}

function renderEntry(tag, entry, abbrev) {
  const id = escapeHtml(entry.id);
  const ab = abbrev ? ` <span class="grammar-abbrev">${escapeHtml(abbrev)}</span>` : '';
  return `      <div class="grammar-value">
        <${tag} id="${id}" class="grammar-label">${escapeHtml(entry.label)}${ab}</${tag}>${aliasAnchors(id, [slugify(entry.label)])}
        <div class="grammar-gloss">${rewriteCrossRefs(entry.gloss)}</div>
        ${renderAgRefs(entry)}
      </div>`;
}

// A row of the category's values as jump links, under its heading.
function renderJumps(values) {
  const links = values.map((v) => `<a href="#${escapeHtml(v.id)}">${escapeHtml(v.label)}</a>`);
  return `<p class="grammar-jump">${links.join(' · ')}</p>`;
}

// One category: heading (or, alone in its section, the section's), intro, a
// row of jump links, then its values one level down.
function renderCategory(cat, values, { heading }) {
  const id = `cat-${escapeHtml(cat.id)}`;
  const head = heading
    ? `    <h3 id="${id}">${escapeHtml(cat.label)}</h3>${aliasAnchors(id, [cat.id, slugify(cat.label)])}\n`
    : aliasAnchors('', [id, cat.id, slugify(cat.label)]);
  const intro = cat.intro ? `    <div class="grammar-intro">${rewriteCrossRefs(cat.intro)}</div>\n    ${renderAgRefs(cat)}\n` : '';
  const tag = heading ? 'h4' : 'h3';
  return `  <section class="grammar-category">
${head}${intro}    ${renderJumps(values)}
${values.map((v) => renderEntry(tag, v, v.abbrev)).join('\n')}
  </section>`;
}

// The abbreviation key: every abbreviated value, alphabetically; an
// abbreviation shared by two values (n. — noun, neuter) is one row.
function renderAbbreviations(grammar) {
  const byAbbrev = new Map();
  for (const cat of grammar.categories) {
    for (const v of cat.values) {
      if (!v.abbrev) continue;
      if (!byAbbrev.has(v.abbrev)) byAbbrev.set(v.abbrev, []);
      byAbbrev.get(v.abbrev).push(v);
    }
  }
  const rows = [...byAbbrev.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([ab, vals]) => `      <tr><th scope="row">${escapeHtml(ab)}</th><td>${vals.map((v) => `<a href="#${escapeHtml(v.id)}">${escapeHtml(v.label)}</a>`).join('; ')}</td></tr>`);
  return `  <section id="abbreviations" class="grammar-section">
    <h2>Abbreviations</h2>
    <p>In the word cards' tables, row labels are these abbreviations in capitals without the period (NOM, 1 SG).</p>
    <table class="grammar-abbrevs">
      <thead><tr><th scope="col">Abbreviation</th><th scope="col">Meaning</th></tr></thead>
      <tbody>
${rows.join('\n')}
      </tbody>
    </table>
    <p class="grammar-top"><a href="#contents"><span aria-hidden="true">↑ </span>Contents</a></p>
  </section>`;
}

export function renderGrammarBody(grammar) {
  const sections = guideSections(grammar);
  const sectionLabel = new Map(sections.map((s) => [s.id, s.label]));
  // A section holding one category is that category: one heading, not two.
  const solo = (sec) => sec.items.length === 1 && sec.items[0].kind === 'category';

  const tocItem = (it) => {
    if (it.kind === 'term') return it.listed ? [`<a href="#${escapeHtml(it.term.id)}">${escapeHtml(it.term.label)}</a>`] : [];
    if (it.kind === 'values') return it.values.map((v) => `<a href="#${escapeHtml(v.id)}">${escapeHtml(v.label)}</a>`);
    return [`<a href="#cat-${escapeHtml(it.cat.id)}">${escapeHtml(it.cat.label)}</a>`];
  };
  const toc = sections.map((sec) => {
    const subs = solo(sec)
      ? sec.items[0].values.map((v) => `<a href="#${escapeHtml(v.id)}">${escapeHtml(v.label)}</a>`)
      : sec.items.flatMap(tocItem);
    return `    <li><a href="#sec-${escapeHtml(sec.id)}">${escapeHtml(sec.label)}</a>
      <ul>
${subs.map((a) => `        <li>${a}</li>`).join('\n')}
      </ul>
    </li>`;
  }).concat(['    <li><a href="#abbreviations">Abbreviations</a></li>']);

  const body = sections.map((sec) => {
    const intro = sec.intro ? `\n    <div class="grammar-intro">${rewriteCrossRefs(sec.intro)}</div>` : '';
    const items = sec.items.map((it) => {
      if (it.kind === 'term') return renderEntry('h3', it.term);
      if (it.kind === 'values') return it.values.map((v) => renderEntry('h3', v, v.abbrev)).join('\n');
      if (it.kind === 'see') {
        return `    <p class="grammar-see"><a href="#cat-${escapeHtml(it.cat.id)}">${escapeHtml(it.cat.label)}</a>: see ${escapeHtml(sectionLabel.get(it.section) ?? '')}.</p>`;
      }
      return renderCategory(it.cat, it.values, { heading: !solo(sec) });
    }).join('\n');
    return `  <section id="sec-${escapeHtml(sec.id)}" class="grammar-section">
    <h2>${escapeHtml(sec.label)}</h2>${intro}
${items}
    <p class="grammar-top"><a href="#contents"><span aria-hidden="true">↑ </span>Contents</a></p>
  </section>`;
  }).join('\n');

  return `<nav id="contents" class="grammar-toc" aria-label="Contents">
  <ul>
${toc.join('\n')}
  </ul>
</nav>
<div id="grammar">
${body}
${renderAbbreviations(grammar)}
</div>
`;
}

/**
 * Write the grammar reference page using the supplied page template applier.
 * The build pipeline owns templateApply + assetPrefix so this function stays
 * decoupled from build.js internals.
 *
 * @param {object} params
 * @param {object} params.grammar  parsed grammar.json
 * @param {string} params.languageId  e.g. "latin"
 * @param {string} params.languageName  e.g. "Latin"
 * @param {string} params.outDir  absolute docs path (DOCS_DIR)
 * @param {(tpl: string, vars: Record<string,string>) => string} params.applyTemplate
 * @param {string} params.pageTpl  page.html template content
 */
export const GUIDE_DIR = 'guide';

export async function buildGrammarPage({ grammar, languageId, languageName, outDir, applyTemplate, pageTpl, resolveAgLinks, popoverHost, hasReference }) {
  const subdir = join('_language', languageId, GUIDE_DIR);
  const outPath = join(outDir, subdir, 'index.html');
  await mkdir(join(outDir, subdir), { recursive: true });
  const title = `${languageName} Reader's Guide`;

  // § references open in the popover over the guide (cards.js), like in a text.
  const assetPrefix = '../../../';
  const rawBody = renderGrammarBody(grammar);
  const body = resolveAgLinks && hasReference ? resolveAgLinks(rawBody, assetPrefix) : rawBody.replace(/<a href="ag:[^"]*">([^<]*)<\/a>/g, '$1');
  const breadcrumb = `<nav class="breadcrumb"><a href="../../../index.html">Library</a> › ${escapeHtml(title)}</nav>`;

  // This page is the compact companion to the word popovers; the reference
  // grammar (A&G) is the full prose treatment.
  const refLink = hasReference
    ? ` For the full prose grammar — paradigms, syntax, and worked examples — see the <a href="../reference/index.html">Reference Grammar</a> (after Allen &amp; Greenough).`
    : '';
  const lede = `<p class="grammar-lede">A compact reference for reading the ${escapeHtml(languageName)} texts here: what the grammatical terms in the word popovers mean. Tap a term in any popover to see its entry; for pronunciation, open <strong>Study</strong> in any ${escapeHtml(languageName)} text.${refLink}</p>`;

  const html = applyTemplate(pageTpl, {
    title: escapeHtml(title),
    assetPrefix,
    author: '',
    date: '',
    tags: '',
    breadcrumb,
    body: `<div class="grammar-reference">${lede}${body}</div>${hasReference && popoverHost ? `\n${popoverHost}` : ''}`,
    pagenav: '',
  });
  await writeFile(outPath, html);

  // The guide is listed in the library like a book, and the iOS app opens a
  // book by its nav.json — without one it never renders. One page, no prev/next.
  const htmlPath = `_language/${languageId}/${GUIDE_DIR}/index.html`;
  await writeFile(join(outDir, subdir, 'nav.json'), JSON.stringify({
    pages: [{
      slug: GUIDE_DIR, title, html_path: htmlPath,
      breadcrumbs: [{ title: 'Library', html_path: 'index.html' }],
      prev: null, next: null,
    }],
    uses_latin: false,
  }, null, 2));

  // The guide's old address (the "Latin Grammar Reference") redirects here,
  // keeping its value anchors (#nom) — published links and bookmarks still land.
  const oldDir = join(outDir, '_language', languageId, 'grammar');
  await mkdir(oldDir, { recursive: true });
  await writeFile(join(oldDir, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)} — Reading Room</title>
<meta http-equiv="refresh" content="0; url=../${GUIDE_DIR}/index.html">
<link rel="canonical" href="../${GUIDE_DIR}/index.html">
<script>location.replace('../${GUIDE_DIR}/index.html' + location.hash);</script>
</head>
<body>
<p>Moved to the <a href="../${GUIDE_DIR}/index.html">${escapeHtml(title)}</a>.</p>
</body>
</html>
`);
  return outPath;
}
