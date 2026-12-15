// KaTeX settings shared by the build and the math lints. The macros live in
// content/_language/math/macros.json so that the renderer and anything that
// parses the house LaTeX agree on what each macro means.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MATH_LANGUAGE_DIR = path.resolve(__dirname, '..', '..', '..', 'content', '_language', 'math');
export const MACROS_JSON = path.join(MATH_LANGUAGE_DIR, 'macros.json');

export function loadMacros(file = MACROS_JSON) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const macros = {};
  for (const [name, body] of Object.entries(raw)) {
    if (name.startsWith('_')) continue;
    if (!name.startsWith('\\')) throw new Error(`${file}: macro name "${name}" must start with a backslash`);
    macros[name] = body;
  }
  return macros;
}

// Strict: a formula that doesn't parse, or uses an undefined macro, fails the
// build instead of rendering as red text. The one non-LaTeX feature allowed
// is \htmlData (formula and symbol tags), and `trust` admits only it.
export function katexOptions(macros = loadMacros()) {
  return {
    // KaTeX adds \gdef definitions to this object; give each render a copy
    // of the table so one page can't leak a definition into the next.
    get macros() { return { ...macros }; },
    throwOnError: true,
    strict: code => (code === 'htmlExtension' ? 'ignore' : 'error'),
    trust: ctx => ctx.command === '\\htmlData',
  };
}

// @vscode/markdown-it-katex catches KaTeX errors even with throwOnError: it
// logs them and renders red text. Wrap its renderer rules so an error throws,
// naming the file (env.filePath) and the formula.
export function failOnMathErrors(md) {
  for (const rule of Object.keys(md.renderer.rules).filter(r => r.startsWith('math_'))) {
    const render = md.renderer.rules[rule];
    md.renderer.rules[rule] = (tokens, idx, options, env, self) => {
      const html = render(tokens, idx, options, env, self);
      if (html.includes('katex-error')) {
        const reason = (html.match(/>([^<]*)<\/(?:span|p)>$/) || [])[1] || 'KaTeX error';
        throw new Error(`${env?.filePath ?? '<unknown>'}: math does not parse: $${tokens[idx].content.trim()}$ — ${md.utils.unescapeAll(reason)}`);
      }
      return html;
    };
  }
  return md;
}

