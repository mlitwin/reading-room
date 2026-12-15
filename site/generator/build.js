import { promises as fs } from 'node:fs';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import katex from '@vscode/markdown-it-katex';
import { validatePiece, validateNode, validateNotesJson, validateCollection, validateFormula, validateCorrespondence } from './schema.js';
import { buildGlossary } from './build-glossary.js';
import { buildConcordance } from './build-concordance.js';
import { buildGrammarPage } from './build-grammar-page.js';
import { buildMathPages } from './build-math-pages.js';
import { buildReferenceGrammar } from './build-reference-grammar.js';
import { indexReferenceGrammar } from './lib/reference-grammar.js';
import { guideSections } from './lib/grammar-guide.js';
import { katexOptions, failOnMathErrors, tapTaggedFormulas, renderingIndex, taggedFormula } from './lib/math.js';
import { extractFormulas } from './lib/math-formulas.js';
import katexLib from 'katex';
import { emitReferenceNotes } from './build-reference-notes.js';
import { renderPronunciationSection } from './build-pronunciation-section.js';
import { foldRedirects, renderLine, chapterFilename, citeSection } from './build-manuscript-md.js';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const CONTENT_DIR = path.join(ROOT, 'content');
const DOCS_DIR = path.join(ROOT, 'docs');
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const READER_DIR = path.resolve(__dirname, '..', 'reader');
// The reader's one word-button markup (site/reader/latin-token.js), shared
// with cards.js so a page's words and an "In these texts" line can't drift.
const LatinToken = (() => {
  const window = {};
  vm.runInNewContext(fsSync.readFileSync(path.join(READER_DIR, 'latin-token.js'), 'utf8'), { window });
  return window.LatinToken;
})();
const KATEX_DIR = path.join(__dirname, 'node_modules', 'katex', 'dist');
const LANGUAGE_DIR = path.join(CONTENT_DIR, '_language', 'latin');
const CONSOLIDATED_LEXICON = path.join(LANGUAGE_DIR, 'lexicon.json');
const GRAMMAR_JSON = path.join(LANGUAGE_DIR, 'grammar.json');
const REFERENCE_GRAMMAR_JSON = path.join(LANGUAGE_DIR, 'reference-grammar.json');
const PRONUNCIATION_MD = path.join(LANGUAGE_DIR, 'pronunciation.md');
const MACRONS_JSON = path.join(LANGUAGE_DIR, 'macrons.json');

const md = new MarkdownIt({
  // html: true so the Latin-passage book can drop a raw <div class="latin-passage">
  // block straight into its markdown — see renderLatinSpans below. The trust
  // model here is that only the author writes book markdown.
  html: true,
  linkify: true,
  typographer: true,
  highlight: (str, lang) => {
    if (lang && hljs.getLanguage(lang)) {
      try {
        const out = hljs.highlight(str, { language: lang, ignoreIllegals: true }).value;
        return `<pre><code class="hljs language-${escapeAttr(lang)}">${out}</code></pre>`;
      } catch {
        // fall through to plain
      }
    }
    return `<pre><code class="hljs">${md.utils.escapeHtml(str)}</code></pre>`;
  },
});
// Semantic math macros (content/_language/math/macros.json) and strict
// parsing: see lib/math.js.
md.use(katex.default ?? katex, katexOptions());
failOnMathErrors(md);
tapTaggedFormulas(md);

// Inter-doc links + `note:` references. Iterates inline tokens and rewrites
// link_open hrefs (and tags note: links via .meta so the renderer rules
// below can emit popover-button HTML instead of <a>). `note:` references
// also accumulate into `state.env.referencedNotes` so the generator knows
// which popover elements to emit on this page.
// A ## heading's anchor: its words, math and markup dropped, dashes as hyphens
// ("The Hamilton–Jacobi equation" → the-hamilton-jacobi-equation).
function sectionAnchor(heading) {
  return slugifyHeading(heading.replace(/\$[^$]*\$/g, '').replace(/[*_`]/g, '').replace(/[–—]/g, '-'));
}

// Section anchors: on a body page each ## heading gets an id from its text,
// so a link can name a section (page.md#the-flow-as-a-unitary-operator).
md.core.ruler.push('heading_ids', (state) => {
  if (!state.env?.headingIds) return;
  const seen = new Set();
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== 'heading_open' || tokens[i].tag !== 'h2' || tokens[i].attrGet('id')) continue;
    const base = sectionAnchor(tokens[i + 1].content);
    let id = base;
    for (let n = 2; seen.has(id); n++) id = `${base}-${n}`;
    seen.add(id);
    tokens[i].attrSet('id', id);
  }
});

md.core.ruler.push('rewrite_md_links', state => {
  const env = state.env || {};
  for (const token of state.tokens) {
    if (token.type !== 'inline' || !token.children) continue;
    const children = token.children;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.type !== 'link_open') continue;
      const idx = child.attrIndex('href');
      if (idx < 0) continue;
      const href = child.attrs[idx][1];
      if (!href) continue;

      // note: scheme → mark this link as a note reference. guide:X is the
      // same, keyed guide-X: the Reader's Guide entries (pronunciation, grammar
      // categories) that Latin books carry as in-page notes (guideNotesDict),
      // and the math texts' Notation Guide. conv:X, keyed conv-X, is a section
      // of the math texts' Conventions Reference (loadSharedMathNotes).
      const guideMatch = href.match(/^guide:(.+)$/);
      const convMatch = href.match(/^conv:(.+)$/);
      const noteMatch = guideMatch ? [href, `guide-${guideMatch[1]}`]
        : convMatch ? [href, `conv-${convMatch[1]}`]
          : href.match(/^note:(.+)$/);
      if (noteMatch) {
        const key = noteMatch[1];
        // During notes-page extraction the dictionary is still being built
        // (we're parsing the very file that defines the notes), so skip the
        // existence check. Body-page renders run with the dict populated and
        // do enforce it. Cross-note references are validated post-extraction.
        if (!env.deferNoteValidation) {
          if (!env.notesDict || !env.notesDict[key]) {
            throw new Error(guideMatch
              ? `${env.filePath ?? '<unknown>'}: undefined guide entry "${guideMatch[1]}" (guide: links work in Latin books, ids: ${GUIDE_IDS_HINT}; and in math books, from content/_language/math/guide.md).`
              : convMatch
                ? `${env.filePath ?? '<unknown>'}: undefined convention "${convMatch[1]}" (conv: links name a section of content/_language/math/conventions.md).`
                : `${env.filePath ?? '<unknown>'}: undefined note "${key}". Add it to the book's notes page.`);
          }
        }
        child.meta = Object.assign({}, child.meta, { noteKey: key });
        // Mark the matching link_close so the renderer emits </button>.
        let depth = 1;
        for (let j = i + 1; j < children.length; j++) {
          if (children[j].type === 'link_open') depth++;
          else if (children[j].type === 'link_close') {
            depth--;
            if (depth === 0) {
              children[j].meta = Object.assign({}, children[j].meta, { noteKey: key });
              break;
            }
          }
        }
        env.referencedNotes ||= new Set();
        env.referencedNotes.add(key);
        continue;
      }

      // text: scheme → a passage of another text (or this one), previewed in
      // the popover: text:ovid-metamorphoses/1.548-556, text:marvell-hortus/45.
      const textMatch = href.match(/^text:(.+)$/);
      if (textMatch) {
        const passage = resolvePassage(textMatch[1], env.filePath);
        child.meta = Object.assign({}, child.meta, { passageKey: passage.key });
        let depth = 1;
        for (let j = i + 1; j < children.length; j++) {
          if (children[j].type === 'link_open') depth++;
          else if (children[j].type === 'link_close' && --depth === 0) {
            children[j].meta = Object.assign({}, children[j].meta, { passageKey: passage.key });
            break;
          }
        }
        env.referencedPassages ||= new Map();
        env.referencedPassages.set(passage.key, passage);
        continue;
      }

      // Existing inter-doc rewrite: `.md` → `.html`, strip `^\d+-` prefixes.
      if (/^[a-z][a-z0-9+\-.]*:/i.test(href)) continue;
      // A relative link to another source file must resolve: a stale target
      // would otherwise render as a dead link without failing the build.
      const mdTarget = href.match(/^([^?#]+\.md)(?=$|[?#])/);
      if (mdTarget && env.filePath && !mdTarget[1].startsWith('/')) {
        const target = path.resolve(path.dirname(env.filePath), decodeURIComponent(mdTarget[1]));
        if (!fsSync.existsSync(target)) {
          throw new Error(`${env.filePath}: link target "${mdTarget[1]}" does not exist.`);
        }
      }
      const rewritten = href
        .replace(/\.md(?=$|[?#])/, '.html')
        .replace(/(^|\/)\d+-/g, '$1');
      if (rewritten !== href) child.attrs[idx][1] = rewritten;
      // A link into another work opens a preview of the section it names, in
      // the popover, with "Read in <work> →" to go there (crossReference).
      if (mdTarget && env.filePath && !env.inPreview && env.crossReference) {
        const xref = env.crossReference(path.resolve(path.dirname(env.filePath), decodeURIComponent(mdTarget[1])), href.split('#')[1]);
        if (xref) {
          child.meta = Object.assign({}, child.meta, { xrefKey: xref.key });
          let depth = 1;
          for (let j = i + 1; j < children.length; j++) {
            if (children[j].type === 'link_open') depth++;
            else if (children[j].type === 'link_close' && --depth === 0) {
              children[j].meta = Object.assign({}, children[j].meta, { xrefKey: xref.key });
              break;
            }
          }
        }
      }
    }
  }
});

// Override link_open / link_close renderers so note-marked links emit a
// <button popovertarget="note-{key}"> ... </button> instead of <a> ... </a>.
const defaultLinkOpen = md.renderer.rules.link_open
  || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
const defaultLinkClose = md.renderer.rules.link_close
  || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const t = tokens[idx];
  if (t.meta?.noteKey) {
    return `<button class="note-link" type="button" popovertarget="note-${escapeAttr(t.meta.noteKey)}">`;
  }
  if (t.meta?.passageKey) {
    return `<button class="note-link text-link" type="button" popovertarget="${escapeAttr(t.meta.passageKey)}">`;
  }
  if (t.meta?.xrefKey) {
    return `<button class="note-link xref-link" type="button" popovertarget="${escapeAttr(t.meta.xrefKey)}">`;
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};
md.renderer.rules.link_close = (tokens, idx, options, env, self) => {
  if (tokens[idx].meta?.noteKey || tokens[idx].meta?.passageKey || tokens[idx].meta?.xrefKey) return '</button>';
  return defaultLinkClose(tokens, idx, options, env, self);
};

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const escapeAttr = escapeHtml;

// The Reference Grammar's derived index (lib/reference-grammar.js), populated
// in build() when reference-grammar.json is present. Used to resolve `ag:` /
// `ref:` links wherever they appear (piece text, note bodies, guide entries).
let _refIndex = null;

// Rewrite `<a href="ag:N">` / `<a href="ref:ID">` links. `ag:N` cites an A&G
// § number; `ref:ID` is the general form (a § number, an `rr-` section, a
// chapter id `ch-…`, or `contents`). The emitted anchor carries the in-flow
// hook cards.js intercepts — `data-ag` (a section) or `data-ag-toc` (a chapter,
// or "" for the contents) — plus a fallback `href` into the standalone
// Reference Grammar for JS-off. Unknown ids throw, like `note:` refs.
function resolveAgLinks(html, assetPrefix) {
  if (!_refIndex) return html;
  const base = `${assetPrefix}_language/latin/reference/`;
  return html.replace(/href="(ag|ref):([^"]+)"/g, (_, scheme, id) => {
    if (scheme === 'ag' && !/^\d+$/.test(id)) throw new Error(`invalid A&G reference "ag:${id}" (ag: takes a § number; use ref: for other ids)`);
    if (_refIndex.sections.has(id)) {
      return `class="ag-link" data-ag="${escapeAttr(id)}" href="${base}${_refIndex.secToPage.get(id)}.html#sec-${escapeAttr(id)}"`;
    }
    if (scheme === 'ref' && id === 'contents') {
      return `class="ag-link" data-ag-toc="" href="${base}index.html"`;
    }
    const chapter = scheme === 'ref' ? _refIndex.chapterById.get(id) : null;
    if (chapter) return `class="ag-link" data-ag-toc="${escapeAttr(id)}" href="${base}${chapter.slug}.html"`;
    throw new Error(`undefined reference "${scheme}:${id}" (no such section${scheme === 'ref' ? ' or chapter' : ''})`);
  });
}

// Note bodies are rendered once with links relative to the notes page, which
// lives at the book root. When a popover source is injected into a host page
// deeper in the book, those relative hrefs must be shifted up by the host
// page's within-book depth (`prefix` = `../` × depth) so they resolve from the
// host page rather than the notes page. Scheme links (`ag:`, `note:`, `http:`,
// …), in-page anchors, and root-relative hrefs are left untouched — `ag:` links
// are resolved later by resolveAgLinks against the page's assetPrefix, and
// `note:` links have already become popover buttons (no href).
function relocateNoteLinks(htmlStr, prefix) {
  if (!prefix) return htmlStr;
  return htmlStr.replace(/href="([^"]*)"/g, (m, href) => {
    if (!href || /^([a-z][a-z0-9+.\-]*:|#|\/)/i.test(href)) return m;
    return `href="${prefix}${href}"`;
  });
}

function applyTemplate(tpl, vars) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] ?? ''));
}

function formatDate(d) {
  if (!d) return '';
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toISOString().slice(0, 10);
}

async function copyDir(src, dst) {
  await fs.mkdir(dst, { recursive: true });
  for (const entry of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else if (entry.isFile()) await fs.copyFile(s, d);
  }
}

const IMAGE_EXT_RE = /\.(svg|png|jpe?g|webp|gif)$/i;

// Walk `content/` and mirror every image file into `docs/`, stripping the
// `^\d+-` ordering prefix from each path segment so URLs match the slugified
// page tree. Markdown files are not handled here.
async function copyContentImages() {
  async function walk(absSrc, dstSegs) {
    for (const entry of await fs.readdir(absSrc, { withFileTypes: true })) {
      if (entry.name.startsWith('_')) continue;
      const absChild = path.join(absSrc, entry.name);
      if (entry.isDirectory()) {
        await walk(absChild, [...dstSegs, deriveSlug(entry.name)]);
      } else if (entry.isFile() && IMAGE_EXT_RE.test(entry.name)) {
        const dstPath = path.join(DOCS_DIR, ...dstSegs, entry.name);
        await fs.mkdir(path.dirname(dstPath), { recursive: true });
        await fs.copyFile(absChild, dstPath);
      }
    }
  }
  await walk(CONTENT_DIR, []);
}

async function readMarkdownFile(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  const { data, content } = matter(raw);
  return { data, content };
}

async function fileExists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

// Strip ^\d+- prefix from a filename or dirname to derive the slug.
function deriveSlug(name) {
  return name.replace(/\.md$/, '').replace(/^\d+-/, '');
}

