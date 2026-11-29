import { test } from 'node:test';
import assert from 'node:assert/strict';

import { guideSections } from '../lib/grammar-guide.js';
import { renderGrammarBody } from '../build-grammar-page.js';

const grammar = () => ({
  language_id: 'latin',
  categories: [
    { id: 'pos', label: 'Part of Speech', values: [{ id: 'noun', label: 'Noun', abbrev: 'n.', gloss: '<p>A noun.</p>' }] },
    {
      id: 'case', label: 'Case', intro: '<p>What <a href="note:nom">case</a> is.</p>',
      values: [
        { id: 'nom', label: 'Nominative', abbrev: 'nom.', gloss: '<p>Subject.</p>' },
        { id: 'voc', label: 'Vocative', abbrev: 'voc.', gloss: '<p>Address.</p>' },
      ],
    },
    {
      id: 'gender', label: 'Gender',
      values: [{ id: 'neut', label: 'Neuter', abbrev: 'n.', gloss: '<p>Neither.</p>' }],
    },
  ],
  terms: [{ id: 'declension', label: 'Declension', gloss: '<p>A pattern; see <a href="note:case">case</a>.</p>' }],
  sections: [
    { id: 'words', label: 'Parts of Speech', items: [{ category: 'pos' }] },
    {
      id: 'nominal', label: 'Nouns', intro: '<p>Declined.</p>',
      items: [{ category: 'case', values: ['voc', 'nom'] }, { category: 'gender' }, { term: 'declension' }],
    },
    { id: 'verbal', label: 'Verbs', items: [{ see: 'case' }] },
  ],
});

test('guideSections resolves items and keeps the listed value order', () => {
  const [words, nominal, verbal] = guideSections(grammar());
  assert.equal(words.items[0].kind, 'category');
  assert.deepEqual(nominal.items[0].values.map((v) => v.id), ['voc', 'nom']);
  assert.equal(nominal.items[2].kind, 'term');
  assert.equal(verbal.items[0].kind, 'see');
  assert.equal(verbal.items[0].section, 'nominal');
});

test('guideSections without sections falls back to every category, then the terms', () => {
  const g = grammar();
  delete g.sections;
  const [only] = guideSections(g);
  assert.deepEqual(only.items.map((it) => it.kind), ['category', 'category', 'category', 'term']);
});

test('the guide page groups by section, one heading for a lone category', () => {
  const html = renderGrammarBody(grammar());
  assert.deepEqual([...html.matchAll(/<h2>([^<]+)/g)].map((m) => m[1]), ['Parts of Speech', 'Nouns', 'Verbs', 'Abbreviations']);
  assert.doesNotMatch(html, /<h3 id="cat-pos"/);          // folded into its section's heading
  assert.match(html, /<h3 id="cat-case">Case<\/h3>/);
  assert.match(html, /<h4 id="voc"[\s\S]*<h4 id="nom"/);  // values one level down, in order
  assert.match(html, /<a href="#cat-case">Case<\/a>: see Nouns\./);
});

test('every in-page link on the guide page has a target', () => {
  const html = renderGrammarBody(grammar());
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(targets.filter((t) => !ids.has(t)), []);
  assert.ok(ids.has('case') && ids.has('nominative'), 'category and label aliases');
  assert.doesNotMatch(html, /grammar-alias-anchor" hidden/);
});

test('the abbreviation key merges a shared abbreviation into one row', () => {
  const html = renderGrammarBody(grammar());
  assert.match(html, /<th scope="row">n\.<\/th><td><a href="#noun">Noun<\/a>; <a href="#neut">Neuter<\/a><\/td>/);
});

test('an unlisted term is on the page but not in the contents', () => {
  const g = grammar();
  g.terms.push({ id: 'first-part', label: 'First part', gloss: '<p>x</p>' });
  g.sections[1].items.push({ term: 'first-part', listed: false });
  const html = renderGrammarBody(g);
  const [toc, body] = html.split('</nav>');
  assert.doesNotMatch(toc, /#first-part/);
  assert.match(body, /<h3 id="first-part"/);
});
