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
//   - <!-- math-lint: off --> on the line: formulas shown as counterexamples.

import { lintFormula } from '../lib/tex-index.js';

const lintCache = new WeakMap();
function lint(f) {
  if (!lintCache.has(f)) {
    let violations = [];
    if (!/<!--\s*math-lint:\s*off\s*-->/.test(f.text ?? '')) {
      violations = lintFormula(f.tex).violations;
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
];
