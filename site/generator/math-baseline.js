#!/usr/bin/env node
// Write the math reference pages' anchor baseline,
// validate/math-anchors.baseline.json. Invariant M13 fails the build when a
// published anchor (an entry of the Formulary, Conventions or Notation Guide)
// disappears, so links to `…/formulary/index.html#killing-vector` can't break
// silently. Rerun this — and commit the result with the edit — after adding
// entries, or when removing or renaming one is intended.
//
//   npm run math:baseline

import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sharedMathAnchors } from './lib/math-anchors.js';

const here = dirname(fileURLToPath(import.meta.url));
export const MATH_ANCHOR_BASELINE = join(here, 'validate', 'math-anchors.baseline.json');

if (import.meta.url === `file://${process.argv[1]}`) {
  const anchors = await sharedMathAnchors(join(here, '..', '..', 'content'));
  await writeFile(MATH_ANCHOR_BASELINE, JSON.stringify(anchors, null, 1) + '\n');
  console.log(`math anchor baseline: ${anchors.length} anchors → ${MATH_ANCHOR_BASELINE}`);
}
