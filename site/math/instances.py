"""Instance checks: results the texts compute by hand, recomputed from scratch.

Each check names a page and an anchor that must appear on it exactly once.
Usually the anchor is the text just before a value, and the value is read
off the page after it (up to the end of the formula or the statement), so a
wrong value on the page fails as a mismatch. Where the value comes first
(`… = 0`), `expect` gives it verbatim and must lie inside the anchor. Where the page states it in notation tex.py
deliberately doesn't parse (a derivative, a Laplacian), `expect` is a
transcription and `note` says how it reads the page. `compute` derives the
value from the definitions in geometry.py, not from the page's working.
(development/mathematical-physics-unification.md §4.3, C2.)
"""

from dataclasses import dataclass, field
from typing import Callable, Optional

import sympy as sp

import geometry as G

BOOK = "tensor-calculus-on-manifolds"


@dataclass
class Check:
    id: str
    page: str
    snippet: str
    expect: Optional[str]
    compute: Callable[[], sp.Expr]
    symbols: dict = field(default_factory=dict)
    note: str = ""


# ── shared setups (computed once, lazily)

_cache = {}


def cached(name, fn):
    if name not in _cache:
        _cache[name] = fn()
    return _cache[name]


th, ph = sp.symbols("theta varphi")
tth, tph, alpha = sp.symbols("tilde_theta tilde_varphi alpha")
r, M, m = sp.symbols("r M m", positive=True)
t = sp.Symbol("t")
x, y, z = sp.symbols("x y z")


def sphere():
    g = sp.diag(1, sp.sin(th) ** 2)
    gam = G.christoffel(g, [th, ph])
    riem = G.riemann(gam, [th, ph])
    ric = G.ricci(riem, 2)
    return {"g": g, "gamma": gam, "riemann": riem, "ricci": ric, "R": G.scalar(ric, g)}


def skew():
    # The skew chart: theta~ = theta, phi~ = phi + alpha cos theta, so
    # theta = theta~, phi = phi~ - alpha cos theta~.
    g = sp.diag(1, sp.sin(th) ** 2)
    gs = G.pullback(g, [th, ph], [tth, tph], [tth, tph - alpha * sp.cos(tth)])
    return {"g": gs, "ginv": sp.simplify(gs.inv())}


def schwarzschild(A, c2=1):
    tt, rr, T, P = sp.symbols("t r theta varphi")
    g = sp.diag(-A(rr) * c2, 1 / A(rr), rr ** 2, rr ** 2 * sp.sin(T) ** 2)
    coords = [tt, rr, T, P]
    ric = G.ricci(G.riemann(G.christoffel(g, coords), coords), 4)
    return sp.simplify(sum(abs(e) for e in ric))  # 0 iff Ricci-flat


def geodesic_lhs(gam, coords, i):
    vel = [sp.Symbol(f"dot_{c.name}") for c in coords]
    acc = sp.Symbol(f"ddot_{coords[i].name}")
    return acc + sum(gam[i][a][b] * vel[a] * vel[b] for a in range(len(coords)) for b in range(len(coords)))


SPHERE = f"{BOOK}/08-connection-and-curvature/06-on-the-sphere.md"
ROUND = f"{BOOK}/04-coordinate-systems/06-the-round-metric.md"
STEREO = f"{BOOK}/04-coordinate-systems/05-the-stereographic-chart.md"
POLAR = f"{BOOK}/10-lagrangian-mechanics/04-covariant-newton.md"
SCHW = f"{BOOK}/15-general-relativity/02-schwarzschild.md"
NEWTON = f"{BOOK}/15-general-relativity/04-newtonian-limit.md"
CARTAN = f"{BOOK}/15-general-relativity/05-newton-cartan.md"
RIGID = f"{BOOK}/12-symmetry-and-noether/04-rigid-body.md"

