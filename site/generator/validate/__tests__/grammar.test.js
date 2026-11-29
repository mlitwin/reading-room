import { test } from 'node:test';
import assert from 'node:assert/strict';

import { runSuite } from '../runner.js';
import { grammarInvariants } from '../grammar.invariants.js';

const okGrammar = {
  language_id: 'latin',
  categories: [
    {
      id: 'case',
      label: 'Case',
      values: [
        { id: 'nom', label: 'Nom', gloss: '<p>x</p>' },
        { id: 'gen', label: 'Gen', gloss: '<p>x</p>' },
      ],
    },
    {
      id: 'pos',
      label: 'POS',
      values: [{ id: 'noun', label: 'Noun', gloss: '<p>x</p>' }],
    },
  ],
};

test('passes on a clean grammar', () => {
  const report = runSuite('grammar', grammarInvariants, okGrammar);
  assert.equal(report.passed, true);
});

test('G1 catches duplicate category ids', () => {
  const g = structuredClone(okGrammar);
  g.categories[1].id = 'case';
  const report = runSuite('grammar', grammarInvariants, g);
  const g1 = report.invariants.find((x) => x.id === 'G1');
  assert.equal(g1.passed, false);
  assert.match(g1.violations[0].message, /duplicate category id/);
});

test('G2 catches duplicate value ids within a category', () => {
  const g = structuredClone(okGrammar);
  g.categories[0].values.push({ id: 'nom', label: 'Dup', gloss: '<p>x</p>' });
  const report = runSuite('grammar', grammarInvariants, g);
  const g2 = report.invariants.find((x) => x.id === 'G2');
  assert.equal(g2.passed, false);
});

test('G3 catches empty glosses', () => {
  const g = structuredClone(okGrammar);
  g.categories[0].values[0].gloss = '';
  const report = runSuite('grammar', grammarInvariants, g);
  const g3 = report.invariants.find((x) => x.id === 'G3');
  assert.equal(g3.passed, false);
});

const sectioned = () => ({
  ...structuredClone(okGrammar),
  terms: [{ id: 'declension', label: 'Declension', gloss: '<p>x</p>' }],
  sections: [
    { id: 'words', label: 'Parts of Speech', items: [{ category: 'pos' }] },
    { id: 'nominal', label: 'Nouns', items: [{ category: 'case', values: ['gen', 'nom'] }, { term: 'declension' }] },
  ],
});

test('G5 passes when sections place every value and term once', () => {
  const report = runSuite('grammar', grammarInvariants, sectioned());
  assert.equal(report.invariants.find((x) => x.id === 'G5').passed, true);
});

test('G5 catches a value no section places', () => {
  const g = sectioned();
  g.sections[1].items[0].values = ['nom'];
  const g5 = runSuite('grammar', grammarInvariants, g).invariants.find((x) => x.id === 'G5');
  assert.equal(g5.passed, false);
  assert.match(g5.violations[0].message, /not placed/);
});

test('G5 catches a value placed twice, and a category with two homes', () => {
  const g = sectioned();
  g.sections[0].items.push({ category: 'case', values: ['nom'] });
  const msgs = runSuite('grammar', grammarInvariants, g).invariants.find((x) => x.id === 'G5').violations.map((v) => v.message);
  assert.ok(msgs.some((m) => /already placed/.test(m)));
  assert.ok(msgs.some((m) => /exactly one home/.test(m)));
});

test('G5 allows a split category: one home, the rest inline', () => {
  const g = sectioned();
  g.sections[1].items[0].values = ['nom'];
  g.sections[0].items.push({ category: 'case', values: ['gen'], inline: true }, { see: 'case' });
  assert.equal(runSuite('grammar', grammarInvariants, g).invariants.find((x) => x.id === 'G5').passed, true);
});

test('G5 catches unknown categories, values, terms, and see targets', () => {
  const g = sectioned();
  g.sections[1].items.push({ category: 'mood' }, { term: 'conjugation' }, { see: 'voice' });
  g.sections[1].items[0].values.push('xyz');
  const msgs = runSuite('grammar', grammarInvariants, g).invariants.find((x) => x.id === 'G5').violations.map((v) => v.message);
  for (const re of [/unknown category "mood"/, /unknown term "conjugation"/, /unknown category "voice"/, /no value "xyz"/]) {
    assert.ok(msgs.some((m) => re.test(m)), re);
  }
});

test('G4 catches a term whose key collides with a category', () => {
  const g = sectioned();
  g.terms.push({ id: 'case', label: 'Case', gloss: '<p>x</p>' });
  const g4 = runSuite('grammar', grammarInvariants, g).invariants.find((x) => x.id === 'G4');
  assert.equal(g4.passed, false);
});
