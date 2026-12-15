// Math lints over every formula in the mathematical texts (the books that
// declare `conventions`). Data: collectMathFormulas() — Array<{ book, file,
// line, tex, display, text }>. The index analysis is lib/tex-index.js; see
// development/mathematical-physics-unification.md §4.2 for the rules.
//
// Errors: the tensor book was brought to zero on 2026-12-14 (the lint found
// loose spatial index positions in the Newtonian limit and Newton–Cartan).
//
// Exemptions, in the source next to the formula:
//   - "(no sum)" in the formula or on its line: a repeated index that is
//     deliberately not summed (g_{μμ} on an orthogonal basis);
//   - <!-- math-lint: off --> on the line, optionally with a reason after
//     `off:`: formulas shown as counterexamples, or quoted in another
//     notation.

import { lintFormula } from '../lib/tex-index.js';

const lintCache = new WeakMap();
function lint(f) {
  if (!lintCache.has(f)) {
    let violations = [];
    if (!/<!--\s*math-lint:\s*off\b[^>]*-->/.test(f.text ?? '')) {
      violations = lintFormula(f.tex, { labels: f.labels }).violations;
      if (/no sum/.test(f.text ?? '')) violations = violations.filter((v) => v.rule !== 'pair-position' && v.rule !== 'repeated');
    }
    lintCache.set(f, violations);
  }
  return lintCache.get(f);
}

function byRule(rules) {
  return (formulas) => formulas.flatMap((f) => lint(f)
    .filter((v) => rules.includes(v.rule))
    .map((v) => ({ path: `${f.file}:${f.line}`, message: v.message, sample: f.tex.length > 120 ? `${f.tex.slice(0, 117)}…` : f.tex })));
}

export const mathInvariants = [
  {
    id: 'M3',
    description: 'Summation pairs: a repeated index appears once up and once down',
    severity: 'error',
    check: byRule(['pair-position', 'repeated']),
  },
  {
    id: 'M4',
    description: 'Free-index balance: the terms of a sum and the sides of a relation carry the same free indices',
    severity: 'error',
    check: byRule(['balance']),
  },
  {
    id: 'M5',
    description: 'Typography: a bold (index-free) object carries no component indices',
    severity: 'error',
    check: byRule(['bold-indexed']),
  },
  {
    id: 'M13',
    description: 'Published anchors are stable: every baselined Formulary, Conventions and Guide entry still exists',
    severity: 'error',
    check(_formulas, ctx) {
      if (!ctx?.anchorBaseline) return [];
      const now = new Set(ctx.mathAnchors ?? []);
      return ctx.anchorBaseline.filter((a) => !now.has(a)).map((a) => ({
        path: a,
        message: `published anchor "${a}" is gone (renamed or removed entry). Restore it, or run npm run math:baseline and commit the change if that is intended`,
      }));
    },
  },
  {
    id: 'M14',
    description: 'New entries are added to the anchor baseline',
    severity: 'warning',
    check(_formulas, ctx) {
      if (!ctx?.anchorBaseline) return [];
      const base = new Set(ctx.anchorBaseline);
      return (ctx.mathAnchors ?? []).filter((a) => !base.has(a)).map((a) => ({
        path: a,
        message: 'entry not in the anchor baseline (run npm run math:baseline and commit it)',
      }));
    },
  },
  {
    id: 'M11',
    description: 'Defined terms are linked at first use: each page links the first use of every Formulary term (terms.json) it uses',
    severity: 'warning',
    check(_formulas, ctx) {
      return (ctx?.unlinkedTerms ?? []).map((u) => ({
        path: `${u.file}:${u.line}`,
        message: `"${u.phrase}" is not linked to note:${u.key} (npm run math:link-terms)`,
      }));
    },
  },
];
