// Defined terms linked at first use (lib/math-terms.js, validate M11).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { termPatterns, unlinkedFirstUses, linkFirstUses } from '../lib/math-terms.js';

const patterns = termPatterns({
  metric: ['metric'], 'hilbert-space': ['Hilbert space'], orientation: ['orientation'], flow: ['flow'], 'geodesic-deviation': ['geodesic deviation'], geodesic: ['geodesic'],
});
const keys = (src, opts) => unlinkedFirstUses(src, patterns, opts).map((u) => `${u.key}:${u.phrase}`);

test('the first plain use of each term, plurals included', () => {
  assert.deepEqual(keys('A Hilbert space here, and Hilbert spaces there.'), ['hilbert-space:Hilbert space']);
  assert.deepEqual(keys('Two metrics.'), ['metric:metrics']);
});

test('not in math, links, headings, bold definitions, compounds, or contents lines', () => {
  assert.deepEqual(keys('## The metric\n$metric$ and `metric` and [metric](a.md)'), []);
  assert.deepEqual(keys('The **metric** is defined here.'), []);
  assert.deepEqual(keys('Everything is metric-free.'), []);
  assert.deepEqual(keys('1. [Chapter](a.md): the metric and more.'), []);
});

test('time orientation is not orientation; flows is not linked as a noun', () => {
  assert.deepEqual(keys('A time orientation, then an orientation.').map((k) => k), ['orientation:orientation']);
  const u = unlinkedFirstUses('A time orientation, then an orientation.', patterns)[0];
  assert.ok(u.index > 'A time orientation'.length);
  assert.deepEqual(keys('Probability flows along.'), []);
});

test('a page that already links the entry, or defines it, is left alone', () => {
  assert.deepEqual(keys('See [g](note:metric); the metric again.'), []);
  assert.deepEqual(keys('The metric.', { skip: new Set(['metric']) }), []);
});

test('the longer phrase wins its span; linking keeps the text', () => {
  const src = 'Geodesic deviation is about a geodesic.';
  const uses = unlinkedFirstUses(src, patterns);
  assert.deepEqual(uses.map((u) => u.key).sort(), ['geodesic', 'geodesic-deviation']);
  assert.equal(linkFirstUses(src, uses), '[Geodesic deviation](note:geodesic-deviation) is about a [geodesic](note:geodesic).');
});
