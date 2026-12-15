---
title: States and observables
---

A classical state is a point of phase space, and an observable is a function on it with a definite value at every state. A quantum state is a unit vector in a complex [Hilbert space](note:hilbert-space), up to phase, and an observable is a [self-adjoint](note:self-adjoint-operator) operator. A measurement has a distribution of outcomes, given by the Born rule, and two observables that don't commute can't both be sharp. Three pages:

1. [Hilbert space and Dirac notation](01-hilbert-space.md): kets, bras, the inner product, operators and adjoints, wave functions as components.
2. [Observables and measurement](02-observables-and-measurement.md): self-adjoint operators, spectra, the Born rule, expectation values, compatible observables.
3. [The uncertainty relation](03-uncertainty.md): Robertson's inequality and Heisenberg's.

**Classically.** A classical state is a point $(q, p)$; a probability density $\rho$ on phase space describes ignorance of it. Every observable $f(q, p)$ has a value at a point, and all of them are simultaneously sharp. The Hilbert-space form of classical mechanics ([Koopman](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#the-flow-as-a-unitary-operator)) has commuting multiplication operators as observables; quantum mechanics differs exactly in allowing observables that don't commute.

## Notation

| Symbol | Meaning |
|---|---|
| $\mathcal{H}$ | the Hilbert space of states |
| $\lvert\psi\rangle$, $\langle\phi\rvert$ | a ket (a vector of $\mathcal{H}$) and a bra (a continuous linear functional on it) |
| $\langle\phi \vert \psi\rangle$ | inner product, antilinear in $\phi$ ([convention](conv:quantum-mechanics)) |
| $A^\dagger$ | adjoint of the operator $A$; $A$ is self-adjoint when $A^\dagger = A$ |
| $\psi(x) = \langle x \vert \psi\rangle$ | wave function: the components of $\lvert\psi\rangle$ in the position basis |
| $\langle A\rangle_\psi$, $\sigma_A$ | expectation value $\langle\psi\vert A\vert\psi\rangle$ and standard deviation of $A$ in the state $\psi$ |
| $[A, B]$ | [commutator](note:commutator) $AB - BA$ |
| $\hat q$, $\hat p$ | position and momentum operators; the hat is dropped where no classical function is nearby |
