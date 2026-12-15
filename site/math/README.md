# site/math: mechanical checks of the mathematical texts

Results the texts compute by hand, recomputed from their definitions with
SymPy (`development/mathematical-physics-unification.md` §4.3, Phase C).

```
make math-check              # run every instance check
make math-check ONLY=<id>    # one check
make math-test               # unit tests (parser, geometry, and every check)
```

Both run through `uv` with a pinned SymPy, so nothing touches the system
Python. CI runs `math-test` in a venv (`.github/workflows/validate.yml`).

| File | What it is |
|---|---|
| `tex.py` | the house LaTeX (scalar subset) → SymPy: numbers, symbols with subscripts and dots, `\frac`, powers, trig, `\pi`. Anything else is an error, never a guess. |
| `geometry.py` | Christoffel symbols, Riemann, Ricci, scalar and Gaussian curvature, pullbacks, Euler–Lagrange, all in the book's conventions (`content/_language/math/conventions.md`); `same()` compares symbolically, then at seeded random points |
| `instances.py` | the checks: a page, an anchor found on it exactly once, and a computation. The value is read off the page just after the anchor, so a wrong value fails as a mismatch. Where the value precedes the anchor (`… = 0`), `expect` gives it verbatim; where the page writes it in notation the parser doesn't read (∂, ∇²), `expect` is a transcription and `note` says how. |
| `agree.py` | renderings of one formula card that must agree (`formulas.json` `agree`): two renderings equal up to a constant after a substitution, such as converting out of geometrized units, or a chain whose sides are equal |
| `check.py` | the runner (instances, then agreements) |

**Adding a check.** Pick an anchor that ends just before the value
(`r"$$\Gamma^\theta{}_{\varphi\varphi} = "`), and compute the value from the
metric or connection, not from the page's own working. Then mutate the page
once (`\cot` → `\tan`) to see the check fail, and restore it.

A passing check is evidence, not proof: it earns the `cas` rigor level, never ✅.
