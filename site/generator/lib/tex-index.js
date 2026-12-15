// Index structure of the house LaTeX, for the math lints (M3–M5 in
// development/mathematical-physics-unification.md §4.2).
//
// A formula is tokenized, parsed into atoms with super- and subscripts, and
// read for its tensor indices:
//
//   - An index is a letter from the index families on the tensor book's
//     notation page (Latin i, j, k, ℓ; frame a, b; Greek μ, ν, ρ, σ, λ, α, β,
//     γ, κ). Anything else in a script is an index *value* (a coordinate name
//     like θ, a number, a label) and is ignored. Particle labels A, B are
//     summed explicitly (Σ_A) and are ignored too.
//   - A script counts only when it is a pure index list (`_{\mu\nu}`,
//     `^{i}`, `_{(\mu\nu);\rho}`); an expression in a script (`\nabla_{\dot q}`)
//     is not an index.
//   - In a product, an index once up and once down is summed. Twice in the
//     same position is a violation (M3), as is three or more. Indices under
//     an explicit Σ are exempt. A denominator's indices count with their
//     position flipped (∂/∂x^μ is a lower μ).
//   - The terms of a sum, and the two sides of a relation, carry the same free
//     indices (M4). A side that is just 0 matches anything.
//   - A bold index-free object (\tens) carries no component indices (M5).
//
// It is a lint, not a parser for all of LaTeX: what it can't read it leaves
// alone rather than guess.

const INDEX_LETTERS = new Set([
  'i', 'j', 'k', 'l', '\\ell', 'a', 'b',
  '\\mu', '\\nu', '\\rho', '\\sigma', '\\lambda', '\\alpha', '\\beta', '\\gamma', '\\kappa',
]);

// Commands that take brace arguments (count), so `\frac{a}{b}` is one atom.
const ARITY = {
  '\\frac': 2, '\\tfrac': 2, '\\dfrac': 2, '\\binom': 2, '\\stackrel': 2, '\\overset': 2, '\\underset': 2,
  '\\htmlData': 2, '\\fml': 2, '\\sym': 2,
  '\\sqrt': 1, '\\tens': 1, '\\boldsymbol': 1, '\\bm': 1, '\\mathbf': 1, '\\mathit': 1, '\\mathsf': 1,
  '\\mathsfit': 1, '\\mathcal': 1, '\\mathscr': 1, '\\mathbb': 1, '\\mathfrak': 1, '\\mathrm': 1,
  '\\operatorname': 1, '\\text': 1, '\\textbf': 1, '\\textit': 1, '\\mathring': 1,
  '\\dot': 1, '\\ddot': 1, '\\hat': 1, '\\bar': 1, '\\tilde': 1, '\\vec': 1, '\\check': 1, '\\breve': 1,
  '\\overline': 1, '\\underline': 1, '\\widetilde': 1, '\\widehat': 1, '\\overbrace': 1, '\\underbrace': 1,
  '\\boxed': 1, '\\phantom': 1, '\\hphantom': 1, '\\vphantom': 1, '\\cancel': 1, '\\substack': 1,
  '\\color': 1, '\\pmb': 1, '\\xrightarrow': 1, '\\xleftarrow': 1,
};
// Commands whose argument is not mathematics with indices.
const OPAQUE = new Set(['\\xrightarrow', '\\xleftarrow', '\\text', '\\textbf', '\\textit', '\\operatorname', '\\mathrm', '\\color', '\\phantom', '\\hphantom', '\\vphantom']);
// Bases whose Latin-letter scripts are degrees or dimensions, not tensor
// indices: Ω^k(M), Λ^k, ℝ^n, H^k_dR, C^k. Greek scripts on them are still
// indices (the Lorentz transformation Λ^μ_ν).
const DEGREE_BASES = new Set(['\\Omega', '\\Lambda', '\\mathbb', '\\mathfrak', '\\mathscr', 'H', 'C', 'Z', 'B']);
// Bases whose scripts are limits or ranges, never indices: ∫_a^b, lim_{t→0}.
// (e is a basis vector, e_i or the frame e^a, unless its superscript holds
// more than index letters: then it is an exponent, e^{iφ}.)
const LIMIT_BASES = new Set(['\\exp', '\\int', '\\oint', '\\iint', '\\iiint', '\\lim', '\\limsup', '\\liminf', '\\max',
  '\\min', '\\sup', '\\inf', '\\bigcup', '\\bigcap', '\\bigoplus', '\\bigotimes', '\\bigwedge']);
