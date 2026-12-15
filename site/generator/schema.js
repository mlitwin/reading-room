import { z } from 'zod';

// gray-matter parses YAML dates as JS Date objects; allow either form.
const dateLike = z.union([z.string(), z.date()]).optional();

// The Latin word popovers' pronunciation; inherited by sub-pages. One system
// where the text settles it (Ovid: `classical`) — the card shows no choice; a
// list where either is defensible (later Latin: `[ecclesiastical, classical]`)
// — the first is the default and the reader may switch, remembered per book
// (site/reader/cards.js).
const pronSystem = z.enum(['classical', 'ecclesiastical']);
const latinPronunciation = z.union([
  pronSystem,
  z.array(pronSystem).min(2, 'a choice lists two or more systems')
    .refine((a) => new Set(a).size === a.length, 'systems must not repeat'),
]).optional();

// The sign and unit conventions a mathematical text's formulas assume
// (development/mathematical-physics-unification.md §3). Formula cards and the
// math checks read them; a page never mixes conventions.
//   signature   Lorentzian signature: mostly-plus (−,+,+,+) or mostly-minus.
//   sign_class  MTW's endpaper classification: the signs of the metric,
//               Riemann and Einstein conventions; MTW itself is "+++".
//   symplectic  arnold: ω = dp ∧ dq, ι_{X_H}ω = −dH;
//               abraham-marsden: ω = dq ∧ dp, ι_{X_H}ω = +dH.
//   units       per constant: 1 (set to one) or explicit; omit a constant
//               the text doesn't use.
//   labels      letters used as labels, not indices (quantum numbers).
const unitSetting = z.union([z.literal(1), z.literal('explicit')]);
const mathConventions = z.object({
  signature: z.enum(['mostly-plus', 'mostly-minus']).optional(),
  sign_class: z.string().regex(/^[+-]{3}$/, 'sign_class is three signs, e.g. "+++"').optional(),
  symplectic: z.enum(['arnold', 'abraham-marsden']).optional(),
  units: z.object({ c: unitSetting, G: unitSetting, hbar: unitSetting }).partial().strict().optional(),
  // Letters this text uses as labels, not tensor indices (quantum numbers:
  // the ℓ of Y_ℓ^m), as TeX ("\\ell"). The index lint treats them as values.
  labels: z.array(z.string().min(1)).optional(),
  // Notations a reader may switch between on this text's tagged formulas
  // (the first is the default): Dirac's bras and kets, or wave functions.
  notations: z.array(z.enum(['dirac', 'wave-function'])).min(2).optional(),
}).strict().refine(
  (c) => !(c.signature && c.sign_class) || (c.signature === 'mostly-plus') === (c.sign_class[0] === '+'),
  'signature and the first sign of sign_class disagree',
).optional();

// Piece: top-level library entry. Either a loose .md at content/ root, or a
// folder's index.md. Surfaces in the library list.
export const PieceSchema = z.object({
  title: z.string().min(1, "title is required"),
  author: z.string().optional(),
  date: dateLike,
  tags: z.array(z.string()).optional(),
  summary: z.string().optional(),
  // Credit line (markdown, inline) shown at the foot of every page of the
  // piece; inherited by sub-pages. For licensed third-party text — e.g. a
  // CC BY licence's required attribution.
  attribution: z.string().optional(),
  source: z.string().url().optional(),
  latin_pronunciation: latinPronunciation,
  conventions: mathConventions,
  // The language the book is read in. `latin` gives every page the study
  // surface (Study button, guide entries, reference grammar in the popover).
  // Optional: a book with Latin-passage spans is detected as Latin anyway.
  language: z.enum(['latin']).optional(),
  // The collection this book belongs to: a manifest in content/_collections/
  // (e.g. `latin`), which lists it among its works.
  collection: z.string().regex(/^[a-z0-9-]+$/, 'collection is a manifest slug').optional(),
  // The work's name where space is short (the reading bar): "Metamorphoses".
  short_title: z.string().min(1).optional(),
}).passthrough();

// Collection: content/_collections/<id>.md — a group of related books (works)
// read together, with shared study material. The body is its introduction.
// A collection menu item (the reading bar's title menu, on the web and in the
// app): a Reader's Guide entry or Reference Grammar section, opened in the
// popover; a page; one work; or all the collection's works.
const MenuItemSchema = z.union([
  z.object({ guide: z.string().min(1), title: z.string().min(1).optional(), desc: z.string().optional() }).strict(),
  z.object({ ref: z.string().min(1), title: z.string().min(1), desc: z.string().optional() }).strict(),
  z.object({ page: z.string().min(1), title: z.string().min(1), desc: z.string().optional() }).strict(),
  z.object({ work: z.string().min(1) }).strict(),
  z.object({ works: z.literal('all') }).strict(),
]);

export const CollectionSchema = z.object({
  title: z.string().min(1, 'title is required'),
  summary: z.string().optional(),
  works: z.array(z.string().min(1)).min(1, 'a collection lists its works'),
  study: z.array(z.object({
    title: z.string().min(1),
    html_path: z.string().min(1),
  }).strict()).optional(),
  // The title menu's sections, after Library and the collection itself. Each
  // collection groups what suits it.
  menu: z.array(z.object({
    title: z.string().min(1),
    items: z.array(MenuItemSchema).min(1),
  }).strict()).optional(),
  // Front matter every work must declare (e.g. `conventions` for the
  // mathematical texts, so cards and checks know each text's signs).
  requires: z.array(z.enum(['conventions', 'latin_pronunciation'])).optional(),
}).strict();