CHECKS = [
    # ── the round sphere, standard chart (ch. 8)
    Check("sphere-gamma-theta-phiphi", SPHERE,
          r"\Gamma^\theta{}_{\varphi\varphi} = -\tfrac{1}{2}\, g^{\theta\theta}\, \partial_\theta g_{\varphi\varphi} = ", None,
          lambda: cached("sphere", sphere)["gamma"][0][1][1]),
    Check("sphere-gamma-phi-thetaphi", SPHERE,
          r"\tfrac{1}{2}\, g^{\varphi\varphi}\, \partial_\theta g_{\varphi\varphi} = ", None,
          lambda: cached("sphere", sphere)["gamma"][1][0][1]),
    Check("sphere-summary-theta-phiphi", SPHERE, r"$$\Gamma^\theta{}_{\varphi\varphi} = ", None,
          lambda: cached("sphere", sphere)["gamma"][0][1][1]),
    Check("sphere-summary-phi-phitheta", SPHERE,
          r"\qquad \Gamma^\varphi{}_{\theta\varphi} = \Gamma^\varphi{}_{\varphi\theta} = ", None,
          lambda: cached("sphere", sphere)["gamma"][1][1][0]),
    Check("sphere-geodesic-theta", SPHERE,
          r"\ddot\theta - \sin\theta\cos\theta\, \dot\varphi^2 = 0",
          r"\ddot\theta - \sin\theta\cos\theta\, \dot\varphi^2",
          lambda: geodesic_lhs(cached("sphere", sphere)["gamma"], [th, ph], 0)),
    Check("sphere-geodesic-phi", SPHERE,
          r"\ddot\varphi + 2 \cot\theta\, \dot\theta \dot\varphi = 0",
          r"\ddot\varphi + 2 \cot\theta\, \dot\theta \dot\varphi",
          lambda: geodesic_lhs(cached("sphere", sphere)["gamma"], [th, ph], 1)),
    Check("sphere-riemann", SPHERE, "&= -(\\cos^2\\theta - \\sin^2\\theta) + \\cos^2\\theta \\\\\n&= ", None,
          lambda: cached("sphere", sphere)["riemann"][0][1][0][1]),
    Check("sphere-riemann-lowered", SPHERE, r"$R_{\theta\varphi\theta\varphi} = g_{\theta\theta}\, R^\theta{}_{\varphi\theta\varphi} = ", None,
          lambda: cached("sphere", sphere)["g"][0, 0] * cached("sphere", sphere)["riemann"][0][1][0][1]),
    Check("sphere-gaussian-curvature", SPHERE, "so\n$$K = ", None,
          lambda: G.gaussian_curvature(cached("sphere", sphere)["g"], [th, ph])),
    Check("sphere-ricci-is-metric", SPHERE, r"so $R_{\mu\nu} = g_{\mu\nu}$ on the unit sphere", "0",
          lambda: sp.simplify(sum(abs(e) for e in cached("sphere", sphere)["ricci"] - cached("sphere", sphere)["g"])),
          note="the Ricci tensor minus the metric, all components"),
    Check("sphere-scalar-curvature", SPHERE, r"$R = g^{\mu\nu} R_{\mu\nu} = g^{\mu\nu} g_{\mu\nu} = ", None,
          lambda: cached("sphere", sphere)["R"]),

    # ── the skew chart (ch. 4, ch. 8)
    Check("skew-g-thth", ROUND,
          r"g_{\tilde\theta\tilde\theta} &= \tens{g}(\partial_\theta + \alpha\sin\tilde\theta\, \partial_\varphi, \; \partial_\theta + \alpha\sin\tilde\theta\, \partial_\varphi) = ",
          None, lambda: cached("skew", skew)["g"][0, 0]),
    Check("skew-g-thph", ROUND,
          r"g_{\tilde\theta\tilde\varphi} &= \tens{g}(\partial_\theta + \alpha\sin\tilde\theta\, \partial_\varphi, \; \partial_\varphi) = ",
          None, lambda: cached("skew", skew)["g"][0, 1]),
    Check("skew-g-phph", ROUND, r"g_{\tilde\varphi\tilde\varphi} &= \tens{g}(\partial_\varphi, \partial_\varphi) = ", None,
          lambda: cached("skew", skew)["g"][1, 1]),
    Check("skew-det", ROUND, r"\alpha^2 \sin^6\tilde\theta = ", None,
          lambda: cached("skew", skew)["g"].det()),
    Check("skew-inverse-offdiagonal", ROUND, r"\begin{pmatrix} 1 & -\alpha\sin\tilde\theta \\", r"-\alpha\sin\tilde\theta",
          lambda: cached("skew", skew)["ginv"][0, 1]),
    Check("skew-inverse-phph", ROUND, r"(1 + \alpha^2 \sin^4\tilde\theta)/\sin^2\tilde\theta \end{pmatrix}",
          r"(1 + \alpha^2 \sin^4\tilde\theta)/\sin^2\tilde\theta", lambda: cached("skew", skew)["ginv"][1, 1]),
    Check("skew-on-sphere-page-thth", SPHERE, r"$$g_{\tilde\theta\tilde\theta} = ", None,
          lambda: cached("skew", skew)["g"][0, 0]),
    Check("skew-on-sphere-page-thph", SPHERE, r"\quad g_{\tilde\theta\tilde\varphi} = ", None,
          lambda: cached("skew", skew)["g"][0, 1]),
    Check("skew-on-sphere-page-phph", SPHERE, r"\quad g_{\tilde\varphi\tilde\varphi} = ", None,
          lambda: cached("skew", skew)["g"][1, 1]),
    Check("skew-gaussian-curvature", SPHERE, "recovers\n$$K = ", None,
          lambda: G.gaussian_curvature(cached("skew", skew)["g"], [tth, tph])),

    # ── the stereographic chart (ch. 4)
    Check("stereo-rotation-x", STEREO, "to\n$$V'^{x} = ", None, lambda: stereo_rotation(0)),
    Check("stereo-rotation-y", STEREO, r"\qquad V'^{y} = x,$$", "x", lambda: stereo_rotation(1)),
    # dx and dy read as d*x and d*y, so the 1-form becomes Z_x d x + Z_y d y.
    Check("stereo-dZ", STEREO, r"$$dZ = ", None,
          lambda: sum(sp.diff((1 - x ** 2 - y ** 2) / (1 + x ** 2 + y ** 2), c) * sp.Symbol("d") * c for c in (x, y))),

    # ── polar coordinates on the plane (ch. 10): the kinetic metric m(dr^2 + r^2 dphi^2)
    Check("polar-gamma-r-phiphi", POLAR, r"$\Gamma^r{}_{\varphi\varphi} = ", None,
          lambda: G.christoffel(sp.diag(m, m * r ** 2), [r, ph])[0][1][1]),
    Check("polar-gamma-phi-rphi", POLAR, r"\Gamma^\varphi{}_{\varphi r} = ", None,
          lambda: G.christoffel(sp.diag(m, m * r ** 2), [r, ph])[1][0][1]),

    # ── Schwarzschild (ch. 15): Ricci-flat, in both renderings of the formula card
    Check("schwarzschild-ricci-flat", SCHW, r"\left(1 - \frac{2M}{r}\right)^{-1} dr^2", "0",
          lambda: schwarzschild(lambda rr: 1 - 2 * M / rr),
          note="the sum of the Ricci components' absolute values"),
    Check("schwarzschild-si-ricci-flat", "_language/math/formulas.json", r'"tex": "\\tens{g} = -\\left(1 - \\frac{2GM}', "0",
          lambda: schwarzschild(lambda rr: 1 - 2 * sp.Symbol("G") * M / (sp.Symbol("c") ** 2 * rr), sp.Symbol("c") ** 2),
          note="the formula card's With G, c rendering"),
    # From -A tdot^2 + rdot^2/A + r^2 phidot^2 = -1, E = A tdot, L = r^2 phidot:
    # 1/2 rdot^2 + V_eff = 1/2 (E^2 - 1).
    Check("schwarzschild-effective-potential", SCHW, r"\qquad V_{\mathrm{eff}}(r) = ", None,
          lambda: sp.simplify(sp.Rational(1, 2) * (sp.Symbol("E") ** 2 - 1)
                              - sp.Rational(1, 2) * (sp.Symbol("E") ** 2 - (1 - 2 * M / r) * (1 + sp.Symbol("L") ** 2 / r ** 2)))),

    # ── the Newtonian limit (ch. 15): Gamma^i_00 to first order in h, static field
    Check("newtonian-gamma", NEWTON,
          r"\Gamma^i{}_{00} = \tfrac12\, g^{ij}\,(2\partial_0 g_{0j} - \partial_j g_{00}) \approx -\tfrac12\, \delta^{ij} \partial_j h_{00}",
          r"-\tfrac12\, D", lambda: newtonian_gamma_x(),
          symbols={"D": sp.diff(sp.Function("h")(x, y, z), x)},
          note="for i = x: -1/2 delta^{xj} d_j h_00 is -1/2 d_x h, written D"),

    # ── Newton-Cartan (ch. 15): curvature of the connection Gamma^i_00 = h^{ij} d_j Phi
    Check("newton-cartan-ricci", CARTAN, r"Its trace is the Ricci component $R_{00} = \nabla^2 \Phi$",
          r"\Phi_{xx} + \Phi_{yy} + \Phi_{zz}", lambda: newton_cartan_r00(),
          note="nabla^2 Phi written out, with Phi_xx for the second derivative"),

    # ── the rigid body (ch. 12): Euler's equations, component 1
    Check("rigid-body-euler-1", RIGID, r"\quad I_1 \dot\Omega_1 = ", None, lambda: rigid_body_component()),
]


