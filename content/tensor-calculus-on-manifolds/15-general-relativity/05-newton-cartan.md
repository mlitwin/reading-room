---
title: Newton–Cartan gravity
---

The [Newtonian limit](04-newtonian-limit.md) recovers Newton's gravity from general relativity approximately. Cartan (1923) showed that Newton's theory can be stated *exactly* in the same geometric language. Gravity becomes the curvature of a spacetime connection, free fall becomes geodesic motion, and Poisson's equation becomes a curvature equation. What Newtonian spacetime lacks is a spacetime [metric](note:metric), so this is the book's worked case of a connection [without a metric](../08-connection-and-curvature/01-the-connection.md): there is no [Levi-Civita connection](note:levi-civita) to fall back on. Units are $G = 1$.

## Galilean structure

Newtonian spacetime $M \cong \mathbb{R}^4$ carries two degenerate structures in place of a Lorentzian metric:

- an **absolute time** 1-form $\tens{\tau} = dt$, closed, whose level sets are the instants of simultaneity;
- a **spatial metric** $h^{\mu\nu}$, a symmetric $(2, 0)$-tensor of rank 3 that measures lengths within each instant, with $h^{\mu\nu}\tau_\nu = 0$.

In Galilean coordinates $(t, x^i)$, $\tau_\mu = (1, 0, 0, 0)$ and $h^{\mu\nu} = \mathrm{diag}(0, 1, 1, 1)$. Neither tensor is invertible. There are no [musical isomorphisms](note:musical-isomorphism) here, and there is no Levi-Civita theorem: compatibility with $\tens{\tau}$ and $h$ does not determine a connection.

## The gravitational connection

Choose the [connection](note:affine-connection) whose only non-zero coefficients in Galilean coordinates are
$$\Gamma^i{}_{00} = h^{ij}\, \partial_j \Phi,$$
with $\Phi$ the Newtonian potential. It is torsion-free, and it is compatible with both structures, $\nabla\tens{\tau} = 0$ and $\nabla h = 0$, since every $\Gamma$ with an upper $0$ or a lower spatial index vanishes. Its [geodesics](note:geodesic), $\ddot x^\mu + \Gamma^\mu{}_{\nu\lambda}\dot x^\nu \dot x^\lambda = 0$, have $\ddot t = 0$, so $t$ is an affine parameter, and
$$\frac{d^2 x^i}{dt^2} = -h^{ij}\, \partial_j \Phi.$$
Free fall is geodesic motion, and all bodies fall alike because no mass appears (the equivalence principle). Gravity is no longer a force: it is the inhomogeneous, coordinate-dependent part of the connection. A freely falling frame, where $\partial_i\Phi = 0$ at a point, makes it vanish there.

## Curvature and the field equation

The non-zero components of the [Riemann tensor](note:riemann-tensor), up to antisymmetry in the last pair, are
$$R^i{}_{0j0} = \partial_j \Gamma^i{}_{00} = h^{ik}\, \partial_k \partial_j \Phi,$$
the Newtonian tidal tensor, as in [geodesic deviation](../08-connection-and-curvature/05-geodesic-deviation.md). Its trace is the Ricci component $R_{00} = \nabla^2 \Phi$, so Poisson's equation becomes a geometric field equation:
$$\fml{poisson-equation}{\boxed{\quad R_{\mu\nu} = 4\pi\rho\, \tau_\mu \tau_\nu. \quad}}$$
Compare the trace-reversed [Einstein equations](note:einstein-equations) for slow matter, where $R_{00} \approx 4\pi\rho$ is the only significant component. Newton–Cartan theory is the $c \to \infty$ limit of general relativity taken *exactly*. In that limit the Lorentzian metric degenerates: $g_{\mu\nu}/c^2 \to -\tau_\mu\tau_\nu$, and $g^{\mu\nu} \to h^{\mu\nu}$.

## One dimension up: the Eisenhart lift

