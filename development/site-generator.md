# Site generator (HTML / CSS build)

The static site is built by a small Node ESM program under `site/generator/`.
There is no framework and no bundler: it reads `content/`, renders HTML with
markdown-it, concatenates plain CSS, and writes everything to `docs/`. The
output works identically over `https://` (GitHub Pages) and `file://` (the iOS
WKWebView).

- Entry point: `site/generator/build.js` (`build()` — also runnable directly).
- Dev server: `site/generator/serve.js` (watch + rebuild + static serve with
  CORS open so the iOS simulator can read from it).
- Package scripts: `npm run build`, `npm run serve`, `npm run validate`,
  `npm test`. The repo `Makefile` wraps these (`make build`, `make serve`, …).

## Content model

`content/` is a tree. The build walks it in `loadPieces()` / `buildNode()`:

- A loose `content/<name>.md` is a **leaf piece** — a single-page library entry.
- A directory with an `index.md` is a **book** (a `node`). Its child `.md`
  files and sub-directories (each needing their own `index.md`) become pages,
  ordered by a numeric filename prefix (`03-foo.md` sorts before `10-bar.md`),
  then alphabetically. The prefix is stripped to form the URL slug.
- Names beginning with `_` are shared resources, not books: `_language/latin/`
  (grammar + lexicon + reference grammar) and `_latin-lexicon/` (legacy
  per-lemma cards, read only by older `site/latin` tools — not by the build).
  They are skipped by the book-listing pass.

- `content/_collections/<id>.md` groups related books (**works**) read
  together — today `latin` (Ovid, Hortus) and `mathematical-physics` (the
  tensor book). Its front matter lists the
  works in reading order and the shared `study` pages (`{ title, html_path }`);
  its body is the collection's introduction. Each work's `index.md` names it
  (`collection: latin`); the build fails unless both sides agree and
  every study page is built. Collections are carried in `index.json`
  (`collections[]`, and `collection` on each work) and in each work's
  `nav.json` (`collection`: title, intro, works, study), read by the
  reading bar and the iOS collection level. The build renders each collection's
  page (`docs/<id>/index.html`) and lists the collection, not its works, in
  the library; works carry `short_title` for the reading bar. The manifest's
  `menu` lists the title menu's sections (after Library and the collection):
  each item a
  Reader's Guide entry (`guide: grammar`), a Reference Grammar section
  (`ref: contents`, with a title), a page (`page:` + title), one work
  (`work:`), or all of them (`works: all`); a guide entry may carry its
  `title` (the app labels it with that). Zod-validated, and a `guide:` entry
  the page lacks is a build error. `requires: [conventions]` makes every
  work declare that front-matter key; the build fails on a work that doesn't.
