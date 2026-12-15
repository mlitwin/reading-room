---
title: Phase space and the classical limit
---

Quantum mechanics can be written on phase space, with a quasi-probability distribution for the state and a deformed bracket for the dynamics; as $\hbar \to 0$ both become classical. Or the wave function can be written as an amplitude times a rapidly turning phase; at leading order the phase obeys the [Hamilton–Jacobi equation](note:hamilton-jacobi-equation). These are the two precise forms of the classical limit. Two pages:

1. [The Wigner function and the Moyal bracket](01-wigner-and-moyal.md): quantum states on phase space, negative regions, and the bracket that becomes Poisson's.
2. [WKB](02-wkb.md): the semiclassical wave function, Hamilton–Jacobi at leading order, Bohr–Sommerfeld quantization, and where it fails.

**Classically.** A state of knowledge is a probability density $\rho(q, p) \ge 0$, evolving by the Liouville equation $\partial_t\rho = \{H, \rho\}$; a family of motions is described by a solution $S$ of the [Hamilton–Jacobi equation](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/03-hamilton-jacobi.md#the-hamilton-jacobi-equation).

## Notation

| Symbol | Meaning |
|---|---|
| $W(q, p)$ | Wigner function of a state |
| $\{\!\{f, g\}\!\}$ | Moyal bracket |
| $a$, $S$ | amplitude and phase of a semiclassical wave function, $\psi \approx a\, e^{iS/\hbar}$ |
| $p(x) = \sqrt{2m(E - V(x))}$ | the classical momentum at energy $E$ |