// Spacing commands, dropped by the tokenizer.
const SPACING = new Set(['\\,', '\\;', '\\!', '\\:', '\\ ', '~']);
// Index ellipses (μ_1 ⋯ μ_r) are beyond this lint: it skips M4 for them.
const ELLIPSIS = /\\(?:cdots|ldots|dots|dotsc|dotsb)\b/;
// Sizing prefixes before a delimiter.
const SIZERS = new Set(['\\left', '\\right', '\\bigl', '\\bigr', '\\Bigl', '\\Bigr', '\\biggl', '\\biggr', '\\Biggl', '\\Biggr', '\\big', '\\Big', '\\bigg', '\\Bigg', '\\middle']);
const OPEN = { '(': ')', '[': ']', '\\{': '\\}', '\\langle': '\\rangle', '|': '|', '\\lvert': '\\rvert', '\\lVert': '\\rVert', '\\|': '\\|' };

// Relations whose sides must agree; arrows split without comparing.
const RELATIONS = new Set(['=', '<', '>', '\\le', '\\leq', '\\ge', '\\geq', '\\ne', '\\neq', '\\approx', '\\equiv',
  '\\sim', '\\simeq', '\\cong', '\\propto', '\\coloneqq', ':=', '\\leqslant', '\\geqslant']);
// (≪ and ≫ compare magnitudes, so they split without comparing too.)
const ARROWS = new Set(['\\gg', '\\ll', '\\lesssim', '\\gtrsim', '\\to', '\\mapsto', '\\longmapsto', '\\rightarrow', '\\longrightarrow', '\\leftarrow', '\\hookrightarrow', '\\xrightarrow']);
// Separators between independent statements in one formula.
const SEPARATORS = new Set([',', ';', ':', '\\quad', '\\qquad', '\\\\', '&', '\\iff', '\\implies', '\\Rightarrow',
  '\\Leftrightarrow', '\\Longrightarrow', '\\Longleftrightarrow', '\\Leftarrow', '\\text', '\\textbf', '\\textit',
  '\\forall', '\\exists', '\\in', '\\subset', '\\subseteq', '\\colon', '\\begin', '\\end', '\\qed', '\\land', '\\lor']);
const SUMMATIONS = new Set(['\\sum', '\\prod']);

export function tokenize(tex) {
  const out = [];
  for (let i = 0; i < tex.length;) {
    const c = tex[i];
    if (c === '%') { while (i < tex.length && tex[i] !== '\n') i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(tex.slice(i));
      if (!SPACING.has(m[0])) out.push(m[0]);
      i += m[0].length;
      continue;
    }
    if (c === '~') { i++; continue; }
    if (c === ':' && tex[i + 1] === '=') { out.push(':='); i += 2; continue; }
    out.push(c);
    i++;
  }
  return out;
}

