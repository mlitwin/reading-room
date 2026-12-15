#!/usr/bin/env node
// Link the first use of every Formulary term on each page of the mathematical
// texts (lib/math-terms.js). Review the diff before committing.
//
//   npm run math:link-terms            # write the links
//   npm run math:link-terms -- --dry   # list them only
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { allUnlinkedFirstUses, linkFirstUses } from './lib/math-terms.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.join(here, '..', '..', 'content');
const dry = process.argv.includes('--dry');

const uses = allUnlinkedFirstUses(CONTENT, matter);
const byFile = new Map();
for (const u of uses) {
  console.log(`${u.file}:${u.line}  ${u.phrase} → note:${u.key}`);
  if (!byFile.has(u.file)) byFile.set(u.file, []);
  byFile.get(u.file).push(u);
}
if (!dry) {
  for (const [file, list] of byFile) fs.writeFileSync(path.join(CONTENT, file), linkFirstUses(list[0].src, list));
}
console.log(`${uses.length} first uses ${dry ? 'to link' : 'linked'}`);