// \fml{id}{…} tags a whole formula with its entry in
// content/_language/math/formulas.json. Returns { id, body } for a tagged
// formula, null for an untagged one; throws when \fml doesn't enclose the
// whole formula (a tap target is the formula, not a piece of it).
export function taggedFormula(tex) {
  const s = tex.trim();
  // \sym{set:meaning}{glyph}: a symbol written on its own, opening the card
  // of its symbol set (id sym-<set>) on that meaning.
  const sym = /^\\sym\{([A-Za-z]+):([a-z0-9-]+)\}\{([\s\S]*)\}$/.exec(s);
  if (sym) return { id: `sym-${sym[1]}`, body: sym[3], meaning: sym[2] };
  if (s.includes('\\sym')) throw new Error(`\\sym must enclose the whole formula, a symbol written on its own: $${s}$`);
  const at = s.indexOf('\\fml');
  if (at < 0) return null;
  const m = /^\\fml\{([a-z0-9-]+)\}\{/.exec(s);
  if (!m || at !== 0) throw new Error(`\\fml must enclose the whole formula: $${s}$`);
  let depth = 1;
  let i = m[0].length;
  for (; i < s.length && depth; i++) {
    if (s[i] === '\\') { i++; continue; }
    if (s[i] === '{') depth++;
    else if (s[i] === '}') depth--;
  }
  if (depth !== 0 || s.slice(i).trim() !== '') throw new Error(`\\fml must enclose the whole formula: $${s}$`);
  const body = s.slice(m[0].length, i - 1);
  if (body.includes('\\fml')) throw new Error(`\\fml can't nest: $${s}$`);
  return { id: m[1], body };
}

// Make each tagged formula a button that opens its formula card (cards.js),
// and record the ids on env.referencedFormulas for the page to emit the cards.
// Wraps the math renderer rules, so the button holds KaTeX's whole output —
// its MathML is the button's accessible name.
export function tapTaggedFormulas(md) {
  for (const rule of Object.keys(md.renderer.rules).filter(r => r.startsWith('math_'))) {
    const render = md.renderer.rules[rule];
    md.renderer.rules[rule] = (tokens, idx, options, env, self) => {
      const html = render(tokens, idx, options, env, self);
      let tag;
      try { tag = taggedFormula(tokens[idx].content); } catch (e) { throw new Error(`${env?.filePath ?? '<unknown>'}: ${e.message}`); }
      if (!tag) return html;
      if (env) (env.referencedFormulas ||= new Set()).add(tag.id);
      // The rendering this formula shows: its card opens on that tab.
      const tab = env?.formulaTab ? env.formulaTab(tag.id, tag.body, tag.meaning) : 0;
      const block = /^<p class="katex-block">([\s\S]*)<\/p>\s*$/.exec(html);
      let inner = block ? block[1] : html;
      // In a book that offers a choice of notation (Dirac | wave function), a
      // formula whose card has the other notation carries both forms; the
      // page's switch shows one (secondary.js).
      const alt = env?.formulaAlternative ? env.formulaAlternative(tag.id, tab, Boolean(block)) : null;
      if (alt) {
        inner = `<span class="fml-form" data-notation="${alt.shown}">${inner}</span>`
          + `<span class="fml-form" data-notation="${alt.notation}" hidden>${alt.html}</span>`;
        (env.notationsUsed ||= new Set()).add(alt.shown).add(alt.notation);
      }
      const altTab = alt ? ` data-fml-tab-${alt.notation}="${alt.tab}" data-fml-tab-${alt.shown}="${tab}"` : '';
      const open = `<button class="fml-link${block ? ' fml-block' : ''}" type="button" data-fml="${tag.id}" data-fml-tab="${tab}"${altTab} aria-haspopup="dialog">`;
      return block
        ? `<p class="katex-block">${open}${inner}</button></p>\n`
        : `${open}${inner}</button>`;
    };
  }
  return md;
}

// ── matching a tagged formula to its renderings
// A tagged formula "is" a rendering when the rendering's statements appear,
// in order, among the formula's: `\boxed{…}`, spacing and a trailing period
// are ignored, statements are split at top-level commas, \quad, \qquad and
// \text{…}, `:=` counts as `=`, and a statement may name what it states
// (`E_i := …` matches the rendering `…`).
function unwrapCommand(s, cmd) {
  for (;;) {
    const at = s.indexOf(`${cmd}{`);
    if (at < 0) return s;
    let depth = 1;
    let i = at + cmd.length + 1;
    for (; i < s.length && depth; i++) {
      if (s[i] === '\\') { i++; continue; }
      if (s[i] === '{') depth++;
      else if (s[i] === '}') depth--;
    }
    s = `${s.slice(0, at)}${s.slice(at + cmd.length + 1, i - 1)}${s.slice(i)}`;
  }
}

export function formulaStatements(tex) {
  let s = unwrapCommand(tex, '\\boxed');
  s = s.replace(/\\text\{[^}]*\}/g, '\\qquad').replace(/:=/g, '=').replace(/\\coloneqq/g, '=');
  const parts = [''];
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i));
      if (depth === 0 && (m[1] === 'quad' || m[1] === 'qquad')) { parts.push(''); i += m[0].length - 1; continue; }
      parts[parts.length - 1] += m[0];
      i += m[0].length - 1;
      continue;
    }
    if (c === '{') depth++;
    if (c === '}') depth--;
    if (c === ',' && depth === 0) { parts.push(''); continue; }
    parts[parts.length - 1] += c;
  }
  return parts
    .map((p) => p.replace(/\\[,;:!]|\\ /g, '').replace(/\s+/g, '').replace(/\.$/, ''))
    .filter(Boolean);
}

/** Index of the rendering a tagged formula's body shows, or -1. */
export function renderingIndex(formula, body) {
  const page = formulaStatements(body);
  return formula.renderings.findIndex((r) => {
    const want = formulaStatements(r.tex);
    for (let start = 0; start + want.length <= page.length; start++) {
      if (want.every((w, k) => page[start + k] === w || page[start + k].endsWith(`=${w}`))) return true;
    }
    return false;
  });
}
