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
    symbols: object = field(default_factory=dict)  # a dict, or a callable returning one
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
HJ = f"{BOOK}/11-hamiltonian-mechanics/03-hamilton-jacobi.md"
GAUGE = f"{BOOK}/14-fields-and-stress-energy/03-gauge-connection.md"
MINK = f"{BOOK}/13-special-relativity/01-minkowski-spacetime.md"
NOETHER = f"{BOOK}/12-symmetry-and-noether/01-noethers-theorem.md"
RELPART = f"{BOOK}/13-special-relativity/02-relativistic-particle.md"
QM = "quantum-mechanics"
QM_UNCERT = f"{QM}/01-states-and-observables/03-uncertainty.md"
QM_FREE = f"{QM}/02-dynamics/03-free-particle.md"
QM_CCR = f"{QM}/03-canonical-quantization/01-brackets-to-commutators.md"
QM_LADDER = f"{QM}/04-harmonic-oscillator/01-ladder-operators.md"
QM_ORBITAL = f"{QM}/05-angular-momentum/01-orbital-angular-momentum.md"
QM_SPIN = f"{QM}/05-angular-momentum/02-spin.md"
QM_H = f"{QM}/06-hydrogen/01-the-spectrum.md"
QM_H2 = f"{QM}/06-hydrogen/02-hidden-symmetry.md"
QM_WIGNER = f"{QM}/07-classical-limit/01-wigner-and-moyal.md"
QM_BOOST = f"{QM}/08-symmetry/02-galilei-and-bargmann.md"
QM_PROP = f"{QM}/09-path-integral/01-propagator.md"
QM_SPA = f"{QM}/09-path-integral/02-stationary-phase.md"
QM_KG = f"{QM}/10-relativistic/01-klein-gordon.md"
QM_DIRAC = f"{QM}/10-relativistic/02-dirac.md"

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
    Check("schwarzschild-si-ricci-flat", "_language/math/formulas.json", r"\tens{g} = -\left(1 - \frac{2GM}{c^2 r}\right) c^2\, dt^2", "0",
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

    # ── Hamilton-Jacobi (ch. 11): the action functions, from integrating L along the motion
    Check("hj-free-action", HJ, "is\n$$S = ", None, lambda: oscillator_action(0)),
    Check("hj-oscillator-action", HJ, "\\sin(\\omega T)$,\n$$S = ", None,
          lambda: oscillator_action(sp.Symbol("omega", positive=True)),
          symbols={"c": sp.cos(sp.Symbol("omega") * sp.Symbol("T")), "s": sp.sin(sp.Symbol("omega") * sp.Symbol("T"))},
          note="c and s abbreviate cos(omega T) and sin(omega T), as the page says"),
    Check("hj-oscillator-satisfies-hj", HJ, r"\frac{\partial S}{\partial t} + H\Bigl(q, \frac{\partial S}{\partial q}, t\Bigr) = 0", "0",
          lambda: oscillator_hj_residual(), note="the oscillator's S in the boxed equation, with t = t_2 and q = x_2"),

    # ── the twin paradox (ch. 13)
    Check("twin-lagrange-identity", MINK, r"= (u^t w^x - u^x w^t)^2 \ge 0", "0", lambda: twin_lagrange_residual(),
          note="the identity's two sides subtracted, eta = -dt^2 + dx^2"),
    Check("twin-traveller-ages", MINK, "and the traveller ages $", None,
          lambda: 2 * 5 * sp.sqrt(1 - sp.Rational(3, 5) ** 2)),

    # ── the gauge connection (ch. 14): [D_mu, D_nu] phi = -(iq/hbar) F_mu nu phi, for mu = t, nu = x
    Check("gauge-commutator", GAUGE, "$$[D_\\mu, D_\\nu]\\, \\phi = ", None, lambda: gauge_commutator(),
          symbols=lambda: gauge_symbols()),

    # ── quantum mechanics: the Gaussian, the free particle, canonical quantization, the oscillator
    Check("qm-gaussian-sigma-p", QM_UNCERT, "with $\\sigma_q = \\sigma$ and $\\sigma_p = ", None,
          lambda: gaussian_sigma_p()),
    Check("qm-free-spreading", QM_FREE, "width\n$$\\sigma(t) = ", None, lambda: free_spreading()),
    Check("qm-translation", QM_CCR, "\\hat q\\, e^{ia\\hat p/\\hbar} = ", None, lambda: translation_conjugate(),
          symbols={"hat_q": x}),
    Check("qm-weyl", QM_CCR, "e^{ia\\hat p/\\hbar}\\, e^{ib\\hat q/\\hbar} = e^{iab/\\hbar}", "0", lambda: weyl_residual(),
          note="left side minus right side, applied to a test function"),
    Check("qm-ladder-commutator", QM_LADDER, "$$[a, a^\\dagger] = ", None, lambda: ladder("commutator")),
    Check("qm-ladder-hamiltonian", QM_LADDER, "H = \\hbar\\omega\\bigl(a^\\dagger a + \\tfrac12\\bigr).$$", "0",
          lambda: ladder("hamiltonian"), note="H minus hbar omega (a-dagger a + 1/2), applied to a test function"),
    Check("qm-ground-sigma-q", QM_LADDER, "with $\\sigma_q = ", None, lambda: ground_widths()[0]),
    Check("qm-ground-sigma-p", QM_LADDER, "and $\\sigma_p = ", None, lambda: ground_widths()[1]),
    Check("qm-bohr-sommerfeld", QM_LADDER, "$\\oint p\\, dq = ", None, lambda: oscillator_orbit_area()),
    Check("qm-angular-momentum-commutator", QM_ORBITAL, "$$\\fml{angular-momentum-algebra}{[L_X, L_Y] = ", None,
          lambda: sphere_L("commutator"), symbols=lambda: {"i": sp.I, "L_Z": sphere_L("Z")}),
    Check("qm-L-squared-is-laplacian", QM_ORBITAL, "L^2 = L_X^2 + L_Y^2 + L_Z^2 = ", None,
          lambda: sphere_L("squared"), symbols=lambda: {"Delta_S^2": sphere_laplacian(_F)}),
    Check("qm-Y10-eigenfunction", QM_ORBITAL, "for instance $Y_1^0 \\propto \\cos\\theta$", "-2",
          lambda: sp.simplify(sphere_laplacian(sp.cos(th)) / sp.cos(th)),
          note="Delta Y_1^0 / Y_1^0 = -l(l+1) at l = 1"),
    Check("qm-Y11-eigenfunction", QM_ORBITAL, "$Y_1^{\\pm 1} \\propto \\sin\\theta\\, e^{\\pm i\\varphi}$", "-2",
          lambda: sp.simplify(sphere_laplacian(sp.sin(th) * sp.exp(sp.I * ph)) / (sp.sin(th) * sp.exp(sp.I * ph))),
          note="Delta Y_1^1 / Y_1^1 = -l(l+1) at l = 1"),
    Check("qm-pauli-commutator", QM_SPIN, "\\fml{angular-momentum-algebra}{[\\sigma_X, \\sigma_Y] = ", None,
          lambda: PAULI["X"] * PAULI["Y"] - PAULI["Y"] * PAULI["X"], symbols=lambda: {"i": sp.I, "sigma_Z": PAULI["Z"]}),
    Check("qm-spin-2pi", QM_SPIN, "At $\\alpha = 2\\pi$ this is $", None,
          lambda: sp.simplify((-sp.I * 2 * sp.pi * PAULI["Z"] / 2).exp()[0, 0])),
    Check("qm-hydrogen-ground-energy", QM_H, "= -\\frac{\\mu e^4}{2\\hbar^2 n^2} = ", None,
          lambda: hydrogen_energy(1, 0), symbols=lambda: {"a_0": bohr_radius(), "n": 1}),
    Check("qm-hydrogen-n2-energy", QM_H, "\\frac{\\mu e^4}{2\\hbar^2 n^2} = ", None,
          lambda: hydrogen_energy(2, 1), symbols=lambda: {"a_0": bohr_radius(), "n": 2}),
    Check("qm-hydrogen-mean-radius", QM_H, "$\\langle r\\rangle = ", None, lambda: hydrogen_mean_radius()),
    Check("qm-runge-lenz-conserved", QM_H2, "$$\\tens{A} = \\tens{p} \\times \\tens{L} - \\mu e^2\\, \\hat{\\tens{r}}$$", "0",
          lambda: runge_lenz_brackets(), note="the Poisson brackets of A's components with H, summed in absolute value"),
    Check("qm-wigner-ground", QM_WIGNER, "$$W_0(q, p) = ", None, lambda: wigner(0)),
    Check("qm-wigner-first-excited-origin", QM_WIGNER, "the first excited state, $W_1(0, 0) = ", None,
          lambda: sp.simplify(wigner(1).subs({sp.Symbol("q", real=True): 0, sp.Symbol("p", real=True): 0}))),
    Check("qm-boost-solves", QM_BOOST, "\\psi'(\\tens{x}, t) = e^{i\\Theta/\\hbar}", "0", lambda: boost_residual(),
          note="Schroedinger residual of the boosted psi minus the phase times psi's residual, in one dimension"),
    Check("qm-boost-central-charge", QM_BOOST, "{[K_X, P_X] = ", None, lambda: boost_commutator(),
          symbols={"i": sp.I}),
    Check("qm-boost-is-eisenhart-shift", QM_BOOST, "\\tfrac12 m\\lvert\\tens{v}\\rvert^2 t\\bigr) = -\\Theta$", "0",
          lambda: eisenhart_shift_vs_phase(), note="the s-shift in the coordinates x = q + v t, plus Theta"),
    Check("qm-free-propagator-solves", QM_PROP, "K = \\sqrt{\\frac{m}{2\\pi i\\hbar T}}", "0", lambda: propagator_residual(0),
          note="the Schroedinger residual in (x_2, T) of the free propagator, over K"),
    Check("qm-oscillator-propagator-solves", QM_SPA, "$$K = \\sqrt{\\frac{m\\omega}{2\\pi i\\hbar \\sin(\\omega T)}}", "0",
          lambda: propagator_residual(1), note="the Schroedinger residual in (x_2, T) of the oscillator propagator, over K"),
    Check("qm-van-vleck-free", QM_SPA, "For the free particle, $-\\partial^2 S_{\\mathrm{cl}}/\\partial x_1\\partial x_2 = ", None,
          lambda: -sp.diff(oscillator_action(0), sp.Symbol("x_1", positive=True), sp.Symbol("x_2", positive=True))),
    Check("qm-dirac-anticommutators", QM_DIRAC, "$$\\{\\gamma^\\mu, \\gamma^\\nu\\} = -2\\eta^{\\mu\\nu}.$$", "0",
          lambda: dirac_clifford_residual(), note="every anticommutator of the page's gamma matrices plus 2 eta^{mu nu}, mostly-plus"),
    Check("qm-dirac-squares-to-kg", QM_DIRAC, "gives $(\\hbar^2\\Box - m^2)\\psi = 0$", "0", lambda: dirac_square_residual(),
          note="(i hbar gamma d - m)(i hbar gamma d + m) minus (hbar^2 Box - m^2) times 1, on plane waves"),
    Check("qm-kg-slow-limit", QM_KG, "\\phi = e^{-imt/\\hbar}\\, \\psi", "0", lambda: kg_slow_limit_residual(),
          note="KG on e^{-imt/hbar} psi, divided by the phase, minus 2 m (i hbar psi_t + hbar^2/2m psi_xx) + hbar^2 psi_tt"),
    Check("qm-kg-dispersion", QM_KG, "solve it when $E^2 = \\lvert\\tens{p}\\rvert^2 + m^2$", "p^2 + m^2",
          lambda: kg_dispersion(), note="in one dimension, with |p|^2 as p^2"),
    Check("noether-runge-lenz-characteristic", NOETHER, "| $A_X / m$ |", "0", lambda: runge_lenz_characteristic(),
          note="dL along the characteristic minus d/dt(p.Q - A_X/m), off shell, for L = m|rdot|^2/2 + k/r"),
    # ── formula cards' renderings in other conventions, against the house form
    Check("conv-kg-mostly-minus", "_language/math/formulas.json", "\\bigl(\\hbar^2\\, (\\partial_t^2 - \\nabla^2) + m^2\\bigr)\\phi = 0",
          "p^2 + m^2", lambda: kg_dispersion(mostly_minus=True), note="E^2 for a plane wave, one dimension: the same as in mostly-plus"),
    Check("conv-dirac-mostly-minus", "_language/math/formulas.json", "\\{\\gamma^\\mu, \\gamma^\\nu\\} = 2\\eta^{\\mu\\nu}", "0",
          lambda: dirac_mostly_minus_residual(), note="the anticommutators with eta = diag(1,-1,-1,-1), and the square of the operator against hbar^2 Box + m^2"),
    Check("conv-schwarzschild-mostly-minus", "_language/math/formulas.json",
          "\\tens{g} = \\left(1 - \\frac{2M}{r}\\right) dt^2 - \\left(1 - \\frac{2M}{r}\\right)^{-1} dr^2", "0",
          lambda: schwarzschild_mostly_minus(), note="Ricci of the sign-reversed metric, all components"),
    Check("conv-hamilton-abraham-marsden", "_language/math/formulas.json", "\\iota_{\\tens{X}_H}\\, (dq^i \\wedge dp_i) = dH", "0",
          lambda: abraham_marsden_residual(), note="X_H from iota_X (dq ^ dp) = dH, against Arnold's X_H"),
    Check("relativistic-lagrangian-slow-limit", RELPART, "$$L = -m\\sqrt{1 - v^2} = -m + \\tfrac12 m v^2 + O(v^4).$$",
          "-m + \\tfrac12 m v^2", lambda: sp.series(-m * sp.sqrt(1 - sp.Symbol("v") ** 2), sp.Symbol("v"), 0, 4).removeO(),
          note="the expansion to order v^2, the O(v^4) dropped"),

    # ── the Eisenhart lift (ch. 15)
    Check("eisenhart-null-is-action", CARTAN, "that is\n$$\\dot s = ", None, lambda: eisenhart_sdot(),
          symbols=lambda: {"L": eisenhart_lagrangian()}),
    Check("eisenhart-ricci", CARTAN, "$$R_{tt} = \\frac{1}{m}\\, \\nabla^2 V.$$",
          r"\frac{1}{m}(V_{xx} + V_{yy} + V_{zz})", lambda: eisenhart_ricci()[0],
          note="nabla^2 V written out, with V_xx for the second derivative"),
    Check("eisenhart-ricci-only-tt", CARTAN, "the only non-zero component of the Ricci tensor is", "0",
          lambda: eisenhart_ricci()[1], note="every other Ricci component, summed in absolute value"),
    Check("eisenhart-boost-isometry", CARTAN, "preserves $\\tens{g}_E$", "0", lambda: eisenhart_boost(),
          note="the pulled-back flat metric minus the original"),
    Check("eisenhart-gauge", CARTAN, "In the coordinate $s' = s - F(t, \\tens{q})$", "0", lambda: eisenhart_gauge(),
          note="the metric of L in coordinates s' = s - F, minus the metric of L + dF/dt"),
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


def oscillator_action(w):
    """S(x1, x2; T) = integral of L along the motion from x1 to x2 in time T
    (w = 0: the free particle)."""
    x1, x2, T, tt = sp.symbols("x_1 x_2 T tau", positive=True)
    if w == 0:
        q = x1 + (x2 - x1) * tt / T
        L = m * sp.diff(q, tt) ** 2 / 2
    else:
        q = (x1 * sp.sin(w * (T - tt)) + x2 * sp.sin(w * tt)) / sp.sin(w * T)
        L = m * sp.diff(q, tt) ** 2 / 2 - m * w ** 2 * q ** 2 / 2
    return sp.simplify(sp.integrate(sp.expand(L), (tt, 0, T)))


def oscillator_hj_residual():
    """dS/dt_2 + H(x_2, dS/dx_2) for the oscillator's computed S."""
    w = sp.Symbol("omega", positive=True)
    S = oscillator_action(w)
    x2, T = sp.Symbol("x_2", positive=True), sp.Symbol("T", positive=True)
    p = sp.diff(S, x2)
    return sp.simplify(sp.diff(S, T) + p ** 2 / (2 * m) + m * w ** 2 * x2 ** 2 / 2)


def twin_lagrange_residual():
    ut, ux, wt, wx = sp.symbols("u_t u_x w_t w_x")
    eta = lambda a, b: -a[0] * b[0] + a[1] * b[1]
    u, w_ = (ut, ux), (wt, wx)
    return sp.expand(eta(u, w_) ** 2 - eta(u, u) * eta(w_, w_) - (ut * wx - ux * wt) ** 2)


def _gauge_fields():
    q, hbar = sp.symbols("q hbar")
    At, Ax, phi = (sp.Function(n)(t, x) for n in ("A_t", "A_x", "phi"))
    return q, hbar, At, Ax, phi


def gauge_commutator():
    q, hbar, At, Ax, phi = _gauge_fields()
    D = {t: lambda f: sp.diff(f, t) - sp.I * q / hbar * At * f,
         x: lambda f: sp.diff(f, x) - sp.I * q / hbar * Ax * f}
    return sp.expand(D[t](D[x](phi)) - D[x](D[t](phi)))


def gauge_symbols():
    q, hbar, At, Ax, phi = _gauge_fields()
    return {"i": sp.I, "F_munu": sp.diff(Ax, t) - sp.diff(At, x), "phi": phi}


_Q = sp.symbols("q_1 q_2 q_3")
_QD = sp.symbols("dot_q_1 dot_q_2 dot_q_3")


def eisenhart_lagrangian():
    A = [sp.Function(f"A_{i}")(t, *_Q) for i in (1, 2, 3)]
    V = sp.Function("V")(t, *_Q)
    return m * sum(v ** 2 for v in _QD) / 2 + sum(a * v for a, v in zip(A, _QD)) - V


def eisenhart_metric(A, V, coords):
    """g_E on (t, q1, q2, q3, s): m delta + 2 dt ds + 2 A_i dq^i dt - 2 V dt^2."""
    g = sp.zeros(5, 5)
    for i in range(1, 4):
        g[i, i] = m
        g[0, i] = g[i, 0] = A[i - 1]
    g[0, 4] = g[4, 0] = 1
    g[0, 0] = -2 * V
    return g


def eisenhart_sdot():
    """Solve g_E(gamma', gamma') = 0 for s-dot, with t-dot = 1."""
    sdot = sp.Symbol("dot_s")
    A = [sp.Function(f"A_{i}")(t, *_Q) for i in (1, 2, 3)]
    V = sp.Function("V")(t, *_Q)
    g = eisenhart_metric(A, V, None)
    vel = sp.Matrix([1, *_QD, sdot])
    return sp.solve(sp.expand((vel.T * g * vel)[0]), sdot)[0]


def eisenhart_ricci():
    """(R_tt, sum of |other components|) for A = 0, V = V(x, y, z)."""
    s_ = sp.Symbol("s")
    V = sp.Function("V")(x, y, z)
    g = eisenhart_metric([0, 0, 0], V, None)
    coords = [t, x, y, z, s_]
    ric = G.ricci(G.riemann(G.christoffel(g, coords), coords), 5)
    names = {sp.diff(V, c, 2): sp.Symbol(f"V_{c.name}{c.name}") for c in (x, y, z)}
    others = sp.simplify(sum(abs(ric[a, b]) for a in range(5) for b in range(5) if (a, b) != (0, 0)))
    return ric[0, 0].subs(names), others


def eisenhart_boost():
    """Pull the flat (A = V = 0) lift back by q -> q + v t, s -> s - m v.q - m |v|^2 t / 2."""
    s_ = sp.Symbol("s")
    v = sp.symbols("v_1 v_2 v_3")
    g = eisenhart_metric([0, 0, 0], 0, None)
    coords = [t, *_Q, s_]
    new = [t, *(qq + vv * t for qq, vv in zip(_Q, v)),
           s_ - m * sum(vv * qq for vv, qq in zip(v, _Q)) - m * sum(vv ** 2 for vv in v) * t / 2]
    J = sp.Matrix([[sp.diff(n, c) for c in coords] for n in new])
    return sp.simplify(sum(abs(e) for e in (J.T * g * J - g)))


def eisenhart_gauge():
    """The metric of (A, V) written in s' = s - F, against the metric of (A + grad F, V - dF/dt)."""
    s1 = sp.Symbol("s'")
    A = [sp.Function(f"A_{i}")(t, *_Q) for i in (1, 2, 3)]
    V = sp.Function("V")(t, *_Q)
    F = sp.Function("F")(t, *_Q)
    coords_new = [t, *_Q, s1]
    old_of_new = [t, *_Q, s1 + F]
    g_old = eisenhart_metric(A, V, None)
    J = sp.Matrix([[sp.diff(o, c) for c in coords_new] for o in old_of_new])
    g_in_new = J.T * g_old * J
    g_expected = eisenhart_metric([a + sp.diff(F, qq) for a, qq in zip(A, _Q)], V - sp.diff(F, t), None)
    return sp.simplify(sum(abs(e) for e in (g_in_new - g_expected)))


# ── quantum mechanics helpers. Operators act on a test function f(x).

hbar = sp.Symbol("hbar", positive=True)
_f = sp.Function("f")(x)


def _p(g):
    return -sp.I * hbar * sp.diff(g, x)


def gaussian_sigma_p():
    """sigma_p of psi = (2 pi sigma^2)^(-1/4) exp(-x^2/4 sigma^2): <p^2> = hbar^2 int |psi'|^2."""
    sigma = sp.Symbol("sigma", positive=True)
    psi = (2 * sp.pi * sigma ** 2) ** sp.Rational(-1, 4) * sp.exp(-x ** 2 / (4 * sigma ** 2))
    xr = sp.Symbol("x", real=True)
    psi = psi.subs(x, xr)
    return sp.sqrt(sp.integrate(hbar ** 2 * sp.diff(psi, xr) ** 2, (xr, -sp.oo, sp.oo)))


def free_spreading():
    """From Heisenberg's equations, x(t) = x + p t/m: <x^2>(t) = <x^2> + t <xp + px>/m + t^2 <p^2>/m^2,
    and a real Gaussian at rest has <xp + px> = 0."""
    sigma, tt = sp.Symbol("sigma", positive=True), sp.Symbol("t", positive=True)
    return sp.sqrt(sigma ** 2 + (tt * gaussian_sigma_p() / m) ** 2)


def translation_conjugate():
    """e^{-iap/hbar} q e^{iap/hbar} on f: e^{iap/hbar} f(x) = f(x + a)."""
    a = sp.Symbol("a")
    shifted = _f.subs(x, x + a)            # e^{iap/hbar} f
    g = x * shifted                        # q e^{iap/hbar} f
    back = g.subs(x, x - a)                # e^{-iap/hbar} (...)
    return sp.simplify(back / _f)


def weyl_residual():
    a, b = sp.symbols("a b")
    E_q = lambda g: sp.exp(sp.I * b * x / hbar) * g          # e^{ibq/hbar}
    E_p = lambda g: g.subs(x, x + a)                          # e^{iap/hbar}
    return sp.simplify(E_p(E_q(_f)) - sp.exp(sp.I * a * b / hbar) * E_q(E_p(_f)))


def ladder(which):
    w = sp.Symbol("omega", positive=True)
    c = sp.sqrt(m * w / (2 * hbar))
    a_ = lambda g: c * (x * g + sp.I * _p(g) / (m * w))
    ad = lambda g: c * (x * g - sp.I * _p(g) / (m * w))
    if which == "commutator":
        return sp.simplify((a_(ad(_f)) - ad(a_(_f))) / _f)
    H = _p(_p(_f)) / (2 * m) + m * w ** 2 * x ** 2 * _f / 2
    return sp.simplify(H - hbar * w * (ad(a_(_f)) + _f / 2))


def ground_widths():
    w = sp.Symbol("omega", positive=True)
    xr = sp.Symbol("x", real=True)
    l0 = sp.Symbol("ell_0", positive=True)
    psi = (sp.pi * l0 ** 2) ** sp.Rational(-1, 4) * sp.exp(-xr ** 2 / (2 * l0 ** 2))
    sq = sp.sqrt(sp.integrate(xr ** 2 * psi ** 2, (xr, -sp.oo, sp.oo)))
    sp_ = sp.sqrt(sp.integrate(hbar ** 2 * sp.diff(psi, xr) ** 2, (xr, -sp.oo, sp.oo)))
    return sp.simplify(sq), sp.simplify(sp_)


def oscillator_orbit_area():
    """The area of the orbit p^2/2m + m w^2 q^2/2 = E, an ellipse with semi-axes sqrt(2mE) and sqrt(2E/m w^2)."""
    w, E = sp.Symbol("omega", positive=True), sp.Symbol("E", positive=True)
    return sp.simplify(sp.pi * sp.sqrt(2 * m * E) * sp.sqrt(2 * E / (m * w ** 2)))


# ── angular momentum on the sphere, acting on a test function F(theta, phi)

_F = sp.Function("F")(th, ph)
PAULI = {"X": sp.Matrix([[0, 1], [1, 0]]), "Y": sp.Matrix([[0, -sp.I], [sp.I, 0]]), "Z": sp.Matrix([[1, 0], [0, -1]])}


def _xi(a, f):
    """The round sphere's Killing fields (tensor book, ch. 12) applied to f."""
    if a == "Z":
        return sp.diff(f, ph)
    if a == "X":
        return -sp.sin(ph) * sp.diff(f, th) - sp.cot(th) * sp.cos(ph) * sp.diff(f, ph)
    return sp.cos(ph) * sp.diff(f, th) - sp.cot(th) * sp.sin(ph) * sp.diff(f, ph)


def sphere_laplacian(f):
    return sp.diff(sp.sin(th) * sp.diff(f, th), th) / sp.sin(th) + sp.diff(f, ph, 2) / sp.sin(th) ** 2


def sphere_L(which):
    L = lambda a, f: -sp.I * hbar * _xi(a, f)
    if which == "commutator":
        return sp.simplify(L("X", L("Y", _F)) - L("Y", L("X", _F)))
    if which == "squared":
        return sp.simplify(sum(L(a, L(a, _F)) for a in "XYZ"))
    return L(which, _F)


# ── hydrogen

_mu, _e = sp.symbols("mu e", positive=True)
_r = sp.Symbol("r", positive=True)


def bohr_radius():
    return hbar ** 2 / (_mu * _e ** 2)


def hydrogen_energy(n, l):
    """E from H R = E R for the radial functions e^{-r/a0} (n = 1) and r e^{-r/2a0} (n = 2, l = 1)."""
    a0 = bohr_radius()
    R = sp.exp(-_r / a0) if n == 1 else _r * sp.exp(-_r / (2 * a0))
    HR = (-hbar ** 2 / (2 * _mu) * sp.diff(_r ** 2 * sp.diff(R, _r), _r) / _r ** 2
          + (hbar ** 2 * l * (l + 1) / (2 * _mu * _r ** 2) - _e ** 2 / _r) * R)
    return sp.simplify(HR / R)


def hydrogen_mean_radius():
    a0 = sp.Symbol("a_0", positive=True)
    psi2 = sp.exp(-2 * _r / a0) / (sp.pi * a0 ** 3)
    return sp.simplify(sp.integrate(_r * psi2 * 4 * sp.pi * _r ** 2, (_r, 0, sp.oo)))


def runge_lenz_brackets():
    X = sp.symbols("x y z", real=True)
    P = sp.symbols("p_x p_y p_z", real=True)
    rr = sp.sqrt(sum(c ** 2 for c in X))
    H = sum(p ** 2 for p in P) / (2 * _mu) - _e ** 2 / rr
    pv, xv = sp.Matrix(P), sp.Matrix(X)
    L = xv.cross(pv)
    A = pv.cross(L) - _mu * _e ** 2 * xv / rr
    pb = lambda f, g: sum(sp.diff(f, q) * sp.diff(g, p) - sp.diff(f, p) * sp.diff(g, q) for q, p in zip(X, P))
    return sp.simplify(sum(abs(sp.simplify(pb(a, H))) for a in A))


def wigner(n):
    """W(q, p) = (1 / 2 pi hbar) int conj(psi(q + y/2)) psi(q - y/2) e^{ipy/hbar} dy for the oscillator's
    psi_0 and psi_1 = sqrt(2) x / l0 psi_0 (real functions)."""
    q, p_, y = sp.symbols("q p y", real=True)
    l0 = sp.Symbol("ell_0", positive=True)
    psi0 = lambda u: (sp.pi * l0 ** 2) ** sp.Rational(-1, 4) * sp.exp(-u ** 2 / (2 * l0 ** 2))
    psi = psi0 if n == 0 else (lambda u: sp.sqrt(2) * u / l0 * psi0(u))
    integrand = psi(q + y / 2) * psi(q - y / 2) * sp.exp(sp.I * p_ * y / hbar)
    return sp.simplify(sp.integrate(integrand, (y, -sp.oo, sp.oo)) / (2 * sp.pi * hbar))


# ── Galilean boosts in one dimension

def boost_residual():
    """The identity holds for any psi; test it on psi = exp(a general quadratic in x and t)."""
    v, tt, u = sp.Symbol("v"), sp.Symbol("t"), sp.Symbol("u")
    c = sp.symbols("c0:5")
    psi = lambda X, T: sp.exp(c[0] * X ** 2 + c[1] * X * T + c[2] * T ** 2 + c[3] * X + c[4] * T)
    theta = m * v * x - m * v ** 2 * tt / 2
    boosted = sp.exp(sp.I * theta / hbar) * psi(x - v * tt, tt)
    res = lambda f, X: sp.I * hbar * sp.diff(f, tt) + hbar ** 2 / (2 * m) * sp.diff(f, X, 2)
    original = res(psi(u, tt), u).subs(u, x - v * tt)
    return sp.simplify((res(boosted, x) - sp.exp(sp.I * theta / hbar) * original) / boosted)


def boost_commutator():
    tt = sp.Symbol("t")
    P = lambda g: -sp.I * hbar * sp.diff(g, x)
    K = lambda g: m * x * g - P(g) * tt
    return sp.simplify((K(P(_f)) - P(K(_f))) / _f)


def eisenhart_shift_vs_phase():
    v, tt, X = sp.symbols("v t x")
    q = X - v * tt
    shift = -m * v * q - m * v ** 2 * tt / 2
    theta = m * v * X - m * v ** 2 * tt / 2
    return sp.simplify(shift + theta)


def propagator_residual(oscillator):
    """i hbar dK/dT - H K in (x_2, T), divided by K, for the free (0) or oscillator (1) propagator
    built from the action functions computed by integration above."""
    x2, T = sp.Symbol("x_2", positive=True), sp.Symbol("T", positive=True)
    w = sp.Symbol("omega", positive=True)
    if oscillator:
        S = oscillator_action(w)
        K = sp.sqrt(m * w / (2 * sp.pi * sp.I * hbar * sp.sin(w * T))) * sp.exp(sp.I * S / hbar)
        V = m * w ** 2 * x2 ** 2 / 2
    else:
        S = oscillator_action(0)
        K = sp.sqrt(m / (2 * sp.pi * sp.I * hbar * T)) * sp.exp(sp.I * S / hbar)
        V = 0
    res = sp.I * hbar * sp.diff(K, T) + hbar ** 2 / (2 * m) * sp.diff(K, x2, 2) - V * K
    return sp.simplify(sp.expand(res / K))


# ── relativistic wave equations, mostly-plus signature, c = 1

ETA = sp.diag(-1, 1, 1, 1)


def dirac_gammas():
    Z2, I2 = sp.zeros(2), sp.eye(2)
    block = lambda a, b, c, d: sp.Matrix(sp.BlockMatrix([[a, b], [c, d]]))
    g0 = block(I2, Z2, Z2, -I2)
    return [g0] + [block(Z2, PAULI[k], -PAULI[k], Z2) for k in "XYZ"]


def dirac_clifford_residual():
    G_ = dirac_gammas()
    total = 0
    for mu in range(4):
        for nu in range(4):
            total += sum(abs(e) for e in (G_[mu] * G_[nu] + G_[nu] * G_[mu] + 2 * ETA[mu, nu] * sp.eye(4)))
    return sp.simplify(total)


def dirac_square_residual():
    """On a plane wave e^{i k.x}, d_mu -> i k_mu: the product of the two first-order operators equals
    hbar^2 Box - m^2 = -hbar^2 eta^{mu nu} k_mu k_nu - m^2, times the identity."""
    k = sp.symbols("k0:4")
    G_ = dirac_gammas()
    slash = sum((G_[mu] * sp.I * k[mu] for mu in range(4)), sp.zeros(4))     # gamma^mu d_mu
    A = sp.I * hbar * slash
    lhs = (A - m * sp.eye(4)) * (A + m * sp.eye(4))
    box = -sum(ETA[mu, mu] * k[mu] ** 2 for mu in range(4))                    # eta^{mu nu} (i k)(i k)
    return sp.simplify(sum(abs(e) for e in (lhs - (hbar ** 2 * box - m ** 2) * sp.eye(4))))


def kg_slow_limit_residual():
    tt = sp.Symbol("t")
    psi = sp.Function("psi")(x, tt)
    phi = sp.exp(-sp.I * m * tt / hbar) * psi
    kg = hbar ** 2 * (-sp.diff(phi, tt, 2) + sp.diff(phi, x, 2)) - m ** 2 * phi
    reduced = sp.simplify(kg * sp.exp(sp.I * m * tt / hbar))
    expected = 2 * m * (sp.I * hbar * sp.diff(psi, tt) + hbar ** 2 / (2 * m) * sp.diff(psi, x, 2)) - hbar ** 2 * sp.diff(psi, tt, 2)
    return sp.simplify(reduced - expected)


def kg_dispersion(mostly_minus=False):
    """E^2 for which e^{i(p x - E t)/hbar} solves Klein-Gordon in one dimension: hbar^2 Box phi = m^2 phi
    (mostly-plus), or (hbar^2 Box + m^2) phi = 0 with Box = d_t^2 - d_x^2 (mostly-minus)."""
    E, p_, tt = sp.Symbol("E"), sp.Symbol("p"), sp.Symbol("t")
    phi = sp.exp(sp.I * (p_ * x - E * tt) / hbar)
    if mostly_minus:
        eq = sp.simplify((hbar ** 2 * (sp.diff(phi, tt, 2) - sp.diff(phi, x, 2)) + m ** 2 * phi) / phi)
    else:
        eq = sp.simplify((hbar ** 2 * (-sp.diff(phi, tt, 2) + sp.diff(phi, x, 2)) - m ** 2 * phi) / phi)
    return sp.solve(eq, E ** 2)[0] if sp.solve(eq, E ** 2) else sp.solve(eq, E)[0] ** 2


def runge_lenz_characteristic():
    """The generalized symmetry Q = 2X rdot - Xdot r - (r.rdot) e_X of the Kepler Lagrangian: off shell,
    dL = d/dt(p.Q - A_X/m), so its Noether charge is A_X/m."""
    tt, k = sp.Symbol("t"), sp.Symbol("k", positive=True)
    X = [sp.Function(n)(tt) for n in "xyz"]
    rv = sp.Matrix(X)
    v = rv.diff(tt)
    rr = sp.sqrt(sum(c ** 2 for c in X))
    L = m * (v.T * v)[0] / 2 + k / rr
    Q = 2 * X[0] * v - v[0] * rv - (rv.T * v)[0] * sp.Matrix([1, 0, 0])
    dL = sum(sp.diff(L, X[i]) * Q[i] + sp.diff(L, v[i]) * sp.diff(Q[i], tt) for i in range(3))
    p = m * v
    A = p.cross(rv.cross(p)) - m * k * rv / rr
    return sp.simplify(dL - sp.diff((p.T * Q)[0] - A[0] / m, tt))


def dirac_mostly_minus_residual():
    eta = -ETA
    G_ = dirac_gammas()
    total = sum(sum(abs(e) for e in (G_[a] * G_[b] + G_[b] * G_[a] - 2 * eta[a, b] * sp.eye(4))) for a in range(4) for b in range(4))
    k = sp.symbols("k0:4")
    A = sp.I * hbar * sum((G_[mu] * sp.I * k[mu] for mu in range(4)), sp.zeros(4))
    lhs = (A + m * sp.eye(4)) * (A - m * sp.eye(4))
    box = -sum(eta[mu, mu] * k[mu] ** 2 for mu in range(4))             # eta^{mu nu} (i k)(i k)
    total += sum(abs(e) for e in (lhs + (hbar ** 2 * box + m ** 2) * sp.eye(4)))
    return sp.simplify(total)


def schwarzschild_mostly_minus():
    tt, rr, T, P = sp.symbols("t r theta varphi")
    A = 1 - 2 * M / rr
    g = sp.diag(A, -1 / A, -rr ** 2, -rr ** 2 * sp.sin(T) ** 2)
    coords = [tt, rr, T, P]
    ric = G.ricci(G.riemann(G.christoffel(g, coords), coords), 4)
    return sp.simplify(sum(abs(e) for e in ric))


def abraham_marsden_residual():
    """One degree of freedom. A vector field X = a d_q + b d_p into dq ^ dp gives a dp - b dq; setting it equal
    to dH = H_q dq + H_p dp gives a = H_p, b = -H_q: Arnold's X_H."""
    q, p_ = sp.symbols("q p")
    H = sp.Function("H")(q, p_)
    a, b = sp.symbols("a b")
    sol = sp.solve([sp.Eq(a, sp.diff(H, p_)), sp.Eq(-b, sp.diff(H, q))], [a, b])
    return sp.simplify(abs(sol[a] - sp.diff(H, p_)) + abs(sol[b] + sp.diff(H, q)))
