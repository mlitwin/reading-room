// Strict math (lib/math.js): every formula must parse, undefined macros are
// errors, and \htmlData is the one HTML extension admitted.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import MarkdownIt from 'markdown-it';
import mdKatex from '@vscode/markdown-it-katex';
import { katexOptions, loadMacros, failOnMathErrors } from '../lib/math.js';

const opts = katexOptions();
const render = tex => katex.renderToString(tex, opts);

test('house macros expand', () => {
  assert.ok(loadMacros()['\\tens']);
  assert.match(render('\\tens{g}'), /mathbf|boldsymbol/);
});

test('undefined macro is an error', () => {
  assert.throws(() => render('\\Lei_X'), /Undefined control sequence/);
});

test('non-LaTeX input is an error (strict)', () => {
  assert.throws(() => render('café'), /strict mode/);
});

test('\\htmlData is admitted and emits a data attribute', () => {
  assert.match(render('\\htmlData{fml=poisson-bracket}{\\{f,g\\}}'), /data-fml="poisson-bracket"/);
});

test('other HTML extensions stay untrusted', () => {
  assert.doesNotMatch(render('\\href{https://example.com}{x}'), /<a /);
});

test('a \\gdef on one formula does not leak into the next', () => {
  render('\\gdef\\foo{1}\\foo');
  assert.throws(() => render('\\foo'), /Undefined control sequence/);
});

test('markdown with bad math fails, naming the file', () => {
  const md = new MarkdownIt();
  md.use(mdKatex.default ?? mdKatex, opts);
  failOnMathErrors(md);
  assert.match(md.render('ok $\\tens{v}$'), /katex/);
  const log = console.log; console.log = () => {};
  try {
    assert.throws(() => md.render('bad $\\Lei_X$', { filePath: 'x.md' }), /x\.md: math does not parse: \$\\Lei_X\$/);
    assert.throws(() => md.render('$$\n\\Lei\n$$\n', { filePath: 'y.md' }), /y\.md/);
  } finally { console.log = log; }
});