- A mathematical text declares `conventions` in its `index.md`: `signature`
  (`mostly-plus` / `mostly-minus`), `sign_class` (MTW's three signs, `"+++"`),
  `symplectic` (`arnold` / `abraham-marsden`) and `units` (`c`, `G`, `hbar`:
  `1` or `explicit`). These are the signs its formulas assume. See
  mathematical-physics-unification.md §3.
- `content/_language/math/` holds what the mathematical texts share. Today
  that is `macros.json`, the KaTeX macro table.
- Every text with a `manuscript.latin.json` is citable by line (`text:`
  links; see navigation-and-popovers.md). The build also writes
  `assets/latin-texts.json` (+ `.js`): each text's name, citation pattern,
  pages, and lines as plain text, for a card's "In these texts" — whose
  occurrence lists ride on the runtime lexicon as `occurs`.

Each page produces one HTML file. A book also emits `docs/<slug>/nav.json`
(navigation chrome for the iOS app) and, for chapter-formatted Latin texts, a
concordance under `docs/assets/concordance/`.

## Front matter

Validated with Zod in `site/generator/schema.js`. Unknown keys pass through.

**Piece** (library entry — a loose `.md` or a book's `index.md`):

| key | type | notes |
|-----|------|-------|
| `title` | string | required |
| `author` | string | optional; inherited by child pages |
| `date` | string \| date | optional; sorts the library (newest first) |
| `tags` | string[] | optional; only on pieces, not sub-pages |
| `summary` | string | optional; shown in the library list |
| `attribution` | string | optional; inline-markdown credit line rendered in a footer on every page of the piece (inherited) — for licensed third-party text |
| `source` | URL | optional; this page's source document, appended to the attribution footer |

**Node** (a book's sub-page — chapter or section `index.md`): same as Piece
minus `tags`, plus `notes: true` to mark the single page that holds the book's
editorial notes / glossary (see the navigation doc). At most one notes page per
book. A book can instead (or also) keep its notes as data in a `notes.json`
beside its `index.md` — `{ key → { title, html } }`, Zod-validated by
`NotesJsonSchema` — for large imported apparatus; keys must not collide with
the notes page.

**The mathematical texts' shared notes** live in `content/_language/math/`,
each a notes page in shape (one H2 per entry): `formulary.md` (the concepts,
opened by `note:X`), `conventions.md` (the Conventions Reference, `conv:X`, keys
`conv-X`) and `guide.md` (the Notation Guide, `guide:X`, keys `guide-X`). Every
book that declares `conventions` reads all three as part of its notes
(`loadSharedMathNotes`), so a link in any of them opens the same entry, and the
three may link each other. They and a book's own notes are one namespace; a
collision is a build error. Links are authored relative to the file and
rebased on load to the book-root convention every note follows.
`build-math-pages.js` also renders them as two pages, the collection's study
pages: `docs/_language/math/formulary/` and `docs/_language/math/notation/`
(the guide, then the conventions). Each entry's anchor is its key; a link
between entries becomes a link to that anchor. The anchors are published URLs:
validate M13 fails when one in `validate/math-anchors.baseline.json`
disappears, and M14 warns about entries missing from it (`npm run
math:baseline`, committed with the edit). The pages' `index.json` entries say
`single_page: true`, so the app gives them a Back button, not a pager.

**Formula cards.** `content/_language/math/formulas.json` (Zod
`FormulaSchema`) holds one card per named formula: its title, Formulary
`entry`, the page that develops it (`defined`), and its `renderings` (tab
`label`, `tex`, and `say`, how to read it aloud). In a text,
`$$\fml{id}{…}$$` tags a whole formula; the macro just shows its second
argument. `tapTaggedFormulas` (lib/math.js) wraps the rendered math in a
`<button class="fml-link" data-fml data-fml-tab>`, so its MathML is the
button's name. The build fails when the id is unknown, when `\fml` doesn't
enclose the whole formula, or when the formula contains none of the card's
renderings as a statement (`renderingIndex`: `\boxed`, spacing and a final
period ignored; split at top-level commas and `\quad`s; `:=` is `=`; a
statement may name what it states, as in `E_i := …`). Each page emits the
cards it uses as note sources (`note-fml-<id>`), and cards.js opens them on
the matching tab. The renderings are index-linted with the texts.

**Links into another work.** A relative link from one work's page to another
work's page (`../../tensor-calculus-on-manifolds/…/page.md#section`) doesn't
navigate. It opens a preview of the section the anchor names, in the popover,
with "Read in ⟨work⟩ →" to go there; with no anchor it previews the page's
opening. Each `##` heading on a body page has an id from its words
(`sectionAnchor`: "The Hamilton–Jacobi equation" → `the-hamilton-jacobi-equation`),
and an anchor naming no section is a build error. The preview is rendered with
the linking page's env, so its notes and formula cards work, and its relative
links are rewritten for the linking page. Links within a work are unchanged.

**Defined terms.** `content/_language/math/terms.json` lists the phrases that
name each Formulary entry. On every page of a mathematical text, the first use
of each phrase is a `note:` link, so a reader can check a definition in place.
`npm run math:link-terms` adds the missing links (`-- --dry` lists them), and
validate M11 warns about any left unlinked. It skips math, code, headings,
existing links, bold (a term being defined), contents lists, and the entry's
own defining page. Review its diff: a phrase used in its ordinary sense
should be reworded or left out of `terms.json`.

**Symbols.** `content/_language/math/symbols.json` lists letters with several
meanings (L, T, H), each meaning with a label, a formula, a sentence and a
Formulary entry. `$\sym{T:kinetic-energy}{T}$` tags a symbol written on its own
(the whole inline formula), and the build makes it a button like a tagged
formula. It opens the set's card (`sym-T`, built by `loadSymbols` in the
formula cards' shape), one tab per meaning, on the tagged one. A symbol
inside a larger formula isn't tagged: KaTeX's visible output is hidden from
assistive technology, so a target there couldn't be reached by keyboard or
screen reader.

**Other conventions.** A card rendering may carry a `convention`
(`signature: mostly-minus`, `symplectic: abraham-marsden`): the house form in
another textbook's convention. Its panel opens with a line naming the
convention and a "Compare" link to that Conventions section, which the page
then carries as a note. Each such rendering has a site/math check against the
house form.

**Regime grids.** `content/_language/math/regimes.json` places a law in a
2 × 2 grid: rows c = ∞ and c < ∞, columns ħ = 0 and ħ ≠ 0, with null cells
"not in these texts". Every card whose formula fills a cell ends with the grid
(`regimeGridHtml`): its own cell in the solid highlight, the others linking to
their pages. The edges of the grids are backed by site/math checks (the
Klein–Gordon slow limit, the relativistic Lagrangian's expansion).

**Notation switch.** A text may offer `conventions.notations: [dirac,
wave-function]` (the first is the default), and a card's renderings may name
a `notation`. A tagged formula whose shown rendering has a notation, on a page
that doesn't also show the formula in the other one, carries both forms
(`.fml-form[data-notation]`, the alternative hidden) and the card tab for
each. The page then gets a switch (`notationSwitchHtml`), and `secondary.js`
swaps the forms and remembers the choice (`rr.notation`). An inline script in
`page.html` applies it before first paint.

**Correspondences.** `content/_language/math/correspondences.json` pairs a
page of the tensor book (`classical`) with one of the quantum book
(`quantum`). Each entry has a `kind`: quantizes, limit or analogue name both
pages, while breaks names one side only. It also has a `bridge` formula and
a `text`. Both pages show the entry in a closed secondary row, "In quantum
mechanics" or "The classical side" (`correspondencesHtml`). The build fails
on a missing page, an unknown kind, a breaks entry with two sides or another
kind with one, or a bridge that doesn't parse (M12 of the plan).

Chapter pages of the manuscript books also carry `lines: [start, end]` and a
`locator` ("Met. 1.450–477", "Hortus 7–19 · The Garden II"), written by the
manuscript-md generator, not authored by hand. The locator comes from each
manuscript's `cite` pattern (`{book}`, `{lines}`, `{chapter}`,
`{chapter_roman}`); a facing poem with its own `cite` is appended, a
translation without one is not. Page titles are the sections' `title`: for a
poem's own units, its incipit. A facing-language section with no counterpart
can be read on another page instead of its own (`fold_into: "1.04"` on the
English section, as Garden V–VIII are): its lines join that page as a closed
*continuation* row with an anchor per section, the locator spans it ("The
Garden IV–VIII"), and `build.js` writes a redirect stub at its old URL
(`book1-06.html` → `book1-04.html#the-garden-vi`). The generator deletes
chapter files it no longer writes.

A manuscript may carry a tradition's episode headings over its pages
(`episodes`, with `episodes_source`): Ovid's are the Lactantian *fabulae*
(Magnus 1914), each `{numeral, title, english?, line, book?}`. The
manuscript-md generator sets a rubric (`<p class="episode-rubric"
id="episode-N">`) before verse `line` and lists the episodes beginning on a
page in its front matter (`episodes`); `build.js` (`byEpisode`) groups the
contents by them, each heading linked to its rubric.

## Rendering

`md` is a configured `markdown-it` instance with:

- **KaTeX** (`@vscode/markdown-it-katex`) for `$…$` / `$$…$$` math, with a shared
  macro table (`content/_language/math/macros.json`, loaded by `lib/math.js`):
  `\tens{x}` (index-free tensor, bold italic), `\Lie` (Lie derivative £), `\Tor`.
  Author through these rather than raw `\boldsymbol`, so typeface conventions
  stay switchable in one place.
- **Strict math.** A formula that doesn't parse, uses an undefined macro, or
  puts non-LaTeX text in math mode fails the build, naming the file and the
  formula. The plugin would otherwise render red text and carry on.
  `failOnMathErrors` turns its caught errors into exceptions. The one HTML
  extension admitted is `\htmlData`, which formula and symbol tags will use;
  `trust` allows only that command.
- **highlight.js** for fenced code blocks.
- `html: true` — the Latin-passage books inject a raw `<div class="latin-passage">`
  of `<span data-matches="…">` tokens straight into their markdown. The trust
  model is that only the author writes book markdown.
- A custom core rule `rewrite_md_links` that (a) rewrites inter-doc `*.md` links
  to `*.html` and strips the `^\d+-` ordering prefix — failing the build if the
  target `.md` doesn't exist — and (b) turns `note:` and
  `ag:` scheme links into popover triggers. See
  [navigation-and-popovers.md](navigation-and-popovers.md).

Templates are trivial `{{var}}` substitution (`applyTemplate`) over
`templates/page.html` and `templates/index.html`. There is no template engine.

## CSS

Authored as ordered partials in `site/reader/css/`, concatenated (no bundler,
numeric prefixes define cascade order) into a single `docs/assets/reader.css`:

| file | scope |
|------|-------|
| `00-fonts.css` | `@font-face` for Charis (the text face) and the `--font-text` stack — see `site/reader/fonts/README.md` |
| `01-base.css` | typography, layout, colour (incl. the tap / highlight tokens — see [ux-standards.md](ux-standards.md)), the reading column |
| `02-index.css` | the library landing page |
| `03-navigation.css` | breadcrumb + prev/next chrome |
| `04-popover.css` | the `#popover-host` shell + chrome (home/prev/next/close, breadcrumb row), guide lists |
| `05-card-header.css` | lexicon-card header (lemma, pos chip, parse slot, tabs) |
| `06-paradigm.css` | the inflection paradigm grid — see [paradigm-grid-pattern.md](paradigm-grid-pattern.md) |
| `07-card-detail.css` | glosses, notes, card body detail |
| `08-reference-grammar.css` | the Reference Grammar pages, and its in-popover contents and section footer |
| `09-early-modern-text.css` | early-printed-text conventions: `.title-page` heading blocks, `.verse`, `.roman` in italic, `.inline-gloss` tap/hover glosses |

`highlight.css` and `cards.js` are copied verbatim into `docs/assets/`. The plain-CSS output is one `<link>` that works over both
transports; there is deliberately no build step for the client assets beyond the
concatenation.

## Emitted assets (`docs/assets/`)

The build produces, in addition to the per-page HTML:

- `reader.css`, `highlight.css`, `cards.js` — the client bundle.
- `katex.min.css` + `fonts/` — copied from the KaTeX package; `fonts/` also
  gets the Charis WOFF2 faces and their `OFL.txt` from `site/reader/fonts/`.
- `lexicon.json` / `lexicon.js` — the runtime Latin dictionary (shared lexicon
  plus per-book `vocabulary/` overlays). The `.js` wrapper sets
  `window.__readingRoomLexicon` for `file://` (WKWebView can't `fetch()` local
  files).
- `latin-grammar.json` / `.js` — parse-code grammar (drives chip labels).
- `latin-glossary.json` — surface-form → candidate-lemma index.
- `latin-reference-notes.json` — Reference Grammar sections, toc, and derived prev/next/chapter, for the popover.
- `concordance/<text>.json` (+ `.source-tokens.json`) — per-text token index.
- `reading-room-data.js` / `.json` — combined bundle (grammar + glossary +
  concordances) for the iOS injection path.
- `index.json` — the library manifest (every piece, with `structure` for books).
- `assets.json` — sha256 + size for every file under `docs/`, consumed by the
  iOS sync to skip unchanged files.
- `.nojekyll` — disables Jekyll on Pages so the `_language/` tree isn't dropped.

## Validation

`make validate` (→ `site/generator/validate.js`) runs six invariant suites over
the Latin language model: `grammar`, `lexicon`, `glossary`, `concordance`,
`reference`, `vocabulary`. Error-severity violations fail the build; warnings are
the curation backlog (tracked in `remaining-validate.md`). The validator is
self-contained — it derives the glossary/concordance in memory when the built
artifacts aren't present, so it runs on a fresh checkout. Suite definitions live
in `site/generator/validate/*.invariants.js`; JSON shapes are enforced by Zod
schemas in `site/generator/schema/`.

`make node-test` runs the schema + runner unit tests, including a
manuscript-format round-trip test.

## Manuscript-format books

Ovid and Marvell are stored as structured JSON (`manuscript.latin.json`,
`manuscript.english.json`, `correspondences.json`) rather than hand-written
markdown. `make manuscript-md` (via `build-manuscript-md.js`) regenerates the
per-chapter `book*.md` from that JSON before every build; the markdown is
gitignored. This keeps line ranges, section notes, and the Latin/English
alignment canonical in one place. The Marvell "Hortus / The Garden"
parallel-poem book adds asymmetric line correspondences (gaps allowed on both
sides) recorded in `correspondences.json`.
