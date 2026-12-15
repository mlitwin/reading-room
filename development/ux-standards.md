# UX standards

How the reader looks and behaves, and why. Follow these when adding UI to the
web reader (`site/reader/`) or the iOS app, which renders the same pages and
popover. The mechanics live in the topic docs:
[navigation-and-popovers.md](navigation-and-popovers.md) (the popover stack),
[latin-support.md](latin-support.md) (cards), and
[paradigm-grid-pattern.md](paradigm-grid-pattern.md) (inflection tables).

## Principles

- **The reader stays in the text.** Words, notes, grammar, and the Reference
  Grammar all open in the one popover over the page, as steps of a trail with
  a breadcrumb. Prefer a popover step to a page navigation; leave the page only
  for whole documents.
- **The text is for reading.** Nothing marks the words of a passage at rest,
  even though every word can be tapped. Marks appear in response to the
  reader: a press, the word that is open, the place they left.
- **Touch first.** Nothing may depend on hover — phones have none. Hover may
  strengthen a mark; it may not be the only mark. Every `:hover` rule goes
  inside `@media (hover: hover)`: touch browsers (iOS especially) apply
  `:hover` on touch and keep it after a tap that never completes (a press that
  turns into a scroll), which left words stuck in their hover look.
- **One web UI for both front ends.** The iOS app shows the web popover; build
  behaviour once in `site/reader/`. Native chrome (toolbar, back) stays native.
- **Tokens, not colours.** Use the custom properties in `00-fonts.css` and
  `01-base.css`; they carry dark mode. Don't hard-code a colour, font stack,
  or radius in a component — and never a black `rgba()` tint, which vanishes
  on the dark background (mix from `--fg` instead, as the surface tokens do).

## Colour and type

| Token | Use |
|-------|-----|
| `--fg`, `--bg`, `--muted`, `--rule` | text, page, secondary text, hairlines |
| `--accent` | the one interactive colour: links, the open tab, focus |
| `--form-highlight-bg` / `-fg` | solid accent fill: *the tapped word itself* |
| `--tap-tint` | soft accent tint: press feedback |
| `--quiet-underline` | faded dotted rule for dense tappable labels |
| `--surface-subtle`, `--surface-hover` | neutral fills: the popover header band; hover and chip backgrounds |
| `--focus-ring` | the keyboard focus outline |
| `--underline-offset`, `--quiet-underline-offset` | gap under accent and quiet underlines |
| `--radius-sm` / `-md` / `-lg` / `-pill` | chips and code / buttons and code blocks / the popover panel / pills |
| `--popover-pad` | edge padding of popover content |

- **Text face:** Charis (`--font-text`) for all reading text, Latin forms,
  paradigm cells, and IPA. **UI face:** the system sans (`--font-ui`) for
  chrome — labels, tabs, buttons, breadcrumbs, table heads. Code uses
  `--font-mono`.
- Small-caps-style table and section labels are sans, uppercase, letter-spaced
  (`--caps-tracking`), muted.
- Text-like buttons (note links, Latin words, tabs, chips) share one reset in
  `01-base.css`, under `:where()` so a component's own rule always wins. Add a
  new one to that list rather than repeating the reset.

## Tappable things: their marks

Every interactive element uses one of these, chosen by what it does and how
dense it is.

| Mark | Means | Where |
|------|-------|-------|
| **Solid underline**, accent | goes to another page | prose links (`.body a`) |
| **Dotted underline**, accent | opens something here (a popover step) | note links, `ag:`/`ref:` links, "guide", panel titles |
| **Dotted underline + book glyph**, accent | previews another work here; "Read in ⟨work⟩ →" goes there | a link into another work of the collection (`.xref-link`): the glyph says the link leaves this text, and the preview keeps the reader in place until they choose to go. In the app, going opens the work over this one, with `‹ ⟨this work⟩` as the leading chevron to return |
| **Quiet dotted underline**, own colour | opens something here, in a dense place | paradigm column heads and row labels, section values (VOICE: *active*), the part-of-speech chip, principal parts, inline glosses |
| none | Latin words in a passage | the whole passage is tappable; see the principle above |
| **Quiet dotted rule**, muted, drawn as a background | opens a formula card | a tagged formula (`\fml`), or a symbol written on its own (`\sym`, its meanings as tabs): only some are tappable, so they need a mark; a background, not a border, so the line doesn't grow; hover tints it |
| **Chevron row** | opens something below, in place (no popover step) | secondary-matter disclosures (see below) |

Dotted marks are `text-decoration` underlines, never a `border-bottom`: a
border on an inline button makes its line 1 px taller than its neighbours.
Hover brings any dotted mark to full accent. A new tappable label gets the
quiet mark if it repeats (tables, chips), the accent mark if it stands alone in
prose.

Buttons (popover header, tabs, the Study pill) are recognisably buttons and
need no underline.

## Feedback and highlight

Four states, from strongest to weakest — keep them distinct:

