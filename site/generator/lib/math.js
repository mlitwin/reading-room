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
