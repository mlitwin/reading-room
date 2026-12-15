---
title: Pictures
---

## Schrödinger and Heisenberg

Only expectation values are observed, and
$$\begin{aligned} &\langle\psi(t)\vert A\vert\psi(t)\rangle \\ &\quad = \langle\psi(0)\vert\, U(t)^\dagger A\, U(t)\, \vert\psi(0)\rangle. \end{aligned}$$
The left side moves the state and keeps $A$ fixed: the **Schrödinger picture**. The right side keeps the state fixed and moves the observable, $A_H(t) = U(t)^\dagger A\, U(t)$: the **Heisenberg picture**. Differentiating,
$$\fml{heisenberg-equation}{\frac{dA_H}{dt} = \frac{1}{i\hbar}\, [A_H, H] + \Bigl(\frac{\partial A}{\partial t}\Bigr)_H.}$$
This is [Hamilton's equation in Poisson form](note:poisson-bracket), $\dot f = \{f, H\} + \partial_t f$, with $\{\cdot, \cdot\}$ replaced by $\tfrac{1}{i\hbar}[\cdot, \cdot]$. An observable with no explicit time dependence is conserved exactly when it commutes with $H$, as a classical one is when its bracket with $H$ vanishes.

For $H = \frac{\hat p^2}{2m} + V(\hat q)$, with $[\hat q, \hat p] = i\hbar$,
$$\frac{d\hat q}{dt} = \frac{\hat p}{m}, \qquad \frac{d\hat p}{dt} = -V'(\hat q),$$
Newton's equations, now between operators.

## Ehrenfest's theorem

Taking expectation values in any state,
$$\frac{d}{dt}\langle\hat q\rangle = \frac{\langle\hat p\rangle}{m},$$
$$\frac{d}{dt}\langle\hat p\rangle = -\langle V'(\hat q)\rangle.$$
The mean follows Newton's law only if $\langle V'(\hat q)\rangle = V'(\langle\hat q\rangle)$, which holds exactly when $V$ is at most quadratic (free particle, constant force, oscillator) and approximately for a wave packet narrow compared with the scale on which $V'$ varies. That is one way the classical limit emerges, and also where it fails: a packet that spreads across a nonlinear force no longer moves classically.

## The interaction picture

Split $H = H_0 + V$, with $H_0$ solvable. Move the observables with $H_0$ and the states with what remains: $\lvert\psi_I(t)\rangle = e^{iH_0 t/\hbar}\, \lvert\psi(t)\rangle$ satisfies
$$i\hbar\, \frac{d}{dt}\lvert\psi_I(t)\rangle = V_I(t)\, \lvert\psi_I(t)\rangle,$$
$$V_I(t) = e^{iH_0 t/\hbar}\, V\, e^{-iH_0 t/\hbar}.$$
The state then changes only because of $V$, which is the starting point of time-dependent perturbation theory. The classical analogue is variation of constants: describe a perturbed motion by how the constants of the unperturbed motion drift.

**Classically.** The Schrödinger picture corresponds to the Liouville equation for a density, $\partial_t\rho = \{H, \rho\}$, and the Heisenberg picture to $\dot f = \{f, H\}$; in the [Koopman form](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#the-flow-as-a-unitary-operator) both are [unitary](note:unitary-operator) evolutions on one [Hilbert space](note:hilbert-space). The difference again is that quantum observables needn't commute, so $\langle V'(\hat q)\rangle$ is not $V'(\langle\hat q\rangle)$ even for a state as sharp as possible.
