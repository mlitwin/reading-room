---
title: Propagator and paths
---

## The propagator

Evolution from $t_1$ to $t_2$ is an integral operator in the position basis. Its kernel, the **propagator**
$$K(x_2, x_1; T) = \langle x_2\vert\, e^{-iHT/\hbar}\, \vert x_1\rangle,$$
with $T = t_2 - t_1$ (for a time-independent $H$; in general $K(x_2, t_2; x_1, t_1)$), is the amplitude to arrive at $x_2$ having started at $x_1$, and $\psi(x_2, t_2) = \int K(x_2, t_2; x_1, t_1)\, \psi(x_1, t_1)\, dx_1$. It solves the Schrödinger equation in $(x_2, t_2)$ and tends to $\delta(x_2 - x_1)$ as $t_2 \to t_1$.

Since evolving to $t$ and then to $t_2$ is evolving to $t_2$, propagators compose by integrating over the intermediate point:
$$\begin{aligned} &K(x_2, x_1; T_1 + T_2) \\ &\quad = \int K(x_2, x; T_2)\, K(x, x_1; T_1)\, dx. \end{aligned}$$
Classically the action function glues the same way, except that it takes the stationary value over the intermediate point rather than summing over all of them ([the motion, point by point](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/03-hamilton-jacobi.md#its-derivatives-are-the-momenta)).

## Sum over paths

Split the interval into $N$ steps of length $\epsilon$ and compose $N$ short-time propagators. For $H = \frac{\hat p^2}{2m} + V$ a short step is, to first order in $\epsilon$,
$$K(x_{k+1}, x_k; \epsilon) \approx \sqrt{\frac{m}{2\pi i\hbar\epsilon}}\, e^{i\epsilon L/\hbar},$$
with $L$ evaluated at $x_k$ and the velocity $(x_{k+1} - x_k)/\epsilon$: the phase of the action along a straight segment. Composing them integrates over every intermediate position, that is over every polygonal path from $x_1$ to $x_2$, and as $N \to \infty$ (Feynman, 1948)
$$\fml{path-integral}{K(x_2, t_2; x_1, t_1) = \int \mathcal{D}q\; e^{iS[q]/\hbar}.}$$
The "measure" $\mathcal{D}q$ is the limit of the normalized products of $dx_k$; it is not a measure in the mathematical sense, and the time-sliced limit is what the formula means. Its value is that it makes the Lagrangian, not the Hamiltonian, the starting point, which keeps symmetries of the action manifest.

## The free particle

For $L = \tfrac12 m\dot x^2$ the Gaussian integrals can be done exactly:
$$\fml{path-integral}{K = \sqrt{\frac{m}{2\pi i\hbar T}}\; e^{iS_{\mathrm{cl}}/\hbar},}$$
$$S_{\mathrm{cl}} = \frac{m(x_2 - x_1)^2}{2T},$$
where $S_{\mathrm{cl}}$ is the free particle's action function from the tensor book. Every path contributes, but the result is the classical action's phase times a prefactor.

**Classically.** One path, the motion, and the action along it. The quantum amplitude sums the phases of all paths, and the classical path is singled out only as $\hbar \to 0$, by the [next page](02-stationary-phase.md).