// Slugify a heading into a stable note key.
function slugifyHeading(s) {
  return s.toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')   // strip accents
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

// Walk the tokens of the notes page; for each H2, accumulate the tokens that
// follow until the next H2 (or EOF), and render that slice as the note body.
// Returns `{ key → { title, html } }`. Headings collide → build error.
function extractNotes(markdown, absPath, extraKnownSlugs = null, keyPrefix = '') {
  // `deferNoteValidation` tells the link-rewriter to mark note: links but
  // skip the existence check (the dictionary is what we're building). After
  // we have all the headings, we do a single cross-reference validation pass.
  const env = { filePath: absPath, deferNoteValidation: true };
  const tokens = md.parse(markdown, env);
  const notes = {};

  let key = null, title = null, slice = [], sliceRefs = new Set();
  const flush = () => {
    if (!key) return;
    if (notes[key]) {
      throw new Error(`${absPath}: duplicate note key "${key}" (heading "${title}" collides).`);
    }
    notes[key] = {
      title,
      html: md.renderer.render(slice, md.options, env),
      refs: [...sliceRefs],
    };
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading_open' && t.tag === 'h2') {
      flush();
      title = tokens[i + 1].content.trim();
      key = keyPrefix + slugifyHeading(title);
      slice = [];
      sliceRefs = new Set();
      i += 2;   // skip the inline + heading_close
    } else if (key) {
      slice.push(t);
      // Collect note refs from this token's inline children.
      if (t.type === 'inline' && t.children) {
        for (const c of t.children) {
          if (c.type === 'link_open' && c.meta?.noteKey) {
            sliceRefs.add(c.meta.noteKey);
          }
        }
      }
    }
  }
  flush();

  // Cross-reference validation: every key any note references must exist
  // either in this notes page or in extraKnownSlugs (typically grammar.json).
  for (const [k, n] of Object.entries(notes)) {
    for (const ref of n.refs) {
      if (!notes[ref] && !(extraKnownSlugs && extraKnownSlugs.has(ref))) {
        throw new Error(`${absPath}: note "${k}" references undefined note "${ref}".`);
      }
    }
  }
  return notes;
}

// Convert a grammar.json category value's gloss HTML into a popover-ready
// snippet:  <a href="note:X">…</a>  →  <button popovertarget="note-X">…</button>
// This keeps grammar.json a clean reference document (no UI markup in source)
// while letting the runtime treat the gloss as drop-in note content.
function grammarGlossToHtml(gloss) {
  if (!gloss) return '';
  return gloss.replace(
    /<a\s+href="note:([^"]+)">([\s\S]*?)<\/a>/g,
    (_, slug, label) => `<button class="note-link" type="button" popovertarget="note-${escapeAttr(slug)}">${label}</button>`
  );
}

// Convert grammar.json into notesDict shape:
//   { key → { title, html, refs } }
// keyed by every alias that downstream code might use:
//   - value.id              (e.g. "nom")  — what grammar.json glosses link to
//   - slugify(value.label)  (e.g. "nominative") — what PARSE_TOKEN_MAP + notes.md use
//   - value.noteRef         (optional explicit override)
//
// Aliases all point at the same content. `refs` is derived by scanning the
// gloss for note:X links so transitive-closure picks up grammar↔grammar refs.
// "Allen & Greenough: §N, §M" line for a value/term's agRefs, using the `ag:`
// scheme so resolveAgLinks() can rewrite it per consuming page. Empty when no
// agRefs. Appended to popover note HTML so every grammar popover deep-links to
// the reference grammar.
function agRefsNoteHtml(agRefs) {
  if (!Array.isArray(agRefs) || agRefs.length === 0) return '';
  // Emit the bare `ag:` scheme; resolveAgLinks() adds class + data-ag + href.
  const links = agRefs
    .map((id) => `<a href="ag:${escapeAttr(id)}">§${escapeHtml(id)}</a>`)
    .join(', ');
  return `<p class="grammar-agref">Allen &amp; Greenough: ${links}</p>`;
}

function noteRefs(html) {
  return [...html.matchAll(/popovertarget="note-([^"]+)"/g)].map((m) => m[1]);
}

// A category's note: its intro, then its values as links (in the guide's
// order — the home item's values).
function categoryNoteHtml(cat, values) {
  const vals = values.map((v) =>
    `<li>${noteButton(v.id, v.label)}${v.abbrev ? ` <span class="grammar-abbrev">${escapeHtml(v.abbrev)}</span>` : ''}</li>`);
  return grammarGlossToHtml(cat.intro ?? '') + agRefsNoteHtml(cat.agRefs) + `<ul class="guide-list">${vals.join('')}</ul>`;
}

function grammarNotesDict(grammar) {
  if (!grammar || !Array.isArray(grammar.categories)) return {};
  const dict = {};
  const collisions = [];

  function add(key, entry, sourceLabel) {
    if (!key) return;
    if (dict[key] && dict[key]._source !== sourceLabel) {
      collisions.push(`grammar key "${key}" produced by both ${dict[key]._source} and ${sourceLabel}`);
      return;
    }
    if (!dict[key]) dict[key] = entry;
  }

  // A category with an intro is a note too ("case": what case is, and its
  // values), keyed by its id and label slug — glosses link to it.
  const homes = new Map();
  for (const sec of guideSections(grammar)) {
    for (const it of sec.items) if (it.kind === 'category') homes.set(it.cat.id, it.values);
  }
  for (const cat of grammar.categories) {
    if (!cat.intro) continue;
    const html = categoryNoteHtml(cat, homes.get(cat.id) ?? cat.values);
    const entry = { title: cat.label, html, refs: noteRefs(html), _source: `grammar.${cat.id}` };
    add(cat.id, entry, entry._source);
    add(slugifyHeading(cat.label), entry, entry._source);
  }

  for (const cat of grammar.categories) {
    for (const val of cat.values) {
      const html = grammarGlossToHtml(val.gloss) + agRefsNoteHtml(val.agRefs);
      const refs = [];
      const linkRe = /<button[^>]+popovertarget="note-([^"]+)"/g;
      let m;
      while ((m = linkRe.exec(html))) refs.push(m[1]);
      const entry = {
        title: val.label,
        html,
        refs,
        _source: `grammar.${cat.id}.${val.id}`,
      };
      add(val.id, entry, entry._source);
      add(slugifyHeading(val.label), entry, entry._source);
      if (val.noteRef) add(val.noteRef, entry, entry._source);
    }
  }

  // Grammar terms (language-general vocabulary, not parse codes) — same dict
  // shape, keyed by term id and label slug.
  for (const term of grammar.terms ?? []) {
    const html = grammarGlossToHtml(term.gloss) + agRefsNoteHtml(term.agRefs);
    const refs = [];
    const linkRe = /<button[^>]+popovertarget="note-([^"]+)"/g;
    let m;
    while ((m = linkRe.exec(html))) refs.push(m[1]);
    const entry = { title: term.label, html, refs, _source: `grammar.term.${term.id}` };
    add(term.id, entry, entry._source);
    add(slugifyHeading(term.label), entry, entry._source);
  }

  if (collisions.length) {
    console.warn(`grammar.json: ${collisions.length} key collision(s):`);
    for (const c of collisions.slice(0, 5)) console.warn(`  ${c}`);
  }
  return dict;
}

// The Reader's Guide as in-page notes for Latin books, so the reader can open
// it from the text without leaving it (Plans/latin-text-centered-reader-plan.md,
// D2/D4). Keys are `guide-<id>`, reached by `guide:<id>` links and from the
// reading bar's title menu (the collection's Language section):
//   guide-pronunciation   the pronunciation guide
//   guide-grammar         the grammar categories, each → guide-<category id>
//   guide-<category id>   that category's values (→ the grammar-term notes)
//   guide-terms           the general grammar terms
//   guide-notes           this book's editorial notes, as a list
const GUIDE_FIXED_IDS = ['pronunciation', 'grammar', 'terms', 'notes'];
let GUIDE_IDS_HINT = GUIDE_FIXED_IDS.join(', ');

function noteButton(key, label) {
  return `<button class="note-link" type="button" popovertarget="note-${escapeAttr(key)}">${escapeHtml(label)}</button>`;
}

function guideNotesDict({ grammar, pronunciationHtml, editorialNotes }) {
  const dict = {};
  const add = (id, title, html) => {
    const refs = [...html.matchAll(/popovertarget="note-([^"]+)"/g)].map((m) => m[1]);
    dict[`guide-${id}`] = { title, html, refs, _source: `guide.${id}` };
  };
  const categories = grammar?.categories ?? [];
  const terms = grammar?.terms ?? [];
  // The wrapper carries 10-pronunciation.css (table, respelling, IPA fonts).
  if (pronunciationHtml) add('pronunciation', 'Pronunciation', `<div class="pronunciation-guide">${pronunciationHtml}</div>`);
  if (categories.length) {
    // The Grammar entry: the guide's sections, each a run of links —
    // a category opens its guide note, a term or value its own note.
    const sections = guideSections(grammar);
    const link = (it) => {
      if (it.kind === 'term') return it.listed ? [noteButton(it.term.id, it.term.label)] : [];
      if (it.kind === 'values') return it.values.map((v) => noteButton(v.id, v.label));
      return [noteButton(`guide-${it.cat.id}`, it.cat.label)];
    };
    const items = sections.map((sec) => (sec.items.length === 1 && sec.items[0].kind === 'category'
      ? `<li>${noteButton(`guide-${sec.items[0].cat.id}`, sec.label)}</li>`
      : `<li><span class="guide-section">${escapeHtml(sec.label)}</span> ${sec.items.flatMap(link).join(' · ')}</li>`));
    add('grammar', 'Grammar', `<p>The terms the word popovers use, grouped as in a grammar. Tap a category or a term.</p><ul class="guide-list guide-sections">${items.join('')}</ul>`);
    const homes = new Map();
    for (const sec of sections) for (const it of sec.items) if (it.kind === 'category') homes.set(it.cat.id, it.values);
    for (const c of categories) add(c.id, c.label, categoryNoteHtml(c, homes.get(c.id) ?? c.values));
    // Without sections the terms keep their own list.
    if (terms.length && !grammar.sections?.length) {
      add('terms', 'Grammar Terms', `<ul class="guide-list">${terms.map((t) => `<li>${noteButton(t.id, t.label)}</li>`).join('')}</ul>`);
    }
  }
  const editorial = Object.entries(editorialNotes ?? {});
  if (editorial.length) {
    add('notes', 'Notes', `<ul class="guide-list">${editorial.map(([k, n]) => `<li>${noteButton(k, n.title)}</li>`).join('')}</ul>`);
  }
  GUIDE_IDS_HINT = [...GUIDE_FIXED_IDS, ...categories.map((c) => c.id)].join(', ');
  return dict;
}

