import { test } from 'node:test';
import assert from 'node:assert/strict';

import { byEpisode } from '../build.js';

// Pages p1 (1–20), p2 (21–40), p3 (41–60). Episode A opens p1; B begins
// mid-p1; C begins and ends inside p2 (with D after it); nothing begins in p3.
const page = (html_path, lines, episodes) => ({ html_path, lines, ...(episodes ? { episodes } : {}) });
const pages = [
  page('p1.html', [1, 20], [{ numeral: 'I', title: 'A', line: 1 }, { numeral: 'II', title: 'B', line: 12, english: 'b' }]),
  page('p2.html', [21, 40], [{ numeral: 'III', title: 'C', line: 25 }, { numeral: 'IV', title: 'D', line: 33, book: 'II' }]),
  page('p3.html', [41, 60]),
];
const byPath = new Map(pages.map((p) => [p.html_path, p]));
const items = pages.map((p) => ({ html_path: p.html_path, title: p.html_path }));

test('pages group under the episode they begin in; headings link to their rubric', () => {
  const out = byEpisode(items, byPath);
  assert.deepEqual(out.map((g) => [g.title, g.html_path, g.items.map((i) => i.html_path)]), [
    ['I. A', 'p1.html', ['p1.html']],
    ['II. B', 'p1.html#episode-12', ['p2.html']],
    ['III. C', 'p2.html#episode-25', []],
    ['II.IV. D', 'p2.html#episode-33', ['p3.html']],
  ]);
  assert.equal(out[1].sub, 'b');
  assert.ok(out.every((g) => g.episode && g.lang === 'la'));
});

test('a text without episodes keeps its pages as they are', () => {
  const plain = new Map(pages.map((p) => [p.html_path, { html_path: p.html_path, lines: p.lines }]));
  assert.equal(byEpisode(items, plain), items);
});
