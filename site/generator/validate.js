#!/usr/bin/env node
// Validation CLI.
//
//   npm run validate                                    # all suites, canonical paths
//   npm run validate -- --suite=lexicon                 # one suite, canonical paths
//   npm run validate -- --suite=grammar --data=<path>   # one suite, custom data path
//
// Canonical paths (defaults when --data / --grammar / --lexicon / --glossary /
// --concordance / --source-tokens are omitted):
//
//   grammar     content/_language/latin/grammar.json
//   lexicon     content/_language/latin/lexicon.json
//   glossary    docs/assets/latin-glossary.json
//   concordance docs/assets/concordance/{text}.json    (--text=<slug>; default: ovid-metamorphoses)
//   source-tokens docs/assets/concordance/{text}.source-tokens.json
//
// Exit codes:
//   0  no failures (or warnings only)
//   1  at least one error-severity invariant failed
//   2  usage error / CLI misuse

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { readdir } from 'node:fs/promises';

import { runSuite, formatReport } from './validate/runner.js';
import { grammarInvariants } from './validate/grammar.invariants.js';
import { lexiconInvariants } from './validate/lexicon.invariants.js';
import { glossaryInvariants } from './validate/glossary.invariants.js';
import { concordanceInvariants } from './validate/concordance.invariants.js';
import { referenceGrammarInvariants } from './validate/reference-grammar.invariants.js';
import { vocabularyInvariants } from './validate/vocabulary.invariants.js';
import { mathInvariants } from './validate/math.invariants.js';
import { collectMathFormulas } from './lib/math-formulas.js';
import { sharedMathAnchors } from './lib/math-anchors.js';
import { allUnlinkedFirstUses } from './lib/math-terms.js';
import matter from 'gray-matter';
import { buildGlossary } from './build-glossary.js';
import { buildConcordance } from './build-concordance.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..', '..');
const LANG_DIR = join(REPO_ROOT, 'content', '_language', 'latin');
const CONTENT_DIR = join(REPO_ROOT, 'content');
const REFERENCE_URL_BASELINE = join(__dirname, 'validate', 'reference-urls.baseline.json');
const MATH_ANCHOR_BASELINE = join(__dirname, 'validate', 'math-anchors.baseline.json');

const SUITE_ORDER = ['grammar', 'lexicon', 'glossary', 'concordance', 'reference', 'vocabulary', 'math'];

const SUITES = {
  grammar: { invariants: grammarInvariants, needs: [] },
  lexicon: { invariants: lexiconInvariants, needs: ['grammar'] },
  glossary: { invariants: glossaryInvariants, needs: ['grammar', 'lexicon'] },
  concordance: { invariants: concordanceInvariants, needs: ['grammar', 'glossary', 'lexicon'] },
  reference: { invariants: referenceGrammarInvariants, needs: ['grammar'] },
  vocabulary: { invariants: vocabularyInvariants, needs: ['lexicon'] },
  math: { invariants: mathInvariants, needs: [] },
};