// A book may also carry its notes as data: `notes.json` beside its index.md,
// `{ key → { title, html } }` (see NotesJsonSchema). Same notesDict shape as
// extractNotes; `note:` links in the HTML become popover buttons, and every
// such reference must resolve within the file or to extraKnownSlugs.
// The mathematical texts' shared notes, in content/_language/math/
// (development/mathematical-physics-unification.md §2):
//   formulary.md    the concepts and formulas, opened by note:X
//   conventions.md  the Conventions Reference, opened by conv:X (keys conv-X)
//   guide.md        the Notation Guide, opened by guide:X (keys guide-X)
// Each has a notes page's shape: one H2 per entry. All three are merged into
// the notes of every book that declares `conventions`, in one namespace with
// each book's own notes, and they may link each other. Links are authored
// relative to the file and rebased here to the book-root convention every
// note follows (relocateNoteLinks shifts them to each host page).
const MATH_SHARED = [
  { id: 'formulary', file: 'formulary.md', prefix: '' },
  { id: 'conventions', file: 'conventions.md', prefix: 'conv-' },
  { id: 'guide', file: 'guide.md', prefix: 'guide-' },
];
const MATH_DIR = path.join(CONTENT_DIR, '_language', 'math');
async function loadSharedMathNotes() {
  const parts = [];
  for (const m of MATH_SHARED) {
    const abs = path.join(MATH_DIR, m.file);
    if (await fileExists(abs)) parts.push({ ...m, abs, ...(await readMarkdownFile(abs)) });
  }
  if (!parts.length) return null;
  // Every key first, so the files can link each other.
  const known = new Set(parts.flatMap((p) => [...p.content.matchAll(/^## (.+)$/gm)].map((h) => p.prefix + slugifyHeading(h[1].trim()))));
  const rebase = (html) => html.replace(/href="\.\.\/\.\.\//g, 'href="../');
  const out = { entries: {} };
  for (const p of parts) {
    const entries = extractNotes(p.content, p.abs, known, p.prefix);
    for (const e of Object.values(entries)) {
      e.html = rebase(e.html);
      e._source = p.id;
    }
    Object.assign(out.entries, entries);
    out[p.id] = {
      title: p.data.title ?? p.id,
      introHtml: rebase(md.render(splitIntro(p.content).intro, { filePath: p.abs, deferNoteValidation: true }).trim()),
      keys: Object.keys(entries),
    };
  }
  return out;
}

// Formula cards: content/_language/math/formulas.json (§2.3 of the plan).
// A formula tagged \fml{id}{…} opens its card: renderings as tabs, how to
// read it aloud, its Formulary entry and the page that develops it. Loaded
// once, each rendering pre-rendered.
const FORMULAS_JSON = path.join(CONTENT_DIR, '_language', 'math', 'formulas.json');
async function loadFormulas() {
  if (!(await fileExists(FORMULAS_JSON))) return {};
  const raw = JSON.parse(await fs.readFile(FORMULAS_JSON, 'utf8'));
  const out = {};
  for (const [id, f] of Object.entries(raw)) {
    if (id.startsWith('_')) continue;
    const where = `${FORMULAS_JSON}: formula "${id}"`;
    validateFormula(where, f);
    const labels = new Set(f.renderings.map((r) => r.label));
    for (const a of f.agree ?? []) {
      for (const l of a.renderings ?? [a.chain]) {
        if (!labels.has(l)) throw new Error(`${where}: agree names "${l}", which is not one of its renderings.`);
      }
    }
    let defined = null;
    if (f.defined) {
      const abs = path.join(CONTENT_DIR, f.defined);
      if (!(await fileExists(abs))) throw new Error(`${where}: defined page ${f.defined} does not exist.`);
      defined = {
        htmlPath: f.defined.replace(/\.md$/, '.html').replace(/(^|\/)\d+-/g, '$1').replace(/\/index\.html$/, '/index.html'),
        title: (await readMarkdownFile(abs)).data.title ?? f.defined,
      };
    }
    const renderings = f.renderings.map((r) => {
      try {
        return {
          ...r,
          html: katexLib.renderToString(r.tex, { ...katexOptions(), displayMode: true }),
          inlineHtml: katexLib.renderToString(r.tex, { ...katexOptions(), displayMode: false }),
        };
      } catch (e) {
        throw new Error(`${where}: rendering "${r.label}" does not parse: ${e.message}`);
      }
    });
    out[id] = { ...f, id, renderings, defined };
  }
  return out;
}

// Symbols with several meanings: content/_language/math/symbols.json, each
// set a card (id sym-<set>) shaped like a formula card, one tab per meaning.
const SYMBOLS_JSON = path.join(CONTENT_DIR, '_language', 'math', 'symbols.json');
async function loadSymbols() {
  if (!(await fileExists(SYMBOLS_JSON))) return {};
  const raw = JSON.parse(await fs.readFile(SYMBOLS_JSON, 'utf8'));
  const out = {};
  for (const [set, s] of Object.entries(raw)) {
    if (set.startsWith('_')) continue;
    const where = `${SYMBOLS_JSON}: symbol "${set}"`;
    if (!s.glyph || !Array.isArray(s.meanings) || !s.meanings.length) throw new Error(`${where}: needs a glyph and meanings.`);
    out[`sym-${set}`] = {
      id: `sym-${set}`,
      glyph: s.glyph,
      title: `The symbol ${s.glyph}`,
      symbol: true,
      renderings: s.meanings.map((m) => {
        if (!m.id || !m.label || !m.tex || !m.text) throw new Error(`${where}: each meaning needs id, label, tex and text.`);
        let html;
        try {
          html = katexLib.renderToString(m.tex, { ...katexOptions(), displayMode: true });
        } catch (e) {
          throw new Error(`${where}: meaning ${m.id} does not parse: ${e.message}`);
        }
        return { label: m.label, meaning: m.id, entry: m.entry, tex: m.tex, html: `${html}<p class="sym-meaning">${md.renderInline(m.text, { filePath: SYMBOLS_JSON })}</p>` };
      }),
    };
  }
  return out;
}

// Set once by build(); renderPage reads it.
let FORMULAS = {};
// formula id → [grid]: the regime grids a formula's card shows.
let REGIMES = new Map();

// Regime grids: content/_language/math/regimes.json (§5.4 of the plan).
const REGIMES_JSON = path.join(CONTENT_DIR, '_language', 'math', 'regimes.json');
async function loadRegimes(formulas) {
  const out = new Map();
  if (!(await fileExists(REGIMES_JSON))) return out;
  const doc = JSON.parse(await fs.readFile(REGIMES_JSON, 'utf8'));
  for (const g of doc.grids ?? []) {
    const where = `${REGIMES_JSON}: grid "${g.id}"`;
    if (!Array.isArray(g.cells) || g.cells.length !== 2 || g.cells.some((row) => !Array.isArray(row) || row.length !== 2)) {
      throw new Error(`${where}: cells must be 2 × 2 (rows c = ∞, c < ∞; columns ħ = 0, ħ ≠ 0).`);
    }
    const grid = { ...g, cells: g.cells.map((row) => row.map((cell) => {
      if (!cell) return null;
      if (!formulas[cell.formula]) throw new Error(`${where}: unknown formula "${cell.formula}".`);
      try {
        return { ...cell, html: katexLib.renderToString(cell.tex, { ...katexOptions(), displayMode: false }) };
      } catch (e) {
        throw new Error(`${where}: cell ${cell.formula} does not parse: ${e.message}`);
      }
    })) };
    for (const row of grid.cells) for (const cell of row) {
      if (!cell) continue;
      const list = out.get(cell.formula) ?? [];
      list.push(grid);
      out.set(cell.formula, list);
    }
  }
  return out;
}

// A card's regime grid: the law in each regime, this one highlighted, the
// others linked to the pages that develop them.
function regimeGridHtml(f, here) {
  return (REGIMES.get(f.id) ?? []).map((g) => {
    const cell = (c) => {
      if (!c) return '<td class="regime-empty">not in these texts</td>';
      if (c.formula === f.id) return `<td class="regime-here" aria-current="true">${c.html}</td>`;
      const target = FORMULAS[c.formula].defined;
      return `<td>${target ? `<a href="${escapeAttr(relativeFrom(here, target.htmlPath))}">${c.html}</a>` : c.html}</td>`;
    };
    return `<table class="regime-grid">
<caption>${escapeHtml(g.title)}</caption>
<thead><tr><th></th><th scope="col">ħ = 0</th><th scope="col">ħ ≠ 0</th></tr></thead>
<tbody>
<tr><th scope="row">c = ∞</th>${cell(g.cells[0][0])}${cell(g.cells[0][1])}</tr>
<tr><th scope="row">c &lt; ∞</th>${cell(g.cells[1][0])}${cell(g.cells[1][1])}</tr>
</tbody>
</table>`;
  }).join('\n');
}
// htmlPath → [{ side, entry }]: the correspondences each page shows.
let CORRESPONDENCES = new Map();

// Classical and quantum, side by side: content/_language/math/
// correspondences.json (§5 of the plan). Each entry names a page of the
// tensor book (`classical`) and of the quantum book (`quantum`), or one of
// them for a `breaks` entry. Both pages show it as a closed disclosure row.
const CORRESPONDENCES_JSON = path.join(CONTENT_DIR, '_language', 'math', 'correspondences.json');
async function loadCorrespondences() {
  const out = new Map();
  if (!(await fileExists(CORRESPONDENCES_JSON))) return out;
  const doc = JSON.parse(await fs.readFile(CORRESPONDENCES_JSON, 'utf8'));
  const seen = new Set();
  for (const raw of doc.correspondences ?? []) {
    const where = `${CORRESPONDENCES_JSON}: correspondence "${raw.id}"`;
    const c = validateCorrespondence(where, raw);
    if (seen.has(c.id)) throw new Error(`${where}: duplicate id.`);
    seen.add(c.id);
    const ends = {};
    for (const side of ['classical', 'quantum']) {
      if (!c[side]) continue;
      const abs = path.join(CONTENT_DIR, c[side]);
      if (!(await fileExists(abs))) throw new Error(`${where}: ${side} page ${c[side]} does not exist.`);
      ends[side] = {
        htmlPath: c[side].replace(/\.md$/, '.html').replace(/(^|\/)\d+-/g, '$1'),
        title: (await readMarkdownFile(abs)).data.title ?? c[side],
      };
    }
    let bridgeHtml = '';
    if (c.bridge) {
      // A two-sided bridge (classical ⟼ quantum, or ⟷ for an analogue) is
      // set vertically, classical on top, so it fits a phone.
      const parts = c.bridge.split(/\\;?\\longmapsto\\;?|\\quad\\longleftrightarrow\\quad/);
      const arrow = /longleftrightarrow/.test(c.bridge) ? '\\Big\\updownarrow' : '\\Big\\downarrow';
      const tex = parts.length === 2
        ? `\\begin{gathered} ${parts[0].trim()} \\\\ ${arrow} \\\\ ${parts[1].trim()} \\end{gathered}`
        : c.bridge;
      try {
        bridgeHtml = katexLib.renderToString(tex, { ...katexOptions(), displayMode: true });
      } catch (e) {
        throw new Error(`${where}: bridge does not parse: ${e.message}`);
      }
    }
    const entry = { ...c, ends, bridgeHtml, textHtml: md.renderInline(c.text, { filePath: CORRESPONDENCES_JSON }) };
    for (const side of Object.keys(ends)) {
      const list = out.get(ends[side].htmlPath) ?? [];
      list.push({ side, entry });
      out.set(ends[side].htmlPath, list);
    }
  }
  return out;
}

// What each kind is called from each side.
const CORRESPONDENCE_LEAD = {
  classical: { quantizes: 'Quantized', limit: 'The quantum statement', analogue: 'Analogue', breaks: 'No quantum counterpart' },
  quantum: { quantizes: 'Quantizes', limit: 'Classical limit', analogue: 'Analogue', breaks: 'No classical counterpart' },
};

// A page's correspondence row: "In quantum mechanics" on the classical side,
// "The classical side" on the quantum side.
function correspondencesHtml(here) {
  const mine = CORRESPONDENCES.get(here);
  if (!mine?.length) return '';
  const bySide = { classical: [], quantum: [] };
  for (const m of mine) bySide[m.side].push(m.entry);
  const rows = [];
  for (const side of ['classical', 'quantum']) {
    const entries = bySide[side];
    if (!entries.length) continue;
    const other = side === 'classical' ? 'quantum' : 'classical';
    const items = entries.map((e) => {
      const there = e.ends[other];
      const link = there ? ` <a class="correspondence-link" href="${escapeAttr(relativeFrom(here, there.htmlPath))}">${escapeHtml(there.title)} →</a>` : '';
      return `<li class="correspondence" data-kind="${e.kind}">
<p class="correspondence-lead">${CORRESPONDENCE_LEAD[side][e.kind]}</p>
${e.bridgeHtml}
<p>${e.textHtml}${link}</p>
</li>`;
    }).join('\n');
    const label = side === 'classical' ? 'In quantum mechanics' : 'The classical side';
    rows.push(`<details class="secondary" data-kind="${other}">
<summary>${label}</summary>
<ul class="correspondences">
${items}
</ul>
</details>`);
  }
  return rows.join('\n');
}

// The page's notation switch (Dirac | wave function): two buttons, the
// book's first notation pressed until the reader's stored choice applies.
const NOTATION_LABEL = { dirac: 'Dirac', 'wave-function': 'Wave function' };
function notationSwitchHtml(notations) {
  const buttons = notations.map((n, i) => `<button type="button" class="notation-choice" data-notation="${n}" aria-pressed="${i === 0}">${NOTATION_LABEL[n]}</button>`).join('');
  return `<div class="notation-switch" role="group" aria-label="Notation" data-default="${notations[0]}">${buttons}</div>\n`;
}

// A rendering in another convention says so above the formula, linking the
// Conventions Reference section that compares them.
const CONVENTION_LINE = {
  signature: { 'mostly-minus': ['In the signature (+, −, −, −), as in Landau–Lifshitz and particle physics.', 'conv-signature'] },
  symplectic: { 'abraham-marsden': ["With Abraham–Marsden's sign, ω = dq ∧ dp.", 'conv-symplectic-form'] },
};
const conventionKeys = (r) => Object.entries(r.convention ?? {}).map(([k, v]) => CONVENTION_LINE[k][v][1]);
function conventionLine(r) {
  return Object.entries(r.convention ?? {}).map(([k, v]) => {
    const [text, key] = CONVENTION_LINE[k][v];
    return `<p class="fml-convention">${escapeHtml(text)} <button class="note-link" type="button" popovertarget="note-${key}">Compare</button></p>`;
  }).join('');
}

// A formula's card, as a note source the popover opens (cards.js).
function formulaCardHtml(f, here, notesDict) {
  const tabs = f.renderings.length > 1
    ? `<div class="fml-tabs" role="tablist" aria-label="${f.symbol ? 'Meanings' : 'Ways to write it'}">${f.renderings.map((r, i) =>
      `<button class="fml-tab${i ? '' : ' active'}" type="button" role="tab" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-fml-tab="${i}">${escapeHtml(r.label)}</button>`).join('')}</div>`
    : '';
  const panels = f.renderings.map((r, i) =>
    `<div class="fml-panel" role="tabpanel" aria-label="${escapeAttr(r.label)}" data-fml-panel="${i}"${i ? ' hidden' : ''}>${conventionLine(r)}${r.html}${
      f.symbol && r.entry && notesDict?.[r.entry] ? `<p class="fml-see">See <button class="note-link" type="button" popovertarget="note-${escapeAttr(r.entry)}">${escapeHtml(notesDict[r.entry].title)}</button>.</p>` : ''}${
      r.say ? `<p class="fml-say"><span class="fml-say-label">Read as</span> “${escapeHtml(r.say)}”</p>` : ''}</div>`).join('\n');
  const entry = f.entry && notesDict?.[f.entry]
    ? `See <button class="note-link" type="button" popovertarget="note-${escapeAttr(f.entry)}">${escapeHtml(notesDict[f.entry].title)}</button>.`
    : '';
  const developed = f.defined && f.defined.htmlPath !== here
    ? `Developed in <a href="${escapeAttr(relativeFrom(here, f.defined.htmlPath))}">${escapeHtml(f.defined.title)}</a>.`
    : '';
  return `<aside hidden id="note-fml-${escapeAttr(f.id)}" class="note-popover-source fml-card" data-label="${escapeAttr(f.title)}">
  <h3 class="note-title">${escapeHtml(f.title)}</h3>
  ${tabs}
  ${panels}
  ${entry || developed ? `<p class="fml-see">${[entry, developed].filter(Boolean).join(' ')}</p>` : ''}
  ${regimeGridHtml(f, here)}
</aside>`;
}

// The markdown before a notes page's first H2.
function splitIntro(content) {
  const at = content.search(/^## /m);
  return { intro: at < 0 ? content : content.slice(0, at) };
}

async function loadJsonNotes(pieceAbsDir, extraKnownSlugs = null) {
  const file = path.join(pieceAbsDir, 'notes.json');
  if (!(await fileExists(file))) return null;
  const data = validateNotesJson(file, JSON.parse(await fs.readFile(file, 'utf8')));
  const notes = {};
  for (const [key, { title, html }] of Object.entries(data)) {
    const refs = [...html.matchAll(/<a\s+href="note:([^"]+)">/g)].map(m => m[1]);
    notes[key] = { title, html: grammarGlossToHtml(html), refs };
  }
  for (const [k, n] of Object.entries(notes)) {
    for (const ref of n.refs) {
      if (!notes[ref] && !(extraKnownSlugs && extraKnownSlugs.has(ref))) {
        throw new Error(`${file}: note "${k}" references undefined note "${ref}".`);
      }
    }
  }
  return notes;
}

// Follow note→note references from a starting set, returning every key
// reachable. Used to decide which popover elements to emit on a page.
function transitiveNoteClosure(directRefs, notesDict) {
  const visited = new Set();
  const queue = [...directRefs];
  while (queue.length > 0) {
    const key = queue.shift();
    if (visited.has(key)) continue;
    visited.add(key);
    const note = notesDict[key];
    if (note?.refs) for (const ref of note.refs) queue.push(ref);
  }
  return visited;
}

// The Latin lexicon: content/_language/latin/lexicon.json, the one source of
// truth for every Latin text (a lemma is the same card wherever it occurs).
// Loaded once per build; a book's `vocabulary/` directory may overlay cards a
// single text truly needs privately (none today — see latin-support.md).
let _sharedLexicon = null;
let _consolidatedLexiconDoc = null;
async function loadSharedLexicon() {
  if (_sharedLexicon !== null) return _sharedLexicon;
  const raw = await fs.readFile(CONSOLIDATED_LEXICON, 'utf8');
  let doc;
  try {
    doc = JSON.parse(raw);
  } catch (err) {
    throw new Error(`${CONSOLIDATED_LEXICON}: invalid JSON — ${err.message}`, { cause: err });
  }
  const out = {};
  for (const lemma of doc.lemmata) {
    out[lemma.id] = lemma;
  }
  _consolidatedLexiconDoc = doc;
  _sharedLexicon = out;
  return out;
}

// Per-piece vocabulary lookup. Returns `{ lemma → cardData }` with the shared
// lexicon as the base and any per-book `vocabulary/*.json` overlaid on top
// (so an Ovid-specific card wins over the shared one). Returns the shared
// lexicon directly when no per-book overrides exist.
async function loadVocabulary(pieceAbsDir) {
  const shared = await loadSharedLexicon();
  const vocabDir = path.join(pieceAbsDir, 'vocabulary');
  if (!(await fileExists(vocabDir))) return shared;
  const out = { ...shared };
  for (const entry of await fs.readdir(vocabDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const raw = await fs.readFile(path.join(vocabDir, entry.name), 'utf8');
    let card;
    try {
      card = JSON.parse(raw);
    } catch (err) {
      throw new Error(`vocabulary/${entry.name}: invalid JSON — ${err.message}`, { cause: err });
    }
    const key = card.id || entry.name.replace(/\.json$/, '');
    out[key] = card;
  }
  return out;
}

// Card HTML is rendered at runtime by cards.js from assets/lexicon.json.
// All parse-token maps and card-rendering functions live in cards.js.

// Rewrite each `<span data-matches="...">word</span>` inside a
// `.latin-passage` block into a popover-button for the primary lemma.
// `data-matches` syntax is `"lemma1:parse1,parse2;lemma2:parse3"` —
// the primary lemma is the first one listed; remaining lemmas become "also-
// matches" chips inside the popover. The parse list per lemma is every cell
// of that lemma's paradigm the surface form could fill, regardless of which
// reading is "right" in the passage (the card is a study tool, not an
// answer key). All referenced lemmas accumulate into `referenced` so their
// card popovers get emitted on this page.
const LATIN_SPAN_RE = /<span\s+([^>]*?)data-matches="([^"]*)"([^>]*)>([\s\S]*?)<\/span>/g;
function parseMatches(matchesStr) {
  // → [{ lemma, parses: [..] }, ...] in source order
  return matchesStr.split(';').map(chunk => {
    const i = chunk.indexOf(':');
    if (i < 0) return { lemma: chunk.trim(), parses: [] };
    return {
      lemma: chunk.slice(0, i).trim(),
      parses: chunk.slice(i + 1).split(',').map(s => s.trim()).filter(Boolean),
    };
  }).filter(m => m.lemma);
}

// Extract { book, chapter } from a chapter filename ("book1-01.md"). Returns
// null for anything else — body pages without the convention don't get
// data-token-id (the concordance only covers chapter-formatted texts).
const CHAPTER_FILE_RE = /(?:^|\/)book(\d+)-(\w+)\.md$/;
function chapterLocFromPath(filePath) {
  const m = CHAPTER_FILE_RE.exec(filePath || '');
  return m ? { book: m[1], chapter: m[2] } : null;
}

function renderLatinSpans(html, vocabDict, referenced, filePath) {
  if (!vocabDict) return html;
  const loc = chapterLocFromPath(filePath);
  let spanIndex = 0;
  return html.replace(LATIN_SPAN_RE, (full, _pre, matchesStr, _post, inner) => {
    const matches = parseMatches(matchesStr);
    if (matches.length === 0) return full;
    for (const m of matches) {
      if (!vocabDict[m.lemma]) {
        throw new Error(`${filePath}: undefined id "${m.lemma}". Add an entry with id="${m.lemma}" to content/_language/latin/lexicon.json.`);
      }
      referenced.add(m.lemma);
    }
    // Carry the default-reading inputs through to the button: Stanza's ✓ and
    // the editorial selection with its provenance (the reader's default-tab
    // precedence is editor > stanza > parser; provenance is never displayed).
    const carry = (name) => {
      const m = (_pre + _post).match(new RegExp(`${name}="([^"]*)"`));
      return m ? m[1] : '';
    };
    spanIndex += 1;
    // data-token-id is the concordance handle. Format mirrors build-concordance.js
    // exactly: b{book}-{chapter}-{ordinal:03d}. Only emitted for chapter-formatted
    // files; other pages omit the attribute and lose the concordance feature
    // (currently nothing relies on it at runtime, so absence is harmless).
    return LatinToken.tokenButton({
      inner,
      matches: matchesStr,
      stanza: carry('data-stanza'),
      selectedLemma: carry('data-selected-lemma'),
      selectedBy: carry('data-selected-by'),
      tokenId: loc ? `b${loc.book}-${loc.chapter}-${String(spanIndex).padStart(3, '0')}` : '',
    });
  });
}

// Ordering: numeric-prefix first by number, then non-prefixed by name.
function compareEntries(a, b) {
  const am = a.match(/^(\d+)-/);
  const bm = b.match(/^(\d+)-/);
  if (am && bm) return parseInt(am[1], 10) - parseInt(bm[1], 10);
  if (am && !bm) return -1;
  if (!am && bm) return 1;
  return a.localeCompare(b);
}

// htmlPath rules: kind='leaf' → segs.join('/') + '.html'
//                 kind='node' → segs.join('/') + '/index.html'
function htmlPathFor(node) {
  if (node.kind === 'leaf') return node.pathSegments.join('/') + '.html';
  return node.pathSegments.join('/') + '/index.html';
}

function assetPrefixFor(htmlPath) {
  const slashes = (htmlPath.match(/\//g) || []).length;
  return slashes === 0 ? './' : '../'.repeat(slashes);
}

// Walk content/ and build the in-memory tree. Returns an array of top-level
// pieces (kind='leaf' for single docs, kind='node' for books).
async function loadPieces() {
  const out = [];
  const entries = await fs.readdir(CONTENT_DIR, { withFileTypes: true });
  // `_`-prefixed entries are shared resources (e.g. `_language/`), not books.
  const names = entries.map(e => e.name).filter(n => !n.startsWith('_')).sort(compareEntries);
  for (const name of names) {
    const entry = entries.find(e => e.name === name);
    const abs = path.join(CONTENT_DIR, name);
    if (entry.isFile() && name.endsWith('.md')) {
      const slug = deriveSlug(name);
      const info = await readMarkdownFile(abs);
      validatePiece(abs, info.data);
      out.push({
        kind: 'leaf',
        slug,
        front: info.data,
        content: info.content,
        absPath: abs,
        parent: null,
        children: [],
        pathSegments: [slug],
      });
    } else if (entry.isDirectory()) {
      const idx = path.join(abs, 'index.md');
      if (!(await fileExists(idx))) {
        console.warn(`Skipping ${name}/: no index.md`);
        continue;
      }
      const slug = deriveSlug(name);
      const node = await buildNode(abs, slug, [slug], null, true);
      out.push(node);
    }
  }
  return out;
}

// Collections: content/_collections/<id>.md, each grouping related books
// (works) with shared study material. Membership is stated on both sides — the
// manifest lists its works, each work's index.md names its collection — and
// must agree. Returns { id → { id, title, summary, intro_html, works, study } }
// with works resolved to { slug, title, html_path } in manifest order.
async function loadCollections(pieces) {
  const dir = path.join(CONTENT_DIR, '_collections');
  const out = {};
  if (await fileExists(dir)) {
    for (const name of (await fs.readdir(dir)).filter((n) => n.endsWith('.md')).sort()) {
      const abs = path.join(dir, name);
      const info = await readMarkdownFile(abs);
      const front = validateCollection(abs, info.data);
      const id = name.replace(/\.md$/, '');
      const works = front.works.map((slug) => {
        const piece = pieces.find((p) => p.slug === slug && p.kind === 'node');
        if (!piece) throw new Error(`${abs}: work "${slug}" is not a book in content/.`);
        if (piece.front.collection !== id) {
          throw new Error(`${abs}: lists "${slug}", but its index.md does not say \`collection: ${id}\`.`);
        }
        for (const key of front.requires ?? []) {
          if (piece.front[key] === undefined) throw new Error(`${piece.absPath}: works in collection "${id}" must declare \`${key}\` in front matter.`);
        }
        return {
          slug,
          title: piece.front.title,
          short_title: piece.front.short_title ?? piece.front.title,
          author: piece.front.author ?? null,
          summary: piece.front.summary ?? '',
          html_path: htmlPathFor(piece),
        };
      });
      out[id] = {
        id,
        html_path: `${id}/index.html`,
        title: front.title,
        summary: front.summary ?? '',
        intro_html: md.render(info.content.trim(), { filePath: abs }).trim(),
        works,
        study: front.study ?? [],
        menu: front.menu ?? [],
      };
      for (const sec of out[id].menu) {
        for (const it of sec.items) {
          if (it.work && !works.some((w) => w.slug === it.work)) {
            throw new Error(`${abs}: menu item work "${it.work}" is not one of the collection's works.`);
          }
        }
      }
    }
  }
  for (const piece of pieces) {
    const id = piece.front.collection;
    if (!id) continue;
    if (!out[id]) throw new Error(`${piece.absPath}: collection "${id}" has no manifest content/_collections/${id}.md.`);
    if (!out[id].works.some((w) => w.slug === piece.slug)) {
      throw new Error(`${piece.absPath}: names collection "${id}", which does not list it among its works.`);
    }
  }
  return out;
}

async function buildNode(absDir, slug, pathSegments, parent, isPieceRoot) {
  const idx = path.join(absDir, 'index.md');
  const info = await readMarkdownFile(idx);
  if (isPieceRoot) validatePiece(idx, info.data);
  else validateNode(idx, info.data);

  const node = {
    kind: 'node',
    slug,
    front: info.data,
    content: info.content,
    absPath: idx,
    parent,
    children: [],
    pathSegments,
  };

  const entries = await fs.readdir(absDir, { withFileTypes: true });
  const names = entries
    .map(e => e.name)
    .filter(n => n !== 'index.md')
    .sort(compareEntries);

  for (const name of names) {
    const entry = entries.find(e => e.name === name);
    const childAbs = path.join(absDir, name);
    if (entry.isFile() && name.endsWith('.md')) {
      const cslug = deriveSlug(name);
      const cinfo = await readMarkdownFile(childAbs);
      validateNode(childAbs, cinfo.data);
      node.children.push({
        kind: 'leaf',
        slug: cslug,
        front: cinfo.data,
        content: cinfo.content,
        absPath: childAbs,
        parent: node,
        children: [],
        pathSegments: [...pathSegments, cslug],
      });
    } else if (entry.isDirectory()) {
      const childIdx = path.join(childAbs, 'index.md');
      if (await fileExists(childIdx)) {
        const cslug = deriveSlug(name);
        const child = await buildNode(childAbs, cslug, [...pathSegments, cslug], node, false);
        node.children.push(child);
      }
    }
  }

  // Sibling slug collision check.
  const seen = new Set();
  for (const c of node.children) {
    if (seen.has(c.slug)) {
      throw new Error(`Slug collision in ${absDir}: two children resolve to slug "${c.slug}". Rename one.`);
    }
    seen.add(c.slug);
  }

  return node;
}

function linearize(root) {
  const out = [];
  (function visit(n) { out.push(n); for (const c of n.children) visit(c); })(root);
  return out;
}

function inheritedField(node, field) {
  let cur = node;
  while (cur) {
    if (cur.front[field] != null && cur.front[field] !== '') return cur.front[field];
    cur = cur.parent;
  }
  return null;
}

// Breadcrumbs are docs-root-relative; for HTML rendering we'll convert to
// page-relative. nav.json keeps the docs-root-relative form for iOS.
function breadcrumbsForRootRelative(node) {
  const crumbs = [{ title: 'Library', html_path: 'index.html' }];
  let cur = node.parent;
  const chain = [];
  while (cur) {
    chain.unshift({ title: cur.front.title, html_path: htmlPathFor(cur) });
    cur = cur.parent;
  }
  return crumbs.concat(chain);
}

// Convert a docs-root-relative URL to a path-relative URL from `fromHtmlPath`.
function relativeFrom(fromHtmlPath, toHtmlPath) {
  const fromDir = path.posix.dirname('/' + fromHtmlPath);
  const toAbs = '/' + toHtmlPath;
  const rel = path.posix.relative(fromDir, toAbs);
  return rel || './';
}

function structureFor(node) {
  const base = {
    slug: node.slug,
    title: node.front.title,
    html_path: htmlPathFor(node),
  };
  if (node.children.length > 0) {
    base.items = node.children.map(structureFor);
  }
  return base;
}

// A text with episode headings (manuscript `episodes`: Ovid's Lactantian
// fabulae) lists its pages under them. An episode rarely begins at a page's
// first verse, so each heading is its own row, linked to its rubric on the
// page where it begins, holding the pages that begin inside it — an episode
// that starts and ends within one page holds none.
export function byEpisode(items, byPath) {
  if (!items.some((it) => byPath.get(it.html_path)?.episodes)) return items;
  const out = [];
  let group = null;
  for (const it of items) {
    const p = byPath.get(it.html_path) ?? {};
    if (p.notes) { out.push(it); continue; }
    const eps = [...(p.episodes ?? [])].sort((a, b) => a.line - b.line);
    const open = (ep, href) => {
      group = {
        html_path: href, episode: true, lang: 'la', items: [],
        title: `${ep.book ? `${ep.book}.` : ''}${ep.numeral}. ${ep.title}`,
        ...(ep.english ? { sub: ep.english } : {}),
      };
      out.push(group);
    };
    if (eps[0] && p.lines && eps[0].line === p.lines[0]) open(eps.shift(), it.html_path);
    (group ? group.items : out).push(it);
    for (const ep of eps) open(ep, `${it.html_path}#episode-${ep.line}`);
  }
  return out;
}

function navJsonFor(bookRoot) {
  const lin = linearize(bookRoot);
  return {
    pages: lin.map((n, i) => {
      const prev = lin[i - 1];
      const next = lin[i + 1];
      return {
        slug: n.slug,
        title: n.front.title,
        ...(n.front.locator ? { locator: n.front.locator } : {}),
        ...(n.front.lines ? { lines: n.front.lines } : {}),
        ...(n.front.episodes ? { episodes: n.front.episodes } : {}),
        ...(n.front.notes ? { notes: true } : {}),
        html_path: htmlPathFor(n),
        breadcrumbs: breadcrumbsForRootRelative(n),
        prev: prev ? { title: prev.front.title, html_path: htmlPathFor(prev) } : null,
        next: next ? { title: next.front.title, html_path: htmlPathFor(next) } : null,
      };
    }),
  };
}

function renderPrevNextHtml(node, navPages) {
  const entry = navPages.find(p => p.html_path === htmlPathFor(node));
  if (!entry || (!entry.prev && !entry.next)) return '';
  const here = htmlPathFor(node);
  const left = entry.prev
    ? `<a class="prev" href="${escapeAttr(relativeFrom(here, entry.prev.html_path))}"><span class="dir">←</span> <span class="title">${escapeHtml(entry.prev.title)}</span></a>`
    : '<span class="prev placeholder"></span>';
  const right = entry.next
    ? `<a class="next" href="${escapeAttr(relativeFrom(here, entry.next.html_path))}"><span class="title">${escapeHtml(entry.next.title)}</span> <span class="dir">→</span></a>`
    : '<span class="next placeholder"></span>';
  return `<nav class="page-nav">${left}${right}</nav>`;
}

// ── Reading bar: title and contents (Plans/unified-latin-reading-plan.md)
// One compact bar, sticky at the top of every page of every book, with two
// controls — the same two the iOS app has, split by subject:
//   - the **title** ("Metamorphoses ⌄"): the library around this text —
//     Library, its collection, and the collection's sections from its manifest
//     (`menu`: its texts, its language help…). Places navigate; language help
//     opens in the popover.
//   - **contents** ("1.450–477 ☰"): this text — About this text and Notes
//     (in the popover), then its contents and passages, the current one
//     marked. Deep books nest.
// ‹ › step through the book between them. Both open a <dialog>; every control
// is a plain link first. reading.js opens the dialogs and hides the bar while
// the reader scrolls down.
function barIcon(d) {
  return `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// Where the page is, as the contents control shows it: a passage's lines
// without the work's name ("Met. 1.450–477" → "1.450–477"); else the part of
// the book it sits in ("Tensors", "Book III") — the page's own title is its
// heading just below. `title` marks a name, which may ellipsize.
function barPlace(node) {
  const loc = (node.front.locator ?? '').split(' · ')[0].replace(/^[^\d]*/, '');
  if (loc) return { text: loc, title: false };
  if (!node.parent) return { text: 'Contents', title: false };
  if (node.front.notes) return { text: 'Notes', title: false };
  let part = node;
  while (part.parent && part.parent.parent) part = part.parent;
  return { text: part.front.title, title: true };
}

// The book the page belongs to, as the bar names it.
function barWork(root, collection) {
  const fromCollection = collection?.works.find((w) => w.slug === root.slug);
  return fromCollection ?? {
    slug: root.slug,
    title: root.front.title,
    short_title: root.front.short_title ?? root.front.title,
    html_path: htmlPathFor(root),
  };
}

// This text's own matter, first in its contents: the About note, and the
// notes — the Latin books' popover list (guide-notes) or the book's notes
// page. Also carried in nav.json (`this_text`) for the iOS contents sheet.
function thisTextRows({ notesDict, notesPath, here }) {
  const rows = [];
  if (notesDict?.['about-this-text']) rows.push({ note: 'about-this-text', label: 'About this text' });
  if (notesDict?.['guide-notes']) rows.push({ note: 'guide-notes', label: 'Notes' });
  else if (notesPath && notesPath !== here) rows.push({ page: notesPath, label: 'Notes' });
  return rows;
}

// A collection menu item's label (guide entries take their note's title).
function menuItemLabel(it, notesDict) {
  return it.title ?? (it.guide ? notesDict?.[`guide-${it.guide}`]?.title : null) ?? it.guide ?? it.ref ?? '';
}

const closeIcon = 'M5 5l10 10M15 5 5 15';
const navHead = (title) => `<div class="nav-head">
    <p class="nav-title">${escapeHtml(title)}</p>
    <button class="bar-btn nav-close" type="button" aria-label="Close">${barIcon(closeIcon)}</button>
  </div>`;

function renderReadingBar({ node, root, navPages, collection, notesDict, notesPath }) {
  const here = htmlPathFor(node);
  const rel = (p) => escapeAttr(relativeFrom(here, p));
  const work = barWork(root, collection);
  const entry = navPages.find((p) => p.html_path === here) ?? {};
  const place = barPlace(node);
  const hasPages = navPages.length > 1;
  const step = (to, cls, label, icon) => (to
    ? `<a class="bar-btn ${cls}" href="${rel(to.html_path)}" aria-label="${escapeAttr(`${label}: ${to.title}`)}">${barIcon(icon)}</a>`
    : `<span class="bar-btn ${cls}" aria-hidden="true">${barIcon(icon)}</span>`);
  // `aria-current` on the row for this page / this work.
  const current = (yes, kind = 'page') => (yes ? ` aria-current="${kind}"` : '');

  // ── The title: the library around this text.
  const workRow = (w) => `<li><a href="${rel(w.html_path)}"${current(w.slug === work.slug, 'true')}>
      <span class="nav-item-title">${escapeHtml(w.title)}</span>${w.slug === work.slug
        ? '<span class="nav-item-sub">reading</span>'
        : `<span class="continue nav-item-sub" data-work="${escapeAttr(w.slug)}" hidden>continue: <span class="continue-title"></span></span>`}
    </a></li>`;
  const menuRow = (it) => {
    const label = escapeHtml(menuItemLabel(it, notesDict));
    if (it.guide) {
      if (!notesDict?.[`guide-${it.guide}`]) throw new Error(`content/_collections/${collection.id}.md: menu guide entry "${it.guide}" doesn't exist on ${here}.`);
      return `<li><button class="note-link nav-lookup" type="button" popovertarget="note-guide-${escapeAttr(it.guide)}"><span class="nav-item-title">${label}</span>${it.desc ? `<span class="nav-item-sub">${escapeHtml(it.desc)}</span>` : ''}</button></li>`;
    }
    if (it.ref) return `<li><a class="nav-lookup" href="ref:${escapeAttr(it.ref)}"><span class="nav-item-title">${label}</span>${it.desc ? `<span class="nav-item-sub">${escapeHtml(it.desc)}</span>` : ''}</a></li>`;
    if (it.page) return `<li><a href="${rel(it.page)}"><span class="nav-item-title">${label}</span></a></li>`;
    if (it.works) return collection.works.map(workRow).join('\n');
    return workRow(collection.works.find((w) => w.slug === it.work));
  };
  const up = `<ul class="nav-list">
    <li><a href="${rel('index.html')}"><span class="nav-item-title">Library</span></a></li>
    ${collection ? `<li><a href="${rel(collection.html_path)}"><span class="nav-item-title">${escapeHtml(collection.title)}</span></a></li>` : ''}
  </ul>`;
  const sections = (collection?.menu ?? []).map((sec) => `<p class="nav-section">${escapeHtml(sec.title)}</p>
  <ul class="nav-list">
${sec.items.map(menuRow).join('\n')}
  </ul>`).join('\n');
  const libraryMenu = `<dialog class="navigator nav-library" aria-label="${escapeAttr(`${work.short_title}: library`)}" tabindex="-1" autofocus>
  ${navHead(work.title)}
  ${up}
  ${sections}
</dialog>`;

  // ── Contents: this text.
  const own = thisTextRows({ notesDict, notesPath, here }).map((r) => (r.note
    ? `<li><button class="note-link nav-lookup" type="button" popovertarget="note-${escapeAttr(r.note)}"><span class="nav-item-title">${escapeHtml(r.label)}</span></button></li>`
    : `<li><a href="${rel(r.page)}"><span class="nav-item-title">${escapeHtml(r.label)}</span></a></li>`)).join('\n');
  const byPath = new Map(navPages.map((p) => [p.html_path, p]));
  const holds = (it) => it.html_path === here || (it.items ?? []).some(holds);
  const row = (it, label) => {
    const p = byPath.get(it.html_path) ?? {};
    const sub = it.sub ?? p.locator;
    return `<a href="${rel(it.html_path)}"${current(it.html_path === here)}>
      <span class="nav-item-title"${it.lang ? ` lang="${it.lang}"` : ''}>${escapeHtml(label ?? it.title)}</span>${sub ? `<span class="nav-item-sub">${escapeHtml(sub)}</span>` : ''}
    </a>`;
  };
  // A notes page is reached from This text, not listed among the pages.
  const tree = (items) => items.filter((it) => !byPath.get(it.html_path)?.notes).map((it) => {
    const cls = it.episode ? ' class="nav-branch nav-episode"' : ' class="nav-branch"';
    if (it.items?.length) {
      return `<li${cls}><details${holds(it) ? ' open' : ''}><summary>${row(it)}</summary><ol class="nav-list">${tree(it.items)}</ol></details></li>`;
    }
    return `<li${it.episode ? ' class="nav-episode"' : ''}>${row(it)}</li>`;
  }).join('\n');
  const structure = structureFor(root);
  structure.items = byEpisode(structure.items ?? [], byPath);
  const contents = (own || hasPages) ? `<dialog class="navigator nav-contents" aria-label="${escapeAttr(`${work.title}: contents`)}" tabindex="-1" autofocus>
  ${navHead(work.title)}
  ${own ? `<ul class="nav-list nav-own">\n${own}\n  </ul>` : ''}
  ${hasPages ? `<ol class="nav-list">
<li>${row(structure, 'Contents')}</li>
${tree(structure.items ?? [])}
  </ol>` : ''}
</dialog>` : '';

  // ── The bar.
  const title = `<a class="bar-title" href="${rel(collection ? collection.html_path : 'index.html')}" data-navigator="library" aria-label="${escapeAttr(`${work.short_title} — library`)}"><span class="bar-work">${escapeHtml(work.short_title)}</span>${barIcon('M6 8l4 4 4-4')}</a>`;
  const contentsBtn = contents
    ? `<a class="bar-contents" href="${rel(work.html_path)}" data-navigator="contents" aria-label="${escapeAttr(`${place.text} — contents`)}"><span class="bar-lines${place.title ? ' bar-place-title' : ''}">${escapeHtml(place.text)}</span>${barIcon('M4 6h12M4 10h12M4 14h12')}</a>`
    : '';
  const bar = `<nav class="reading-bar" aria-label="Reading">
  ${title}
  <span class="bar-spacer"></span>
  ${hasPages ? step(entry.prev, 'bar-prev', 'Previous', 'M12.5 4.5 7 10l5.5 5.5') : ''}
  ${contentsBtn}
  ${hasPages ? step(entry.next, 'bar-next', 'Next', 'M7.5 4.5 13 10l-5.5 5.5') : ''}
</nav>`;
  return [bar, libraryMenu, contents].filter(Boolean).join('\n');
}

// ── Passages: `text:` links (Plans/unified-latin-reading-plan.md, B4)
// Every text with a manuscript.latin.json can be cited by line:
// [label](text:<work>/<lines>), lines "548-556", "1.548-556" (book 1), "45".
// The link opens a *passage* entry in the popover — the cited Latin, every
// word tappable, its locator, and "Read in context →" to the line on its page —
// so another text is reachable without leaving this one. Unknown texts or
// lines, and ranges longer than PASSAGE_MAX, are build errors. Each page a
// passage cites gets an "Echoed in" row pointing back (TEXT_ECHOES).
const PASSAGE_MAX = 40;
let TEXT_INDEX = new Map();   // work slug → { slug, cite, lines: Map(n → line), sections }
let TEXT_ECHOES = new Map();  // cited page html_path → [{ node, passage }]

async function loadTextIndex(pieces) {
  const out = new Map();
  for (const piece of pieces) {
    if (piece.kind !== 'node') continue;
    const ms = path.join(path.dirname(piece.absPath), 'manuscript.latin.json');
    if (!(await fileExists(ms))) continue;
    const doc = JSON.parse(await fs.readFile(ms, 'utf8'));
    out.set(piece.slug, {
      slug: piece.slug,
      cite: doc.cite ?? '{lines}',
      lines: new Map(doc.lines.map((l) => [l.n, l])),
      sections: doc.sections.filter((s) => s.line_range),
    });
  }
  return out;
}

function resolvePassage(spec, filePath) {
  const m = spec.match(/^([a-z0-9-]+)\/(?:(\d+)\.)?(\d+)(?:-(\d+))?$/);
  if (!m) throw new Error(`${filePath}: bad text: link "text:${spec}" (want text:<work>/<lines>, e.g. text:ovid-metamorphoses/1.548-556).`);
  const [, slug, book = '1', a0, b0] = m;
  const text = TEXT_INDEX.get(slug);
  if (!text) throw new Error(`${filePath}: text:${spec} — no Latin text "${slug}".`);
  const a = Number(a0);
  const b = Number(b0 ?? a0);
  const nums = [...text.lines.keys()].filter((n) => n >= a && n <= b && text.lines.get(n).section.split('.')[0] === book);
  if (!text.lines.has(a) || !text.lines.has(b) || b < a) {
    throw new Error(`${filePath}: text:${spec} — ${slug} has no line ${!text.lines.has(a) ? a : b}${b < a ? ' (range runs backwards)' : ''}.`);
  }
  if (nums.length > PASSAGE_MAX) throw new Error(`${filePath}: text:${spec} — ${nums.length} lines; cite at most ${PASSAGE_MAX}.`);
  const section = text.sections.find((s) => s.path.split('.')[0] === book && s.line_range[0] <= a && a <= s.line_range[1]);
  return {
    key: `passage-${slug}-${book}-${a}-${b}`,
    slug,
    lines: nums.sort((x, y) => x - y),
    locator: citeSection(text.cite, { path: `${book}.00`, line_range: [a, b] }),
    page: `${slug}/${chapterFilename(section.path).replace(/\.md$/, '.html')}`,
    anchor: `l${a}`,
  };
}

// The hidden source a passage entry renders from (a note source, so the
// popover's note machinery shows it): the lines as tappable words, no anchors.
function passageSourceHtml(passage, here, vocabDict, referencedLemmas) {
  const text = TEXT_INDEX.get(passage.slug);
  const verse = passage.lines.map((n) =>
    `<span class="verse-line" data-n="${n}">${renderLine(text.lines.get(n))}</span>`).join('\n');
  const latin = renderLatinSpans(`<div class="latin-passage passage-preview">\n${verse}\n</div>`, vocabDict, referencedLemmas, null);
  const href = `${relativeFrom(here, passage.page)}#${passage.anchor}`;
  return `<aside hidden id="${escapeAttr(passage.key)}" class="note-popover-source passage-source" data-label="${escapeAttr(passage.locator)}">
  <h3 class="note-title">${escapeHtml(passage.locator)}</h3>
  ${latin}
  <p class="passage-go"><a href="${escapeAttr(href)}">Read in context →</a></p>
</aside>`;
}

// A link opening something in place is a <button>, which the browser lays out
// as an inline-block: a line may break between it and the punctuation
// touching it, stranding "(" at the end of a line or ")" at the start of
// the next. Keep that punctuation with the link (the link's own words still
// wrap: .nobr > .note-link in 04-popover.css).
function keepPunctuationWithLinks(html) {
  return html.replace(/([(\[“‘]?)(<button class="note-link[^"]*"[^>]*>(?:(?!<\/?button)[\s\S])*<\/button>)([)\]”’.,;:!?]*)/g,
    (all, open, button, close) => (open || close ? `<span class="nobr">${open}${button}${close}</span>` : all));
}

// ── Cross references: links into another work (development/ux-standards.md)
// A relative link from one work's page to another work's page doesn't leave
// the text: it opens a preview of the section it names (#anchor, a ## heading
// of the target), or the page's opening if it names none, in the popover, with
// "Read in <work> →" to go there. NODES_BY_PATH maps each source file to its node.
let NODES_BY_PATH = new Map();

function bookOf(node) {
  let root = node;
  while (root.parent) root = root.parent;
  return root;
}

// The markdown of one ## section of a page, or its opening (before the first
// ##, else the first section), without the heading itself.
function previewSection(content, anchor) {
  const body = content.replace(/^---\n[\s\S]*?\n---\n/, '');
  const parts = body.split(/^(?=## )/m);
  if (anchor) {
    for (const part of parts) {
      const m = part.match(/^## (.+)\n/);
      if (m && sectionAnchor(m[1]) === anchor) return { title: m[1].trim(), md: part.slice(m[0].length) };
    }
    return null;
  }
  const opening = parts[0].startsWith('## ') ? '' : parts[0];
  if (opening.trim()) return { title: null, md: opening };
  const m = parts[0].match(/^## (.+)\n/);
  return m ? { title: m[1].trim(), md: parts[0].slice(m[0].length) } : { title: null, md: '' };
}

function xrefSourceHtml(xref, here, env) {
  const { node, anchor, section } = xref;
  const target = htmlPathFor(node);
  let html = md.render(section.md, { ...env, filePath: node.absPath, inPreview: true, headingIds: false });
  // Relative URLs were written from the target page; make them relative to this one.
  html = html.replace(/(href|src)="(?![a-z][a-z0-9+.-]*:|#|\/)([^"]+)"/gi, (_, attr, url) =>
    `${attr}="${relativeFrom(here, path.posix.normalize(path.posix.join(path.posix.dirname(target), url)))}"`);
  // The work's short name: its title without the subtitle.
  const book = bookOf(node).front.title.split(' — ')[0];
  const where = node.parent ? node.front.title : book;
  const heading = section.title ?? where;
  const href = relativeFrom(here, target) + (anchor ? `#${anchor}` : '');
  return `<aside hidden id="${escapeAttr(xref.key)}" class="note-popover-source xref-source" data-label="${escapeAttr(heading.replace(/\$[^$]*\$/g, '').trim() || where)}">
  <p class="xref-where">${escapeHtml(book)}${section.title && node.parent ? ` · ${escapeHtml(where)}` : ''}</p>
  <h3 class="note-title">${md.renderInline(heading, { ...env, inPreview: true })}</h3>
  ${html}
  <p class="passage-go"><a href="${escapeAttr(href)}">Read in ${escapeHtml(book)} →</a></p>
</aside>`;
}

// Pre-pass: every text: link in every page, so a cited page can say where it
// is echoed before the citing page has been rendered.
function collectEchoes(pieces) {
  const out = new Map();
  for (const piece of pieces) {
    if (piece.kind !== 'node') continue;
    for (const node of linearize(piece)) {
      for (const m of node.content.matchAll(/\]\(text:([^)\s]+)\)/g)) {
        const passage = resolvePassage(m[1], node.absPath);
        if (!out.has(passage.page)) out.set(passage.page, []);
        const list = out.get(passage.page);
        if (!list.some((e) => e.node === node)) list.push({ node, passage });
      }
    }
  }
  return out;
}

// A cited page's "Echoed in" row: each citing page, as a passage of its own
// lines (or a plain link where the citing page has none).
function echoesHtml(here, env) {
  const echoes = TEXT_ECHOES.get(here);
  if (!echoes?.length) return '';
  const items = echoes.map(({ node }) => {
    const from = node.front.locator ? node.front.locator.split(' · ')[0] : node.front.title;
    const lines = node.front.lines;
    const work = node.pathSegments[0];
    if (Array.isArray(lines) && TEXT_INDEX.has(work)) {
      const back = resolvePassage(`${work}/${lines[0]}-${lines[1]}`, node.absPath);
      if (back.lines.length <= PASSAGE_MAX) {
        env.referencedPassages ||= new Map();
        env.referencedPassages.set(back.key, back);
        return `<li><button class="note-link text-link" type="button" popovertarget="${escapeAttr(back.key)}">${escapeHtml(from)}</button> <span class="echo-title">${escapeHtml(node.front.title)}</span></li>`;
      }
    }
    return `<li><a href="${escapeAttr(relativeFrom(here, htmlPathFor(node)))}">${escapeHtml(from)}</a> <span class="echo-title">${escapeHtml(node.front.title)}</span></li>`;
  }).join('\n');
  return `<details class="secondary" data-kind="echoes">
<summary>Echoed in</summary>
<ul class="echoes">
${items}
</ul>
</details>`;
}

// The single popover host. Persistent chrome — a control row (home, prev/next
// within the current context, close) over a breadcrumb of the steps taken
// (filled by cards.js) — wraps a `.popover-body` whose innerHTML is replaced on
// each navigation. Exported for the guide page, which hosts popovers too.
// Header icons: one 20×20 stroke drawing each, so the three buttons share a
// size, weight, and optical centre (text glyphs ‹ › × sit at different heights
// in the text face).
function popoverIcon(d) {
  return `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function popoverHostHtml() {
  return `<aside id="popover-host" popover>
  <div class="popover-chrome">
    <button class="popover-btn popover-prev" type="button" disabled aria-label="Previous">${popoverIcon('M12.5 4.5 7 10l5.5 5.5')}</button>
    <button class="popover-btn popover-next" type="button" disabled aria-label="Next">${popoverIcon('M7.5 4.5 13 10l-5.5 5.5')}</button>
    <nav class="popover-crumbs" aria-label="Where you are"></nav>
    <button class="popover-btn popover-close" type="button" popovertarget="popover-host" popovertargetaction="hide" aria-label="Close">${popoverIcon('M5 5l10 10M15 5 5 15')}</button>
  </div>
  <div class="popover-body"></div>
</aside>`;
}

function renderPage(pageTpl, { node, navPages, isStandaloneLeaf, notesDict, isNotesPage, vocabDict, studyPage, collection, notesPath = null }) {
  // The book this page belongs to (its root node; a single-page piece is its
  // own root), for the reading bar and the hub.
  let root = node;
  while (root.parent) root = root.parent;
  const title = node.front.title;
  const author = inheritedField(node, 'author') ?? '';
  const date = formatDate(inheritedField(node, 'date'));
  const tags = Array.isArray(node.front.tags) ? node.front.tags : [];

  // The render env lets the link-rewriter rule check note keys against the
  // book's dictionary, reject `note:` references on the notes page itself,
  // and accumulate referenced keys for popover emission below.
  // Which notations each tagged formula on this page is shown in.
  let notationsOnPage = null;
  const pageNotations = () => {
    if (notationsOnPage) return notationsOnPage;
    notationsOnPage = new Map();
    for (const f of extractFormulas(node.content)) {
      const tag = taggedFormula(f.tex);
      const card = tag && FORMULAS[tag.id];
      if (!card) continue;
      const n = card.renderings[renderingIndex(card, tag.body)]?.notation;
      if (!n) continue;
      if (!notationsOnPage.has(tag.id)) notationsOnPage.set(tag.id, new Set());
      notationsOnPage.get(tag.id).add(n);
    }
    return notationsOnPage;
  };
  const env = {
    filePath: node.absPath,
    headingIds: !isNotesPage,
    notesDict: notesDict || {},
    isNotesPage: !!isNotesPage,
    referencedNotes: new Set(),
    // A tagged formula (\fml): which of its entry's renderings it shows.
    formulaTab(id, body, meaning) {
      const f = FORMULAS[id];
      if (!f) throw new Error(`${node.absPath}: undefined ${meaning ? 'symbol set' : 'formula'} "${id.replace(/^sym-/, '')}". Add it to content/_language/math/${meaning ? 'symbols' : 'formulas'}.json.`);
      if (meaning) {
        const i = f.renderings.findIndex((r) => r.meaning === meaning);
        if (i < 0) throw new Error(`${node.absPath}: symbol ${f.glyph} has no meaning "${meaning}" in symbols.json.`);
        return i;
      }
      const i = renderingIndex(f, body);
      if (i < 0) throw new Error(`${node.absPath}: formula "${id}" shows none of its renderings in formulas.json: $${body}$`);
      return i;
    },
    // A link to a page of another work: its preview (null within this work).
    crossReference(targetAbs, anchor) {
      const target = NODES_BY_PATH.get(targetAbs) ?? NODES_BY_PATH.get(path.join(targetAbs, 'index.md'));
      if (!target || bookOf(target) === root) return null;
      const section = previewSection(target.content, anchor);
      if (!section) throw new Error(`${node.absPath}: link to ${path.relative(CONTENT_DIR, target.absPath)}#${anchor}: no ## section with that anchor.`);
      const key = `xref-${htmlPathFor(target).replace(/\.html$/, '').replace(/[^a-z0-9]+/gi, '-')}${anchor ? `-${anchor}` : ''}`;
      env.referencedXrefs ||= new Map();
      env.referencedXrefs.set(key, { key, node: target, anchor, section });
      return { key };
    },
    // The same formula in the book's other notation, when it offers a choice
    // and the page doesn't already show that notation itself.
    formulaAlternative(id, tab, display) {
      const offered = inheritedField(node, 'conventions')?.notations;
      const f = FORMULAS[id];
      const shown = f.renderings[tab].notation;
      if (!offered || !shown || !offered.includes(shown)) return null;
      if ((pageNotations().get(id)?.size ?? 0) > 1) return null;
      const j = f.renderings.findIndex((r) => r.notation && r.notation !== shown && offered.includes(r.notation));
      if (j < 0) return null;
      const r = f.renderings[j];
      return { shown, notation: r.notation, tab: j, html: display ? r.html : r.inlineHtml };
    },
  };
  let body = md.render(node.content, env);
  // Previews of the other works' sections this page links to. Rendered with
  // this page's env, so their notes and formula cards come along.
  if (env.referencedXrefs?.size) {
    const here = htmlPathFor(node);
    body += '\n<div class="note-popovers xref-sources">\n' + [...env.referencedXrefs.values()]
      .map((x) => xrefSourceHtml(x, here, env)).join('\n') + '\n</div>';
  }
  if (env.notationsUsed?.size > 1) body = notationSwitchHtml(inheritedField(node, 'conventions').notations) + body;
  // Each tagged formula's card, and the Formulary entry it links.
  const formulaIds = [...(env.referencedFormulas ?? [])];
  for (const id of formulaIds) {
    const entry = FORMULAS[id].entry;
    if (entry && notesDict?.[entry]) env.referencedNotes.add(entry);
    for (const r of FORMULAS[id].renderings) if (r.entry && notesDict?.[r.entry]) env.referencedNotes.add(r.entry);
    for (const r of FORMULAS[id].renderings) {
      for (const key of conventionKeys(r)) {
        if (!notesDict?.[key]) throw new Error(`${node.absPath}: formula "${id}" names a convention whose entry ${key} isn't on this page's notes.`);
        env.referencedNotes.add(key);
      }
    }
  }

  body = keepPunctuationWithLinks(body);

  // Latin-passage cards: rewrite `<span data-lemma=...>` to popover buttons,
  // accumulate referenced lemmas, emit one `<aside popover>` per lemma below.
  const referencedLemmas = new Set();
  body = renderLatinSpans(body, vocabDict, referencedLemmas, node.absPath);

  // Pages that cite this one (text: links elsewhere), then the passage
  // sources every text: link on this page opens.
  const pagePath = htmlPathFor(node);
  body += echoesHtml(pagePath, env);
  body += correspondencesHtml(pagePath);
  if (env.referencedPassages?.size) {
    body += '\n<div class="note-popovers passage-sources">\n' + [...env.referencedPassages.values()]
      .map((p) => passageSourceHtml(p, pagePath, vocabDict, referencedLemmas)).join('\n') + '\n</div>';
  }

  // When the page has Latin spans, cards.js will render card HTML at runtime
  // from assets/lexicon.json. Those cards reference grammar notes via
  // popovertarget="note-{key}" buttons. Pre-include the full notesDict so
  // every grammar term is available in the DOM when a card is rendered.
  // Every page of a Latin book (studyPage) does the same: the title menu's
  // language help opens the guide, from which any grammar note is reachable.
  if ((referencedLemmas.size > 0 || studyPage) && notesDict) {
    for (const key of Object.keys(notesDict)) env.referencedNotes.add(key);
  }
  // The contents' This text rows, and the title menu's language help, must
  // have their notes on the page.
  for (const r of thisTextRows({ notesDict, notesPath, here: htmlPathFor(node) })) {
    if (r.note) env.referencedNotes.add(r.note);
  }
  for (const sec of collection?.menu ?? []) {
    for (const it of sec.items) if (it.guide) env.referencedNotes.add(`guide-${it.guide}`);
  }

  // Emit hidden note-source asides for all reachable notes (body-text refs
  // plus the grammar notes added above). Note hrefs are authored relative to
  // the notes page (book root); shift them to this host page's depth.
  if (env.referencedNotes.size > 0 && notesDict) {
    const noteHostPath = htmlPathFor(node);
    const notePrefix = '../'.repeat(Math.max(0, (noteHostPath.match(/\//g) || []).length - 1));
    const reachable = transitiveNoteClosure(env.referencedNotes, notesDict);
    const popovers = [...reachable].map(key => {
      const n = notesDict[key];
      if (!n) return '';
      const noteId = `note-${escapeAttr(key)}`;
      return `<aside hidden id="${noteId}" class="note-popover-source" data-label="${escapeAttr(n.title)}">
  <h3 class="note-title">${escapeHtml(n.title)}</h3>
  ${relocateNoteLinks(n.html, notePrefix)}
</aside>`;
    }).filter(Boolean).join('\n');
    if (popovers) body += `\n<div class="note-popovers">\n${popovers}\n</div>`;
  }
  if (formulaIds.length) {
    const here = htmlPathFor(node);
    body += `\n<div class="note-popovers formula-cards">\n${formulaIds.map((id) => formulaCardHtml(FORMULAS[id], here, notesDict)).join('\n')}\n</div>`;
  }
  // The single popover host — see popoverHostHtml. Every book page has one:
  // the reading bar's hub opens in it.
  body += `\n${popoverHostHtml()}`;

  const here = htmlPathFor(node);
  const assetPrefix = assetPrefixFor(here);

  // Resolve `ag:N` deep links (in piece text and emitted note popovers) now
  // that we know this page's assetPrefix.
  body = resolveAgLinks(body, assetPrefix);

  // Every book reads under the reading bar — its title and contents replace
  // the site header, the breadcrumb, and the Study pill.
  const readingBar = resolveAgLinks(renderReadingBar({ node, root, navPages, collection, notesDict, notesPath }), assetPrefix);
  const prevNextHtml = isStandaloneLeaf ? '' : renderPrevNextHtml(node, navPages);

  // Attribution footer: the piece's (inherited) credit line plus this page's
  // own source link. Required on every page for CC BY-licensed text.
  const attribution = inheritedField(node, 'attribution');
  const source = node.front.source;
  const attributionParts = [
    attribution ? md.renderInline(attribution, { filePath: node.absPath }) : '',
    source ? `Source: <a href="${escapeAttr(source)}">${escapeHtml(source)}</a>` : '',
  ].filter(Boolean);
  const attributionHtml = attributionParts.length
    ? `<footer class="piece attribution">${attributionParts.map(p => `<p>${p}</p>`).join('')}</footer>`
    : '';

  // Latin books keep the header to the reading: a passage (any page below the
  // book's index) shows its title and locator, no byline; the index names
  // the poet only. The date and tags are the library's business.
  const isLatinBook = !!studyPage;
  const isPassage = isLatinBook && !!node.parent;
  const locator = isPassage && node.front.locator
    ? `    <div class="locator"><span class="locator-text">${escapeHtml(node.front.locator)}</span></div>\n` : '';
  const showMeta = !isLatinBook;
  const tagsHtml = showMeta ? tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('') : '';
  // Pronunciation default for the Latin popovers; the reader's own toggle is
  // remembered per book (scope = the book's slug).
  // A string is fixed (no choice on the card); a list is a choice, the first
  // the default.
  const pron = inheritedField(node, 'latin_pronunciation') ?? 'classical';
  const pronChoices = Array.isArray(pron) ? pron : [pron];
  // A work in a collection: reading.js records this page as the reader's place
  // in it (the collection page offers "continue reading").
  const work = node.pathSegments[0];
  const workMeta = inheritedField(node, 'collection')
    ? `<meta name="reading-work" content="${escapeAttr(work)}" data-collection="${escapeAttr(inheritedField(node, 'collection'))}" data-path="${escapeAttr(here)}" data-title="${escapeAttr(title)}">\n`
    : '';
  return applyTemplate(pageTpl, {
    workMeta,
    readingBar,
    latinPronunciation: pronChoices[0],
    latinPronunciationChoices: pronChoices.join(' '),
    latinPronunciationScope: escapeAttr(node.pathSegments[0]),
    title: escapeHtml(title),
    headerClass: isPassage ? ' passage' : '',
    locator,
    author: isPassage ? '' : escapeHtml(author),
    date: showMeta ? escapeHtml(date) : '',
    tags: tagsHtml,
    body,
    assetPrefix,
    pagenav: prevNextHtml,
    attribution: attributionHtml,
  });
}

// A moved page's old URL: an immediate redirect (meta refresh keeps the
// #fragment), canonical to the new place, not indexed.
function redirectStubHtml(to) {
  const href = escapeAttr(to);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved — Reading Room</title>
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${href}">
<link rel="canonical" href="${href}">
</head>
<body><p>This page has moved: <a href="${href}">continue reading</a>.</p></body>
</html>
`;
}

// A collection's page (docs/<id>/index.html): its introduction, its works —
// each with a "continue reading" link that reading.js fills from the reader's
// last page in that work — and its study pages.
function renderCollectionPage(pageTpl, c) {
  const works = c.works.map((w) => `<li class="work">
  <h2><a href="../${escapeAttr(w.html_path)}">${escapeHtml(w.title)}</a></h2>
  ${w.summary ? `<p class="summary">${escapeHtml(w.summary)}</p>` : ''}
  <p class="continue" data-work="${escapeAttr(w.slug)}" hidden><a href="../${escapeAttr(w.html_path)}">Continue reading: <span class="continue-title"></span></a></p>
</li>`).join('\n');
  const study = c.study.map((st) =>
    `<li><a href="../${escapeAttr(st.html_path)}">${escapeHtml(st.title)}</a></li>`).join('\n');
  const body = `<div class="collection-intro">${c.intro_html}</div>
<ul class="works">
${works}
</ul>
${study ? `<h2 class="collection-study-head">Study</h2>\n<ul class="collection-study">\n${study}\n</ul>` : ''}`;
  return applyTemplate(pageTpl, {
    title: escapeHtml(c.title),
    headerClass: ' collection',
    body,
    assetPrefix: '../',
    breadcrumb: '<nav class="breadcrumb"><a href="../index.html">Library</a><span class="sep">›</span><span class="here">' + escapeHtml(c.title) + '</span></nav>',
    latinPronunciation: '',
  });
}

function renderLibraryListHtml(entries, collections = []) {
  // Collections first, each listing its works; then the pieces in no
  // collection, newest first.
  const grouped = collections.map((c) => `    <li class="piece collection">
      <h2><a href="./${escapeAttr(c.html_path)}">${escapeHtml(c.title)}</a></h2>
      ${c.summary ? `<p class="summary">${escapeHtml(c.summary)}</p>` : ''}
      <ul class="collection-works">${c.works.map((w) =>
        `<li><a href="./${escapeAttr(w.html_path)}">${escapeHtml(w.title)}</a></li>`).join('')}</ul>
    </li>`).join('\n');
  const loose = entries.filter((e) => !e.collection);
  return (grouped ? grouped + '\n' : '') + loose.map(e => {
    const tags = e.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');
    const meta = [
      e.author ? `<span class="author">${escapeHtml(e.author)}</span>` : '',
      e.date ? `<time>${escapeHtml(e.date)}</time>` : '',
      tags ? `<span class="tags">${tags}</span>` : '',
    ].filter(Boolean).join('');
    return `    <li class="piece">
      <h2><a href="./${escapeAttr(e.html_path)}">${escapeHtml(e.title)}</a></h2>
      <div class="meta">${meta}</div>
      ${e.summary ? `<p class="summary">${escapeHtml(e.summary)}</p>` : ''}
    </li>`;
  }).join('\n');
}

// Collect every per-book vocabulary/ overlay card, keyed by id. These are the
// text-specific lemmas (e.g. Marvell's Hortus vocabulary) that aren't in the
// shared consolidated lexicon; they must reach the runtime lexicon asset so
// their popovers render.
// The runtime lexicon asset (docs/assets/lexicon.json) is a single global
// id→card map — there is no per-book namespace at runtime. Two books that
// define the same id would otherwise collide silently (last-writer-wins,
// filesystem-order-dependent), and a book's card can shadow a shared-lexicon
// card for *every* page. To keep the flat map sound we require overlay ids to
// be globally consistent: an id may be defined by at most one book (unless the
// definitions are byte-identical), and must not shadow a *different* shared
// card. Genuinely shared vocabulary should be promoted into the consolidated
// lexicon rather than duplicated per book.
async function collectVocabularyOverlays(sharedLexicon) {
  const out = {};
  const source = {};   // id → "book/vocabulary/file.json" (for error messages)
  const entries = await fs.readdir(CONTENT_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const vocabDir = path.join(CONTENT_DIR, entry.name, 'vocabulary');
    if (!(await fileExists(vocabDir))) continue;
    for (const f of await fs.readdir(vocabDir, { withFileTypes: true })) {
      if (!f.isFile() || !f.name.endsWith('.json')) continue;
      const rel = `${entry.name}/vocabulary/${f.name}`;
      const raw = await fs.readFile(path.join(vocabDir, f.name), 'utf8');
      let card;
      try {
        card = JSON.parse(raw);
      } catch (err) {
        throw new Error(`${rel}: invalid JSON — ${err.message}`, { cause: err });
      }
      const id = card.id || f.name.replace(/\.json$/, '');
      if (out[id] && JSON.stringify(out[id]) !== raw && JSON.stringify(out[id]) !== JSON.stringify(card)) {
        throw new Error(`vocabulary id collision: "${id}" is defined differently by ${source[id]} and ${rel}. Overlay ids share one global namespace — rename one or promote the lemma to the shared lexicon.`);
      }
      if (sharedLexicon && sharedLexicon[id] && JSON.stringify(sharedLexicon[id]) !== JSON.stringify(card)) {
        throw new Error(`vocabulary id "${id}" (${rel}) shadows a different shared-lexicon entry. The runtime lexicon is a single flat map, so this override would leak into every book — rename it or edit the shared lexicon instead.`);
      }
      out[id] = card;
      source[id] = rel;
    }
  }
  return out;
}

// Every word token's default reading (the editor's selection, else its
// primary lemma), by text and line: { lemma: { work: [n, …] } }. Enclitics
// (-que, -ve) are left out: their lists would be the whole text.
async function collectOccurrences() {
  const out = {};
  for (const name of (await fs.readdir(CONTENT_DIR)).sort()) {
    const ms = path.join(CONTENT_DIR, name, 'manuscript.latin.json');
    if (name.startsWith('_') || !(await fileExists(ms))) continue;
    const work = deriveSlug(name);
    for (const line of JSON.parse(await fs.readFile(ms, 'utf8')).lines) {
      for (const t of line.tokens) {
        if (t.kind !== 'word' || t.pos_hint === 'enclitic') continue;
        const lemma = t.selected_lemma_id || t.lemma_id;
        if (!lemma) continue;
        const lines = ((out[lemma] ||= {})[work] ||= []);
        if (lines[lines.length - 1] !== line.n) lines.push(line.n);
      }
    }
  }
  for (const byWork of Object.values(out)) for (const ns of Object.values(byWork)) ns.sort((a, b) => a - b);
  return out;
}

// latin-texts.json (+ .js for file://): each text's name, citation pattern,
// pages, and its lines as tokens — what a card's "In these texts" entry shows
// for a line (tappable, as on the page), with "Read in context".
async function emitTextsAsset(pieces) {
  const works = {};
  for (const [slug, text] of TEXT_INDEX) {
    const piece = pieces.find((p) => p.slug === slug);
    const pages = text.sections.map((s) => ({
      book: s.path.split('.')[0],
      lines: s.line_range,
      html_path: `${slug}/${chapterFilename(s.path).replace(/\.md$/, '.html')}`,
    }));
    // Each line as tokens the reader renders with LatinToken.renderLine:
    // words [surface, matches, stanza?, selectedLemma?, selectedBy?], the rest
    // strings (runs of space collapsed).
    const lines = {};
    for (const [n, line] of text.lines) {
      const toks = [];
      for (const t of line.tokens) {
        if (t.kind === 'word') {
          const w = [t.surface, t.__data_matches ?? `${t.lemma_id}:${(t.parses ?? []).join(',')}`,
            t.stanza ?? '', t.selected_lemma_id ?? '', t.selected_by ?? ''];
          while (w.length > 2 && !w[w.length - 1]) w.pop();
          toks.push(w);
        } else {
          const s = (t.kind === 'punct' ? t.text : (t.text ?? ' ')).replace(/\s+/g, ' ');
          if (typeof toks[toks.length - 1] === 'string') toks[toks.length - 1] = (toks[toks.length - 1] + s).replace(/\s+/g, ' ');
          else toks.push(s);
        }
      }
      while (typeof toks[0] === 'string' && !toks[0].trim()) toks.shift();
      lines[n] = toks;
    }
    works[slug] = {
      title: piece?.front.title ?? slug,
      short_title: piece?.front.short_title ?? piece?.front.title ?? slug,
      cite: text.cite,
      pages,
      lines,
    };
  }
  const json = JSON.stringify({ works });
  await fs.writeFile(path.join(DOCS_DIR, 'assets', 'latin-texts.json'), json + '\n');
  await fs.writeFile(path.join(DOCS_DIR, 'assets', 'latin-texts.js'), 'window.__readingRoomTexts=' + json + ';\n');
}

async function buildLexiconJson() {
  const shared = await loadSharedLexicon();
  const lexicon = { ...shared, ...(await collectVocabularyOverlays(shared)) };
  // The popover pronounces the tapped form, so each runtime card carries the
  // macronized spellings of its attested forms (site/latin/macronize_forms.py).
  // Runtime-only: the returned lexicon stays as authored.
  const macrons = (await fileExists(MACRONS_JSON))
    ? JSON.parse(await fs.readFile(MACRONS_JSON, 'utf8')) : {};
  // …and where it occurs in the texts ({ work: [line, …] }), for the card's
  // "In these texts" (B5); the lines themselves are in latin-texts.json.
  const occurs = await collectOccurrences();
  const runtime = {};
  for (const [id, card] of Object.entries(lexicon)) {
    const extra = {};
    if (macrons[id]) extra.macrons = macrons[id];
    if (occurs[id]) extra.occurs = occurs[id];
    runtime[id] = Object.keys(extra).length ? { ...card, ...extra } : card;
  }
  const json = JSON.stringify(runtime);
  // lexicon.json — consumed by fetch() on the web
  await fs.writeFile(path.join(DOCS_DIR, 'assets', 'lexicon.json'), json + '\n');
  // lexicon.js — consumed by WKWebView via <script src> (fetch blocked on file://)
  await fs.writeFile(
    path.join(DOCS_DIR, 'assets', 'lexicon.js'),
    'window.__readingRoomLexicon=' + json + ';\n'
  );
  return lexicon;
}

// Read grammar.json into a string + parsed form. Optional — sites without
// grammar.json yet (e.g., during incremental migration) skip the grammar emit
// and the data bundle's grammar field becomes null.
async function loadGrammar() {
  if (!(await fileExists(GRAMMAR_JSON))) return null;
  const raw = await fs.readFile(GRAMMAR_JSON, 'utf8');
  return JSON.parse(raw);
}

// Derive and emit the language-scoped glossary (one per language) and all
// per-text concordances. Glossary is built once from the consolidated lexicon
// doc; one concordance is built per piece whose source directory contains
// book{N}-{NN}.md chapter files.
async function buildLanguageArtifacts(pieces, mergedLexiconMap) {
  await loadSharedLexicon(); // populate _consolidatedLexiconDoc
  if (!_consolidatedLexiconDoc) return { glossary: null, concordances: {} };

  // The glossary must cover overlay vocabulary too — marvell tokens resolve
  // against overlay cards at runtime, and the C-invariants cross-check
  // token surfaces against the glossary.
  const glossaryDoc = mergedLexiconMap
    ? { ..._consolidatedLexiconDoc, lemmata: Object.values(mergedLexiconMap) }
    : _consolidatedLexiconDoc;
  const { glossary, stats: glossStats } = buildGlossary(glossaryDoc);

  const concordances = {};
  const concordanceDir = path.join(DOCS_DIR, 'assets', 'concordance');
  await fs.mkdir(concordanceDir, { recursive: true });

  for (const piece of pieces) {
    if (piece.kind !== 'node') continue;
    const sourceDir = path.dirname(piece.absPath);
    // Probe for chapter files matching the convention before invoking the builder.
    const entries = await fs.readdir(sourceDir);
    const hasChapterFiles = entries.some((f) => /^book\d+-\w+\.md$/.test(f));
    if (!hasChapterFiles) continue;

    const { concordance, sourceTokens, stats } = await buildConcordance(piece.slug, sourceDir);
    concordances[piece.slug] = concordance;
    await fs.writeFile(
      path.join(concordanceDir, `${piece.slug}.json`),
      JSON.stringify(concordance) + '\n'
    );
    // Source-tokens manifest for C8/C9 cross-check by validate.js. Not consumed
    // at runtime; lives in the same dir for convenience.
    await fs.writeFile(
      path.join(concordanceDir, `${piece.slug}.source-tokens.json`),
      JSON.stringify(sourceTokens) + '\n'
    );
    console.log(`  concordance/${piece.slug}: ${stats.totalSpans} tokens across ${stats.files} chapters`);
  }

  // Provenance: most glossary surfaces are expanded from paradigm cells and
  // never occur in a text. Mark the ones that do, so consumers can rank real
  // forms above generated ones (and bad generated forms are identifiable as
  // dictionary assertions rather than attestations).
  let attestedCount = 0;
  const attested = new Set();
  for (const concordance of Object.values(concordances)) {
    for (const tok of Object.values(concordance.tokens)) attested.add(tok.surface);
  }
  for (const [word, entry] of Object.entries(glossary.entries)) {
    if (attested.has(word)) {
      entry.attested = true;
      attestedCount += 1;
    }
  }
  await fs.writeFile(
    path.join(DOCS_DIR, 'assets', 'latin-glossary.json'),
    JSON.stringify(glossary) + '\n'
  );
  console.log(`  glossary: ${glossStats.uniqueSurfaceForms} surface forms (${attestedCount} attested in texts), ${glossStats.multiCandidateCount} multi-candidate`);

  return { glossary, concordances };
}

// Combined iOS bundle. WKWebView can't fetch() file:// resources, so the data
// arrives via <script src> setting window.__readingRoomData.
async function emitDataBundle(grammar, glossary, concordances) {
  const bundle = {
    grammar,
    glossary,
    concordances,
  };
  await fs.writeFile(
    path.join(DOCS_DIR, 'assets', 'reading-room-data.js'),
    'window.__readingRoomData=' + JSON.stringify(bundle) + ';\n'
  );
  await fs.writeFile(
    path.join(DOCS_DIR, 'assets', 'reading-room-data.json'),
    JSON.stringify(bundle) + '\n'
  );
}

export async function build() {
  // The lexicon caches are per-build, not per-process: serve.js keeps one
  // process alive across watcher rebuilds, and a stale cached lexicon here
  // silently rebuilds every derived asset (glossary, lexicon.json, data
  // bundle) from pre-edit data.
  _sharedLexicon = null;
  _consolidatedLexiconDoc = null;

  await fs.rm(DOCS_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DOCS_DIR, 'assets'), { recursive: true });

  // GitHub Pages runs Jekyll by default, which silently drops files and
  // directories whose names start with "_" — that would 404 the entire
  // `_language/` tree (grammar + reference pages) on the live site. An empty
  // .nojekyll disables Jekyll so every file is served verbatim. The build
  // wipes docs/ each run, so this must be re-emitted here.
  await fs.writeFile(path.join(DOCS_DIR, '.nojekyll'), '');

  for (const entry of await fs.readdir(READER_DIR, { withFileTypes: true })) {
    if (entry.isFile()) {
      await fs.copyFile(path.join(READER_DIR, entry.name), path.join(DOCS_DIR, 'assets', entry.name));
    }
  }
  // reader.css is authored as ordered partials in reader/css/ (numeric prefixes
  // define cascade order) and concatenated into one stylesheet. No bundler — the
  // plain-CSS output works as a single <link> over both http and file:// (the
  // iOS WKWebView), and avoids extra requests.
  const cssDir = path.join(READER_DIR, 'css');
  const cssParts = (await fs.readdir(cssDir)).filter((f) => f.endsWith('.css')).sort();
  const cssOut = (await Promise.all(
    cssParts.map((f) => fs.readFile(path.join(cssDir, f), 'utf8'))
  )).join('');
  await fs.writeFile(path.join(DOCS_DIR, 'assets', 'reader.css'), cssOut);

  const mergedLexiconMap = await buildLexiconJson();

  // grammar.json: emit alongside other web assets so the runtime can fetch().
  // The .js wrapper mirrors lexicon.js — WKWebView blocks fetch() on file://,
  // so a <script src> load with the script setting a window global is the
  // only path that works in the iOS bundle.
  const grammar = await loadGrammar();
  if (grammar) {
    const grammarJson = JSON.stringify(grammar);
    await fs.writeFile(
      path.join(DOCS_DIR, 'assets', 'latin-grammar.json'),
      grammarJson + '\n'
    );
    await fs.writeFile(
      path.join(DOCS_DIR, 'assets', 'latin-grammar.js'),
      'window.__readingRoomGrammar=' + grammarJson + ';\n'
    );
  }

  await fs.copyFile(path.join(KATEX_DIR, 'katex.min.css'), path.join(DOCS_DIR, 'assets', 'katex.min.css'));
  await copyDir(path.join(KATEX_DIR, 'fonts'), path.join(DOCS_DIR, 'assets', 'fonts'));
  // The text face (Charis, SIL) beside KaTeX's: the WOFF2 faces and the OFL
  // licence that must travel with them (see reader/fonts/README.md).
  for (const f of await fs.readdir(path.join(READER_DIR, 'fonts'))) {
    if (f.endsWith('.woff2') || f === 'OFL.txt') {
      await fs.copyFile(path.join(READER_DIR, 'fonts', f), path.join(DOCS_DIR, 'assets', 'fonts', f));
    }
  }

  await copyContentImages();

  const pieces = await loadPieces();
  const collections = await loadCollections(pieces);
  TEXT_INDEX = await loadTextIndex(pieces);
  TEXT_ECHOES = collectEchoes(pieces);
  NODES_BY_PATH = new Map(pieces.filter((p) => p.kind === 'node').flatMap((p) => linearize(p)).map((n) => [n.absPath, n]));
  await emitTextsAsset(pieces);

  // Derive the language artifacts (glossary + per-text concordances) after
  // pieces are discovered so we know which texts have chapter-file layouts.
  const { glossary, concordances } = await buildLanguageArtifacts(pieces, mergedLexiconMap);
  await emitDataBundle(grammar, glossary, concordances);

  // Grammar notes — derived from grammar.json once, merged into every piece's
  // notesDict below. Per Decision 4, grammar.json is the source of truth for
  // grammar terms; notes.md remains source of truth for editorial commentary.
  const grammarDict = grammar ? grammarNotesDict(grammar) : {};
  const indexEntries = [];
  const mathShared = await loadSharedMathNotes();
  FORMULAS = { ...(await loadFormulas()), ...(await loadSymbols()) };
  REGIMES = await loadRegimes(FORMULAS);
  CORRESPONDENCES = await loadCorrespondences();

  const pageTpl = await fs.readFile(path.join(TEMPLATES_DIR, 'page.html'), 'utf8');
  const indexTpl = await fs.readFile(path.join(TEMPLATES_DIR, 'index.html'), 'utf8');

  // The math texts' shared reference pages (Formulary, Notation): study
  // pages of the collection that lists them.
  if (mathShared) {
    const collectionFor = (htmlPath) => Object.values(collections).find((c) => c.study.some((st) => st.html_path === htmlPath));
    for (const page of await buildMathPages({ shared: mathShared, outDir: DOCS_DIR, applyTemplate, pageTpl, relocateNoteLinks, collectionFor })) {
      indexEntries.push({
        slug: page.htmlPath.replace(/\/index\.html$/, ''),
        title: page.title,
        author: null,
        date: null,
        tags: ['mathematics', 'physics', 'reference'],
        summary: page.id === 'formulary'
          ? 'The concepts and formulas the mathematical texts share, each with its full treatment linked.'
          : 'How to read the formulas, and the conventions the mathematical texts share, with how other books write them.',
        html_path: page.htmlPath,
        // One page, not a book: the app gives it the system Back, no pager.
        single_page: true,
      });
    }
  }

  // Parse the reference grammar first (if present) so `ag:`/`ref:` links —
  // in the guide, piece text, and notes — resolve against it.
  let referenceGrammar = null;
  _refIndex = null;
  if (await fileExists(REFERENCE_GRAMMAR_JSON)) {
    referenceGrammar = JSON.parse(await fs.readFile(REFERENCE_GRAMMAR_JSON, 'utf8'));
    _refIndex = indexReferenceGrammar(referenceGrammar);
  }

  // The Latin Reader's Guide: the parse-code glossary (grammar.json); see
  // build-grammar-page.js. Pronunciation (pronunciation.md) is rendered here for
  // the Latin books' in-page guide entry (guideNotesDict), not for the guide page.
  let pronunciation = null;
  if (grammar) {
    pronunciation = await fileExists(PRONUNCIATION_MD)
      ? await renderPronunciationSection({
        sourcePath: PRONUNCIATION_MD, readerDir: READER_DIR, md, resolveAgLinks, assetPrefix: '../../../',
      })
      : null;
    await buildGrammarPage({
      grammar,
      languageId: 'latin',
      languageName: 'Latin',
      outDir: DOCS_DIR,
      applyTemplate,
      pageTpl,
      resolveAgLinks,
      popoverHost: popoverHostHtml(),
      hasReference: Boolean(referenceGrammar),
    });
    indexEntries.push({
      slug: '_language/latin/guide',
      title: "Latin Reader's Guide",
      author: null,
      date: null,
      tags: ['latin', 'reference'],
      summary: 'A compact reference for the Latin texts here: the cases, tenses, moods, and other terms used by the word popovers.',
      html_path: '_language/latin/guide/index.html',
    });
  }

  // Full reference grammar (Allen & Greenough), rendered into a browsable,
  // deep-linkable multi-page set.
  if (referenceGrammar) {
    const { pageCount } = await buildReferenceGrammar({
      referenceGrammar,
      languageId: 'latin',
      languageName: 'Latin',
      outDir: DOCS_DIR,
      applyTemplate,
      pageTpl,
    });
    console.log(`  reference grammar: ${pageCount} section pages`);

    // Language-level reference-NOTES artifact for the in-flow popover/sheet.
    const { count: refNoteCount } = await emitReferenceNotes({
      referenceGrammar,
      languageId: 'latin',
      docsDir: DOCS_DIR,
    });
    console.log(`  reference notes: ${refNoteCount} popover sections`);
    indexEntries.push({
      slug: '_language/latin/reference',
      title: referenceGrammar.title,
      author: null,
      date: null,
      tags: ['latin', 'reference'],
      summary: 'The full Latin reference grammar — paradigms, syntax, and prosody — after Allen & Greenough’s New Latin Grammar (1903), deep-linkable by § section.',
      html_path: '_language/latin/reference/index.html',
    });
  }

  for (const piece of pieces) {
    const title = piece.front.title;
    const author = piece.front.author ?? '';
    const date = formatDate(piece.front.date);
    const tags = Array.isArray(piece.front.tags) ? piece.front.tags : [];
    const summary = piece.front.summary ?? '';

    if (piece.kind === 'leaf') {
      // Single-doc piece. No nav.json (no internal nav). No notes.
      const html = renderPage(pageTpl, { node: piece, navPages: [], isStandaloneLeaf: true });
      await fs.writeFile(path.join(DOCS_DIR, `${piece.slug}.html`), html);
      indexEntries.push({
        slug: piece.slug, title,
        author: author || null,
        date: date || null,
        tags, summary,
        html_path: `${piece.slug}.html`,
      });
    } else {
      // Folder piece — render every page in the tree, emit nav.json.
      const allPages = linearize(piece);
      const nav = navJsonFor(piece);

      // At most one notes leaf per book.
      const noteLeaves = allPages.filter(n => n.kind === 'leaf' && n.front.notes === true);
      if (noteLeaves.length > 1) {
        throw new Error(`${piece.slug}: multiple leaves marked notes: true (only one notes page per book).`);
      }
      const notesLeaf = noteLeaves[0] || null;
      // Note bodies may also link guide entries (guide:X → guide-X); those exist
      // only in Latin books, which the page render then checks.
      const grammarSlugs = new Set([
        ...Object.keys(grammarDict),
        ...[...GUIDE_FIXED_IDS, ...(grammar?.categories ?? []).map((c) => c.id)].map((id) => `guide-${id}`),
      ]);
      // A mathematical text (it declares `conventions`) reads the Formulary.
      const formularyNotes = piece.front.conventions && mathShared ? mathShared.entries : null;
      if (formularyNotes) for (const k of Object.keys(formularyNotes)) grammarSlugs.add(k);
      const pageNotes = notesLeaf ? extractNotes(notesLeaf.content, notesLeaf.absPath, grammarSlugs) : null;
      const dataNotes = await loadJsonNotes(path.dirname(piece.absPath), grammarSlugs);
      let editorialNotes = pageNotes || dataNotes;
      if (pageNotes && dataNotes) {
        const dup = Object.keys(dataNotes).filter(k => pageNotes[k]);
        if (dup.length) {
          throw new Error(`${piece.slug}: note key(s) defined in both the notes page and notes.json: ${dup.slice(0, 5).join(', ')}`);
        }
        editorialNotes = { ...pageNotes, ...dataNotes };
      }
      if (formularyNotes) {
        const dup = Object.keys(editorialNotes ?? {}).filter((k) => formularyNotes[k]);
        if (dup.length) {
          throw new Error(`${piece.slug}: note key(s) defined both in the book and in content/_language/math/ (one namespace): ${dup.slice(0, 5).join(', ')}. Rename the book's note or edit the shared entry.`);
        }
        editorialNotes = { ...formularyNotes, ...(editorialNotes ?? {}) };
      }

      // Merge grammar notes in. Grammar wins on slug collision; warn so the
      // editor can rename the passage note. notesDict ends up non-null whenever
      // grammar.json supplied any entries — even if the piece has no notes.md.
      let notesDict = null;
      if (editorialNotes || Object.keys(grammarDict).length > 0) {
        notesDict = {};
        for (const [k, v] of Object.entries(editorialNotes || {})) notesDict[k] = v;
        const collisions = [];
        for (const [k, v] of Object.entries(grammarDict)) {
          if (notesDict[k] && notesDict[k]._source !== v._source) {
            collisions.push(k);
          }
          notesDict[k] = v;
        }
        if (collisions.length) {
          console.warn(`${piece.slug}: ${collisions.length} note slug(s) overridden by grammar.json: ${collisions.slice(0, 5).join(', ')}${collisions.length > 5 ? '…' : ''}`);
        }
      }

      // Per-piece vocabulary: cards keyed by lemma. Drives the Latin-passage
      // popovers. Optional — books with no vocabulary/ directory get null.
      const vocabDict = await loadVocabulary(path.dirname(piece.absPath));

      // Entry-point audit (Plans/latin-grammar-inline-flow-plan.md, Phase 3):
      // per-text editorial notes that read as language-general grammar
      // definitions (no passage-specific reference — line/section numbers, a
      // date) belong in the shared grammar (grammar.json terms), not in a
      // text's notes.md. Advisory only; scoped to texts that actually use the
      // Latin grammar (i.e., contain Latin-passage spans), since only those are
      // backed by grammar.json. (loadVocabulary returns the shared lexicon for
      // every piece, so it can't be the scoping signal.)
      const usesLatin = piece.front.language === 'latin'
        || allPages.some((n) => /data-matches=|class="latin-passage"/.test(n.content || ''));
      if (editorialNotes && usesLatin) {
        const candidates = [];
        for (const [key, note] of Object.entries(editorialNotes)) {
          const text = String(note.html || '').replace(/<[^>]+>/g, ' ');
          if (!/\d/.test(text)) candidates.push(key); // no line/section ref
        }
        if (candidates.length > 0) {
          console.warn(`${piece.slug}: ${candidates.length} note(s) look language-general (no passage reference) — consider promoting to grammar.json terms: ${candidates.slice(0, 8).join(', ')}${candidates.length > 8 ? '…' : ''}`);
        }
      }

      // Latin books carry the Reader's Guide as in-page notes and get the
      // The Reader's Guide on every page.
      if (usesLatin) {
        notesDict = {
          ...(notesDict || {}),
          ...guideNotesDict({
            grammar, pronunciationHtml: pronunciation?.noteBody, editorialNotes,
          }),
        };
      }

      for (const node of allPages) {
        const here = htmlPathFor(node);
        const outFile = path.join(DOCS_DIR, ...here.split('/'));
        await fs.mkdir(path.dirname(outFile), { recursive: true });
        const html = renderPage(pageTpl, {
          node,
          navPages: nav.pages,
          isStandaloneLeaf: false,
          notesDict,
          isNotesPage: node === notesLeaf,
          vocabDict,
          studyPage: usesLatin,
          collection: piece.front.collection ? collections[piece.front.collection] : null,
          notesPath: notesLeaf ? htmlPathFor(notesLeaf) : null,
        });
        // One reading model (ux-standards.md): every book page reads under
        // the reading bar, never the old breadcrumb.
        if (!html.includes('class="reading-bar"') || html.includes('<nav class="breadcrumb">')) {
          throw new Error(`${here}: a book page without the reading bar, or with a breadcrumb.`);
        }
        await fs.writeFile(outFile, html);
      }

      // Note content is no longer baked into nav.json: every client (web and
      // iOS) renders notes from the in-page `.note-popover-source` asides via
      // the unified #popover-host. nav.json carries navigation chrome only.

      // Book-level Latin flag — lets iOS gate the 5 MB lexicon injection so it
      // only parses on books that actually have Latin passages (currently Ovid).
      nav.uses_latin = usesLatin;
      // This text's own matter for the iOS contents sheet (About, Notes), as
      // the web contents dialog lists it.
      const ownRows = thisTextRows({ notesDict, notesPath: notesLeaf ? htmlPathFor(notesLeaf) : null, here: null });
      if (ownRows.length) nav.this_text = ownRows.map((r) => (r.note ? { label: r.label, note: r.note } : { label: r.label, html_path: r.page }));
      if (!piece.front.short_title) {
        console.warn(`${piece.slug}: no short_title — the reading bar shows the full title.`);
      }
      // The book's collection and its sibling works — carried for clients
      // (the planned reading bar and iOS collection level); unused today.
      if (piece.front.collection) nav.collection = collections[piece.front.collection];

      // nav.json at docs/<slug>/nav.json
      // A manuscript section folded into another page (fold_into) keeps its
      // old URL as a redirect stub to its new place — shared links and #g=
      // state survive; nav.json no longer lists it.
      const englishMs = path.join(path.dirname(piece.absPath), 'manuscript.english.json');
      if (await fileExists(englishMs)) {
        const redirects = foldRedirects(JSON.parse(await fs.readFile(englishMs, 'utf8')));
        for (const [from, to] of Object.entries(redirects)) {
          await fs.writeFile(path.join(DOCS_DIR, piece.slug, from), redirectStubHtml(to));
        }
      }

      const navOut = path.join(DOCS_DIR, piece.slug, 'nav.json');
      await fs.writeFile(navOut, JSON.stringify(nav, null, 2));

      indexEntries.push({
        slug: piece.slug, title,
        author: author || null,
        date: date || null,
        tags, summary,
        html_path: htmlPathFor(piece),
        ...(piece.front.short_title ? { short_title: piece.front.short_title } : {}),
        ...(piece.front.collection ? { collection: piece.front.collection } : {}),
        structure: structureFor(piece),
      });
    }
  }

  indexEntries.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  // A collection's study links must land on built pages.
  for (const c of Object.values(collections)) {
    for (const st of c.study) {
      if (!(await fileExists(path.join(DOCS_DIR, st.html_path)))) {
        throw new Error(`content/_collections/${c.id}.md: study page "${st.html_path}" was not built.`);
      }
    }
  }

  // A collection's page, and its place in the library: the works and their
  // study pages appear under it, not as library entries of their own.
  for (const c of Object.values(collections)) {
    await fs.mkdir(path.join(DOCS_DIR, c.id), { recursive: true });
    await fs.writeFile(path.join(DOCS_DIR, c.html_path), renderCollectionPage(pageTpl, c));
    for (const e of indexEntries) {
      if (c.study.some((st) => st.html_path === e.html_path)) e.collection = c.id;
    }
  }
  await fs.writeFile(
    path.join(DOCS_DIR, 'index.json'),
    JSON.stringify({
      generated_at: new Date().toISOString(),
      pieces: indexEntries,
      collections: Object.values(collections),
    }, null, 2)
  );

  const listHtml = renderLibraryListHtml(indexEntries, Object.values(collections));
  const landingHtml = applyTemplate(indexTpl, { list: listHtml, assetPrefix: './' });
  await fs.writeFile(path.join(DOCS_DIR, 'index.html'), landingHtml);

  // Asset manifest — one entry per file under docs/, with sha256 + size.
  // Consumed by the iOS app's SiteSync to skip unchanged files.
  await emitAssetManifest();

  const pageCount = pieces.reduce((n, p) => n + (p.kind === 'leaf' ? 1 : linearize(p).length), 0);
  console.log(`Built ${pieces.length} piece(s), ${pageCount} page(s) to ${path.relative(ROOT, DOCS_DIR)}`);
}

async function emitAssetManifest() {
  const entries = [];
  async function walk(dir, prefix) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const abs = path.join(dir, e.name);
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      // Don't list the manifest itself — clients hash-check against it.
      if (!prefix && e.name === 'assets.json') continue;
      // Nor dotfiles (.nojekyll): the Pages artifact upload drops hidden
      // files, so they 404 live and a client sync that fetches them fails.
      if (e.name.startsWith('.')) continue;
      if (e.isDirectory()) {
        await walk(abs, rel);
      } else if (e.isFile()) {
        const data = await fs.readFile(abs);
        const sha256 = crypto.createHash('sha256').update(data).digest('hex');
        entries.push({ path: rel, sha256, size: data.length });
      }
    }
  }
  await walk(DOCS_DIR, '');
  entries.sort((a, b) => a.path.localeCompare(b.path));
  await fs.writeFile(
    path.join(DOCS_DIR, 'assets.json'),
    JSON.stringify({ generated_at: new Date().toISOString(), files: entries }, null, 2)
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  build().catch(err => {
    console.error(err.message ?? err);
    process.exit(1);
  });
}
