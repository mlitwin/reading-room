// Grammar invariants (G1–G5). See Plans/language-model-refactor.md.

/** @typedef {import('../schema/language.schema.js').Grammar} Grammar */
/** @typedef {import('./runner.js').Violation} Violation */
/** @typedef {import('./runner.js').Invariant} Invariant */

/** @type {Invariant[]} */
export const grammarInvariants = [
  {
    id: 'G1',
    description: 'All category IDs are unique within the grammar',
    /** @param {Grammar} g */
    check(g) {
      const seen = new Map();
      /** @type {Violation[]} */
      const violations = [];
      for (let i = 0; i < g.categories.length; i++) {
        const cat = g.categories[i];
        if (seen.has(cat.id)) {
          violations.push({
            path: `categories[${i}].id`,
            message: `duplicate category id "${cat.id}" (first at index ${seen.get(cat.id)})`,
          });
        } else {
          seen.set(cat.id, i);
        }
      }
      return violations;
    },
  },

  {
    id: 'G2',
    description: 'All value IDs are unique within each category',
    /** @param {Grammar} g */
    check(g) {
      /** @type {Violation[]} */
      const violations = [];
      for (const cat of g.categories) {
        const seen = new Map();
        for (let i = 0; i < cat.values.length; i++) {
          const val = cat.values[i];
          if (seen.has(val.id)) {
            violations.push({
              path: `${cat.id}.values[${i}].id`,
              message: `duplicate value id "${val.id}" in category "${cat.id}"`,
            });
          } else {
            seen.set(val.id, i);
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'G3',
    description: 'Every value has a non-empty gloss',
    /** @param {Grammar} g */
    check(g) {
      /** @type {Violation[]} */
      const violations = [];
      for (const cat of g.categories) {
        for (const val of cat.values) {
          if (!val.gloss || val.gloss.trim().length === 0) {
            violations.push({
              path: `${cat.id}.${val.id}.gloss`,
              message: `missing or empty gloss`,
            });
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'G4',
    description: 'Grammar terms are unique, glossed, and do not collide with category or value note-keys',
    /** @param {Grammar} g */
    check(g) {
      /** @type {Violation[]} */
      const violations = [];
      const terms = Array.isArray(g.terms) ? g.terms : [];
      if (terms.length === 0) return violations;

      // Slug helper mirrors grammarNotesDict()'s key generation.
      const slug = (s) => String(s).toLowerCase()
        .normalize('NFKD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');

      // Every note-key the value layer already owns (id + label slug + noteRef),
      // and the categories' own (id + label slug), which key their intros.
      const valueKeys = new Set();
      for (const cat of g.categories) {
        valueKeys.add(cat.id);
        valueKeys.add(slug(cat.label));
        for (const val of cat.values) {
          valueKeys.add(val.id);
          valueKeys.add(slug(val.label));
          if (val.noteRef) valueKeys.add(val.noteRef);
        }
      }

      const seen = new Set();
      for (let i = 0; i < terms.length; i++) {
        const t = terms[i];
        if (seen.has(t.id)) {
          violations.push({ path: `terms[${i}].id`, message: `duplicate term id "${t.id}"` });
        }
        seen.add(t.id);
        if (!t.gloss || t.gloss.trim().length === 0) {
          violations.push({ path: `terms[${i}].gloss`, message: `term "${t.id}" missing gloss` });
        }
        for (const key of [t.id, slug(t.label)]) {
          if (valueKeys.has(key)) {
            violations.push({
              path: `terms[${i}]`,
              message: `term note-key "${key}" collides with a category or value`,
            });
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'G5',
    description: 'Reader\'s Guide sections place every value and term exactly once',
    /** @param {Grammar} g */
    check(g) {
      /** @type {Violation[]} */
      const violations = [];
      if (!Array.isArray(g.sections) || g.sections.length === 0) return violations;

      const cats = new Map(g.categories.map((c) => [c.id, c]));
      const termIds = new Set((g.terms ?? []).map((t) => t.id));
      const placed = new Map();     // "cat.value" → section path, for duplicates
      const homes = new Map();      // category id → count of home items
      const termCount = new Map();
      const sectionIds = new Set();

      g.sections.forEach((sec, si) => {
        if (sectionIds.has(sec.id)) violations.push({ path: `sections[${si}].id`, message: `duplicate section id "${sec.id}"` });
        sectionIds.add(sec.id);
        sec.items.forEach((it, ii) => {
          const path = `sections[${si}].items[${ii}]`;
          if (it.term) {
            if (!termIds.has(it.term)) violations.push({ path, message: `unknown term "${it.term}"` });
            termCount.set(it.term, (termCount.get(it.term) ?? 0) + 1);
            return;
          }
          if (it.see) {
            if (!cats.has(it.see)) violations.push({ path, message: `"see" names unknown category "${it.see}"` });
            return;
          }
          const cat = cats.get(it.category);
          if (!cat) { violations.push({ path, message: `unknown category "${it.category}"` }); return; }
          if (!it.inline) homes.set(cat.id, (homes.get(cat.id) ?? 0) + 1);
          const ids = it.values ?? cat.values.map((v) => v.id);
          for (const id of ids) {
            if (!cat.values.some((v) => v.id === id)) {
              violations.push({ path, message: `category "${cat.id}" has no value "${id}"` });
              continue;
            }
            const key = `${cat.id}.${id}`;
            if (placed.has(key)) violations.push({ path, message: `value "${key}" is already placed at ${placed.get(key)}` });
            else placed.set(key, path);
          }
        });
      });

      for (const cat of g.categories) {
        const n = homes.get(cat.id) ?? 0;
        if (n !== 1) violations.push({ path: `categories.${cat.id}`, message: `category needs exactly one home item in sections (has ${n})` });
        for (const v of cat.values) {
          if (!placed.has(`${cat.id}.${v.id}`)) violations.push({ path: `categories.${cat.id}.${v.id}`, message: 'value is not placed in any section' });
        }
      }
      for (const t of g.terms ?? []) {
        const n = termCount.get(t.id) ?? 0;
        if (n !== 1) violations.push({ path: `terms.${t.id}`, message: `term must be placed in exactly one section (is in ${n})` });
      }
      return violations;
    },
  },
];
