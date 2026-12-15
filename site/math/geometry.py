"""Component geometry in the book's conventions (content/_language/math/conventions.md).

    nabla_{d_mu} d_nu = Gamma^rho_{mu nu} d_rho
    R^rho_{sigma mu nu} = d_mu Gamma^rho_{nu sigma} - d_nu Gamma^rho_{mu sigma}
                        + Gamma^rho_{mu lambda} Gamma^lambda_{nu sigma}
                        - Gamma^rho_{nu lambda} Gamma^lambda_{mu sigma}
    R_{mu nu} = R^lambda_{mu lambda nu}

Indices are positions in `coords`. Everything is simplified before it's
returned, so results compare with `==` to a simplified expected value, or
with `same()`.
"""

import random
import sympy as sp


def christoffel(g, coords):
    """Gamma[rho][mu][nu] of the Levi-Civita connection of the metric matrix g."""
    n = len(coords)
    ginv = sp.simplify(g.inv())
    return [[[sp.simplify(sum(
        ginv[rho, lam] * (sp.diff(g[lam, nu], coords[mu]) + sp.diff(g[lam, mu], coords[nu]) - sp.diff(g[mu, nu], coords[lam]))
        for lam in range(n)) / 2)
        for nu in range(n)] for mu in range(n)] for rho in range(n)]


def riemann(gamma, coords):
    """R[rho][sigma][mu][nu] from connection coefficients (any connection)."""
    n = len(coords)

    def comp(rho, sig, mu, nu):
        e = sp.diff(gamma[rho][nu][sig], coords[mu]) - sp.diff(gamma[rho][mu][sig], coords[nu])
        e += sum(gamma[rho][mu][lam] * gamma[lam][nu][sig] - gamma[rho][nu][lam] * gamma[lam][mu][sig] for lam in range(n))
        return sp.simplify(e)
    return [[[[comp(r, s, m, v) for v in range(n)] for m in range(n)] for s in range(n)] for r in range(n)]


def ricci(riem, n):
    """R[mu][nu] = R^lambda_{mu lambda nu}."""
    return sp.Matrix(n, n, lambda mu, nu: sp.simplify(sum(riem[lam][mu][lam][nu] for lam in range(n))))


def scalar(ric, g):
    return sp.simplify((g.inv() * ric).trace())


def gaussian_curvature(g, coords):
    """K of a 2-dimensional metric: R_{0101} / det g."""
    riem = riemann(christoffel(g, coords), coords)
    lowered = sum(g[0, lam] * riem[lam][1][0][1] for lam in range(2))
    return sp.simplify(lowered / g.det())


def pullback(g, coords, new_coords, old_of_new):
    """The metric g (in coords) in new coordinates, given old coords as functions of the new."""
    J = sp.Matrix([[sp.diff(old, new) for new in new_coords] for old in old_of_new])
    g_new = g.subs(dict(zip(coords, old_of_new)))
    return sp.simplify(J.T * g_new * J)


def euler_lagrange(L, q, qdot, qddot, t=None):
    """The Euler-Lagrange expressions d/dt dL/dqdot - dL/dq, with time
    derivatives taken along q -> qdot -> qddot."""
    def ddt(expr):
        return sum(sp.diff(expr, a) * b for a, b in zip(list(q) + list(qdot), list(qdot) + list(qddot)))
    return [sp.simplify(ddt(sp.diff(L, qd)) - sp.diff(L, qi)) for qi, qd in zip(q, qdot)]


def _plain(exprs):
    """The expressions with symbols compared by name (a page's r and a
    computation's positive r are the same r), and derivatives and undefined
    functions as opaque symbols, so a numeric fallback can evaluate them."""
    exprs = [sp.sympify(e) for e in exprs]
    swap = {}
    for e in exprs:
        for d in e.atoms(sp.Derivative) | e.atoms(sp.core.function.AppliedUndef):
            swap[d] = sp.Symbol(f"_{sp.srepr(d)}")
    exprs = [e.xreplace(swap) for e in exprs]
    names = {}
    for e in exprs:
        for s_ in e.free_symbols:
            names[s_] = sp.Symbol(s_.name)
    return [e.xreplace(names) for e in exprs]


def same(a, b, symbols=None, trials=12, seed=20261214):
    """True when a == b: symbolically, or failing that at seeded random
    rational points (reproducible, never a proof)."""
    if isinstance(a, sp.MatrixBase) or isinstance(b, sp.MatrixBase):
        diff = sp.Matrix(a) - sp.Matrix(b)
        return all(same(e, 0, symbols, trials, seed) for e in diff)
    a, b = _plain([a, b])
    d = sp.simplify(sp.expand(a - b))
    if d == 0:
        return True
    free = sorted(d.free_symbols, key=lambda s: s.name)
    if not free:
        return sp.simplify(d) == 0
    rnd = random.Random(seed)
    for _ in range(trials):
        point = {s: sp.Rational(rnd.randint(1, 97), rnd.randint(1, 13)) / 7 for s in free}
        if abs(sp.N(d.subs(point), 30)) > sp.Float("1e-20"):
            return False
    return True