// ── parse: tokens → nodes
//   { k: 'tok', v }                         a plain token
//   { k: 'group', items, open }             {…}, (…), [ … ], \left( … \right)
//   { k: 'cmd', v, args: [items…] }         \frac{a}{b}, \tens{X}
//   { k: 'atom', base, sup: [items…], sub: [items…] }
export function parse(tex) {
  const toks = tokenize(tex);
  let p = 0;

  function braceGroup() {
    // Expects toks[p] === '{'; returns its items.
    p++;
    const items = seq('}');
    p++;
    return items;
  }
  function argument() {
    if (toks[p] === '{') return braceGroup();
    if (toks[p] === '[') { // optional argument: skip it
      while (p < toks.length && toks[p] !== ']') p++;
      p++;
      return argument();
    }
    return p < toks.length ? [{ k: 'tok', v: toks[p++] }] : [];
  }
  function scriptArg() {
    if (toks[p] === '{') return braceGroup();
    return p < toks.length ? [single()] : [];
  }
  function single() {
    const t = toks[p];
    if (t === '{') return { k: 'group', open: '{', items: braceGroup() };
    p++;
    if (SIZERS.has(t)) return { k: 'tok', v: toks[p++] ?? '' };
    if (t === '\\begin' || t === '\\end') { argument(); return { k: 'tok', v: t }; }
    if (ARITY[t]) {
      const args = [];
      for (let n = 0; n < ARITY[t]; n++) args.push(argument());
      return { k: 'cmd', v: t, args };
    }
    return { k: 'tok', v: t };
  }
  function seq(close) {
    const items = [];
    while (p < toks.length && toks[p] !== close) {
      if (toks[p] === '}') { p++; continue; } // stray close brace
      let node = single();
      // Scripts, possibly several and in either order, and primes.
      let atom = null;
      while (p < toks.length && (toks[p] === '^' || toks[p] === '_' || toks[p] === "'")) {
        atom ??= { k: 'atom', base: node, sup: [], sub: [] };
        const t = toks[p++];
        if (t === "'") { atom.prime = (atom.prime ?? 0) + 1; continue; }
        (t === '^' ? atom.sup : atom.sub).push(scriptArg());
      }
      node = atom ?? node;
      // `{}^\mu{}_\nu`: an empty group with scripts continues the previous atom.
      const prev = items[items.length - 1];
      if (node.k === 'atom' && node.base.k === 'group' && node.base.open === '{' && node.base.items.length === 0
        && prev && prev.k === 'atom') {
        prev.sup.push(...node.sup);
        prev.sub.push(...node.sub);
        continue;
      }
      items.push(node);
    }
    return items;
  }
  return groupDelimiters(seq(null));
}

// Match ( ) [ ] etc. within a sequence into groups; leave unmatched ones as
// tokens (an interval [a, b) is legal LaTeX).
function groupDelimiters(items) {
  const deep = (n) => {
    if (n.k === 'group') return { ...n, items: groupDelimiters(n.items) };
    if (n.k === 'cmd') return { ...n, args: n.args.map(groupDelimiters) };
    if (n.k === 'atom') return { ...n, base: deep(n.base), sup: n.sup.map(groupDelimiters), sub: n.sub.map(groupDelimiters) };
    return n;
  };
  const xs = items.map(deep);
  const out = [];
  const stack = [];
  for (const n of xs) {
    const v = n.k === 'tok' ? n.v : (n.k === 'atom' && n.base.k === 'tok' ? n.base.v : null);
    const top = stack[stack.length - 1];
    if (top && v === OPEN[top.open] && (n.k === 'tok' || n.k === 'atom')) {
      stack.pop();
      const group = { k: 'group', open: top.open, items: out.splice(top.at) };
      out.push(n.k === 'atom' ? { ...n, base: group } : group);
      continue;
    }
    if (n.k === 'tok' && OPEN[n.v] && !(n.v === '|' && top?.open === '|')) {
      stack.push({ open: n.v, at: out.length });
      continue;
    }
    out.push(n);
  }
  // Unmatched openers: put them back as tokens, in place.
  for (const s of stack.reverse()) out.splice(s.at, 0, { k: 'tok', v: s.open });
  return out;
}

// ── indices

