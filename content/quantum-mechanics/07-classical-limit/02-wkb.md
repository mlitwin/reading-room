---
title: WKB
---

## The semiclassical wave function

Write a solution of the Schrödinger equation as an amplitude and a phase, $\psi = a\, e^{iS/\hbar}$, with $a$ real and slowly varying, and expand in powers of $\hbar$. For $H = \frac{\hat p^2}{2m} + V$:

- **Order $\hbar^0$.** The phase satisfies
$$\frac{\partial S}{\partial t} + \frac{\lvert\nabla S\rvert^2}{2m} + V = 0,$$
the [Hamilton–Jacobi equation](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/03-hamilton-jacobi.md#the-hamilton-jacobi-equation). The surfaces of constant phase are the classical wavefronts, and $\nabla S$ is the classical momentum.
- **Order $\hbar^1$.** The amplitude satisfies
$$\frac{\partial (a^2)}{\partial t} + \nabla\cdot\Bigl(a^2\, \frac{\nabla S}{m}\Bigr) = 0,$$
the continuity equation: the probability $a^2$ flows along the classical motions, as a density of particles would.

This is the **WKB approximation** (Wentzel, Kramers, Brillouin, 1926). It is the optics-from-waves limit of the Schrödinger equation: rays from wavefronts, with the classical motions as the rays.

## In one dimension

At energy $E$, with $p(x) = \sqrt{2m(E - V(x))}$ the classical momentum, the stationary solutions are
$$\fml{wkb}{\psi(x) \approx \frac{C}{\sqrt{p(x)}}\, \exp\Bigl(\pm\frac{i}{\hbar}\int^x p\, dx'\Bigr).}$$
The amplitude $1/\sqrt{p}$ makes $\lvert\psi\rvert^2 \propto 1/p$, proportional to the time the classical particle spends near $x$. The approximation holds where the local wavelength $2\pi\hbar/p$ changes little over one wavelength, and fails at the classical **turning points**, where $p = 0$. Matching the solutions across a turning point gives each one a phase of $\pi/4$, and requiring a single-valued wave function between two turning points gives
$$\oint p\, dx = 2\pi\hbar\, \bigl(n + \tfrac12\bigr),$$
the Bohr–Sommerfeld condition with its correct $\tfrac12$. It is exact for the [oscillator](../04-harmonic-oscillator/01-ladder-operators.md) and accurate for large $n$ in general. Beyond the turning points, in the classically forbidden region, $p$ is imaginary and the wave function decays rather than oscillates; its decay through a barrier is tunnelling, $\lvert\psi\rvert^2 \sim \exp\bigl(-\tfrac{2}{\hbar}\int\lvert p\rvert\, dx\bigr)$.

## The other direction

WKB recovers classical mechanics from quantum mechanics at small $\hbar$. The [Koopman picture](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#the-flow-as-a-unitary-operator) goes the other way, writing classical mechanics exactly in quantum form: a [Hilbert space](note:hilbert-space), a [unitary](note:unitary-operator) evolution, but commuting observables. Between them they locate the difference precisely. It is not the Hilbert space, nor unitarity, but non-commuting observables and the phase $S/\hbar$ that interferes.

**Classically.** A family of trajectories with momentum $\nabla S$ and a density transported along them. Tunnelling and the $\tfrac12$ in the quantization condition have no classical counterpart.
