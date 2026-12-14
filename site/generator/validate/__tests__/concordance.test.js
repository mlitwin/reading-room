import { test } from 'node:test';
import assert from 'node:assert/strict';

import { runSuite } from '../runner.js';
import { concordanceInvariants } from '../concordance.invariants.js';

const grammar = {
  language_id: 'latin',
  categories: [
    {
      id: 'pos',
      label: 'POS',
      values: [
        { id: 'noun', label: 'Noun', gloss: 'x' },
        { id: 'adj', label: 'Adj', gloss: 'x' },
        { id: 'enclitic', label: 'Encl', gloss: 'x' },
      ],
    },
    {
      id: 'case',
      label: 'Case',
      values: [{ id: 'nom', label: 'Nominative', gloss: 'x' }],
    },
    {
      id: 'number',
      label: 'Number',
      values: [{ id: 'sg', label: 'Singular', gloss: 'x' }],
    },
  ],
};

const glossary = {
  language_id: 'latin',
  generated_at: '2026-06-15T00:00:00Z',
  entries: {
    leo: { word: 'leo', candidates: [{ lemma_id: 'leo_n', parses: ['nom.sg'] }] },
    que: { word: 'que', candidates: [{ lemma_id: 'que_encl', parses: ['inv'] }] },
  },
};

const lexicon = {
  language_id: 'latin',
  lemmata: [
    { id: 'leo_n', lemma: 'leo', pos: 'noun', glosses: ['lion'], head: 'leo',
      paradigm: { type: 'noun', rows: ['nom'], cols: ['sg'], cells: { 'nom.sg': 'leo' } } },
    { id: 'que_encl', lemma: 'que', pos: 'enclitic', glosses: ['and'], head: '-que' },
  ],
};

const okConcordance = {
  text_id: 'demo',
  language_id: 'latin',
  generated_at: '2026-06-15T00:00:00Z',
  tokens: {
    'b1-01-001': {
      id: 'b1-01-001',
      surface: 'leo',
      candidates: [{ lemma_id: 'leo_n', parses: ['nom.sg'] }],
      selected_lemma_id: 'leo_n',
      selected_parses: ['nom.sg'],
      pos_hint: 'noun',
    },
  },
};

test('clean concordance passes', () => {
  const report = runSuite('concordance', concordanceInvariants, okConcordance, {
    grammar, glossary, lexicon,
  });
  const failed = report.invariants.filter((x) => !x.passed);
  assert.equal(report.passed, true, JSON.stringify(failed, null, 2));
});

test('C1 flags surface missing from glossary', () => {
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'].surface = 'unknownword';
  c.tokens['b1-01-001'].candidates = [{ lemma_id: 'leo_n', parses: ['nom.sg'] }];
  const report = runSuite('concordance', concordanceInvariants, c, { grammar, glossary, lexicon });
  const inv = report.invariants.find((x) => x.id === 'C1');
  assert.equal(inv.passed, false);
});

test('C4 flags selected_lemma_id not in candidates', () => {
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'].selected_lemma_id = 'nonsense_x';
  const report = runSuite('concordance', concordanceInvariants, c, { grammar, glossary, lexicon });
  const inv = report.invariants.find((x) => x.id === 'C4');
  assert.equal(inv.passed, false);
});

test('C7 flags non-normalized surface', () => {
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'].surface = 'LEO'; // not normalized
  const report = runSuite('concordance', concordanceInvariants, c, { grammar, glossary, lexicon });
  const inv = report.invariants.find((x) => x.id === 'C7');
  assert.equal(inv.passed, false);
});

test('C7a flags unknown pos_hint', () => {
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'].pos_hint = 'xyz';
  const report = runSuite('concordance', concordanceInvariants, c, { grammar, glossary, lexicon });
  const inv = report.invariants.find((x) => x.id === 'C7a');
  assert.equal(inv.passed, false);
});

test('C10 flags unsplit enclitic on a host word', () => {
  const c = {
    text_id: 'demo',
    language_id: 'latin',
    generated_at: '2026-06-15T00:00:00Z',
    tokens: {
      'b1-01-001': {
        id: 'b1-01-001',
        surface: 'populusque',
        candidates: [{ lemma_id: 'leo_n', parses: ['nom.sg'] }], // dummy candidate
      },
    },
  };
  // Add populusque to glossary so C1 passes and we isolate C10:
  const gWithHost = structuredClone(glossary);
  gWithHost.entries.populusque = {
    word: 'populusque',
    candidates: [{ lemma_id: 'leo_n', parses: ['nom.sg'] }],
  };
  const report = runSuite('concordance', concordanceInvariants, c, {
    grammar, glossary: gWithHost, lexicon,
  });
  const inv = report.invariants.find((x) => x.id === 'C10');
  assert.equal(inv.passed, false);
});

test('C10 does not flag bare enclitic standing alone', () => {
  const c = {
    text_id: 'demo',
    language_id: 'latin',
    generated_at: '2026-06-15T00:00:00Z',
    tokens: {
      'b1-01-001': {
        id: 'b1-01-001',
        surface: 'que',
        candidates: [{ lemma_id: 'que_encl', parses: ['inv'] }],
      },
    },
  };
  const report = runSuite('concordance', concordanceInvariants, c, {
    grammar, glossary, lexicon,
  });
  const inv = report.invariants.find((x) => x.id === 'C10');
  assert.equal(inv.passed, true);
});

