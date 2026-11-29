// The Reader's Guide's structure: grammar.json `sections` resolved against its
// categories and terms. Shared by the guide page (build-grammar-page.js) and
// the in-text Study hub (build.js guideNotesDict) so both group alike.
//
// The categories are the parse dimensions — the same nine a morphological tag
// carries (part of speech, person, number, tense, mood, voice, gender, case,
// degree) — and stay as the data has them. Sections are the reader's grouping:
// a category may be split across sections (the finite moods under Verbs, the
// infinitive and participles under the verb's noun and adjective forms) or
// shown once and pointed to from another (number).
//
// Item kinds in a section, as written in grammar.json:
//   { "category": "case", "values": [...]? }  the category's home: heading,
//                                            intro, and its values (all, or
//                                            the listed ones, in that order)
//   { "category": "mood", "values": [...], "inline": true }
//                                            values listed straight into the
//                                            section, under no category heading
//   { "term": "declension" }                 a grammar term; "listed": false
//                                            keeps a sub-entry out of the
//                                            contents and the Study hub
//   { "see": "number" }                      a pointer to a category whose home
//                                            is in another section

/**
 * @param {import('../schema/language.schema.js').Grammar} grammar
 * @returns {Array<{ id: string, label: string, intro?: string, items: Array<object> }>}
 */
export function guideSections(grammar) {
  const categories = new Map((grammar.categories ?? []).map((c) => [c.id, c]));
  const terms = new Map((grammar.terms ?? []).map((t) => [t.id, t]));

  // Without sections, the flat layout: every category, then the terms.
  if (!Array.isArray(grammar.sections) || grammar.sections.length === 0) {
    const items = [...categories.values()].map((cat) => ({ kind: 'category', cat, values: cat.values }));
    for (const term of terms.values()) items.push({ kind: 'term', term, listed: true });
    return [{ id: 'grammar', label: 'Grammar', items }];
  }

  const homeSection = new Map();
  for (const sec of grammar.sections) {
    for (const it of sec.items) {
      if (it.category && !it.inline && !homeSection.has(it.category)) homeSection.set(it.category, sec.id);
    }
  }
  const pick = (cat, ids) => (ids ? ids.map((id) => cat.values.find((v) => v.id === id)).filter(Boolean) : cat.values);

  return grammar.sections.map((sec) => ({
    id: sec.id,
    label: sec.label,
    intro: sec.intro,
    items: sec.items.flatMap((it) => {
      if (it.term) return terms.has(it.term) ? [{ kind: 'term', term: terms.get(it.term), listed: it.listed !== false }] : [];
      if (it.see) {
        const cat = categories.get(it.see);
        return cat ? [{ kind: 'see', cat, section: homeSection.get(it.see) }] : [];
      }
      const cat = categories.get(it.category);
      if (!cat) return [];
      return [{ kind: it.inline ? 'values' : 'category', cat, values: pick(cat, it.values) }];
    }),
  }));
}