1. **Solid accent fill — "this word".** The tapped form: its paradigm cell,
   the breadcrumb chip, every form tab whose panel holds it. All the same
   token, so they read as one. It is not used in the page text — too heavy
   for running prose.
2. **Underline + bold — "selected".** The open tab (reading tabs, form tabs).
   A tab can be both selected and hold the form; the two marks combine.
3. **Soft tint — "pressed".** Every tappable shows the tint on press
   (`:active`); the platform's grey tap highlight is turned off.
4. **Dash — "you were here".** When the popover closes, the page element
   that opened it gets a short accent dash, centred just under its baseline
   (`.text-bookmark`): full
   strength at once, so the eye lands on it, held for half a second, then
   fading away (2.5 s in all). Focus returns to the element, without a focus
   ring. Nothing marks the word while the popover is open. With reduced
   motion the dash stays, unfaded, until the next tap. A tint, pill, or solid
   highlight was too heavy in running text; a full-width underline would
   read as a link, so the dash is much shorter than the word.

Highlights widen with `box-shadow`, never padding, so text doesn't reflow.
Motion is brief and decorative only; `prefers-reduced-motion` turns it off.

## Popover chrome

- One header row: **‹ ›** on the left (Back/Forward along the trail, where a
  browser keeps them), the **breadcrumb** in the middle, **×** on the right.
  Close and the arrows are never adjacent.
- The three buttons share one style and weight — 44 px square, stroke icons
  (`popoverIcon` in `build.js`), quiet until hovered. Close is distinguished by
  position, not emphasis. Disabled arrows fade to 30 %.
- Breadcrumb: the tapped form shows as the solid chip. Under 600 px only the
  last two crumbs show; an enabled ‹ says there is more.
- No Home button: the breadcrumb's first step is the origin.

## Tabs

- **Reading tabs** (homographs / candidate lemmas) sit at the top of a card,
  sticky. The default reading carries a ✓.
- **Form tabs** (verbs) sit under the definition, in a **fixed order**
  (A&G's): Ind · Subj · Imp · Inf · Part · Ger · Gdv. Positions never move, so
  readers learn them; the form highlight, not reordering, points to the
  relevant ones. The card opens on the first tab holding the tapped form.
- Labels are the grammars' abbreviations **without periods** (as table labels
  are: PRES, 2 SG). The full name is the tooltip and accessible name, and
  heads the panel, linked to its grammar note.
- **Formula tabs** (a formula card) are the ways to write the formula
  (Index-free, Components, G = c = 1, …), in the order of `formulas.json`. The
  card opens on the tab the tapped formula shows; each tab carries its own
  "Read as" line. Same look as the form tabs. A tab in another textbook's
  convention (`+−−−`, `dq ∧ dp`) opens with a muted line naming it, with
  "Compare". Keep labels short: every card's tabs fit one row at 360 px
  (checked for all 32 when this was written).
- Tabs fit one row at 360 px; they wrap, never scroll sideways.
- **The notation switch** (Dirac | Wave function) sits at the top of a page
  whose text offers a choice (`conventions.notations`). It appears only when
  the page has a switchable formula. It is a segmented pair, the pressed one
  tinted, and the choice is remembered site-wide (`rr.notation`). It changes
  self-contained displayed formulas only: prose, and inline formulas within
  it, stay in the text's primary notation, so tag a formula for switching
  only where it reads on its own. A page that shows a formula in both
  notations on purpose keeps both fixed.
- Keyboard: roving tabindex; arrows, Home, End move between tabs.

## Sizing and layout

- Touch targets ≥ 44 px in at least one dimension for controls (header
  buttons, close); inline links follow the text.
- Design for 360 px wide first; check 320 px doesn't break (wrapping is
  acceptable, horizontal page scroll is not).
- The popover body scrolls; chrome stays put. Each trail step keeps its own
  scroll position.