test('C12 flags a parse atom not defined in grammar', () => {
  const bad = structuredClone(okConcordance);
  bad.tokens['b1-01-001'].candidates[0].parses = ['ppl.nom.sg'];
  const report = runSuite('concordance', concordanceInvariants, bad, {
    grammar, glossary, lexicon,
  });
  const inv = report.invariants.find((x) => x.id === 'C12');
  assert.equal(inv.passed, false);
  assert.match(inv.violations[0].message, /"ppl"/);
});

test('C13 flags a glossary reading the token does not offer', () => {
  const g = structuredClone(glossary);
  g.entries.leo.candidates.push({ lemma_id: 'leo_v', parses: ['1sg.pres.ind.act'] });
  const report = runSuite('concordance', concordanceInvariants, okConcordance, { grammar, glossary: g, lexicon });
  const inv = report.invariants.find((x) => x.id === 'C13');
  assert.equal(inv.passed, false);
  assert.equal(inv.severity, 'warning');
  assert.match(inv.violations[0].message, /also a form of "leo_v"/);
});

test('C13 passes when the token offers every glossary reading', () => {
  const g = structuredClone(glossary);
  g.entries.leo.candidates.push({ lemma_id: 'leo_v', parses: ['1sg.pres.ind.act'] });
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'].candidates.push({ lemma_id: 'leo_v', parses: ['1sg.pres.ind.act'] });
  const report = runSuite('concordance', concordanceInvariants, c, { grammar, glossary: g, lexicon });
  assert.equal(report.invariants.find((x) => x.id === 'C13').passed, true);
});

test('C15 flags a parse list narrowed to one of the cells the surface fills', () => {
  const g = structuredClone(glossary);
  g.entries.leo.candidates[0].parses = ['nom.sg', 'acc.sg', 'voc.sg'];
  const inv = (cc) => runSuite('concordance', concordanceInvariants, cc, { grammar, glossary: g, lexicon })
    .invariants.find((x) => x.id === 'C15');
  const report = inv(okConcordance);
  assert.equal(report.passed, false);
  assert.equal(report.severity, 'error');
  assert.match(report.violations[0].message, /also fills acc\.sg$/); // voc. gap tolerated
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'].candidates[0].parses = ['nom.sg.masc', 'acc.sg.masc'];
  assert.equal(inv(c).passed, true); // gendered parse covers an ungendered cell
});

test('C15 tolerates a vocative behind a degree marker and a num cross-tag', () => {
  const g = structuredClone(glossary);
  g.entries.leo.candidates[0].parses = ['nom.sg', 'comp.voc.sg', 'num'];
  const report = runSuite('concordance', concordanceInvariants, okConcordance, { grammar, glossary: g, lexicon });
  assert.equal(report.invariants.find((x) => x.id === 'C15').passed, true);
});

test('C16 flags a reading whose lemma does not yield the surface, or only as an alt form', () => {
  const inv = (g, cc = okConcordance) => runSuite('concordance', concordanceInvariants, cc, { grammar, glossary: g, lexicon })
    .invariants.find((x) => x.id === 'C16');
  assert.equal(inv(glossary).passed, true);
  const missing = structuredClone(glossary);
  delete missing.entries.leo;
  assert.match(inv(missing).violations[0].message, /is not a form of/);
  const altOnly = structuredClone(glossary);
  altOnly.entries.leo.candidates[0].parses = ['alt'];
  const report = inv(altOnly);
  assert.equal(report.severity, 'warning');
  assert.match(report.violations[0].message, /only an alt form/);
  const honest = structuredClone(okConcordance);
  honest.tokens['b1-01-001'].candidates[0].parses = ['alt'];
  assert.equal(inv(altOnly, honest).passed, true); // an alt reading tagged alt
});

test('C14 flags a parser default Stanza disagrees with, but not an editor one', () => {
  const c = structuredClone(okConcordance);
  const tok = c.tokens['b1-01-001'];
  tok.candidates.push({ lemma_id: 'leo_v', parses: ['1sg.pres.ind.act'] });
  Object.assign(tok, { selected_lemma_id: 'leo_n', selected_by: 'parser', stanza_lemma_id: 'leo_v' });
  const inv = (cc) => runSuite('concordance', concordanceInvariants, cc, { grammar, glossary, lexicon })
    .invariants.find((x) => x.id === 'C14');
  assert.equal(inv(c).passed, false);
  tok.selected_by = 'editor';
  assert.equal(inv(c).passed, true);
});

test('C10 accepts inflected forms of a lemma that ends in -que (utrumque of uterque)', () => {
  const lex = { ...lexicon, lemmata: [...lexicon.lemmata,
    { id: 'uterque_pron', lemma: 'uterque', pos: 'pron', glosses: ['each of two'], head: 'uterque' }] };
  const c = structuredClone(okConcordance);
  c.tokens['b1-01-001'] = { id: 'b1-01-001', surface: 'utrumque', candidates: [{ lemma_id: 'uterque_pron', parses: ['acc.sg.masc'] }] };
  const inv = runSuite('concordance', concordanceInvariants, c, { grammar, glossary, lexicon: lex })
    .invariants.find((x) => x.id === 'C10');
  assert.equal(inv.passed, true);
  c.tokens['b1-01-001'] = { id: 'b1-01-001', surface: 'leoque', candidates: [{ lemma_id: 'leo_n', parses: ['nom.sg'] }] };
  assert.equal(runSuite('concordance', concordanceInvariants, c, { grammar, glossary, lexicon: lex })
    .invariants.find((x) => x.id === 'C10').passed, false);
});
