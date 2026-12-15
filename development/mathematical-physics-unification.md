# Mathematical Physics: a unified collection

> **STATUS 2026-12-14: Phase A done** on branch `math-physics`:
> - A1: strict KaTeX; macros in `content/_language/math/macros.json`.
> - A2: the *Mathematical Physics* collection.
> - A3: `conventions` front matter.
> - A4: the index lint, as the `math` validate suite (M3–M5).
>
> Every formula already parsed strictly. The lint found loose spatial index
> positions in the Newtonian limit and Newton–Cartan pages; those are fixed,
> so M3–M5 went straight to errors.
>
> **B1 done:** the tensor book's 72 general notes are now the Formulary
> (`content/_language/math/formulary.md`), read by every mathematical text,
> plus its own page and a study page in the app. Popovers are unchanged on
> every page (snapshot-compared). It stays markdown, a notes page, rather
> than §2.1's JSON: structured fields (renderings, spec) come with B3 and C.
>
> **B2 done:** the Conventions Reference (`conventions.md`, `conv:` links; 8
> sections, each with an "Elsewhere" comparison drawn only from §3's vetted
> table, plus a signature-conversion list) and the Notation Guide (`guide.md`:
> reading aloud, two notations, Greek alphabet). Both render on one Notation
> page. The tensor book's notation page is now a list of `conv:` links. Entry
> anchors are held to a baseline (M13, M14).
>
> **B3 done:** formula cards. There are 11 named formulas in
> `formulas.json` with 30 renderings, each with its own "Read as" line, and 14
> tagged occurrences in the tensor book. A tag is a real button around
> KaTeX's output (MathML as its name), and the card opens on the rendering
> the page shows. The build checks that each tagged formula contains one of
> its renderings (M7 as a string match; the symbolic check comes in Phase C).
> B4 (symbol tabs) waits for the rest of B, per the work order.
>
> **C1, C2, C4 done:** `site/math` (see its README).
> - `tex.py` reads the house LaTeX into SymPy, and `geometry.py` computes in
>   the book's conventions.
> - 32 instance checks recompute the hand-computed results: the sphere in its
>   standard and skew charts, the stereographic chart, polar Christoffels,
>   Schwarzschild (Ricci-flat in both card renderings, and V_eff), the
>   Newtonian limit, Newton–Cartan R₀₀, and Euler's rigid-body equations.
> - Values are read off the pages and compared. Mutating a page value makes
>   its check fail.
> - CI runs them.
>
> **None of the published values was wrong.** The index lint (A4) found the
> only errors so far.
>
> **E and G done:**
> - E1: a Hamilton–Jacobi page (ch. 11 p. 3), adapted from the
>   action-function study note: the principal function, generating
>   functions, the motion from three points, HJ, Kepler separation, and the
>   Jacobi-metric eikonal, with a WKB pointer.
> - E2: a gauge-connection page (ch. 14 p. 3): gauge freedom, minimal
>   coupling, D_μ with F as curvature, holonomy and Aharonov–Bohm.
> - E3: the Eisenhart lift as a section of the Newton–Cartan page.
> - E4: the Koopman operator on the phase-space page.
> - G1: "no local geometry" after Darboux (ch. 11), and the twin paradox
>   (ch. 13).
> - G2: the investigations' SymPy checks re-expressed as 11 new site/math
>   instances (43 in all): the action by integrating L, the Eisenhart null
>   condition, Ricci, boost and gauge, the gauge commutator, the Lagrange
>   identity.
> - New Formulary entries (Hamilton–Jacobi equation, gauge connection) and
>   formula cards (hamilton-jacobi, minimal-coupling).
>
> Not taken from the investigations yet: the Noether study note (§6.1
> item 4).
>
> **F, chapters 1–4 done:** `content/quantum-mechanics`, the collection's
> second work.
> - The chapters: states and observables, dynamics, canonical
>   quantization, the harmonic oscillator. Every page ends with a
>   **Classically** paragraph, the static form of H1.
> - Six formula cards and four Formulary entries; a Conventions section and
>   a "Bras and kets" guide entry.
> - The index lint learned quantum notation: exponents of e, labels that are
>   values, chains of zeros.
> - site/math has 9 QM checks (52 in all). One rule changed: a/bc reads as
>   a/(bc).
>
> **H1 done:** `correspondences.json`, 14 entries across the
> two books (quantizes, limit, analogue, breaks). Each endpoint page has a
> closed secondary row, "In quantum mechanics" or "The classical side", with
> the bridge formula set vertically, and the build validates every entry.
>
> **F done (chapters 1–10):** the chapters after the first four are angular
> momentum and spin (the sphere's Killing fields as operators), hydrogen
> (Runge–Lenz and SO(4)), phase space and the classical limit (Wigner,
> Moyal, WKB), symmetry (Wigner's theorem; Galilei and Bargmann, tied to the
> Eisenhart lift), the path integral (Van Vleck), and the relativistic wave
> equations (Klein–Gordon, Dirac). In all:
> - 21 formula cards;
> - 38 correspondences;
> - site/math at 74 checks;
> - a `labels` convention, for letters that are labels rather than tensor
>   indices.
>
> **Still open, in the work order's "rest of B, C and H":**
> - ~~B4~~ done, scoped for accessibility: `\sym` tags a symbol written on its
>   own (a real button). Its card has one tab per meaning, from
>   `symbols.json` (L, T, H for now). Symbols inside larger formulas stay
>   untagged, since KaTeX's visible tree is hidden from assistive technology.
> - C3, partly done: `site/math/agree.py` checks that a card's scalar
>   renderings agree. Schwarzschild, Einstein and Poisson convert out of
>   geometrized units by substitution (G = c = 1 would hide every power of c;
>   a planted c-error is caught); the signature flip uses g → −g; the
>   hydrogen chain is checked. Renderings in index, bra–ket or integral
>   notation remain out of the parser's reach, by design.
> - ~~F3~~: done, scoped. The Dirac | wave-function switch changes
>   self-contained displayed formulas (on the Schrödinger page today); prose
>   stays in Dirac notation. A switch that also changes prose would need
>   passages authored twice.
> - ~~H3~~ done: convention tabs on the Klein–Gordon, Dirac, Schwarzschild
>   and Hamilton cards ((+,−,−,−) and Abraham–Marsden), each checked against
>   the house form in site/math (79 checks). The Einstein equations' Λ sign
>   across sign classes is left out until sourced.
> - ~~H2~~ done: grids for free motion (Newton, Schrödinger, geodesic,
>   Klein–Gordon) and gravity (Poisson, Einstein; quantum cells not in these
>   texts), on those formulas' cards.
> - ~~H4~~ done: at ≥ 1100 px the open correspondence row is a sticky
>   facing column.
> - ~~The Noether study note~~: done; "What a symmetry acts on" in ch. 12
>   p. 1 (histories, characteristics, the Runge–Lenz generalized symmetry,
>   checked).
> - D (Lean) stays deferred.
>
> **Original status: proposal.** It extends the
> Unified Latin Reading Plan (`Plans/unified-latin-reading-plan.md`, local) to the math and
> physics texts. It builds on the finished tensor/mechanics merge
> ([tensor-mechanics-unification.md](tensor-mechanics-unification.md))
> and the metric-first restructure
> ([metric-first-restructure.md](metric-first-restructure.md)).
> The decisions in §10 are needed before Phase B.
>
> **Revised 2026-12-14 after review.**
> - `mathematical-investigations` is our own working material. Take and
>   adapt what is useful, but never link to it or import from it, because
>   it keeps changing (§6.3).
> - Lean is a separable follow-up, Phase D. When it happens it is
>   recapitulated in a small local project here (§4.5), and nothing before
>   it depends on it.

## Goal

Read the mathematical-physics texts as one body of work, the way the Latin
texts now read as one.

- **One collection.** *Mathematical Physics* holds the tensor book and a new
  quantum-mechanics book. Both are enriched with material adapted from
  `mathematical-investigations`. You can move between them without going
  back to the library.
- **One shared language layer.** In Latin a lemma is the same card wherever
  it occurs. Here a **concept or formula** is the same card wherever it
  occurs: the Poisson bracket in chapter 11, in the quantum book and in an
  investigation is one entry. Each text supplies only its own matter.
- **Notation as pronunciation.** The same formula has several standard ways
  to be written (index or index-free, mostly-plus or mostly-minus, Arnold's or
  Abraham–Marsden's symplectic sign, $c = 1$ or SI). The reader can see the
  alternatives, and the build checks that they agree.
- **Checked formulas.** Every formula is mechanically linted. Key formulas are
  checked symbolically against a machine-readable specification. In a later,
  separable phase, the most important results are proved in Lean. The checks
  use the rigor marks from `mathematical-investigations` (✅ 🟡 📝 ❓).
- **Classical beside quantum.** A classical page can open its quantum
  counterpart in place, and a quantum page its classical limit, like the
  facing English of a Latin text. Where the correspondence breaks, the
  break is shown too.

---

## 1. Where we are

### 1.1 Texts in this repo

| Text | Size | State | Role in the collection |
|---|---|---|---|
| `tensor-calculus-on-manifolds` | 15 chapters, ~3,170 lines; ~2,800 inline and ~310 display formulas; 73 notes; 6 generated SVG figures | merged with classical mechanics (2026-10-04), restructured metric-first (2026-10-05) | the spine: geometry, mechanics, relativity |
| `notes-on-sorting` | 2 chapters | small, standalone | **out of scope.** It is computer science, not mathematical physics, and stays a standalone library item |

Coverage gaps in the tensor book that matter for quantum mechanics (grep,
2026-12-14):

- **No Hamilton–Jacobi theory.** This is the bridge to WKB and the path
  integral.
- **No generating functions** beyond a note.
- **Electromagnetism only as an example field.** There is no gauge-connection
  page, which minimal coupling $p \to p - qA$ needs.
- **No quantum material at all.** The only spinor is the Einstein–Cartan note.

Infrastructure already in place:

- the KaTeX macro table (`\tens`, `\Lie`, `\Tor`) in `site/generator/build.js`;
- `note:` popovers with the context-model chrome (Home/Up/Prev-Next);
- the title + contents reading bar, shared by every book;
- `text:` passage links and the "Echoed in" reverse index;
- collections (`content/_collections/latin.md`).

### 1.2 `mathematical-investigations` (sibling repo)

**Use it as a quarry.** The repo is our own and its purpose is ongoing
investigation, so its pages, results, scripts and Lean can change or
disappear.

- Take what is useful and adapt it into this repo's texts and tools. It
  becomes ours: rewritten into the house conventions, with its own checks
  here.
- Nothing here links to it, imports from it at build time, or pins a commit
  of it.
- The table below is a snapshot (2026-12-14) of what is worth taking.

| Investigation | Status | Lean | Relevance |
|---|---|---|---|
| `twin-paradox` | settled | ✅ fully proved (`Minkowski2`, `TwinParadox`) | a worked SR example with a complete proof; the model for "✅ in the reader" |
| `geodesic-mechanics` | exploring | none; 📝 sympy checks | the Jacobi metric (already in ch. 10) and the **Eisenhart/Bargmann lift**: gauge as a coordinate shift, Galilean boosts as isometries, the mass central extension. A direct bridge to Newton–Cartan (ch. 15) and to Bargmann's superselection rule in QM |
| `lagrangian-subsystems` | exploring | 283 lines, partial | `known-results/noether-symmetries.md` is a study note on Noether's theorem that complements ch. 12; `action-function.md` (recovering $L$ from $S$) feeds a Hamilton–Jacobi page |
| `conditional-distribution` | drafted | 174 lines | invariant densities under Hamiltonian flow, Koopman operators: **classical mechanics in Hilbert-space language**, the natural seam with QM |
| `arrow-of-time` | exploring | 11 modules | reversibility and coarse-graining. A research program, not reading material; link to it, don't import it |

Toolchain there: Lean 4 v4.36.0, Mathlib and **Physlib** (relativity,
classical and quantum mechanics), uv/sympy for numerics, and rigor marks per
claim.

**Convention clashes already present.** These are real cases for the
notation layer (§3):

| Item | Tensor book | Investigations |
|---|---|---|
| Hamiltonian vector field | $\iota_{X_H}\omega = -dH$ (Arnold) | $\iota_{X_H}\omega = +dH$ (`geodesic-mechanics` §1) |
| Minkowski form | $(-,+,+,+)$, timelike $g(v,v) < 0$ | prose $(-,+,+,+)$; Lean `Minkowski2` timelike-positive $Q = t^2 - x^2$ |
| Units | $c = 1$ (ch. 13), $G = 1$ (ch. 15) | $c = \hbar = 1$ |
| Macros | `\tens`, `\Lie` | none (they must render on GitHub) |
| Typography | bold italic for index-free tensors | plain italic |

### 1.3 The Latin model, mapped

The Latin collection is the template. Each of its layers has a mathematical
counterpart:

| Latin layer | Where it lives | Mathematical-physics counterpart |
|---|---|---|
| Collection `latin` | `_collections/latin.md` | collection `mathematical-physics` |
| Lexicon: one card per lemma, word-general | `_language/latin/lexicon.json` | **Formulary**: one entry per concept or named formula, context-general (§2) |
| Tokens `<span data-matches="lemma:parse">` | manuscript JSON → markdown | `\fml{id}{…}` and `\sym{id}{…}` in the math (§2.3) |
| Parse: the form in context | `data-matches` parse | **specialization**: which chart, limit or convention this occurrence is in (polar coordinates, $c \to \infty$, $\hbar \to 0$) |
| Paradigm grid, with the in-context form highlighted | card | **regime grid**: one law across the $(c, \hbar, G)$ cube, with this page's cell highlighted (§5.4) |
| Homograph tabs | card | **symbol tabs**: $L$ (Lagrangian, angular momentum, length), $T$, $J$, $H$ (§2.4) |
| Pronunciation: Classical / Ecclesiastical, fixed or a choice per text | `latin_pronunciation` front matter, cards.js | **notation systems**: fixed per text, alternatives on the card (§3) |
| Reference Grammar (A&G seed, hand-edited, stable URLs) | `reference-grammar.json`, `ag:` links | **Conventions Reference**: signs, index rules, typefaces, units, with stable ids and `conv:` links (§2.5) |
| Reader's Guide (`guide:`) | `pronunciation.md`, grammar categories | **Notation Guide**: reading index notation, the summation convention, Dirac notation, "how to say it" |
| "In these texts" | concordance | **"Used in"**: every tagged occurrence across the collection |
| `text:` links, "Echoed in" | B4 | the same scheme, across books and investigations |
| Facing English (`correspondences.json`, asymmetric gaps) | per text | **classical ↔ quantum correspondences**, asymmetric, with the breaks shown (§5) |
| Provenance: editor > Stanza > parser | lexicon | **rigor**: ✅ Lean > CAS-checked > 📝 prose > ❓ |
| Validation C1–C16 (errors block, warnings are backlog) | `validate.js`, `remaining-validate.md` | **M-series invariants** (§4.6) |
| Python pipeline `site/latin` | TEI → spans → cards | `site/math`: formulary tools, the CAS checker, the Lean manifest import |

---

## 2. The shared layer: the Formulary

### 2.1 What an entry is

An entry is a mathematical object or statement that is independent of where
it is used:

```jsonc
// content/_language/math/formulary.json
"poisson-bracket": {
  "title": "Poisson bracket",
  "kind": "definition",               // definition | law | identity | theorem | convention-dependent
  "summary": "The bilinear bracket of two phase-space functions; Hamilton's equations are ḟ = {f, H}.",
  "renderings": {                      // the notations (§3); the first is canonical
    "index":       "\\{f, g\\} = \\frac{\\partial f}{\\partial q^i}\\frac{\\partial g}{\\partial p_i} - \\frac{\\partial f}{\\partial p_i}\\frac{\\partial g}{\\partial q^i}",
    "index-free":  "\\{f, g\\} = \\tens{\\omega}(\\tens{X}_f, \\tens{X}_g)",
    "matrix":      "\\{f, g\\} = (\\nabla f)^{\\mathsf T} J\\, \\nabla g"
  },
  "conventions": { "symplectic": "arnold" },      // which signs the renderings assume
  "spec": "poisson(f, g, q, p)",                  // machine-readable form (§4.3)
  "checks": ["bracket-qp-is-delta", "jacobi-identity"],
  "lean": ["RR.Poisson.jacobi"],                  // Phase D (§4.5), optional; absent = no formal claim
  "rigor": "cas",                                 // lean | lean-sorry | cas | prose | conjecture
  "see": ["symplectic-form", "commutator"],
  "defined": "tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#poisson-brackets"
}
```

- **Context-general, like a word card.** Passage commentary stays on the
  page. (This mirrors the card-scope rule for Latin cards.)
- **One namespace.** The build enforces no collisions or shadowing across
  texts, as it does for the lexicon.
- **Seeded from the 73 tensor-book notes.** The notes are already one entry
  per concept with "Defined on [page]". Phase A moves them into the formulary
  and keeps `note:` as an alias, so no link breaks. A book's own `notes:`
  page keeps only material that is truly local (the running example,
  reading paths).

### 2.2 Entry kinds

| Kind | Examples | Card shows |
|---|---|---|
| definition | metric, Lie bracket, Poisson bracket, commutator | definition, renderings, conventions |
| law | covariant Newton, Hamilton's equations, Schrödinger, Einstein | statement, renderings, regime grid, specializations |
| identity | Cartan's formula, $d^2 = 0$, Jacobi identity, Bianchi | statement, proof status (rigor mark) |
| theorem | Noether, Liouville, Stokes, Stone–von Neumann | statement, hypotheses, rigor mark, Lean link |
| convention | Riemann sign, symplectic sign, signature | the alternatives side by side (§3) |

### 2.3 Tagging formulas in the text

KaTeX's `\htmlData` puts a `data-*` attribute on the rendered span. It needs
the `trust` option, which can be limited to that one command. Two macros
are then enough:

```
\fml{covariant-newton}{\nabla_{\dot q}\dot q = -\operatorname{grad} V}
\sym{lagrangian}{L}
```

- `\fml{id}{…}` → `\htmlData{fml=id}{…}`: the whole formula is tappable and
  opens its card.
- `\sym{id}{…}` → `\htmlData{sym=id}{…}`: a symbol is tappable. This handles
  collisions ($L$ the Lagrangian vs. $\tens{L}$ angular momentum) the way word
  taps handle homographs.
- An optional third form, `\fml[polar]{covariant-newton}{…}`, names the
  **specialization**: the analogue of the parse. The card highlights the
  polar cell, and the checker verifies the page's LaTeX *is* the polar
  specialization (§4.3).

Tagging is **selective**. About 150 load-bearing formulas get `\fml`, and
symbols get `\sym` only where a collision or a first use calls for it. Most
of the ~3,100 formulas stay untagged and get only the lints in §4.1–4.2.
That is the same choice as Latin, where every word is a token but only the
lexicon is shared. Here only the formulary is shared.

`cards.js` gains a formula-card renderer next to the word card, using the
same `#popover-host`, trail, `#g=` state and chrome. A tap target must stay
legible inside a display equation, so `ux-standards.md` gets a "tappable
math" entry: an underline on hover or focus only, the tap area padded, and no
colour at rest.

### 2.4 Symbols and collisions

`symbols.json` maps each glyph to its meanings across the collection. For
example, $L$ means the Lagrangian, angular-momentum magnitude or length;
$H$ means the Hamiltonian, cohomology or Hilbert space.

- A `\sym` tap opens tabs, **one per meaning**. The page's own meaning is
  the default tab, as homograph tabs work. This extends the collision table
  in tensor-mechanics-unification.md §6 into data.
- **Lint:** an untagged glyph whose meaning differs between two pages of the
  same book warns. It's a cheap check against convention drift.

### 2.5 Conventions Reference

`content/_language/math/conventions.json` is the analogue of the Reference
Grammar: hand-edited sections with stable ids, `conv:` links, a standalone
page and in-text popovers.

- **Sections:** index families; summation; signature; Christoffel and
  Riemann order and sign (the MTW three-sign class); form components and
  wedge; symplectic sign and Poisson bracket; Fourier and $\hbar$
  conventions; units ($c$, $G$, $\hbar$, Gaussian vs SI); typefaces.
- **Seed:** the tensor book's notation page and each chapter's Notation
  section, which already record these choices with their sources.
- **Each section has a comparison table** (MTW / Wald / Carroll /
  Landau–Lifshitz / Arnold / Abraham–Marsden / Sakurai / Peskin–Schroeder),
  as tensor-mechanics-unification.md §3 began. These tables are the
  "pronunciation" data (§3).
- **Stable URLs**, as for the Reference Grammar. A moved section fails
  validation until its baseline is updated.

### 2.6 Notation Guide

The analogue of the Reader's Guide (`guide:` links):

- how to read index notation aloud;
- the summation convention and free vs. dummy indices;
- index-free vs. component form;
- bra–ket notation;
- the Greek alphabet. It moves here from the notation page, which becomes
  a one-paragraph pointer.

**Pronunciation, literally.** Each formulary entry can carry a `say` field.
For example, $R^\rho{}_{\sigma\mu\nu}$ is read "R upper rho, lower sigma mu
nu", and $\nabla_{\dot q}\dot q$ is read "nabla along q-dot of q-dot". The
card shows it in a "Read as" line, in the slot the Latin pronunciation line
uses. KaTeX's MathML output plus `aria-label` from `say` also makes tagged
formulas readable by screen readers.

---

## 3. Notation as pronunciation

The Latin pronunciation is one text read aloud two ways. Each text either
fixes a system or offers a choice, and the card shows the line. The
mathematical analogue is one formula **written** in several standard
notations. They fall into three tiers, by how much they change:

### Tier 1: typography (same symbols, different typeface)

Examples:

- bold italic $\tens{v}$ vs. arrow $\vec v$ vs. MTW's tilde for 1-forms;
- italic $d$ vs. ISO upright $\mathrm{d}$;
- $\Lie_X$ (£) vs. $\mathcal{L}_X$.

**Mechanism:** alternative KaTeX macro sets selected at build time or in the
reader. This is cheap and needs no check, because the semantic macros
already carry the meaning.

**Recommendation:** offer no reader toggle. The book's typography was decided
(option A, 2026-10-04), and a toggle would add chrome for little gain. Show
the alternatives on the Conventions Reference instead.

### Tier 2: structural form (same content, different calculus)

Examples:

- index ↔ index-free ↔ matrix ↔ differential forms ↔ vector calculus
  (Maxwell as $d\tens{F} = 0,\ d{\star}\tens{F} = \star\tens{J}$ vs.
  $\partial_{[\mu}F_{\nu\rho]} = 0$ vs. $\nabla\cdot\mathbf{B} = 0,\ \nabla\times\mathbf{E} = -\partial_t\mathbf{B}$);
- in QM: bra–ket ↔ wavefunction ↔ matrix mechanics, and the Schrödinger ↔
  Heisenberg ↔ interaction pictures.

**Mechanism:** hand-authored `renderings` on the formulary entry. Each is
checked against the `spec` (§4.3), so no rendering can drift from the
others.

**On the page:**

- the text is written in the book's notation, the way a Latin text keeps
  its own typography;
- the card shows **tabs, one per rendering**, with the page's rendering first;
- the tensor book already runs index and index-free in parallel, so this
  makes that pairing systematic. The quantum book gets a **page-level**
  choice, *Dirac | wavefunction*, for its tagged formulas: there both forms
  are defensible, as both pronunciations are for Marvell.

### Tier 3: conventions (same law, different signs or units)

Examples:

- signature $(-,+,+,+)$ ↔ $(+,-,-,-)$;
- Arnold ↔ Abraham–Marsden symplectic sign;
- MTW ↔ Weinberg Riemann sign;
- $c = 1$ ↔ SI; $\hbar = 1$ ↔ explicit; Gaussian ↔ SI electromagnetism.

**Mechanism:** a convention is a **rewrite rule on the spec**. Examples:
$g \mapsto -g$; $\omega \mapsto -\omega$; insert $c$ by dimensional analysis.
The alternative rendering is generated or hand-written, then checked by
applying the rule to the spec and comparing (§4.3).

**On the page:** each text declares its conventions in front matter, as
`latin_pronunciation` does:

```yaml
conventions:
  signature: mostly-plus
  symplectic: arnold
  riemann: mtw
  units: { c: 1, G: 1, hbar: explicit }
```

The card for a convention-dependent entry gets a **"Other conventions"** tab
that shows the formula as Landau–Lifshitz, Weinberg or Abraham–Marsden would
write it. This answers the most common real question: "my other textbook
has the opposite sign; is one of us wrong?"

Material adapted from the investigations is **rewritten into the house
conventions** when it is taken. `geodesic-mechanics`' $\iota_{X_H}\omega = +dH$
becomes $-dH$, and its Lorentzian forms take the book's signature. The
check layer (§4.3) verifies that conversion, as it verifies any other
rendering. Where the original sign is common in the literature, it appears
on the card's "Other conventions" tab. A page never mixes conventions.

### What stays out

- **Re-rendering whole pages in another convention.** Prose depends on
  signs ("timelike vectors have negative norm"), so a toggle would make the
  formulas and the prose disagree. Alternatives live on cards and on the
  Conventions Reference.
- **Abstract-index notation (Wald) as a fourth structural form.** It belongs
  in the Conventions Reference as a described alternative, not as renderings.

---

## 4. Mechanical correctness

Five layers, cheapest first. Each layer reports through the existing
validate runner. Errors block the build; warnings are backlog in
`remaining-validate.md`.

### 4.1 L0: every formula parses

- Render all math with KaTeX `throwOnError: true` and a strict *function*
  that returns `'error'` for every code except `htmlExtension`. Plain
  `strict: 'error'` rejects `\htmlData`, which §2.3 needs; the function
  form was tested against the pinned KaTeX 0.16.47. Today a malformed
  formula renders as red text and the build passes.
- **Unknown macros** are errors. Macros must be in `KATEX_MACROS` or KaTeX's
  built-ins, which catches typos like `\Lei`.
- **Check:** a node test with one known-bad formula per failure class.

### 4.2 L1: index and typography lint (all ~3,100 formulas)

A small tokenizer for the house LaTeX subset produces, per formula, the
terms, their factors, and each factor's upper and lower indices. Its handled
patterns are `^{}`, `_{}`, `{}^\mu{}_\nu`, `\partial_\mu`, `\nabla_\mu`,
`\tens{}`, `\fml`/`\sym`. It feeds these checks:

| Check | Rule | Severity at first |
|---|---|---|
| Summation pairs | a repeated index appears once up and once down; a repeated pair in the same position is an error unless the page declares Cartesian / all-down style | warning → error once clean |
| Free-index balance | every term of a sum and both sides of `=` carry the same free indices in the same positions | warning → error |
| Index family | Greek indices in spacetime context, Latin $i, j$ on $Q$, $A, B$ for particles (from the notation page) | warning |
| Bold for index-free | a `\tens` object never carries component indices; a known tensor symbol with no indices and no `\tens` is a warning | warning |
| Symbol meaning | an untagged glyph used with two meanings in one book (§2.4) | warning |
| Upright operators | `tr`, `grad`, `div`, `vol`, `Tor` appear as `\operatorname`, not italic | warning |

**Exemptions:**

- coordinate names used as index values ($g_{\theta\varphi}$);
- explicit $\sum$;
- `\text{}` labels;
- a per-formula `% lint: off` comment for the rare deliberate exception.

**Check:** fixtures from the tensor book's own pages (the covariant-Newton
page above has every pattern).

### 4.3 L2: symbolic checks against the spec (tagged formulas)

This is the layer that checks **the LaTeX is correct against the underlying
formula**.

**Spec.** Each formulary entry carries a machine-readable `spec`: a small
Python DSL over SymPy, with index-aware helpers such as `christoffel(g, x)`,
`riemann(g, x)`, `poisson(f, g, q, p)`, `commutator(A, B)`, `lie_bracket(X, Y)`.
Helpers live in `site/math/spec/`, the analogue of `site/latin/`.

**Round trip.** For each tagged occurrence and each rendering:

1. parse the LaTeX into an expression, using the same house parser as L1
   extended to an AST;
2. apply the occurrence's specialization (chart, limit) or the convention
   rewrite;
3. compare with the spec:
   - first by `simplify(a - b) == 0`;
   - failing that, by evaluating at random rational points, with
     **seeded randomness so results are reproducible**;
4. report mismatch, "unparseable" or "unverified".

**Instances.** Pages state specific results that can be recomputed from
scratch:

- polar Christoffels $\Gamma^r{}_{\varphi\varphi} = -r$;
- the round metric on $S^2$ and its Gaussian curvature $K = 1/r^2$;
- Schwarzschild's $\Gamma$s and $V_\text{eff}$;
- the Newtonian limit $g_{00} \approx -(1 + 2\Phi)$ giving $\ddot x = -\nabla\Phi$.

`checks.json` lists them: metric in, expected LaTeX out. These are the
highest-value checks, because hand-computed components are where errors live.

**Derivation chains.** A display equation with several `=` signs is a chain.
For tagged chains, each step is checked equal to the next under the page's
assumptions, which are stated in the check entry.

**Tooling choice:**

| Option | For | Against |
|---|---|---|
| **SymPy + own index helpers** (recommended) | the Python pipeline already exists (`site/latin`, uv in math-inv); `geodesic-mechanics` and `lagrangian-subsystems` already check with SymPy; full control over the house subset | index-tensor algebra is hand-rolled |
| Cadabra2 | built for field-theory index notation; canonicalises tensor expressions with symmetries | another toolchain; weaker for plain calculus |
| EinsteinPy / `sympy.diffgeom` | ready-made Christoffel and Riemann | covers metrics only; leaves L2's general parsing undone |
| latex2sympy | parses general LaTeX | no index semantics; brittle on the house macros |

**Recommendation:** start with SymPy and component-level computation. Most
claims in the book are about concrete metrics, where components suffice.
Bring in Cadabra2 only if abstract index identities (e.g. Bianchi) need
checking beyond what Lean covers.

**Rigor result.** A passing L2 check earns the `cas` rigor level. It is
*not* ✅. As the investigations' conventions say: "numerics support 📝
claims, they never upgrade a claim to ✅."

### 4.4 L3: numerical sanity (optional, per page)

For dynamical claims, a reference integrator checks them on a sample
trajectory:

- energy conserved;
- the Runge–Lenz vector conserved for Kepler, and precessing under the
  Schwarzschild $-ML^2/r^3$ term;
- Liouville volume preserved.

Use `mathematical-investigations`' convention of a small readable reference
implementation with a fixed seed. These run in `make math-check`, not in
every build.

### 4.5 L4: Lean (Phase D, a separable follow-up)

**Lean is deferred and factored out.** Everything in Phases A–C and E–H
works without it:

- `rigor` tops out at `cas` until Phase D;
- the `lean` field on formulary entries stays empty;
- M9 has nothing to check.

When Phase D happens, it only adds ✅ marks and a statement line on cards.
No other design changes.

**Where Lean lives.** In a small local Lake project, `lean/` in this repo.
The few statements the formulary needs are **recapitulated** there, adapted
from `mathematical-investigations` where a proof already exists (e.g.
`Minkowski2` and `TwinParadox`, ~110 lines). The project never depends on
the other repo.

- **Commit only** the `.lean` sources, `lakefile.toml`, `lean-toolchain`
  and `lake-manifest.json`. The Mathlib cache stays in `.lake/`, which is
  gitignored, and `lake exe cache get` fetches it.
- **Depend on Mathlib only.** Add Physlib only if a target truly needs it.
  Pin the same toolchain the investigations use (v4.36.0), so adapted
  proofs compile unchanged.
- **Scope:** the statements that buy rigour on our pages, ~10 to start
  (table below). Not a corpus. The aim is quality control on this repo's
  math, not a library.

1. **Tag declarations in Lean** with their formulary id, through a small
   attribute in `lean/RR/Formulary.lean`:
   ```lean
   @[formulary "reverse-triangle-minkowski"]
   theorem reverse_triangle … := …
   ```
2. **Export** with `lake exe formulary-export`, which writes
   `content/_language/math/lean.json`. Each record holds the declaration
   name, formulary id, pretty-printed statement, statement hash, the axioms
   used (from `#print axioms`, so `sorryAx` means 🟡), and source file and
   line.
3. **Commit the JSON.** It is generated data, listed in AGENTS.md's
   generated/canonical table. Regenerate it with `make lean` after editing
   `lean/`.
4. **Validate** in the normal build, with no Lean needed in CI:
   - every `"lean"` reference resolves in the manifest;
   - `rigor: lean` requires no `sorryAx`;
   - a changed statement hash sets the entry to **needs-review**: a warning
     until the alignment below is re-confirmed.
5. **Statement alignment.** The gap between a Lean statement and the LaTeX
   cannot be closed mechanically in general. Close it in three parts:
   - **(a)** where the statement is algebraic, L2 compares the Lean
     pretty-print, parsed, with the spec. This covers twin-paradox-style
     inequalities and bracket identities;
   - **(b)** everywhere else, a recorded human review of "this Lean
     statement says this formula", keyed by the hash;
   - **(c)** the card shows the Lean statement verbatim under the formula, so
     the reader can judge the alignment.

**Card display:** the rigor mark, plus "Proved in Lean: `reverse_triangle`"
linking to the file in this repo's `lean/`.

**A lighter CI option:** a separate, manual or nightly workflow can run
`lake build` and check that `lean.json` is current. It is not part of the
per-push checks.

**Realistic first targets.** These are statements Mathlib nearly has, or
that are short to prove. Search Mathlib, and Physlib's source for ideas,
before writing any of them.

| Statement | Where used | Notes |
|---|---|---|
| Reverse triangle inequality, 1+1 Minkowski | ch. 13, QM none | adapt the twin-paradox proof (exists, sorry-free) |
| Poisson bracket: bilinear, antisymmetric, Jacobi, $\{q^i, p_j\} = \delta^i_j$ | ch. 11, QM ch. 3 | finite-dim polynomial or smooth on $\mathbb{R}^{2n}$ |
| $d \circ d = 0$, Cartan's formula | ch. 6 | check Mathlib's `extDeriv` API first |
| **No finite-dim $[X, P] = i\hbar I$** (trace argument) | QM ch. 3 | short, and pedagogically the key "quantum ≠ matrices" fact |
| Robertson uncertainty $\sigma_A\sigma_B \ge \tfrac12\lvert\langle[A,B]\rangle\rvert$ | QM ch. 1 | Cauchy–Schwarz in an inner-product space |
| Pauli algebra; $\mathfrak{su}(2) \cong \mathfrak{so}(3)$ | ch. 12, QM ch. 5 | matrix computation; Physlib likely has the Pauli matrices |
| Ladder operators: $[a, a^\dagger] = 1 \Rightarrow [N, a] = -a$ | QM ch. 4 | pure ring algebra |
| Lorentz boosts compose by adding rapidities | ch. 13 | |
| Liouville: Hamiltonian flow preserves volume (divergence-free) | ch. 11 | the divergence identity at least |
| Bargmann: the Galilei action on Schrödinger is projective, with mass the cocycle | QM ch. 8 | stretch goal |

**Lean's signs.** Recapitulated statements take the house conventions where
that costs little. `Minkowski2`'s timelike-positive $Q = t^2 - x^2$ is
simplest to keep, since its proofs rely on it. Where a statement keeps a
different sign, the manifest record carries a `conventions` field, and
§3's rewrite rules apply in the L2 alignment check.

### 4.6 The M-series invariants

| Id | Invariant | Severity |
|---|---|---|
| M1 | every `\fml`/`\sym` id and `conv:` link resolves; formulary, symbol and convention ids form one namespace | error |
| M2 | every formula parses in KaTeX strict mode; no unknown macros | error |
| M3 | summation pairs (§4.2) | warning → error |
| M4 | free-index balance | warning → error |
| M5 | typography (bold, upright, index families) | warning |
| M6 | every rendering of an entry agrees with its spec | error once the entry has a spec |
| M7 | every tagged occurrence agrees with its entry under its specialization | error |
| M8 | instance checks (`checks.json`) pass | error |
| M9 | (Phase D) Lean refs resolve; `rigor: lean` ⇒ sorry-free; hash changes ⇒ needs-review | error / warning |
| M10 | each text declares `conventions`; each convention-dependent entry names the conventions its renderings assume | error |
| M11 | first use on a page of a term defined elsewhere is linked (the lint proposed in tensor-mechanics-unification §9) | warning |
| M12 | every classical↔quantum correspondence (§5) names both endpoints and a kind | error |

Node runs M1, M2, M9–M12 in `npm run validate`, as now. M3–M5 need the
tokenizer, which can be Node. M6–M8 need SymPy and run as `make math-check`
in Python. CI gets a separate job that installs uv; the job stays read-only,
like `validate.yml`.

---

## 5. Classical and quantum, side by side

### 5.1 The correspondence as data

`content/_collections/mathematical-physics/correspondences.json` pairs
sections across books. It is asymmetric, with gaps on either side, like the
Hortus/Garden correspondences:

```jsonc
{
  "id": "poisson-commutator",
  "classical": "tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#poisson-brackets",
  "quantum":   "quantum-mechanics/03-canonical-quantization/01-brackets-to-commutators.md",
  "kind": "quantizes",                     // quantizes | limit | analogue | breaks
  "bridge": "\\{f, g\\} \\;\\longmapsto\\; \\tfrac{1}{i\\hbar}[\\hat f, \\hat g]",
  "caveat": "groenewold-van-hove"          // formulary id; shown on the card
}
```

**Kinds:**

- **quantizes**: a classical structure with a quantum counterpart;
- **limit**: the quantum statement reduces to the classical one as
  $\hbar \to 0$;
- **analogue**: same structure, with no limit relation (e.g. the symplectic
  form ↔ the imaginary part of the Hilbert inner product);
- **breaks**: a classical fact with no quantum counterpart, or one that
  fails:
  - trajectories;
  - simultaneous sharp $q$ and $p$;
  - Groenewold–van Hove (no consistent quantization of all observables);
  - a Liouville density vs. measurement.

These pages matter as much as the ones that match.

### 5.2 The core correspondences

| Classical (tensor book) | Quantum (new book) | Kind | Bridge |
|---|---|---|---|
| phase space $T^*Q$, symplectic $\tens{\omega}$ | Hilbert space $\mathcal{H}$, $\operatorname{Im}\langle\cdot,\cdot\rangle$ | analogue | Kähler structure on $\mathbb{P}\mathcal{H}$ |
| observable $f(q,p)$ | self-adjoint $\hat f$ | quantizes | Weyl ordering; Groenewold–van Hove caveat |
| Poisson bracket | commutator / $i\hbar$ | quantizes | $\{\,,\} \mapsto (i\hbar)^{-1}[\,,]$; Moyal bracket $\to$ Poisson as $\hbar \to 0$ |
| Hamilton's equations, $\dot f = \{f, H\}$ | Heisenberg equation $\dot{\hat A} = (i\hbar)^{-1}[\hat A, \hat H]$ | quantizes | same form, Tier 2 "pictures" |
| Liouville's equation for $\rho$ | von Neumann equation for $\hat\rho$ | quantizes | |
| Noether: charge $J_\xi$ generates the flow | Stone's theorem: $\hat J$ generates $e^{-i\hat J s/\hbar}$; Wigner's theorem | quantizes | |
| rigid body, $\mathfrak{so}(3)$ Killing fields | angular momentum, spin, $\mathfrak{su}(2)$ double cover | quantizes | half-integer spin: **breaks** (no classical counterpart) |
| Kepler, Runge–Lenz | hydrogen, hidden $SO(4)$ | quantizes | Pauli 1926 |
| action $S$, Hamilton's principle | path integral, $e^{iS/\hbar}$ | limit | stationary phase |
| Hamilton–Jacobi *(new page)* | WKB, eikonal | limit | $\psi \approx A e^{iS/\hbar}$ |
| harmonic oscillator (ch. 11) | ladder operators, $E_n = \hbar\omega(n + \tfrac12)$ | quantizes | zero-point energy: **breaks** |
| mass shell $g^{\mu\nu}p_\mu p_\nu = -m^2$ (ch. 13) | Klein–Gordon | quantizes | $p_\mu \mapsto -i\hbar\partial_\mu$ |
| spinors (Cartan note, ch. 15) | Dirac equation | analogue | |
| Lorentz force, $p \to p - qA$ (ch. 13) | minimal coupling, $U(1)$ gauge | quantizes | needs the gauge-connection page (§6.1) |
| Galilean boost: symmetry up to a total derivative; Eisenhart lift (§6.1 item 3) | Bargmann central extension; mass superselection | analogue | the boost's $s$-shift is the cocycle |
| Koopman–von Neumann: classical flow as a unitary on $L^2$ (§6.1 item 5) | Schrödinger evolution | analogue | the same Hilbert-space form, commuting observables |
| phase-space density $\rho(q,p) \ge 0$ | Wigner function (can be negative) | limit / breaks | |
| deterministic trajectory | measurement, Born rule | **breaks** | |

### 5.3 Reading it

- **On a classical page,** each correspondence anchored there shows a
  closed disclosure, **"In quantum mechanics"**. It follows the C4
  disclosure pattern, closed by default per the 2026-12-14 review. Opening
  it shows the bridge formula and a `text:` passage preview of the quantum
  section, inside the popover, with "Read in context →". This is the
  stay-here verb.
- **On a quantum page,** the disclosure is **"Classically"** (for
  `quantizes`/`analogue`) or **"As ℏ → 0"** (for `limit`).
- **`breaks`** shows as **"No classical counterpart"** or **"No quantum
  counterpart"** with one sentence of why.
- **Formula cards** get a **"Quantum / Classical"** tab where an entry has a
  correspondence: the Poisson bracket card shows the commutator tab.
- **At ≥ 900 px,** a page with several correspondences can show them as a
  facing column, like the Latin/English side-by-side (A8).

### 5.4 The regime grid: the paradigm table of physics

The Latin paradigm grid shows one lemma's forms with the in-context form
highlighted. The physics analogue is **one law across regimes**, laid out
on the $(c, \hbar, G)$ axes (the "cube of physical theories"). For free
motion:

| | $\hbar = 0$ (classical) | $\hbar \ne 0$ (quantum) |
|---|---|---|
| $c = \infty$, flat | $\ddot{\tens{x}} = 0$ | $i\hbar\partial_t\psi = -\frac{\hbar^2}{2m}\nabla^2\psi$ |
| $c < \infty$, flat | $\nabla_{\tens{u}}\tens{u} = 0$ in Minkowski; $p^2 = -m^2$ | Klein–Gordon / Dirac |
| $G \ne 0$ | geodesic in curved $\tens{g}$ | QFT in curved spacetime (stated, not developed) |

- **Card:** the formula card for a `law` entry shows its grid with the
  current page's cell highlighted, the way the in-context form is.
  Neighbouring cells link to where they are developed. Empty cells say "not
  in these texts".
- **Data:** a `regimes` map on the entry, with cell → formulary id or
  rendering. The grid's limit arrows ($c \to \infty$, $\hbar \to 0$) are
  themselves L2 checks: the limit of one cell's spec is the neighbour's.
- **Layout:** follow `paradigm-grid-pattern.md` for wrapping on the phone.

---

## 6. Content: augment, consolidate, import

### 6.1 Tensor book additions (prerequisites for the bridges)

Each item is capped at what a bridge in §5 uses.

1. **Hamilton–Jacobi** (ch. 11, new page 3): the action as a function of
   endpoints, generating functions, the HJ equation, separation for Kepler.
   It draws on `lagrangian-subsystems/known-results/action-function.md`.
   Bridge to WKB.
2. **Gauge connection** (ch. 14, new page): the electromagnetic potential as
   a $U(1)$ connection, $\tens{F} = d\tens{A}$, Maxwell in forms, and the
   charged particle via $p \to p - qA$. The pieces are already scattered
   across ch. 6, 7, 13 and 14; this collects them. Bridge to minimal coupling.
3. **Eisenhart lift** (ch. 15, an aside on the Newton–Cartan page): motions
   as null geodesics of a Brinkmann metric, and boosts as isometries. Drawn
   from `geodesic-mechanics` §3–4. Bridge to Bargmann.
4. **Noether study note** (ch. 12): adapt the "what is a symmetry" framing of
   `noether-symmetries.md` §1–4 (histories, the action, invariance up to
   endpoint terms) into ch. 12's first page, with its exercises as worked
   examples.
5. **Hilbert-space preview** (ch. 11, a short "Without a metric" style
   paragraph): Koopman's observation that a Hamiltonian flow is a unitary
   on $L^2(T^*Q, \mathrm{vol}_\omega)$. It sets up QM ch. 7.

### 6.2 New work: *Quantum Mechanics: the Basics*

**Audience and register:** the tensor book's. It is a reference that keeps
one formulation, writes the classical counterpart beside each structure,
and checks its formulas. It is not a survey of phenomena.

**Conventions:** $\hbar$ explicit; mostly-plus where relativistic; Dirac
notation primary, with wavefunction as the alternative form (Tier 2).

| Ch. | Title | Content | Classical anchor |
|---|---|---|---|
| 1 | States and observables | Hilbert space, bra–ket, self-adjoint operators, spectra, Born rule, expectation, Robertson uncertainty ✅ | phase space, observables |
| 2 | Dynamics | Schrödinger, Heisenberg, interaction pictures; Stone's theorem; the free particle | Hamilton's equations |
| 3 | Canonical quantization | Poisson → commutator; $[q, p] = i\hbar$ has no finite-dim solution ✅; Stone–von Neumann (stated); Groenewold–van Hove (stated) | ch. 11 |
| 4 | The harmonic oscillator | ladder operators ✅, spectrum, coherent states (the most classical states) | ch. 11 oscillator |
| 5 | Angular momentum and spin | $\mathfrak{su}(2)$, $SU(2) \to SO(3)$, spin ½, addition | ch. 12 rigid body, $\mathfrak{so}(3)$ Killing fields |
| 6 | Hydrogen | separation, the Runge–Lenz operator, $SO(4)$ degeneracy | Kepler, Runge–Lenz (ch. 12, 15) |
| 7 | Phase space and the classical limit | Wigner function, Moyal bracket, Ehrenfest, WKB; Koopman–von Neumann as classical mechanics in Hilbert space | Hamilton–Jacobi (new), Liouville |
| 8 | Symmetry | Wigner's theorem, projective representations, the Bargmann extension of Galilei; mass superselection | Noether, the Eisenhart lift |
| 9 | Path integral | $e^{iS/\hbar}$, stationary phase → Hamilton's principle | ch. 10 action |
| 10 | Relativistic wave equations | Klein–Gordon from the mass shell; Dirac and spinors; why single-particle RQM fails (stated) | ch. 13, the Cartan note |
| — | Notes | its local notes; shared concepts live in the formulary | |

**Size:** roughly the tensor book's Part III and IV together, ~1,500–2,000
lines.

**Cap:** no scattering theory, perturbation theory beyond one worked first
order example, QFT, or interpretation beyond the Born rule and the
measurement "breaks" entry. Mark extras optional, as the tensor plan did for
Part V.

**Running example:** the particle on $S^2$, as in the tensor book. Free
quantum motion on the sphere gives spherical harmonics, the spectrum
$\ell(\ell+1)\hbar^2/2mr^2$, and the Laplace–Beltrami operator of the round
metric from ch. 4. The same sphere then runs through both books.

### 6.3 Adapting from the investigations

The investigations are a quarry, not a work in the collection (§1.2). What
is taken is rewritten here as ordinary content, in the house conventions,
with the house macros, and checked here. It has no link, import step or
pinned commit back to the source.

| Take | From | Lands in |
|---|---|---|
| Reverse triangle inequality: prose argument and worked example | `twin-paradox` | ch. 13, a worked example on the relativistic-particle page; its Lean in Phase D |
| Eisenhart/Bargmann lift; gauge as an $s$-shift; boosts as isometries | `geodesic-mechanics` §3–4 | ch. 15 Newton–Cartan aside (§6.1 item 3); QM ch. 8 |
| "Phase space has no local geometry" (Darboux) | `geodesic-mechanics` §1 | ch. 11, a short paragraph after the symplectic form |
| What a Noether symmetry is; exercises | `lagrangian-subsystems/known-results/noether-symmetries.md` | ch. 12 (§6.1 item 4) |
| The action as a function of its endpoints | `…/known-results/action-function.md` | ch. 11 Hamilton–Jacobi (§6.1 item 1) |
| Invariant densities; Koopman operators | `conditional-distribution` | ch. 11 paragraph (§6.1 item 5); QM ch. 7 |
| SymPy check scripts (`eisenhart_checks.py`, `noether_checks.py`, `checks.py`) | the `sim/` folders | `site/math` checks (§4.3), re-expressed as specs and instances |
| Reversibility vs. arrow of time | `arrow-of-time/reversibility.md` | possibly a QM ch. 7 aside; otherwise left alone |

**Rules for adapting:**

- Rewrite into house conventions (§3) and house typography (`\tens`, `\Lie`).
- Re-derive or re-check every formula taken. A 📝 in the source is not a
  check here.
- Cite the literature the source cites, not the investigation.
- Take a result only once its investigation has settled it. The source can
  still be wrong, so the checks here are what make it ours.

**A third work later?** If the adapted studies outgrow their host chapters,
they can become a small *Studies* work in the collection, still written and
owned here. Don't plan for it now.

### 6.4 Consolidation

- **Don't split or re-merge the tensor book.** Its structure is two
  restructures old and settled. The collection is the unifying layer, as it
  was for Ovid and Marvell. The only consolidation is moving its notes into
  the shared formulary (§2.1).
- **Shared assets move up a level:**
  - `content/_language/math/` holds `formulary.json`, `symbols.json`,
    `conventions.json`, `guide.md` and `lean.json`;
  - `content/_collections/mathematical-physics.md` holds the collection.

  This mirrors `_language/latin/`.
- **The KaTeX macro table moves out of `build.js`** into
  `_language/math/macros.json`. Both the build and the L1/L2 parser read it,
  so the two can't disagree about what `\tens` means.
- **Figures:** `site/figures/tensors-for-gr` generates SVG from JS. Each
  generated figure states its parameters, and `make math-check` verifies the
  drawn geometry where a figure claims a value (e.g. the skew chart's
  Jacobian).

---

## 7. Navigation and the app

The navigation needs nothing new. Part D of the Latin plan made every book
read under the same two controls.

- **Collection manifest:**

  ```yaml
  # content/_collections/mathematical-physics.md
  title: Mathematical Physics
  works: [tensor-calculus-on-manifolds, quantum-mechanics]
  menu:
    - title: Texts
      items: [{ works: all }]
    - title: Notation
      items:
        - { guide: reading-indices,  title: Reading formulas, desc: indices, summation, bra–ket }
        - { conv: contents,          title: Conventions,      desc: signs and units, by source }
        - { formulary: contents,     title: Formulary,        desc: every concept and formula }
  ```

- **iOS:** formula cards are popover DOM, so nothing native is needed. Watch
  the injected-asset size:
  - the formulary with renderings is likely 200–400 KB;
  - load it lazily per collection, the way B5's occurrence index was
    measured before shipping;
  - pre-render each rendering's KaTeX HTML at build time, so the card
    doesn't need KaTeX on the client.
- **Web:** KaTeX's `trust` option is limited to `\htmlData`. Document it in
  site-generator.md.

---

## 8. Phases

Each item builds and commits on its own, with its own check. Commit
`content/` together with regenerated `docs/`.

### Phase A: groundwork (no visible change)

- **A1. Strict math:**
  - KaTeX strict mode and fatal unknown macros (M2);
  - macros move to `_language/math/macros.json`;
  - fix whatever this finds.
  - *Check:* node test fixtures; tensor book builds clean.
- **A2. Collection metadata:** add `collection: mathematical-physics` to the
  tensor book and add the manifest. *Check:* schema tests.
- **A3. Conventions in front matter:** the tensor book declares its
  conventions (M10). *Check:* schema.
- **A4. Index lint (M3–M5) as warnings.** Record the count in
  `remaining-validate.md`. *Check:* fixtures. The backlog is listed, not
  fixed.

### Phase B: the formulary and formula cards

- **B1. Seed the formulary** from the 73 notes; `note:` becomes an alias.
  *Check:* every existing `note:` link renders the same card content
  (snapshot diff).
- **B2. Conventions Reference and Notation Guide** from the notation page and
  the chapter Notation sections; add `conv:` links; set the URL baseline.
  *Check:* reference-check equivalent.
- **B3. `\fml`/`\sym` and formula cards:**
  - tag ~50 formulas in the tensor book first (laws and identities);
  - the card has renderings tabs and a "Read as" line;
  - update `ux-standards.md` with tappable math.
  - *Check:* UI on web and in the simulator; M1.
- **B4. Symbol tabs** for the §6 collision set ($L, T, J, K, H, S, \omega$).

### Phase C: symbolic checks

- **C1. `site/math` with the SymPy spec DSL and helpers;** `make math-check`.
  *Check:* its own pytest suite.
- **C2. Instance checks** for every hand-computed component in the tensor
  book:
  - ch. 4 and 8 sphere;
  - ch. 10 polar coordinates;
  - ch. 15 Schwarzschild and the Newtonian limit.

  *Check:* all pass, or the page is corrected. **Expect findings:** this is
  where the value is.
- **C3. LaTeX round-trip** for tagged formulas and renderings (M6, M7).
- **C4. CI job** with uv running `make math-check`, read-only.

### Phase D: Lean (deferred; a separable follow-up)

Nothing in the other phases waits for this one. Start it when the formulary
and the symbolic checks are in place, or skip it.

- **D1. The local `lean/` project:** Mathlib only, toolchain v4.36.0, plus
  the `@[formulary]` attribute and `formulary-export`. Adapt the
  twin-paradox proofs as the first entries. *Check:* `lake build` passes
  and `lean.json` is generated.
- **D2. Wire it in:** `make lean`, M9, and rigor badges and Lean statements
  on cards. Optionally, a manual CI workflow for `lake build`.
- **D3. New Lean targets** from §4.5, in order:
  1. Poisson bracket;
  2. no finite-dim CCR;
  3. Robertson;
  4. ladder algebra;
  5. Pauli.

  Each one upgrades its card from `cas` to ✅.

### Phase E: tensor book bridges (§6.1)

- **E1.** Hamilton–Jacobi.
- **E2.** Gauge connection.
- **E3.** Eisenhart aside.
- **E4.** Koopman paragraph.

Each comes with its formulary entries, tags and instance checks.

### Phase F: the quantum book

- **F1. Outline and conventions;** chapters 1–4, then 5–6 and 7–10.
- **F2. Correspondences (§5)** are written with each chapter, not after it.
- **F3. Dirac | wavefunction page choice** (Tier 2) for this book.

### Phase G: adaptations

These are mostly folded into Phase E, with the rest as their host chapters
are written.

- **G1.** The twin-paradox worked example in ch. 13, and the Darboux
  paragraph in ch. 11.
- **G2.** The SymPy check scripts re-expressed as `site/math` instances.
- **G3.** Later takes, as investigations settle more results.

### Phase H: the integrated experience

- **H1.** The "In quantum mechanics" / "Classically" disclosures from
  `correspondences.json` (M12).
- **H2.** Regime grids on law cards (§5.4), with the limit checks.
- **H3.** "Other conventions" tabs (Tier 3) with their rewrite checks.
- **H4.** Side-by-side classical ↔ quantum at ≥ 900 px.

**Suggested order:** A → B1–B3 → C1–C2 → E with G → F (with H1 as chapters
land) → the rest of B, C and H. D is whenever wanted. C2 comes early because
it is the most likely to find real errors in published pages.

---

## 9. Measures of done

- Every formula in the collection parses strictly (M2 = 0).
- Index lint is at zero errors with a stated warning backlog.
- Every hand-computed component in the tensor book is recomputed (C2).
- ~150 formulary entries have specs, and every rendering agrees with its
  spec.
- If Phase D is done: at least 8 entries are ✅ in Lean, with their
  statements reviewed.
- The quantum book's chapters 1–7 are written, with every §5.2
  correspondence shown in both books.
- On iOS: formula cards, symbol tabs and disclosures work, and the collection
  appears in the title menu.

---

## 10. Decisions needed

| Question | Recommendation |
|---|---|
| Collection name | **Mathematical Physics** (`collection: mathematical-physics`) |
| Is `notes-on-sorting` in it? | **No.** It stays standalone (or goes in a later *Computing* collection) |
| Reader toggle for typography (Tier 1)? | **No.** Show the alternatives on the Conventions Reference |
| Page-level notation choice? | **Only in the quantum book**, *Dirac \| wavefunction*. The tensor book keeps its index/index-free parallel and uses card tabs |
| Material adapted from the investigations: whose conventions? | **Decided:** rewritten into house conventions when taken |
| Where Lean lives | **Decided:** deferred (Phase D). When it is done, a small local `lean/` project recapitulates only what the formulary needs |
| CAS | **SymPy + own helpers**; Cadabra2 only if abstract identities need it |
| Investigations: import or adapt? | **Decided:** adapt freely; never link, import or pin (§6.3) |
| Quantum book: $\hbar$ explicit or $\hbar = 1$? | **Explicit.** The $\hbar \to 0$ limit is the point of §5 |
| Notes → formulary: keep `note:` syntax? | **Yes, as an alias.** New writing uses `\fml` for formulas and `note:` for prose terms |

## 11. Risks

- **Parser scope creep.** The house-LaTeX parser for L1/L2 can grow without
  limit. Cap it to the patterns the tensor book uses. Unparseable formulas
  are "unverified", not errors, and the count of them is a tracked number.
- **Spec drift.** A spec can be as wrong as the LaTeX. Instance checks
  (C2), which compute from a metric rather than restate a result, and Lean
  for the core, are the independent checks. A spec that only restates the
  LaTeX adds nothing, so review specs for independence.
- **Over-tagging.** Tagging every formula would make display math a field
  of tap targets. Keep `\fml` to load-bearing formulas and `\sym` to
  collisions and first uses, and let the lint cover the rest.
- **Convention explosion.** Five interacting sign choices give 32 variants.
  Only show the combinations that real texts use (MTW, Wald, LL, Weinberg,
  Arnold, AM, Sakurai), named by text, not by sign vector.
- **Lean alignment is partly human** (Phase D). Say so on the card: show the
  Lean statement verbatim, and mark it needs-review when its hash changes.
- **Adapted material carries its source's errors.** The investigations are
  working notes; one source note already needed corrections. Re-check
  everything taken (§6.3), don't copy it.
- **The quantum book is new writing at scale.** Write it the way the tensor
  book's Part V was written: capped, with each chapter justified by a
  correspondence or a check.
- **Asset size on iOS.** Measure before shipping H2 and H3, and keep the
  formulary lazily loaded.

## Sources

- The tensor book's notation page and chapter Notation sections;
  [tensor-mechanics-unification.md](tensor-mechanics-unification.md)
  §3 (prior-art notation table) and §6 (collisions).
- `mathematical-investigations`:
  - `common/conventions.md` (rigor marks, numerics never upgrade to ✅);
  - `common/lean-workflow.md` (Mathlib/Physlib v4.36.0; survey before
    defining);
  - investigation READMEs as summarized in §1.2.
- KaTeX `\htmlData` and the `trust` option: tested 2026-12-14 against the
  pinned KaTeX 0.16.47 in `site/generator/node_modules`. `\htmlData` with
  `trust` limited to it emits `data-fml`, and unknown macros throw.
- Physics references named in §5 are standard. Verify each attribution
  (Pauli 1926 on hydrogen; Bargmann 1954; Groenewold 1946 / van Hove 1951;
  Koopman 1931; Wigner 1931/1939) when its page is written.
