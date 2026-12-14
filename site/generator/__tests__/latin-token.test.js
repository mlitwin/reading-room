// The reader's one word-button markup (site/reader/latin-token.js): a line
// from assets/latin-texts.json, rendered on the client, must match the same
// line as the build wrote it into its page — so "In these texts" and the page
// can't drift. Reads the committed docs/ (as CI does).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const window = {};
vm.runInNewContext(readFileSync(join(root, 'site/reader/latin-token.js'), 'utf8'), { window });
const { renderLine } = window.LatinToken;
const texts = JSON.parse(readFileSync(join(root, 'docs/assets/latin-texts.json'), 'utf8'));

// The page's line, without what only the page carries (token ids), with
// spacing normalised.
function pageLine(htmlPath, n) {
  const html = readFileSync(join(root, 'docs', htmlPath), 'utf8');
  const m = html.match(new RegExp(`<span class="verse-line" id="l${n}" data-n="${n}">([\\s\\S]*?)</span>\\n`));
  assert.ok(m, `line ${n} on ${htmlPath}`);
  return m[1];
}
const norm = (s) => s.replace(/ data-token-id="[^"]*"/g, '').replace(/\s+/g, ' ').trim();

for (const [work, n] of [['ovid-metamorphoses', 452], ['ovid-metamorphoses', 456], ['ovid-metamorphoses', 222], ['marvell-hortus', 45]]) {
  test(`latin-texts ${work} ${n} renders as its page does`, () => {
    const w = texts.works[work];
    const page = w.pages.find((p) => p.lines[0] <= n && n <= p.lines[1]);
    assert.equal(norm(renderLine(w.lines[n])), norm(pageLine(page.html_path, n)));
  });
}

test('a marked word carries its class', () => {
  const html = renderLine([['Daphnes', 'daphne_n:gen.sg.fem'], ' ', ['Phoebus', 'Phoebus_n:nom.sg.masc']],
    (m) => (m.startsWith('daphne_n') ? 'occ-mark' : ''));
  assert.match(html, /class="latin-token occ-mark"[^>]*data-lemma="daphne_n"/);
  assert.match(html, /class="latin-token" type="button" data-lemma="Phoebus_n"/);
});