// A script's index list, or null when the script is an expression.
function scriptIndices(items, pos) {
  const out = [];
  for (const [i, n] of items.entries()) {
    // σ(1), σ(k): a function applied in the script is a value, not indices.
    if (items[i + 1]?.k === 'group' && items[i + 1].open === '(') return out.length ? null : [];
    if (n.k === 'tok') {
      if (INDEX_LETTERS.has(n.v)) { out.push({ letter: n.v, pos }); continue; }
      if (/^[A-Za-z0-9]$/.test(n.v) || /^\\[A-Za-z]+$/.test(n.v) && !OPERATOR_LIKE.has(n.v)) continue; // an index value
      if (/^[,;|()[\]']$/.test(n.v) || n.v === '\\prime') continue;
      return null;
    }
    if (n.k === 'group' && (n.open === '(' || n.open === '[' || n.open === '{')) {
      const inner = scriptIndices(n.items, pos);
      if (inner === null) return null;
      out.push(...inner);
      continue;
    }
    if (n.k === 'atom' && n.base.k === 'tok' && n.sup.length === 0) {
      // μ', μ_1, μ'_r: one index, named with its prime and label.
      if (!INDEX_LETTERS.has(n.base.v)) {
        if (n.sub.length || !/^[A-Za-z0-9]$/.test(n.base.v)) return null; // ∂_μ, p_i: an expression
        continue; // a primed value, θ'
      }
      out.push({ letter: n.base.v + "'".repeat(n.prime ?? 0) + (n.sub.length ? `_${n.sub.map(texOf).join('')}` : ''), pos });
      continue;
    }
    return null;
  }
  return out;
}
const OPERATOR_LIKE = new Set(['\\dot', '\\partial', '\\nabla', '\\tens', '\\cdot', '\\times', '\\circ', '\\wedge',
  '\\pm', '\\mp', '\\infty', '\\frac', '\\tfrac', '\\sum', '\\int', '\\to']);

const flip = (xs) => xs.map((x) => ({ ...x, pos: x.pos === 'up' ? 'down' : 'up' }));
const sig = (free) => free.map((x) => `${x.letter}${x.pos === 'up' ? '↑' : '↓'}`).sort().join(' ');
const isPunct = (n) => n.k === 'tok' && (n.v === '.' || n.v === ',');
// 0, or 0 + 0: a zero tensor has any indices.
const isZero = (items) => {
  const xs = items.filter((n) => !isPunct(n));
  return xs.length > 0 && xs.every((n) => n.k === 'tok' && (n.v === '0' || n.v === '+' || n.v === '-'));
};
// A side that lists components — (t, x, y, z), γ(1, v), diag(−1, 1, 1, 1), or
// a matrix [g_{μν}] — names a tensor by its components in some chart; its
// indices aren't comparable to the other side's.
const isComponents = (items) => items.some((n) => n.k === 'group' && (n.open === '(' || n.open === '[')
    && n.items.some((m) => m.k === 'tok' && m.v === ','))
  || (items.length === 1 && items[0].k === 'group' && items[0].open === '[');
// (−1)^k, 2^n: an exponent on a number.
const isNumeric = (items) => items.every((n) => n.k === 'tok' && /^[0-9+\-.]$/.test(n.v));

/**
 * Lint one formula. Returns { violations: [{ rule, message }] } with rules
 * 'pair-position' (M3), 'repeated' (M3), 'balance' (M4), 'bold-indexed' (M5).
 */
export function lintFormula(tex, { labels = [] } = {}) {
  const violations = [];
  const report = (rule, message) => violations.push({ rule, message });
  const tree = parse(tex);
  // A letter that also stands alone in the formula is a value, not an
  // index: the eigenvalue a in P(a) and P_a, the imaginary unit i. In tensor
  // notation an index letter never appears unscripted.
  const values = new Set(labels);
  (function walk(items) {
    for (const n of items) {
      if (n.k === 'tok' && INDEX_LETTERS.has(n.v)) values.add(n.v);
      else if (n.k === 'group') walk(n.items);
      else if (n.k === 'cmd') n.args.forEach(walk);
      else if (n.k === 'atom') walk([n.base]);
    }
  })(tree);
  const indexOf = (x) => !values.has(x.letter.replace(/['_].*$/, ''));

  // The free indices of a sum: each term's must agree.
  function sum(items) {
    const terms = [[]];
    for (const n of items) {
      if (n.k === 'tok' && (n.v === '+' || n.v === '-' || n.v === '\\pm' || n.v === '\\mp')) terms.push([]);
      else terms[terms.length - 1].push(n);
    }
    let free = null;
    for (const t of terms.filter((t) => t.length && !isZero(t))) {
      const f = product(t);
      if (free === null) free = f;
      else if (sig(f) !== sig(free)) report('balance', `terms carry different free indices: {${sig(free)}} vs {${sig(f)}}`);
    }
    return free ?? [];
  }

  // The free indices of a product, after contracting summed pairs.
  function product(items) {
    const occ = [];
    const summed = new Set();
    let divided = false; // after an inline `/`, factors are a denominator
    for (const n of items) {
      if (n.k === 'tok' && n.v === '/') { divided = true; continue; }
      const f = factor(n, summed);
      occ.push(...(divided ? flip(f) : f));
    }
    const byLetter = new Map();
    for (const o of occ) {
      if (summed.has(o.letter)) continue;
      if (!byLetter.has(o.letter)) byLetter.set(o.letter, []);
      byLetter.get(o.letter).push(o.pos);
    }
    const free = [];
    for (const [letter, ps] of byLetter) {
      if (ps.length === 1) free.push({ letter, pos: ps[0] });
      else if (ps.length === 2 && ps[0] === ps[1]) report('pair-position', `${letter} appears twice ${ps[0] === 'up' ? 'up' : 'down'}; a summed pair is one up, one down`);
      else if (ps.length > 2) report('repeated', `${letter} appears ${ps.length} times in one term`);
    }
    return free;
  }

  // The index occurrences a single node contributes to its product.
  function factor(n, summed) {
    if (n.k === 'tok') return [];
    if (n.k === 'group') return n.open === '{' ? statements(n.items, false) : list(n.items);
    if (n.k === 'cmd') {
      if (OPAQUE.has(n.v)) return [];
      if (n.v === '\\frac' || n.v === '\\tfrac' || n.v === '\\dfrac') return [...sum(n.args[0]), ...flip(sum(n.args[1]))];
      if (n.v === '\\htmlData' || n.v === '\\fml' || n.v === '\\sym') return statements(n.args[1]);
      // \boxed{…} and the like hold whole equations.
      return n.args.flatMap((a) => statements(a));
    }
    // atom
    const b = n.base;
    if (b.k === 'tok' && SUMMATIONS.has(b.v)) {
      for (const s of n.sub) for (const x of scriptIndicesLoose(s)) summed.add(x);
      return [];
    }
    const out = factor(b, summed);
    const baseName = b.k === 'tok' ? b.v : b.k === 'cmd' ? b.v : null;
    if (LIMIT_BASES.has(baseName)) return out;
    // i_1 < ⋯ < i_k: a Latin index letter as a base is a label, and so is its
    // script. (Greek bases are symbols in their own right: the Pauli matrix
    // σ_a, a density ρ.)
    if (b.k === 'tok' && /^(?:[ijkl]|\\ell)$/.test(b.v)) return out;
    if (b.k === 'group' && b.open === '(' && isNumeric(b.items)) return out;
    const degree = DEGREE_BASES.has(baseName) && !(baseName === '\\mathbb' && texOf(b.args[0]) === 'I');
    const indices = [];
    const read = (s, pos) => {
      if (b.k === 'tok' && b.v === 'e' && pos === 'up' && s.some((m) => !(m.k === 'tok' && INDEX_LETTERS.has(m.v)))) return [];
      if (degree && s.every((m) => m.k === 'tok' && /^[A-Za-z0-9+\-]$/.test(m.v))) return [];
      const pure = scriptIndices(s, pos);
      if (pure) return pure;
      // An expression in a script: ∇_{∂_μ} carries μ down. A derivative's
      // variable counts with its position flipped: ∂_{q^i} is a lower i.
      const inner = sum(s);
      const flipped = pos === 'down' ? inner : flip(inner);
      return b.k === 'tok' && b.v === '\\partial' ? flip(flipped) : flipped;
    };
    for (const s of n.sup) indices.push(...read(s, 'up').filter(indexOf));
    for (const s of n.sub) indices.push(...read(s, 'down').filter(indexOf));
    // One index on a bold object labels a member of a family (𝒗_1, 𝑿_i, the
    // frame 𝒆^a); two or more are components, which are written in italic.
    if (indices.length > 1 && b.k === 'cmd' && b.v === '\\tens') {
      report('bold-indexed', `bold (index-free) ${texOf(b.args[0])} carries component indices`);
    }
    return [...out, ...indices];
  }

  // A delimited group: a sum, or a comma list. In a list — a tuple (x^i, v^i)
  // or arguments g(∂_μ, ∂_ν) — each element is read on its own, and an index
  // shared by several elements in the same position counts once.
  function list(items) {
    const elems = [[]];
    for (const n of items) {
      if (n.k === 'tok' && n.v === ',') elems.push([]);
      else elems[elems.length - 1].push(n);
    }
    if (elems.length === 1) return sum(items);
    const seen = new Map();
    for (const e of elems.filter((e) => e.length)) {
      for (const x of sum(e)) seen.set(`${x.letter}${x.pos}`, x);
    }
    return [...seen.values()];
  }

  // Statements separated by commas, \quad etc.; within each, relations.
  function statements(items, compare = true) {
    const stmts = [[]];
    for (const n of items) {
      const v = n.k === 'tok' ? n.v : n.k === 'cmd' && SEPARATORS.has(n.v) ? n.v : null;
      if (v && SEPARATORS.has(v)) stmts.push([]);
      else stmts[stmts.length - 1].push(n);
    }
    let last = [];
    for (const st of stmts.filter((s) => s.length)) {
      const sides = [[]];
      const compared = [true];
      for (const n of st) {
        if (n.k === 'tok' && (RELATIONS.has(n.v) || ARROWS.has(n.v))) { sides.push([]); compared.push(RELATIONS.has(n.v)); }
        else sides[sides.length - 1].push(n);
      }
      // A chain with a zero in it (a = b = 0) says every side is zero.
      const chainIsZero = sides.some((side) => isZero(side));
      let prev = null;
      sides.forEach((side, i) => {
        side = side.filter((n, j) => !(isPunct(n) && j === side.length - 1));
        if (!side.length) { prev = null; return; }
        const free = sum(side);
        const wild = isZero(side) || isComponents(side);
        if (compare && !chainIsZero && prev && compared[i] && !wild && !prev.wild && sig(free) !== sig(prev.free)) {
          report('balance', `sides carry different free indices: {${sig(prev.free)}} vs {${sig(free)}}`);
        }
        prev = { free, wild };
      });
      last = prev?.free ?? [];
    }
    return last;
  }

  statements(tree);
  if (ELLIPSIS.test(tex)) violations.splice(0, violations.length, ...violations.filter((v) => v.rule !== 'balance'));
  // "(no sum)" is the standard way to say a repeated index is not summed.
  if (/\\text\{[^}]*no sum[^}]*\}/.test(tex)) return { violations: violations.filter((v) => v.rule !== 'pair-position' && v.rule !== 'repeated') };
  return { violations };
}

function scriptIndicesLoose(items) {
  const out = [];
  for (const n of items) if (n.k === 'tok' && (INDEX_LETTERS.has(n.v) || /^[A-Z]$/.test(n.v))) out.push(n.v);
  return out;
}

function texOf(items) {
  return items.map((n) => {
    if (n.k === 'tok') return n.v;
    if (n.k === 'cmd') return `${n.v}${n.args.map((a) => `{${texOf(a)}}`).join('')}`;
    if (n.k === 'group') return `${n.open === '{' ? '{' : n.open}${texOf(n.items)}${n.open === '{' ? '}' : OPEN[n.open]}`;
    return `${texOf([n.base])}${"'".repeat(n.prime ?? 0)}${n.sup.map((s) => `^{${texOf(s)}}`).join('')}${n.sub.map((s) => `_{${texOf(s)}}`).join('')}`;
  }).join('');
}
