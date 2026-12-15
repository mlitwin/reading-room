// Formula tags (\fml) and cards: lib/math.js and the formulas.json schema.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import mdKatex from '@vscode/markdown-it-katex';
import { katexOptions, failOnMathErrors, taggedFormula, tapTaggedFormulas, formulaStatements, renderingIndex } from '../lib/math.js';
import { FormulaSchema, CorrespondenceSchema } from '../schema.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const FORMULAS = JSON.parse(fs.readFileSync(path.join(here, '../../../content/_language/math/formulas.json'), 'utf8'));

test('\\fml must enclose the whole formula', () => {
  assert.deepEqual(taggedFormula('\\fml{a-b}{x^{i} = {y}}'), { id: 'a-b', body: 'x^{i} = {y}' });
  assert.equal(taggedFormula('x = y'), null);
  assert.throws(() => taggedFormula('x + \\fml{a}{y}'), /whole formula/);
  assert.throws(() => taggedFormula('\\fml{a}{y} + z'), /whole formula/);
});

test('statements ignore \\boxed, spacing, a trailing period; := is =', () => {
  assert.deepEqual(formulaStatements('\\boxed{\\quad J_\\xi := p_i\\, \\xi^i - F, \\qquad p_i = 1. \\quad}'), ['J_\\xi=p_i\\xi^i-F', 'p_i=1']);
});

test('a tagged formula is the rendering it contains', () => {
  const f = { renderings: [{ tex: 'a = b' }, { tex: 'c = d, \\qquad e = f' }] };
  assert.equal(renderingIndex(f, '\\boxed{a = b.}'), 0);
  assert.equal(renderingIndex(f, 'x = 1, \\quad c = d, \\qquad e = f'), 1);
  assert.equal(renderingIndex(f, 'E := a = b'.replace('a = b', 'c = d, e = f')), 1);
  assert.equal(renderingIndex(f, 'g = h'), -1);
});

test('a tagged formula renders as a button that opens its card on its tab', () => {
  const md = new MarkdownIt();
  md.use(mdKatex.default ?? mdKatex, katexOptions());
  failOnMathErrors(md);
  tapTaggedFormulas(md);
  const env = { formulaTab: () => 2 };
  const inline = md.render('see $\\fml{x}{a = b}$', env);
  assert.match(inline, /<button class="fml-link" type="button" data-fml="x" data-fml-tab="2"/);
  const block = md.render('$$\n\\fml{x}{a = b}\n$$\n', env);
  assert.match(block, /<p class="katex-block"><button class="fml-link fml-block"[^>]*>[\s\S]*<\/button><\/p>/);
  assert.deepEqual([...env.referencedFormulas], ['x']);
});

test('formulas.json: every card validates', () => {
  for (const [id, f] of Object.entries(FORMULAS)) {
    if (id.startsWith('_')) continue;
    const r = FormulaSchema.safeParse(f);
    assert.ok(r.success, `${id}: ${JSON.stringify(r.error?.issues)}`);
  }
});

test('correspondences: two sides, or one for a break', () => {
  const ok = (c) => CorrespondenceSchema.safeParse({ id: 'x', text: 't', ...c }).success;
  assert.equal(ok({ kind: 'quantizes', classical: 'a.md', quantum: 'b.md' }), true);
  assert.equal(ok({ kind: 'quantizes', classical: 'a.md' }), false);
  assert.equal(ok({ kind: 'breaks', quantum: 'b.md' }), true);
  assert.equal(ok({ kind: 'breaks', classical: 'a.md', quantum: 'b.md' }), false);
  assert.equal(ok({ kind: 'similar', classical: 'a.md', quantum: 'b.md' }), false);
});


test('a formula with an alternative notation carries both forms, the alternative hidden', () => {
  const md = new MarkdownIt();
  md.use(mdKatex.default ?? mdKatex, katexOptions());
  failOnMathErrors(md);
  tapTaggedFormulas(md);
  const env = {
    formulaTab: () => 0,
    formulaAlternative: () => ({ shown: 'dirac', notation: 'wave-function', tab: 1, html: '<span class="katex">ALT</span>' }),
  };
  const html = md.render('$$\n\\fml{x}{a = b}\n$$\n', env);
  assert.match(html, /data-fml-tab-wave-function="1" data-fml-tab-dirac="0"/);
  assert.match(html, /<span class="fml-form" data-notation="dirac">/);
  assert.match(html, /<span class="fml-form" data-notation="wave-function" hidden><span class="katex">ALT<\/span><\/span>/);
  assert.deepEqual([...env.notationsUsed].sort(), ['dirac', 'wave-function']);
});

test('\\sym tags a symbol written on its own with its meaning', () => {
  assert.deepEqual(taggedFormula('\\sym{T:kinetic-energy}{T}'), { id: 'sym-T', body: 'T', meaning: 'kinetic-energy' });
  assert.throws(() => taggedFormula('x + \\sym{T:kinetic-energy}{T}'), /on its own/);
});
