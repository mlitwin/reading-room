import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

import { NotesJsonSchema, PieceSchema, NodeSchema, CollectionSchema } from '../schema.js';

const here = path.dirname(fileURLToPath(import.meta.url));

test('NotesJsonSchema accepts { key: { title, html } }', () => {
  const ok = NotesJsonSchema.safeParse({
    druids: { title: 'Druids', html: '<p>Ancient sources…</p>' },
    '942': { title: '18 years', html: '<p>See <a href="note:druids">x</a>.</p>' },
  });
  assert.equal(ok.success, true);
});

test('NotesJsonSchema rejects non-id-safe keys, missing titles, extra fields', () => {
  assert.equal(NotesJsonSchema.safeParse({ 'a b': { title: 't', html: '' } }).success, false);
  assert.equal(NotesJsonSchema.safeParse({ k: { html: '' } }).success, false);
  assert.equal(NotesJsonSchema.safeParse({ k: { title: 't', html: '', refs: [] } }).success, false);
});

test('attribution / source front matter: string + URL', () => {
  assert.equal(PieceSchema.safeParse({ title: 't', attribution: 'From *X*', source: 'https://e.org/a' }).success, true);
  assert.equal(NodeSchema.safeParse({ title: 't', source: 'not a url' }).success, false);
});

test('latin_pronunciation: one system (fixed) or a list of two or more (a choice)', () => {
  assert.equal(PieceSchema.safeParse({ title: 't', latin_pronunciation: 'classical' }).success, true);
  assert.equal(PieceSchema.safeParse({ title: 't', latin_pronunciation: ['ecclesiastical', 'classical'] }).success, true);
  assert.equal(PieceSchema.safeParse({ title: 't', latin_pronunciation: ['classical'] }).success, false);
  assert.equal(PieceSchema.safeParse({ title: 't', latin_pronunciation: ['classical', 'classical'] }).success, false);
  assert.equal(PieceSchema.safeParse({ title: 't', latin_pronunciation: 'restored' }).success, false);
});

test('collection: a book names a manifest slug; a manifest lists works', () => {
  assert.equal(PieceSchema.safeParse({ title: 't', collection: 'latin' }).success, true);
  assert.equal(PieceSchema.safeParse({ title: 't', collection: 'Latin Poetry' }).success, false);
  assert.equal(CollectionSchema.safeParse({ title: 'Latin', works: ['ovid-metamorphoses'] }).success, true);
  assert.equal(CollectionSchema.safeParse({ title: 'Latin', works: [] }).success, false);
  assert.equal(CollectionSchema.safeParse({ title: 'x', works: ['a'], study: [{ title: 'G' }] }).success, false);
});

test('collection menu: sections of guide / ref / page / work / works items', () => {
  const ok = (menu) => CollectionSchema.safeParse({ title: 'Latin', works: ['a'], menu }).success;
  assert.equal(ok([{ title: 'Language', items: [{ guide: 'grammar', title: 'Grammar', desc: 'terms' }, { ref: 'contents', title: 'Reference Grammar' }] },
    { title: 'Texts', items: [{ works: 'all' }] }]), true);
  assert.equal(ok([{ title: 'Texts', items: [{ work: 'a' }, { page: 'x/index.html', title: 'X' }] }]), true);
  assert.equal(ok([{ title: 'Bad', items: [{ ref: 'contents' }] }]), false);       // a ref needs a title
  assert.equal(ok([{ title: 'Bad', items: [{ works: 'some' }] }]), false);
  assert.equal(ok([{ title: 'Empty', items: [] }]), false);
});

test('Latin manifest validates', () => {
  const raw = fs.readFileSync(path.join(here, '..', '..', '..', 'content', '_collections', 'latin.md'), 'utf8');
  const result = CollectionSchema.safeParse(matter(raw).data);
  assert.equal(result.success, true, JSON.stringify(result.error?.issues));
  assert.deepEqual(result.data.works, ['ovid-metamorphoses', 'marvell-hortus']);
});

test('Milton notes.json validates', () => {
  const file = path.join(here, '../../../content/milton-history-of-britain/notes.json');
  const res = NotesJsonSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')));
  assert.equal(res.success, true, res.success ? '' : JSON.stringify(res.error.issues.slice(0, 3)));
});

test('conventions: signs and units a mathematical text assumes', () => {
  const ok = (conventions) => PieceSchema.safeParse({ title: 't', conventions }).success;
  assert.equal(ok({ signature: 'mostly-plus', sign_class: '+++', symplectic: 'arnold', units: { c: 1, G: 1 } }), true);
  assert.equal(ok({ symplectic: 'abraham-marsden', units: { hbar: 'explicit' } }), true);
  assert.equal(ok({ signature: 'mostly-minus', sign_class: '+++' }), false, 'signature contradicts sign_class');
  assert.equal(ok({ sign_class: '++' }), false);
  assert.equal(ok({ units: { c: 2 } }), false);
  assert.equal(ok({ units: { k: 1 } }), false);
  assert.equal(ok({ symplectic: 'souriau' }), false);
  assert.equal(CollectionSchema.safeParse({ title: 'c', works: ['a'], requires: ['conventions'] }).success, true);
  assert.equal(CollectionSchema.safeParse({ title: 'c', works: ['a'], requires: ['date'] }).success, false);
});