Newton–Cartan geometry is degenerate: it has no metric. One more dimension buys a Lorentzian metric whose geodesics are the Newtonian motions, so the whole of [chapter 8](../08-connection-and-curvature/index.md) applies. For a particle of mass $m$ with Lagrangian $L = \tfrac12 m \lvert\dot{\tens{q}}\rvert^2 + A_i \dot q^i - V$, on $\mathbb{R}_t \times \mathbb{R}^3 \times \mathbb{R}_s$ take
$$\begin{aligned} \tens{g}_E = {}& m\, \delta_{ij}\, dq^i dq^j + 2\, dt\, ds \\ &+ 2 A_i\, dq^i dt - 2V\, dt^2 \end{aligned}$$
(Eisenhart, 1929). It has signature $(-, +, +, +, +)$, and the vector field $\partial_s$ is null and parallel: a metric of this kind is called a Brinkmann metric, or a pp-wave.

- **Motions are null geodesics.** $\partial_s$ is a [Killing vector](note:killing-vector), so $\tens{g}_E(\partial_s, \dot\gamma) = \dot t$ is constant along every geodesic, and $t$ can serve as its parameter. With that choice the spatial geodesic equations are the [Euler–Lagrange equations](note:euler-lagrange-equations) of $L$, Lorentz force included, at every energy.
- **The fifth coordinate is the action.** For a null geodesic, $\tens{g}_E(\dot\gamma, \dot\gamma) = 0$ reads $m \lvert\dot{\tens{q}}\rvert^2 + 2\dot s + 2A_i \dot q^i - 2V = 0$, that is
$$\dot s = -L.$$
So $s$ decreases by the [action](../11-hamiltonian-mechanics/03-hamilton-jacobi.md) of the motion: the geometry records $S$ in its extra coordinate.
- **Gauge is a change of coordinates.** In the coordinate $s' = s - F(t, \tens{q})$ the metric takes the same form for $L + dF/dt$: the term $2\,dt\,dF$ becomes the new $\nabla F$ in $A$ and the new $-\partial_t F$ in $V$. The freedom to add a total derivative to $L$ is the freedom to choose $s$.
- **Galilean boosts are isometries.** For a free particle ($A = V = 0$) the map
$$\tens{q} \to \tens{q} + \tens{v}\, t,$$
$$s \to s - m\, \tens{v} \cdot \tens{q} - \tfrac12\, m\, \lvert\tens{v}\rvert^2\, t$$
preserves $\tens{g}_E$. In the Lagrangian picture a boost is a symmetry only up to a total derivative, a [quasi-symmetry](../12-symmetry-and-noether/01-noethers-theorem.md); here the total derivative is the shift of $s$, and the boost is an honest [isometry](note:isometry). The symmetry group that results, Galilei extended by the mass, is the Bargmann group (Duval, Burdet, Künzle and Perrin, 1985). Quantum mechanics meets the same extension as the phase a wave function acquires under a boost.
- **Curvature is the field equation.** With $A = 0$ the only non-zero component of the [Ricci tensor](note:ricci-and-einstein-tensors) is
$$R_{tt} = \frac{1}{m}\, \nabla^2 V.$$
For $V = m\Phi$ this is $\nabla^2\Phi = 4\pi\rho$ once more, and in vacuum the lifted metric is Ricci-flat exactly where $\Phi$ is harmonic.

Collapsing the null lines of $\partial_s$ recovers Newtonian spacetime with its absolute time $dt$ and spatial metric, and the Levi-Civita connection of $\tens{g}_E$ projects to the Newton–Cartan connection above. The lift is Newton–Cartan theory in five-dimensional Lorentzian form.

## What it clarifies

- **Gravity is curvature even without relativity.** The geometric picture, in which free fall is geodesic motion and tides are curvature, does not depend on the speed of light. What relativity changes is the structure the connection must respect: a Lorentzian metric instead of a Galilean pair.
- **The potential is frame-dependent; the connection is not.** Passing to Galilean coordinates that accelerate with $\tens{a}(t)$ shifts $\Phi \to \Phi + \tens{a}(t) \cdot \tens{x}$ but describes the same connection. Only $\partial_i\partial_j\Phi$, the curvature, is frame-independent. A uniform gravitational field can be transformed away, as the equivalence principle says.
- **Two geometrizations of $\Phi$.** The [Jacobi metric](../10-lagrangian-mechanics/04-covariant-newton.md) absorbs the potential into a *spatial* metric at fixed energy. Newton–Cartan absorbs it into a *spacetime* connection for all energies at once. Only the second extends to general relativity.
