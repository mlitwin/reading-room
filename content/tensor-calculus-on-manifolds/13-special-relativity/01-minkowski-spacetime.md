---
title: Minkowski spacetime
---

## The metric

[Minkowski space](note:minkowski-space) is $\mathbb{R}^4$ with coordinates $x^\mu = (t, x, y, z)$ and the flat Lorentzian [metric](note:metric)
$$\tens{\eta} = -dt^2 + dx^2 + dy^2 + dz^2, \qquad \eta_{\mu\nu} = \mathrm{diag}(-1, 1, 1, 1),$$
in units with $c = 1$. With $c$ restored, $\tens{\eta} = -c^2 dt^2 + dx^2 + dy^2 + dz^2$. All Christoffel symbols vanish in these inertial coordinates, so the [Riemann tensor](note:riemann-tensor) is zero.

Every tangent vector has a causal type ([chapter 3](../03-metric/01-the-metric-tensor.md)): timelike ($\tens{\eta}(\tens{v}, \tens{v}) < 0$), null, or spacelike. The null vectors at each point form the lightcone.

## Lorentz and Poincaré transformations

The [isometries](note:isometry) of $\tens{\eta}$ are the **Poincaré transformations** $x \mapsto \Lambda x + a$. Here $a$ is a translation and $\Lambda$ a **Lorentz transformation**, a linear map with
$$\Lambda^\mu{}_\rho\, \Lambda^\nu{}_\sigma\, \eta_{\mu\nu} = \eta_{\rho\sigma}, \qquad \text{i.e. } \Lambda^{\mathsf T} \eta\, \Lambda = \eta.$$
They form a 10-dimensional [Lie group](note:lie-group): 4 translations, 3 rotations, 3 boosts. Its [Lie algebra](note:lie-algebra) is spanned by the ten [Killing fields](note:killing-vector) of $\tens{\eta}$, the maximum $n(n+1)/2$ for $n = 4$. A boost with velocity $v$ along $x$ is
$$t' = \gamma\,(t - v x), \qquad x' = \gamma\,(x - v t), \qquad \gamma = (1 - v^2)^{-1/2}.$$

**Galilean limit.** With $c$ restored, a boost reads $t' = \gamma(t - vx/c^2)$, $x' = \gamma(x - vt)$. As $c \to \infty$ it reduces to the Galilean boost $t' = t$, $x' = x - vt$ of [chapter 12](../12-symmetry-and-noether/03-examples.md).

## Proper time, four-velocity, four-momentum

A massive particle follows a timelike worldline $x^\mu(\lambda)$. Its [proper time](note:proper-time),
$$\tau = \int \sqrt{-\eta_{\mu\nu}\, \dot x^\mu \dot x^\nu}\; d\lambda,$$
is the time read by a clock carried along it. It does not depend on the parametrization.

- The **four-velocity** $\tens{u} = dx/d\tau$ is a unit timelike vector, $\tens{\eta}(\tens{u}, \tens{u}) = -1$. In an inertial frame, $u^\mu = \gamma\,(1, \tens{v})$.
- The **four-momentum** $\tens{p} = m\tens{u}$ has components $p^\mu = (E, p^i)$: energy $E = \gamma m$ and spatial momentum $p^i = \gamma m v^i$.
- It satisfies the **mass shell** relation
$$\eta^{\mu\nu}\, p_\mu p_\nu = -m^2, \qquad \text{i.e. } E^2 = \delta_{ij}\, p^i p^j + m^2.$$

For slow particles, $E = m + \tfrac12 m v^2 + O(v^4)$: rest energy plus Newtonian kinetic energy.

## The twin paradox: straight lines maximize proper time

One twin stays home and moves along the straight worldline from event $0$ to event $\tens{u} + \tens{w}$; the other travels out along $\tens{u}$ and back along $\tens{w}$, both future-timelike. Who is older when they meet? In $1 + 1$ dimensions, write $\tau(\tens{a}) = \sqrt{-\tens{\eta}(\tens{a}, \tens{a})}$ for the proper time along a straight segment $\tens{a}$. Three facts settle it:

1. **Positivity.** For future-timelike $\tens{u}$, $\tens{w}$, $-\tens{\eta}(\tens{u}, \tens{w}) > 0$.
2. **Lagrange identity.** In components,
$$\begin{aligned} &\tens{\eta}(\tens{u}, \tens{w})^2 - \tens{\eta}(\tens{u}, \tens{u})\, \tens{\eta}(\tens{w}, \tens{w}) \\ &\quad = (u^t w^x - u^x w^t)^2 \ge 0. \end{aligned}$$
3. **Reverse Cauchy–Schwarz.** By 1 and 2, $\tau(\tens{u})\, \tau(\tens{w}) \le -\tens{\eta}(\tens{u}, \tens{w})$. The Euclidean inequality points the other way.

Expanding $\tau(\tens{u} + \tens{w})^2 = \tau(\tens{u})^2 + \tau(\tens{w})^2 - 2\tens{\eta}(\tens{u}, \tens{w})$ and using 3 gives the **reverse triangle inequality**
$$\tau(\tens{u}) + \tau(\tens{w}) \le \tau(\tens{u} + \tens{w}),$$
with equality only when $u^t w^x = u^x w^t$, that is when $\tens{u}$ and $\tens{w}$ are parallel and there is no turnaround. The traveller is younger. For a trip out and back at speed $v = 3/5$ lasting $T = 10$ years at home, each leg has $\tau = 5\sqrt{1 - v^2}$, and the traveller ages $8$ years.

In Euclidean space the straight line is the *shortest* path between two points; in Minkowski space the straight worldline is the *longest* in proper time. That is why the [geodesics](note:geodesic) of a Lorentzian metric are, among nearby timelike curves, the ones of greatest proper time, and why the proper-time action of the [relativistic particle](02-relativistic-particle.md) comes with a minus sign: $S = -m\int d\tau$ is then least on the straight worldline.

