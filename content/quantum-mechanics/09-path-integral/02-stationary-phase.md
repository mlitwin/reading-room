---
title: Stationary phase
---

## The classical path dominates

In an integral $\int e^{i f(x)/\hbar}\, dx$ with $\hbar$ small, the phase turns rapidly except near points where $f$ is stationary, and contributions from elsewhere cancel. The **stationary phase** approximation keeps only a neighbourhood of each stationary point $x_0$:
$$\int e^{if(x)/\hbar}\, dx \approx \sqrt{\frac{2\pi i\hbar}{f''(x_0)}}\; e^{if(x_0)/\hbar}.$$
In the path integral, the stationary paths of $S$ are the classical motions: [Hamilton's principle](../../tensor-calculus-on-manifolds/10-lagrangian-mechanics/03-action-and-euler-lagrange.md#the-euler-lagrange-equations) is the condition for the phases of nearby paths to add up rather than cancel. As $\hbar \to 0$ only the classical path counts, and the propagator becomes
$$\fml{van-vleck}{K \approx \frac{1}{\sqrt{2\pi i\hbar}}\, \sqrt{-\frac{\partial^2 S_{\mathrm{cl}}}{\partial x_1\, \partial x_2}}\; e^{iS_{\mathrm{cl}}/\hbar},}$$
the **Van Vleck formula**, with $S_{\mathrm{cl}}$ Hamilton's principal function. Its phase is the action, which is why the semiclassical wave function's phase obeys the [Hamilton–Jacobi equation](../07-classical-limit/02-wkb.md); its prefactor counts how neighbouring classical paths spread.

For the free particle, $-\partial^2 S_{\mathrm{cl}}/\partial x_1\partial x_2 = m/T$, and the Van Vleck formula is exact.

## The oscillator

For the harmonic oscillator the path integral is Gaussian too, and the Van Vleck formula is again exact. With the oscillator's action function $S_{\mathrm{cl}}$ ([Hamilton–Jacobi](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/03-hamilton-jacobi.md#the-action-between-two-points)),
$$K = \sqrt{\frac{m\omega}{2\pi i\hbar \sin(\omega T)}}\; e^{iS_{\mathrm{cl}}/\hbar}.$$
At $\omega T = \pi$ the prefactor diverges: every path from $x_1$ refocuses at $-x_1$ after half a period. This is the conjugate point where the classical action stopped being a minimum, and where the semiclassical approximation must be continued with a phase of $-\pi/2$ (the Maslov index), the same quarter-turns that give Bohr–Sommerfeld its $\tfrac12$.

**Classically.** The stationary path alone, with the action $S_{\mathrm{cl}}$ and, at a conjugate point, a caustic where neighbouring motions cross. The phase interference that suppresses every other path has no classical counterpart; it is what makes the classical path classical.
