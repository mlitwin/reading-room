// Concordance invariants (C1–C15). See Plans/language-model-refactor.md.
//
// Requires ctx: { grammar, glossary, sourceTokens? }.
// sourceTokens is optional — it carries the extracted span data from the
// markdown source for C8/C9 editorial coverage checks. When absent, those
// invariants are skipped (the concordance can still be validated in isolation
// against grammar + glossary alone).

import { normalizeSurface, findUnsplitEnclitic } from '../lib/normalize.js';
import { grammarAtomSet, undefinedAtoms } from './parse-atoms.js';

/** @typedef {import('../schema/concordance.schema.js').Concordance} Concordance */
/** @typedef {import('../schema/glossary.schema.js').Glossary} Glossary */
/** @typedef {import('../schema/language.schema.js').Grammar} Grammar */
/** @typedef {import('./runner.js').Violation} Violation */
/** @typedef {import('./runner.js').Invariant} Invariant */

function categoryValueIds(grammar, categoryId) {
  const cat = grammar.categories.find((c) => c.id === categoryId);
  return cat ? new Set(cat.values.map((v) => v.id)) : new Set();
}

/** @type {Invariant[]} */
export const concordanceInvariants = [
  {
    id: 'C1',
    description: 'Every token surface has a glossary entry',
    severity: 'warning', // missing surface = lexicon enrichment task per Decision 3
    /** @param {Concordance} c */
    check(c, ctx) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (!ctx.glossary.entries[tok.surface]) {
          violations.push({
            path: `tokens.${id}`,
            message: `surface "${tok.surface}" not in glossary`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C2',
    description: 'Every concordance candidate lemma_id appears in the glossary for that surface',
    severity: 'warning', // paradigm-strip fallout: stub lemmata lost their inflected forms
    /** @param {Concordance} c */
    check(c, ctx) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        const entry = ctx.glossary.entries[tok.surface];
        if (!entry) continue;
        const knownLemmaIds = new Set(entry.candidates.map((x) => x.lemma_id));
        for (const cand of tok.candidates) {
          if (!knownLemmaIds.has(cand.lemma_id)) {
            violations.push({
              path: `tokens.${id}.candidates`,
              message: `lemma "${cand.lemma_id}" not in glossary entry for "${tok.surface}"`,
            });
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'C3',
    description: 'Concordance parses are a subset of glossary parses for each lemma',
    severity: 'warning', // adjective paradigms missing voc cells — paradigm-expansion backlog
    /** @param {Concordance} c */
    check(c, ctx) {
      const INVARIANT_POS_PARSES = new Set(['adv', 'prep', 'conj', 'interj', 'enclit']);
      const lexById = ctx.lexicon
        ? new Map(ctx.lexicon.lemmata.map((l) => [l.id, l]))
        : null;
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        const entry = ctx.glossary.entries[tok.surface];
        if (!entry) continue;
        const glossaryParses = new Map(entry.candidates.map((x) => [x.lemma_id, new Set(x.parses)]));
        for (const cand of tok.candidates) {
          const allowed = glossaryParses.get(cand.lemma_id);
          if (!allowed) continue;
          const lemma = lexById?.get(cand.lemma_id);
          const lemmaIsInvariant = lemma && INVARIANT_POS_PARSES.has(lemma.pos === 'enclitic' ? 'enclit' : lemma.pos);
          for (const p of cand.parses) {
            if (allowed.has(p)) continue;
            // Invariant POS lemmata (prep / adv / conj / interj / enclit) often
            // do double-duty in classical Latin — "ante" can be either adv or
            // prep depending on syntactic context. The markdown editor signals
            // this by listing both parses; the glossary only carries the
            // canonical one. Accept any other invariant-POS parse on an
            // invariant-POS lemma so this routine cross-tagging doesn't drown
            // out genuine paradigm gaps.
            if (lemmaIsInvariant && INVARIANT_POS_PARSES.has(p)) continue;
            // Gender-agnostic comparison: for personal/reflexive pronouns
            // (ego, tu, nos, vos, sui) and any other lemma whose paradigm
            // stores cells without a gender suffix, accept a markdown parse
            // that includes a gender if the gender-stripped form is in the
            // paradigm. E.g., glossary has `dat.sg` for ego_pron; markdown
            // tags "mihi" as `dat.sg.masc,dat.sg.fem`; both should match.
            const stripped = p.replace(/\.(masc|fem|neut)(?=\.|$)/, '');
            if (stripped !== p && allowed.has(stripped)) continue;
            // Reverse: accept a bare (non-gendered) parse when the paradigm
            // stores only gendered cells — e.g. vivax_adj / possum participle.
            // If p has no gender and at least one of p+.masc/fem/neut is in
            // the glossary, the parse is correct but under-specified.
            if (stripped === p && ['masc','fem','neut'].some(g => allowed.has(p + '.' + g))) continue;
            // Suppletive / alternate-form surfaces — magis/maior/maximus on
            // magnus_adj, Phoebe on Phoebus_n, etc. — enter the glossary
            // tagged with an "alt" marker. Accept any markdown parse on those
            // surfaces; their grammatical analysis lives in a related lemma
            // pending an editorial split.
            if (allowed.has('alt')) continue;
            // Indeclinable adj / one-form noun used adverbially or with the
            // lemma's id-suffix parse: tot_adj's `adv` use, mille_num's `num`
            // use, nefas_n's `adv` use. Accept when the markdown parse equals
            // either the lemma's pos or the lemma's id-suffix (the
            // noParadigmParse marker), and the token surface is the lemma's
            // citation form.
            if (lemma) {
              const tokSurface = tok.surface;
              const lemmaForm = lemma.lemma.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/j/g, 'i').replace(/v/g, 'u');
              if (tokSurface === lemmaForm) {
                const ix = lemma.id.lastIndexOf('_');
                const idSuffix = ix >= 0 ? lemma.id.slice(ix + 1) : null;
                if (p === lemma.pos || (idSuffix && p === idSuffix)) continue;
                // Indeclinables (tot, totidem, nefas, mille, sponte, …) can
                // double as adverbs / prepositions / conjunctions in classical
                // usage; accept any invariant-POS parse on the lemma's own
                // citation form.
                if (INVARIANT_POS_PARSES.has(p)) continue;
              }
            }
            // Non-finite verb forms: markdown tags participle / gerundive /
            // gerund / future-participle surfaces with a bare case-style
            // parse ("gen.pl.neut" for habendum, "nom.sg.fem" for amans) when
            // the cell keys carry a marker prefix (pap., ppp., gerundive.,
            // ger., fap.). Accept the markdown parse if any of those
            // prefixed cells matches.
            if (lemma && lemma.pos === 'verb' && /^[a-z]+\.(sg|pl)(\.(?:masc|fem|neut))?$/.test(p)) {
              const prefixed = ['pap.', 'ppp.', 'gerundive.', 'ger.', 'fap.']
                .some((pre) => allowed.has(pre + p));
              if (prefixed) continue;
            }
            // Paradigmless lemmata (manifesta_adv, sponte_adv, mariti_adv —
            // entries mistakenly classified as adv when they're substantivized
            // adj / noun surfaces) can't disprove any parse: they offer the
            // single bare-POS code from noParadigmParse and nothing else.
            // L8a already flags these as editorial backlog (declinable POS
            // without paradigm); rather than double-counting the same problem
            // here, accept the markdown parse. The fix lives in the lexicon,
            // not the validator.
            if (lemma && !lemma.paradigm && !lemma.ppp_paradigm) continue;
            violations.push({
              path: `tokens.${id}.candidates.${cand.lemma_id}`,
              message: `parse "${p}" not in glossary for this lemma`,
            });
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'C4',
    description: 'If selected_lemma_id is set, it appears in the candidate list',
    /** @param {Concordance} c */
    check(c) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (!tok.selected_lemma_id) continue;
        const ids = tok.candidates.map((x) => x.lemma_id);
        if (!ids.includes(tok.selected_lemma_id)) {
          violations.push({
            path: `tokens.${id}.selected_lemma_id`,
            message: `"${tok.selected_lemma_id}" not in candidates`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C5',
    description: "If selected_parses is set, each entry is in the selected lemma's parses",
    /** @param {Concordance} c */
    check(c) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (!tok.selected_parses) continue;
        if (!tok.selected_lemma_id) {
          violations.push({
            path: `tokens.${id}`,
            message: `selected_parses set without selected_lemma_id`,
          });
          continue;
        }
        const cand = tok.candidates.find((x) => x.lemma_id === tok.selected_lemma_id);
        if (!cand) continue; // C4 reports
        const allowed = new Set(cand.parses);
        for (const p of tok.selected_parses) {
          if (!allowed.has(p)) {
            violations.push({
              path: `tokens.${id}.selected_parses`,
              message: `parse "${p}" not in selected lemma's parse list`,
            });
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'C6',
    description: 'Token IDs are unique within the concordance',
    /** @param {Concordance} c */
    check(c) {
      /** @type {Violation[]} */
      const violations = [];
      // The schema keys by id, so duplicate keys would already collapse during
      // load. This invariant catches the case where the inner id field
      // disagrees with its containing key.
      for (const [key, tok] of Object.entries(c.tokens)) {
        if (tok.id !== key) {
          violations.push({
            path: `tokens.${key}.id`,
            message: `inner id "${tok.id}" does not match key`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C7',
    description: 'Token surfaces are normalized (idempotent under normalizeSurface)',
    /** @param {Concordance} c */
    check(c) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        const renormalized = normalizeSurface(tok.surface);
        if (renormalized !== tok.surface) {
          violations.push({
            path: `tokens.${id}.surface`,
            message: `surface "${tok.surface}" not in normal form (would normalize to "${renormalized}")`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C7a',
    description: 'pos_hint is a valid pos value and consistent with at least one candidate lemma',
    severity: 'warning', // data-pos hint inconsistencies — audit aid, not load-bearing
    /** @param {Concordance} c */
    check(c, ctx) {
      const validPos = categoryValueIds(ctx.grammar, 'pos');
      const lexById = ctx.lexicon
        ? new Map(ctx.lexicon.lemmata.map((l) => [l.id, l]))
        : null;
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (!tok.pos_hint) continue;
        if (!validPos.has(tok.pos_hint)) {
          violations.push({
            path: `tokens.${id}.pos_hint`,
            message: `unknown pos value "${tok.pos_hint}"`,
          });
          continue;
        }
        if (lexById) {
          const candPos = tok.candidates.map((c) => lexById.get(c.lemma_id)?.pos).filter(Boolean);
          if (candPos.length > 0 && !candPos.includes(tok.pos_hint)) {
            violations.push({
              path: `tokens.${id}.pos_hint`,
              message: `hint "${tok.pos_hint}" not matched by any candidate (candidates: ${candPos.join(', ')})`,
            });
          }
        }
      }
      return violations;
    },
  },

  {
    id: 'C8',
    description: 'Every markdown span has a corresponding concordance token',
    /** @param {Concordance} c */
    check(c, ctx) {
      if (!ctx.sourceTokens) return [];
      /** @type {Violation[]} */
      const violations = [];
      for (const src of ctx.sourceTokens) {
        if (!c.tokens[src.id]) {
          violations.push({
            path: `sourceTokens.${src.id}`,
            message: `markdown span at ${src.location ?? src.id} has no concordance entry`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C9',
    description: 'Every concordance token has a corresponding markdown span',
    /** @param {Concordance} c */
    check(c, ctx) {
      if (!ctx.sourceTokens) return [];
      const sourceIds = new Set(ctx.sourceTokens.map((s) => s.id));
      /** @type {Violation[]} */
      const violations = [];
      for (const id of Object.keys(c.tokens)) {
        if (!sourceIds.has(id)) {
          violations.push({
            path: `tokens.${id}`,
            message: `phantom token (no markdown span source)`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C11',
    description: 'Multi-candidate tokens have selected_lemma_id (editorial disambiguation)',
    severity: 'warning', // worklist signal, not a build gate (per plan open-question #1)
    /** @param {Concordance} c */
    check(c) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (tok.candidates.length > 1 && !tok.selected_lemma_id) {
          violations.push({
            path: `tokens.${id}`,
            message: `${tok.candidates.length} candidates for "${tok.surface}"; no editorial selection`,
          });
        }
      }
      return violations;
    },
  },

  // C12 — orphan data-stanza detection — requires the build-concordance step
  // to surface dropped stanza pointers as a separate field on each token.
  // Deferred until build-concordance.js is extended; for now build_concordance
  // silently drops stanza hints that don't match a candidate.

  {
    id: 'C10',
    description: 'No token surface contains an unsplit enclitic suffix',
    severity: 'warning', // editorial split work; doesn't break rendering
    /** @param {Concordance} c */
    check(c, ctx) {
      const encliticLemmaIds = new Set();
      const lexById = new Map();
      if (ctx.lexicon) {
        for (const l of ctx.lexicon.lemmata) {
          lexById.set(l.id, l);
          if (l.pos === 'enclitic') encliticLemmaIds.add(l.id);
        }
      }
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        // Skip standalone enclitic tokens (they ARE the enclitic, not a host
        // with the enclitic still attached).
        const isStandaloneEnclitic = tok.candidates.some((cand) =>
          encliticLemmaIds.has(cand.lemma_id),
        );
        if (isStandaloneEnclitic) continue;

        // Skip tokens whose surface IS the citation form of one of their
        // candidate lemmata. This catches Latin words that legitimately end in
        // -que / -ve as part of their dictionary form (quoque, quisque, ubique,
        // utroque, neve, sive, …) without false-flagging them as unsplit.
        // Likewise every form of a lemma whose citation form itself ends in
        // the suffix: uterque → utrumque, utraque; quisque → quaeque.
        const isOwnCitationForm = tok.candidates.some((cand) => {
          const lemma = lexById.get(cand.lemma_id);
          if (!lemma) return false;
          const cite = normalizeSurface(lemma.lemma);
          const suf = findUnsplitEnclitic(cite);
          return cite === tok.surface || (suf !== null && tok.surface.endsWith(suf));
        });
        if (isOwnCitationForm) continue;

        // Skip tokens whose surface is a paradigm cell or alt_form of one of
        // their candidate lemmata (e.g. "quaeque" is a quisque_pron form, or
        // "eque" is an alt_form of equus_n). The editor has already chosen to
        // treat the -que as part of the inflected form, not as an enclitic.
        const isParadigmForm = tok.candidates.some((cand) => {
          const lemma = lexById.get(cand.lemma_id);
          if (!lemma) return false;
          for (const which of ['paradigm', 'ppp_paradigm']) {
            const p = lemma[which];
            if (!p?.cells) continue;
            for (const value of Object.values(p.cells)) {
              const forms = Array.isArray(value) ? value : [value];
              for (const f of forms) {
                if (normalizeSurface(f) === tok.surface) return true;
              }
            }
          }
          for (const f of (lemma.alt_forms ?? [])) {
            if (normalizeSurface(f) === tok.surface) return true;
          }
          return false;
        });
        if (isParadigmForm) continue;

        const suf = findUnsplitEnclitic(tok.surface);
        if (suf) {
          violations.push({
            path: `tokens.${id}.surface`,
            message: `surface "${tok.surface}" ends in enclitic "-${suf}" — split into adjacent tokens`,
          });
        }
      }
      return violations;
    },
  },

  {
    id: 'C12',
    description: 'Every parse atom in token candidate parses is defined in grammar.json',
    /** @param {Concordance} c */
    check(c, ctx) {
      if (!ctx.grammar) return []; // suite run without grammar context
      const atoms = grammarAtomSet(ctx.grammar);
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        for (const cand of tok.candidates) {
          for (const parse of cand.parses) {
            for (const atom of undefinedAtoms(parse, atoms)) {
              violations.push({
                path: `tokens.${id}.${cand.lemma_id}.${parse}`,
                message: `parse atom "${atom}" not defined in grammar`,
              });
            }
          }
        }
      }
      return violations;
    },
  },
  {
    id: 'C13',
    description: 'Every reading the lexicon yields for a surface is offered by the token',
    // Soft disambiguation (development/latin-support.md): data-matches lists
    // every candidate lemma; editorial choice only orders the tabs. A card
    // added or regenerated later can make an existing token's surface a form
    // of a new lemma — backlog, not corruption, hence a warning.
    severity: 'warning',
    /** @param {Concordance} c */
    check(c, ctx) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (tok.pos_hint === 'enclitic') continue;
        const entry = ctx.glossary.entries[tok.surface];
        if (!entry) continue;
        const offered = new Set(tok.candidates.map((x) => x.lemma_id));
        for (const cand of entry.candidates) {
          if (!offered.has(cand.lemma_id)) {
            violations.push({
              path: `tokens.${id}.candidates`,
              message: `"${tok.surface}" is also a form of "${cand.lemma_id}" (${cand.parses.slice(0, 3).join(', ')}), not offered`,
            });
          }
        }
      }
      return violations;
    },
  },
  {
    id: 'C14',
    description: "A parser-chosen default that Stanza disagrees with (editorial review queue)",
    // The default tab follows editor > Stanza > parser. Where the default is
    // only the parser's pick and Stanza names another candidate, the reader
    // opens Stanza's — this lists those for a person to confirm one way or
    // the other (confirming writes selected_by: "editor").
    severity: 'warning',
    /** @param {Concordance} c */
    check(c) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (!tok.stanza_lemma_id || !tok.selected_lemma_id || tok.selected_by === 'editor') continue;
        if (tok.stanza_lemma_id !== tok.selected_lemma_id) {
          violations.push({
            path: `tokens.${id}`,
            message: `"${tok.raw_surface ?? tok.surface}": parser default ${tok.selected_lemma_id}, Stanza ${tok.stanza_lemma_id}`,
          });
        }
      }
      return violations;
    },
  },
  {
    id: 'C15',
    description: "A token's parses cover every cell of the lemma its surface fills",
    // The converse of C3. A reading's parse list is every paradigm cell the
    // surface could fill, not the one the passage wants (build.js,
    // renderLatinSpans): the card highlights each listed cell, and a
    // context-narrowed list (melioris as comp.gen.sg.fem only) leaves the
    // other identical cells dark. Vocative-only gaps are left out (comp.voc.…
    // too) — the reader falls back from voc. to nom. — as are adv./conj./num.
    // cross-tags on invariant lemmata (see C3). An error: fix a narrowed list
    // with site/latin/fill_parse_gaps.py, a wrong cell in the card.
    /** @param {Concordance} c */
    check(c, ctx) {
      const INVARIANT_POS_PARSES = new Set(['adv', 'prep', 'conj', 'interj', 'enclit', 'num']);
      const isVoc = (p) => /^(?:[a-z]+\.)?voc\./.test(p);
      const ungendered = (p) => p.replace(/\.(masc|fem|neut)$/, '');
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        const entry = ctx.glossary.entries[tok.surface];
        if (!entry) continue;
        const glossaryParses = new Map(entry.candidates.map((x) => [x.lemma_id, x.parses]));
        for (const cand of tok.candidates) {
          const all = glossaryParses.get(cand.lemma_id);
          if (!all || all.includes('alt') || cand.parses.includes('alt')) continue;
          const have = new Set(cand.parses.flatMap((p) => [p, ungendered(p)]));
          const missing = all.filter((p) => !isVoc(p) && !INVARIANT_POS_PARSES.has(p)
            && !have.has(p) && !have.has(ungendered(p)));
          if (!missing.length) continue;
          violations.push({
            path: `tokens.${id}.candidates.${cand.lemma_id}`,
            message: `"${tok.surface}" also fills ${missing.join(', ')}`,
          });
        }
      }
      return violations;
    },
  },
  {
    id: 'C16',
    description: "Every reading's lemma yields the token's surface",
    // C3 and C15 compare a reading's parses with the cells its surface fills,
    // and pass anything on a surface a card lists only in alt_forms. The
    // first tagging filed words it couldn't place in the chosen lemma's
    // alt_forms, so wrong readings passed unchecked: ardentior on ardeo_v
    // (nom.sg.masc), altior on alo_v, comparatives with their positive's
    // cells. A reading's lemma must yield the surface, and a reading with
    // case/person parses must find it in a cell — an alt form vouches only
    // for the parse "alt". Degree grids: site/latin/degree_forms.py. A
    // warning while the rest of that first tagging is worked off
    // (remaining-validate.md); an error once clean, like C15.
    severity: 'warning',
    /** @param {Concordance} c */
    check(c, ctx) {
      /** @type {Violation[]} */
      const violations = [];
      for (const [id, tok] of Object.entries(c.tokens)) {
        if (tok.pos_hint === 'enclitic') continue;
        const entry = ctx.glossary.entries[tok.surface];
        const yielded = new Map((entry?.candidates ?? []).map((x) => [x.lemma_id, x.parses]));
        for (const cand of tok.candidates) {
          const parses = yielded.get(cand.lemma_id);
          const onlyAlt = parses && parses.every((p) => p === 'alt');
          if (parses && !(onlyAlt && cand.parses.some((p) => p !== 'alt'))) continue;
          violations.push({
            path: `tokens.${id}.candidates.${cand.lemma_id}`,
            message: parses
              ? `"${tok.raw_surface ?? tok.surface}" is only an alt form of ${cand.lemma_id}, tagged ${cand.parses.slice(0, 2).join(', ')}`
              : `"${tok.raw_surface ?? tok.surface}" is not a form of ${cand.lemma_id}`,
          });
        }
      }
      return violations;
    },
  },
];