export function validateCollection(filePath, data) {
  const result = CollectionSchema.safeParse(data ?? {});
  if (!result.success) {
    throw new Error(`${filePath}: collection front matter validation failed:\n${formatIssues(result.error.issues)}`);
  }
  return result.data;
}

// Node: anything inside a Book — section index.md or a leaf chapter .md.
// No `tags` (tags live on the Book, not its sub-pages).
// `notes: true` marks a leaf as the book's glossary / footnote source.
export const NodeSchema = z.object({
  title: z.string().min(1, "title is required"),
  author: z.string().optional(),
  date: dateLike,
  summary: z.string().optional(),
  notes: z.boolean().optional(),
  attribution: z.string().optional(),
  // URL of the page's own source document, appended to the attribution footer.
  source: z.string().url().optional(),
  latin_pronunciation: latinPronunciation,
}).passthrough();

function formatIssues(issues) {
  return issues
    .map(i => `  ${i.path.length ? i.path.join('.') : '<root>'}: ${i.message}`)
    .join('\n');
}

export function validatePiece(filePath, data) {
  const result = PieceSchema.safeParse(data ?? {});
  if (!result.success) {
    throw new Error(`${filePath}: front matter validation failed:\n${formatIssues(result.error.issues)}`);
  }
  return result.data;
}

export function validateNode(filePath, data) {
  const result = NodeSchema.safeParse(data ?? {});
  if (!result.success) {
    throw new Error(`${filePath}: front matter validation failed:\n${formatIssues(result.error.issues)}`);
  }
  return result.data;
}

// A book's notes.json: editorial notes keyed by note slug, for books whose
// notes are imported as data rather than written as a notes page (e.g. Milton's
// History of Britain, ~1,700 annotations). `html` is the note body; `note:`
// links inside it become popover buttons like those in a notes page.
export const NotesJsonSchema = z.record(
  z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, 'note keys must be id-safe'),
  z.object({
    title: z.string().min(1),
    html: z.string(),
  }).strict(),
);

export function validateNotesJson(filePath, data) {
  const result = NotesJsonSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`${filePath}: notes.json validation failed:\n${formatIssues(result.error.issues)}`);
  }
  return result.data;
}

// A formula card (content/_language/math/formulas.json): its renderings are
// the tabs, in order; `entry` names a Formulary entry; `defined` the content
// page that develops it.
export const FormulaSchema = z.object({
  title: z.string().min(1),
  entry: z.string().regex(/^[a-z0-9-]+$/).optional(),
  defined: z.string().regex(/\.md$/, 'defined is a content .md path').optional(),
  renderings: z.array(z.object({
    label: z.string().min(1).max(16, 'a tab label fits one row: 16 characters at most'),
    tex: z.string().min(1),
    // How to read this rendering aloud (the card's "Read as" line).
    say: z.string().min(1).optional(),
    // Which notation it is written in, for a text's notation switch.
    notation: z.enum(['dirac', 'wave-function']).optional(),
    // A rendering in a convention other than the house one (conventions.md):
    // the card says which, and site/math checks it against the house form.
    convention: z.object({
      signature: z.enum(['mostly-minus']).optional(),
      symplectic: z.enum(['abraham-marsden']).optional(),
    }).strict().optional(),
  }).strict()).min(1),
  // Renderings that must agree, checked by site/math/agree.py: two labels and
  // a substitution, or a chain (one label) whose sides are equal.
  agree: z.array(z.union([
    z.object({ renderings: z.tuple([z.string(), z.string()]), substitute: z.record(z.string()).optional() }).strict(),
    z.object({ chain: z.string(), substitute: z.record(z.string()).optional() }).strict(),
  ])).optional(),
}).strict();

export function validateFormula(where, data) {
  const result = FormulaSchema.safeParse(data ?? {});
  if (!result.success) throw new Error(`${where}: validation failed:\n${formatIssues(result.error.issues)}`);
  return result.data;
}

// Classical and quantum correspondences (content/_language/math/
// correspondences.json): each pairs a page of each side, except a `breaks`
// entry, which names one side only (the fact with no counterpart).
export const CorrespondenceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(['quantizes', 'limit', 'analogue', 'breaks']),
  classical: z.string().regex(/\.md$/).optional(),
  quantum: z.string().regex(/\.md$/).optional(),
  bridge: z.string().min(1).optional(),
  text: z.string().min(1),
}).strict().refine(
  (c) => (c.kind === 'breaks' ? Boolean(c.classical) !== Boolean(c.quantum) : Boolean(c.classical && c.quantum)),
  'a breaks entry names one side; every other kind names both',
);

export function validateCorrespondence(where, data) {
  const result = CorrespondenceSchema.safeParse(data ?? {});
  if (!result.success) throw new Error(`${where}: validation failed:\n${formatIssues(result.error.issues)}`);
  return result.data;
}