def newtonian_gamma_x():
    """Gamma^x_00 of g = eta + eps h, with only h_00 = h(x, y, z) and static,
    to first order in eps."""
    eps = sp.Symbol("epsilon")
    h = sp.Function("h")(x, y, z)
    g = sp.diag(-1 + eps * h, 1, 1, 1)
    gam = G.christoffel(g, [t, x, y, z])
    return sp.simplify(sp.diff(gam[1][0][0], eps).subs(eps, 0))


def stereo_rotation(k):
    """The stereographic components of d_phi, through the Jacobian, written in
    the chart's own x, y."""
    X = sp.sin(th) * sp.cos(ph) / (1 + sp.cos(th))
    Y = sp.sin(th) * sp.sin(ph) / (1 + sp.cos(th))
    comp = sp.diff([X, Y][k], ph)  # V^theta = 0, V^phi = 1
    other = [Y, X][k]
    return sp.simplify(comp / other) * [sp.Symbol("y"), sp.Symbol("x")][k]


def newton_cartan_r00():
    """R_00 = R^i_{0i0} of the connection whose only non-zero coefficients are
    Gamma^i_00 = d_i Phi (Galilean coordinates, h^{ij} = delta^{ij})."""
    Phi = sp.Function("Phi")(x, y, z)
    coords = [t, x, y, z]
    gam = [[[0] * 4 for _ in range(4)] for _ in range(4)]
    for i, c in enumerate([x, y, z], start=1):
        gam[i][0][0] = sp.diff(Phi, c)
    riem = G.riemann(gam, coords)
    r00 = sp.simplify(sum(riem[lam][0][lam][0] for lam in range(4)))
    names = {sp.diff(Phi, c, 2): sp.Symbol(f"Phi_{c.name}{c.name}") for c in (x, y, z)}
    return r00.subs(names)


def rigid_body_component():
    """First component of Pi x Omega with Pi = I Omega (principal axes)."""
    I1, I2, I3 = sp.symbols("I_1 I_2 I_3")
    O1, O2, O3 = sp.symbols("Omega_1 Omega_2 Omega_3")
    Pi = sp.Matrix([I1 * O1, I2 * O2, I3 * O3])
    return sp.expand(Pi.cross(sp.Matrix([O1, O2, O3]))[0])
