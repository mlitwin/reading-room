// Index lint (lib/tex-index.js) and the M3–M5 invariants.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintFormula } from '../../lib/tex-index.js';
import { extractFormulas } from '../../lib/math-formulas.js';
import { mathInvariants } from '../math.invariants.js';

const rules = (tex) => lintFormula(tex).violations.map((v) => v.rule);
const clean = (tex) => assert.deepEqual(rules(tex), [], tex);
const flags = (tex, rule) => assert.ok(rules(tex).includes(rule), `${tex} should flag ${rule}; got ${rules(tex)}`);

test('balanced formulas from the tensor book pass', () => {
  for (const tex of [
    'p_i = g_{ij}\\, \\dot q^j',
    '\\tens{T} = T^{\\mu\\nu}\\, \\partial_\\mu \\otimes \\partial_\\nu',
    'T_\\mu{}^\\nu := g_{\\mu\\rho}\\, T^{\\rho\\nu}',
    '\\ddot q^l + \\Gamma^l{}_{jk}\\, \\dot q^j \\dot q^k = -g^{li}\\, \\partial_i V, \\qquad \\Gamma^l{}_{jk} = \\tfrac12\\, g^{li}\\bigl(\\partial_j g_{ki} + \\partial_k g_{ij} - \\partial_i g_{jk}\\bigr)',
    'v\'^{i\'} = (\\partial x\'^{i\'} / \\partial x^j)\\, v^j',
    '\\frac{\\partial L}{\\partial \\dot q^i} \\dot q^i - L',
    '\\nabla_{\\partial_\\mu} \\partial_\\nu = \\Gamma^\\rho{}_{\\mu\\nu}\\, \\partial_\\rho',
    '\\{f, g\\} = \\partial_{q^i} f\\, \\partial_{p_i} g - \\partial_{p_i} f\\, \\partial_{q^i} g',
    '\\nabla_\\mu T^{\\mu\\nu} = 0.',
    'x^\\mu = (t, x, y, z)',
    '\\Lambda^\\mu{}_\\rho\\, \\Lambda^\\nu{}_\\sigma\\, \\eta_{\\mu\\nu} = \\eta_{\\rho\\sigma}',
    '\\boxed{\\quad \\dot q^i = \\frac{\\partial H}{\\partial p_i}, \\qquad \\dot p_i = -\\frac{\\partial H}{\\partial q^i}. \\quad}',
    '\\tens{\\omega} \\wedge \\tens{\\eta} = (-1)^{k\\ell}\\, \\tens{\\eta} \\wedge \\tens{\\omega}',
    'Z^k(M) := \\ker\\bigl(d: \\Omega^k(M) \\to \\Omega^{k+1}(M)\\bigr)',
    '\\int_a^b f\'\\, dx = f(b) - f(a)',
    'T = \\tfrac12 \\sum_A m_A \\lvert \\dot{\\tens{r}}_A \\rvert^2',
    '\\tens{\\omega}(\\tens{v}_1, \\ldots, \\tens{v}_k)',
  ]) clean(tex);
});

test('a pair in the same position is M3', () => {
  flags('v^\\mu \\omega^\\mu', 'pair-position');
  flags('g^{ii}\\, \\partial_i \\Phi', 'repeated');
  assert.deepEqual(rules('g_{\\mu\\mu} \\text{ (no sum)}'), []);
});

test('unbalanced free indices are M4', () => {
  flags('\\Gamma^i{}_{00} = \\partial_i \\Phi', 'balance');
  flags('A^\\mu + B_\\mu', 'balance');
  clean('\\Gamma^i{}_{00} = h^{ij}\\, \\partial_j \\Phi');
});

test('components on a bold object are M5; one label is not', () => {
  flags('\\tens{g}_{\\mu\\nu}', 'bold-indexed');
  clean('\\tens{e}^a');
});

test('formulas are extracted with their line, outside code', () => {
  const fs = extractFormulas('a $x^i$ b `$not$`\n```\n$$no$$\n```\n$$\ny_j\n$$\ncost \\$5 and $z$');
  assert.deepEqual(fs.map((f) => [f.line, f.tex, f.display]), [[1, 'x^i', false], [5, 'y_j', true], [8, 'z', false]]);
});

test('line marks exempt formulas', () => {
  const run = (text, tex) => mathInvariants.flatMap((inv) => inv.check([{ file: 'f.md', line: 1, tex, text }]));
  assert.equal(run('$g_{\\mu\\mu}$ (no sum)', 'g_{\\mu\\mu}').length, 0);
  assert.equal(run('$v^\\mu \\omega^\\mu$ is wrong <!-- math-lint: off -->', 'v^\\mu \\omega^\\mu').length, 0);
  assert.equal(run('$v^\\mu \\omega^\\mu$ <!-- math-lint: off: a counterexample -->', 'v^\\mu \\omega^\\mu').length, 0);
  assert.equal(run('$v^\\mu \\omega^\\mu$', 'v^\\mu \\omega^\\mu').length, 1);
});

test('M13: a baselined anchor that disappears is an error; M14: a new one is a warning', () => {
  const inv = (id) => mathInvariants.find((i) => i.id === id);
  const ctx = { anchorBaseline: ['a', 'b'], mathAnchors: ['a', 'c'] };
  assert.deepEqual(inv('M13').check([], ctx).map((v) => v.path), ['b']);
  assert.deepEqual(inv('M14').check([], ctx).map((v) => v.path), ['c']);
  assert.equal(inv('M13').severity, 'error');
  assert.equal(inv('M14').severity, 'warning');
});

test('quantum notation: exponents, labels that are values, zero chains', () => {
  clean('e^{i\\varphi}\\sin\\theta');                       // an exponent, not an index
  flags('e^a = e_a', 'balance');                              // basis vectors keep their indices
  clean('P(a) = \\langle\\psi\\vert P_a\\vert\\psi\\rangle');  // a is a value: it stands alone in P(a)
  clean('[\\hat q^i, \\hat q^j] = [\\hat p_i, \\hat p_j] = 0'); // a chain of zeros compares nothing
});