- A Latin passage page leads with the verse: its header is the passage title
  (the incipit, for a poem's own units) and its locator (*Met.* 1.450–477), no
  byline, date, or tags. At 390 px the first line of Latin sits in the top
  third of the first screen. A book's index page names the poet, not the
  editor.
- Verse is one block per line (`.verse-line`, carrying `data-n`). A line too
  long for the screen wraps with a hanging indent, so a continuation never
  reads as a new verse. Every fifth line number sits in the right margin:
  muted, UI face, not tappable, hidden from assistive tech. They are the
  text's own numbers (Met. 1.450), matching the locator.

## Reading bar: title and contents

Every book reads under one bar (`13-reading-bar.css`, `reading.js`), and the
iOS app's top bar is its native twin; the build refuses a book page without
it. Two controls, split by subject:

- **The title** — the book's `short_title` with a ⌄ — is **the library
  around this text**: Library, its collection, then the collection's own
  sections from its manifest (`menu`: for Latin, *Texts* — its works, the
  current one marked, the others with the reader's continue-reading place —
  and *Language* — Grammar, Pronunciation, Reference Grammar). A book in no
  collection: Library only. On the web it opens a `<dialog>`; in the app it's
  the native title menu (the current work checked), and it's the way out of a
  book — there's no back chevron.
- **Contents** — the page's place with ☰ (a passage's lines, `1.450–477`;
  else the part of the book, `Book III`) — is **this text**: About this
  text and Notes first, then its contents and passages, deep books nested
  (native `<details>`, the branch holding this page open), the current page
  marked. A notes page is reached from Notes, not listed. In the app, the
  contents sheet. A text with episode headings (Ovid's Lactantian *fabulae*)
  lists its pages under them: each heading a branch row in `--rubric` red,
  Latin with its English beneath, linked to the rubric where the episode
  begins and holding the pages that begin inside it; an episode that starts
  and ends within one page is a plain row. The app's contents sheet lists
  the same flat: each heading row (red, small capitals, English beneath)
  before the pages that begin inside it.
- **Episode rubrics** sit between the verses where an episode begins, as the
  manuscripts set their red titles: small capitals in `--rubric`, the English
  under it in the UI face, muted. They mark the text; they aren't controls.
- **Rows say what they do:** a place (Library, a work, a page) navigates; a
  lookup (About, Notes, Grammar…) is a dotted note link that closes the menu
  and opens the popover. Lookups are also one tap from any word card, which is
  the common way in; starting from the title is the occasional one.
- **Web: ‹ ›** step through the book on either side of contents (the app
  swipes). 44 px tall; the book's name ellipsizes before a passage's lines
  do; at 390 px nothing gives way.
- **It gets out of the way:** sticky, hidden while the reader scrolls down,
  back on any scroll up, near the top, on focus, or while a menu is open.
  `html`/`body` use `overflow-x: clip` — `hidden` would make them scroll
  containers and break sticky.
- Opening a menu from a tap focuses the dialog, not its first row (no stray
  focus ring).
- No breadcrumb anywhere — on the web or in the app: the title and contents
  say where the page is.

## Secondary matter

On a passage page the Latin is the reading. Everything else is **secondary
matter**, and it all uses one pattern: a disclosure row under the Latin.

| Kind (`data-kind`) | Row reads | What it holds |
|---|---|---|
| `translation` | Translation | a prose translation (Miller's Ovid) |
| `parallel` | The Garden II | a parallel poem with its own citation, set as verse with its own line numbers |
| `notes` | Notes on the passage | the page's commentary |
| `echoes` | Echoed in | the passages elsewhere that cite this page (`text:` links) |
| `continuation` | The Garden V–VIII … | the facing text's lines with no Latin counterpart |
| `quantum` | In quantum mechanics | on a classical page: its quantum counterparts, each a lead (Quantized, Analogue, …), a bridge formula and the page on the other side |
| `classical` | The classical side | the same, from a quantum page |

- **Closed by default, every kind.** The reader opens what they want to see.
  The generator declares the kind (`build-manuscript-md.js`); the reader
  never guesses it.
- **Remembered per kind, site-wide** (`secondary.js`, `rr.disclose.<kind>`):
  open one translation and every translation opens until closed. An inline
  script after the article applies the state while the page is parsed, so
  nothing jumps open after first paint.
- **Native `<details>`/`<summary>`**: works without JS, keyboard- and
  screen-reader-correct.
- **The row:** chevron (right when closed, down when open) and a sans,
  muted label, at least 44 px tall, hairlines between rows, no underline.
  Press tint on `:active`; hover brings it to `--fg`.
- **Wide (≥ 900 px):** an open translation or parallel poem moves beside the
  Latin; notes and the rest stay below at reading width. At ≥ 1100 px an
  open `quantum` or `classical` row moves beside a mathematical page's prose
  as a facing column, sticky under the reading bar, and the prose keeps its
  reading width.
- **Not navigation:** opening a row is no popover step and writes no `#g=`
  state.
- A page with no Latin has no secondary matter: its English *is* the text.
  The mathematical texts are the exception: their prose is the text, and the
  classical/quantum correspondences (`correspondences.json`) are their
  secondary matter. A two-sided bridge is set vertically (classical above,
  ↓ or ↕, quantum below) so it fits a phone.

## Accessibility

- Every icon-only control has an `aria-label`; tabs expose `role="tab"`,
  `aria-selected`, and (form tabs) "has the tapped form" in their name.
- Paradigm grids pair a visually hidden semantic `<table>` with an
  `aria-hidden` visual grid; links inside the visual layer are `tabindex="-1"`.
- Focus rings use `:focus-visible` (2 px accent outline, `--focus-ring`),
  never removed outright. One rule in `01-base.css` covers every link and
  button; controls inside clipped containers (tabs, the popover header) only
  set `outline-offset: -2px` to inset it.

## Language and typography in cards

- Cards are **word-general**: passage commentary goes in the page's Notes.
- Cards use dictionary orthography (macronized headword); the text keeps its
  own typography.
- Grammar terms follow Allen & Greenough; link a term to its grammar note
  rather than explaining it inline.