// Collect per-book vocabulary/ overlay cards as Array<{ id, book, rel, card }>.
// Mirrors build.js's collectVocabularyOverlays, but only gathers — the V*
// invariants do the checking.
async function collectVocabularyOverlays() {
  const out = [];
  let entries;
  try {
    entries = await readdir(CONTENT_DIR, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const vocabDir = join(CONTENT_DIR, entry.name, 'vocabulary');
    let files;
    try {
      files = await readdir(vocabDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const f of files) {
      if (!f.isFile() || !f.name.endsWith('.json')) continue;
      const rel = `${entry.name}/vocabulary/${f.name}`;
      const card = await loadJson(join(vocabDir, f.name));
      out.push({ id: card.id || f.name.replace(/\.json$/, ''), book: entry.name, rel, card });
    }
  }
  return out;
}

// Every lemma id each book's manuscript tokens reference (primary, selected,
// and every data-matches candidate), with its first location — for V4.
async function collectBookLemmaRefs() {
  const out = [];
  for (const book of await discoverTexts()) {
    const ms = await loadJson(join(CONTENT_DIR, book, 'manuscript.latin.json'));
    const refs = new Map();
    for (const line of ms.lines) {
      for (const t of line.tokens) {
        if (t.kind !== 'word') continue;
        const ids = [t.lemma_id, t.selected_lemma_id,
          ...String(t.__data_matches ?? '').split(';').map((p) => p.split(':')[0])];
        for (const id of ids) {
          if (id && !refs.has(id)) refs.set(id, `line ${line.n} "${t.surface}"`);
        }
      }
    }
    out.push({ book, refs });
  }
  return out;
}

const CANONICAL_PATHS = {
  grammar: join(LANG_DIR, 'grammar.json'),
  lexicon: join(LANG_DIR, 'lexicon.json'),
  glossary: join(REPO_ROOT, 'docs', 'assets', 'latin-glossary.json'),
  reference: join(LANG_DIR, 'reference-grammar.json'),
};

// The runtime lexicon (and the glossary derived from it) is the shared file
// plus every per-book vocabulary/ overlay. Suites that resolve lemma_ids from
// glossary entries or concordance tokens must see the same merged doc the
// build uses; the vocabulary suite keeps the shared-only doc so V2's
// shadowing check stays meaningful.
async function loadLexiconDocs(explicitPath) {
  const shared = await loadJson(explicitPath ?? CANONICAL_PATHS.lexicon);
  const byId = new Set(shared.lemmata.map((l) => l.id));
  const lemmata = shared.lemmata.slice();
  for (const o of await collectVocabularyOverlays()) {
    if (!byId.has(o.id)) {
      lemmata.push(o.card);
      byId.add(o.id);
    }
  }
  return { shared, merged: { ...shared, lemmata } };
}

// Texts with a Latin manuscript get a concordance; validate each of them
// when --text is not passed explicitly.
async function discoverTexts() {
  const out = [];
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    try {
      await readFile(join(CONTENT_DIR, entry.name, 'manuscript.latin.json'));
      out.push(entry.name);
    } catch {
      // not a concordance-bearing text
    }
  }
  return out.sort();
}

function canonicalConcordancePath(textSlug) {
  return join(REPO_ROOT, 'docs', 'assets', 'concordance', `${textSlug}.json`);
}
function canonicalSourceTokensPath(textSlug) {
  return join(REPO_ROOT, 'docs', 'assets', 'concordance', `${textSlug}.source-tokens.json`);
}

async function loadJson(path) {
  const text = await readFile(path, 'utf8');
  return JSON.parse(text);
}

// Try loading from a path; on ENOENT, derive in-memory via the build helper.
// This makes validate self-contained: it works on a fresh checkout without
// requiring `make build` to have been run first.
// Derived artifacts are validated as the *current sources* would produce them,
// not as last built into docs/: `make build` validates before it rebuilds, so
// reading docs/assets would check the previous build's glossary/concordance
// and fail (or pass) on stale data after any lexicon or manuscript edit.
// The glossary needs only the lexicon, so it is always derived. The
// concordance needs the chapter markdown, which is gitignored: derive it when
// present (after `make manuscript-md`), else fall back to the committed copy
// (CI, which validates the committed docs/).
async function hasChapterMarkdown(textSlug) {
  try {
    const files = await readdir(join(REPO_ROOT, 'content', textSlug));
    return files.some((f) => /^book\d+-\w+\.md$/.test(f));
  } catch {
    return false;
  }
}

async function loadOrDerive(suiteName, textSlug, explicitPath, lexiconDoc) {
  if (explicitPath) return loadJson(explicitPath);
  if (suiteName === 'glossary') return buildGlossary(lexiconDoc).glossary;
  if (suiteName === 'concordance' && await hasChapterMarkdown(textSlug)) {
    const { concordance } = await buildConcordance(textSlug, join(REPO_ROOT, 'content', textSlug));
    return concordance;
  }
  const canonical = suiteName === 'concordance'
    ? canonicalConcordancePath(textSlug)
    : CANONICAL_PATHS[suiteName];
  try {
    return await loadJson(canonical);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  // Derive in-memory.
  if (suiteName === 'glossary') {
    const { glossary } = buildGlossary(lexiconDoc);
    return glossary;
  }
  if (suiteName === 'concordance') {
    const sourceDir = join(REPO_ROOT, 'content', textSlug);
    const { concordance } = await buildConcordance(textSlug, sourceDir);
    return concordance;
  }
  throw new Error(`cannot derive ${suiteName}: ${canonical} missing and no in-memory builder`);
}

async function loadOrDeriveSourceTokens(textSlug, explicitPath) {
  if (explicitPath) {
    try { return await loadJson(explicitPath); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  if (await hasChapterMarkdown(textSlug)) {
    const { sourceTokens } = await buildConcordance(textSlug, join(REPO_ROOT, 'content', textSlug));
    return sourceTokens;
  }
  const canonical = canonicalSourceTokensPath(textSlug);
  try {
    return await loadJson(canonical);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  // Derive in-memory.
  const sourceDir = join(REPO_ROOT, 'content', textSlug);
  const { sourceTokens } = await buildConcordance(textSlug, sourceDir);
  return sourceTokens;
}

async function runOne(suiteName, values, sharedCtx) {
  const suite = SUITES[suiteName];
  const textSlug = values.text ?? 'ovid-metamorphoses';

  if (!sharedCtx.lexiconDocs) sharedCtx.lexiconDocs = await loadLexiconDocs(values.lexicon);
  sharedCtx.lexicon = sharedCtx.lexiconDocs.merged;

  // Dependencies (grammar, lexicon, glossary) load from explicit flag, the
  // shared cache, or canonical path — in that order.
  const ctx = {};
  for (const dep of suite.needs) {
    if (dep === 'lexicon') {
      ctx.lexicon = suiteName === 'vocabulary'
        ? sharedCtx.lexiconDocs.shared
        : sharedCtx.lexiconDocs.merged;
    } else if (sharedCtx[dep]) {
      ctx[dep] = sharedCtx[dep];
    } else {
      ctx[dep] = await loadOrDerive(dep, textSlug, values[dep], sharedCtx.lexicon);
      sharedCtx[dep] = ctx[dep];
    }
  }

  // The data under test for this suite.
  const data = values.data
    ? await loadJson(values.data)
    : suiteName === 'vocabulary'
      ? await collectVocabularyOverlays()
      : suiteName === 'math'
        ? await collectMathFormulas(CONTENT_DIR)
      : suiteName === 'lexicon'
        ? sharedCtx.lexiconDocs.merged
        : await loadOrDerive(suiteName, textSlug, null, sharedCtx.lexicon);

  if (suiteName === 'vocabulary' && !values.data) {
    ctx.bookRefs = await collectBookLemmaRefs();
  }

  if (suiteName === 'math' && !values.data) {
    ctx.mathAnchors = await sharedMathAnchors(CONTENT_DIR);
    ctx.unlinkedTerms = allUnlinkedFirstUses(CONTENT_DIR, matter);
    try {
      ctx.anchorBaseline = await loadJson(MATH_ANCHOR_BASELINE);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;  // no baseline → M13 skipped
    }
  }

  if (suiteName === 'reference' && !values.data) {
    try {
      ctx.urlBaseline = await loadJson(REFERENCE_URL_BASELINE);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;  // no baseline → R9 skipped
    }
  }

  if (suiteName === 'concordance') {
    try {
      ctx.sourceTokens = await loadOrDeriveSourceTokens(textSlug, values['source-tokens']);
    } catch {
      // C8/C9 skipped if unavailable.
    }
  }
  const displayName = suiteName === 'concordance' ? `concordance/${textSlug}` : suiteName;
  return runSuite(displayName, suite.invariants, data, ctx);
}

async function main() {
  const { values } = parseArgs({
    options: {
      suite: { type: 'string' },
      data: { type: 'string' },
      grammar: { type: 'string' },
      lexicon: { type: 'string' },
      glossary: { type: 'string' },
      concordance: { type: 'string' },
      'source-tokens': { type: 'string' },
      text: { type: 'string' },
      'max-examples': { type: 'string' },
    },
  });

  const suiteName = values.suite ?? 'all';
  if (suiteName !== 'all' && !SUITES[suiteName]) {
    console.error(`Unknown suite "${suiteName}". Valid: all, ${Object.keys(SUITES).join(', ')}.`);
    process.exit(2);
  }

  const suitesToRun = suiteName === 'all' ? SUITE_ORDER : [suiteName];
  const maxExamples = values['max-examples'] ? Number(values['max-examples']) : undefined;

  let anyErrors = false;
  let totalWarnings = 0;
  let totalErrors = 0;
  // sharedCtx caches grammar/lexicon/glossary across suites so we don't reread
  // them. Derived artifacts (glossary, concordance) populate on demand.
  const sharedCtx = {};

  for (const name of suitesToRun) {
    // The concordance suite is per-text: without an explicit --text, run it
    // for every text that carries a Latin manuscript.
    const runs = name === 'concordance' && !values.text
      ? (await discoverTexts()).map((slug) => ({ ...values, text: slug }))
      : [values];
    for (const runValues of runs) {
      const report = await runOne(name, runValues, sharedCtx);
      console.log(formatReport(report, { maxExamples }));
      if (suitesToRun.length > 1 || runs.length > 1) console.log('');
      if (report.hasErrors) anyErrors = true;
      for (const inv of report.invariants) {
        if (inv.passed) continue;
        if (inv.severity === 'error') totalErrors += inv.violations.length;
        else totalWarnings += inv.violations.length;
      }
    }
  }

  if (suitesToRun.length > 1) {
    const verdict = anyErrors ? 'FAIL' : (totalWarnings > 0 ? 'WARN' : 'PASS');
    console.log(`[${verdict}] all suites: ${totalErrors} error-violation(s), ${totalWarnings} warning-violation(s)`);
  }

  process.exit(anyErrors ? 1 : 0);
}

main().catch((err) => {
  console.error(err.stack ?? err);
  process.exit(2);
});
