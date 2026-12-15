---
title: The action as a function and Hamilton–Jacobi
---

## The action between two points

Fix two events in extended [configuration space](note:configuration-space), $(q_1, t_1)$ and $(q_2, t_2)$. For times close enough together there is exactly one motion joining them, and the [action](note:functional-and-variation) along it is a function of the endpoints alone:
$$S(q_1, t_1;\, q_2, t_2) = \int_{t_1}^{t_2} L(q, \dot q, t)\, dt,$$
taken along the motion $q(t)$ from $q_1$ to $q_2$. This is **Hamilton's principal function**. When $L$ has no explicit time dependence it depends on the times only through $T = t_2 - t_1$.

Two examples on $Q = \mathbb{R}$. The free particle, $L = \tfrac12 m \dot x^2$, moves in a straight line, and its action function $S(x_1, x_2; T)$ is
$$S = \frac{m (x_2 - x_1)^2}{2T}.$$
The harmonic oscillator, $L = \tfrac12 m \dot x^2 - \tfrac12 m \omega^2 x^2$, moves along $x(t) = \bigl(x_1 \sin(\omega (T - t)) + x_2 \sin(\omega t)\bigr) / \sin(\omega T)$. Writing $c = \cos(\omega T)$ and $s = \sin(\omega T)$,
$$S = \frac{m\omega}{2s}\bigl((x_1^2 + x_2^2)\, c - 2 x_1 x_2\bigr).$$
The second is singular at $\omega T = \pi$: every motion from $x_1 = 0$ returns to $0$ after half a period, so the endpoints no longer pick out one motion. Such a pair of points is **conjugate**, and "least action" is accurate only up to the first one: before it the motion minimizes $S$, after it the motion only makes $S$ stationary.

## Its derivatives are the momenta

Vary the endpoints. The motion changes, but because it satisfies the [Euler–Lagrange equations](note:euler-lagrange-equations), the change of $S$ is all boundary term:
$$\frac{\partial S}{\partial q_2^i} = p_{2i}, \qquad \frac{\partial S}{\partial q_1^i} = -p_{1i},$$
$$\frac{\partial S}{\partial t_2} = -H_2, \qquad \frac{\partial S}{\partial t_1} = H_1,$$
with $p$ and $H$ evaluated on the motion at each end. In one line,
$$\begin{aligned} dS = {}& \bigl(p_{2i}\, dq_2^i - H_2\, dt_2\bigr) \\ &- \bigl(p_{1i}\, dq_1^i - H_1\, dt_1\bigr). \end{aligned}$$
The form in each bracket is $\tens{\theta} - H\, dt$, the [tautological form](note:symplectic-form) of phase space corrected for time.

**A generating function.** Read $\partial S / \partial q_1^i = -p_{1i}$ as an equation for $q_2$ given $(q_1, p_1)$: its solution is where the motion starting there arrives at $t_2$. So $S$ determines the whole [flow](note:flow) $(q_1, p_1) \mapsto (q_2, p_2)$, which is a [canonical transformation](02-phase-space-and-symplectic-form.md). A function of old and new positions that produces a canonical map this way is called its **generating function** (of type 1).

**The motion, point by point.** For $t_1 < t < t_3$, the motion from $q_1$ to $q_3$ passes through the point $q$ where $S(q_1, t_1; q, t) + S(q, t; q_3, t_3)$ is stationary in $q$, and there the sum equals $S(q_1, t_1; q_3, t_3)$. With equal time steps, stationarity reads $\partial_2 S(q_1, q_2) + \partial_1 S(q_2, q_3) = 0$: two consecutive samples of a motion fix the next one exactly. This is the discrete Euler–Lagrange equation of variational integrators, with $S$ as the exact discrete Lagrangian. Approximating $S$ by a quadrature of $L$ is how those integrators are built.

**Gauge.** Changing $L$ by a total derivative, $L \to L + dF/dt$, leaves the motions unchanged and changes $S$ by a boundary term, $S \to S + F(q_2, t_2) - F(q_1, t_1)$. The momenta shift by $\partial_i F$ at each end. The equations of motion can't see $F$; the action function can.

## The Hamilton–Jacobi equation

Hold the initial event fixed and regard $S$ as a function of the final one, $S(q, t)$. The last two equations above combine into one first-order partial differential equation:
$$\fml{hamilton-jacobi}{\boxed{\quad \frac{\partial S}{\partial t} + H\Bigl(q, \frac{\partial S}{\partial q}, t\Bigr) = 0. \quad}}$$
Both examples satisfy it: for the free particle $\partial_T S = -\tfrac12 m (x_2 - x_1)^2 / T^2$ and $H = (\partial_{x_2} S)^2 / 2m$ is its negative, and the oscillator's $S$ satisfies it too, as differentiating shows.

The equation reverses the usual logic. Instead of following one motion, solve for a function $S$; every solution yields a family of motions, the integral curves of $\dot q^i = \partial H / \partial p_i$ at $p_i = \partial_i S$. A **complete integral**, a solution depending on $n$ independent constants, yields all of them: differentiating $S$ with respect to the constants gives the motions without integrating [Hamilton's equations](note:hamiltons-equations).

**Time-independent $H$.** Separate $S = W(q) - E t$. Then
$$H\Bigl(q, \frac{\partial W}{\partial q}\Bigr) = E,$$
and $W$ is Hamilton's characteristic function, the abbreviated action $\int p_i\, dq^i$ at energy $E$.

**Natural systems: wavefronts of the Jacobi metric.** For $H = \tfrac12\, g^{ij} p_i p_j + V$ the stationary equation reads
$$\fml{hamilton-jacobi}{g^{ij}\, \partial_i W\, \partial_j W = 2(E - V).}$$
In terms of the [Jacobi metric](../10-lagrangian-mechanics/04-covariant-newton.md) $\tens{g}_J = 2(E - V)\, \tens{g}$, this says $\lvert dW \rvert_{\tens{g}_J} = 1$: $W$ is a distance function of $\tens{g}_J$. Its level sets are wavefronts, the motions at energy $E$ cross them orthogonally, and they are the [geodesics](note:geodesic) of $\tens{g}_J$. This is the eikonal equation of geometric optics, with $2(E - V)$ in the role of the refractive index squared.

**Kepler by separation.** In polar coordinates with the kinetic [metric](note:metric) $m(dr^2 + r^2 d\varphi^2)$ and $V = V(r)$, the angle is cyclic, so try $W = W_r(r) + \ell\, \varphi$ with $\ell$ the conserved angular momentum. The equation separates:
$$\frac{1}{2m}\Bigl(\frac{dW_r}{dr}\Bigr)^2 + \frac{\ell^2}{2 m r^2} + V(r) = E.$$
One quadrature gives $W_r$; differentiating $W$ by $E$ and by $\ell$ gives the time along the orbit and its shape.

**Where this goes.** In quantum mechanics a wave function of the form $\psi \approx a\, e^{iS/\hbar}$, with slowly varying amplitude $a$, satisfies the Schrödinger equation to leading order in $\hbar$ exactly when $S$ satisfies the Hamilton–Jacobi equation. This WKB approximation is how classical motion emerges from quantum mechanics as $\hbar \to 0$. Hamilton's own motivation ran the same way: rays in optics, wavefronts in mechanics.
