---
title: The harmonic oscillator
---

The oscillator is solvable exactly, quantum and classical, and it is the model for every system near a stable equilibrium and for every mode of a free field. Its Hamiltonian is quadratic, so Dirac's rule holds for it without ordering ambiguity, and its coherent states follow the classical motion exactly. Two pages:

1. [Ladder operators and the spectrum](01-ladder-operators.md): $a$ and $a^\dagger$, the spectrum $\hbar\omega(n + \tfrac12)$, the eigenfunctions.
2. [Coherent states](02-coherent-states.md): the states that move classically, with minimal uncertainty at all times.

**Classically.** $H = \tfrac{p^2}{2m} + \tfrac12 m\omega^2 q^2$ ([chapter 11 of the tensor book](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/01-legendre-and-hamiltons-equations.md#examples)) has circular orbits in suitably scaled coordinates, every one with period $2\pi/\omega$, and its energy takes every non-negative value. The complex coordinate $\alpha = \sqrt{m\omega/2\hbar}\,(q + ip/m\omega)$ turns uniformly, $\alpha(t) = \alpha(0)\, e^{-i\omega t}$; the ladder operator is its quantum counterpart.

## Notation

| Symbol | Meaning |
|---|---|
| $\omega$ (omega) | angular frequency |
| $a$, $a^\dagger$ | lowering and raising operators |
| $N = a^\dagger a$ | number operator |
| $\lvert n\rangle$, $E_n$ | energy eigenstates and eigenvalues, $n = 0, 1, 2, \ldots$ |
| $\lvert\alpha\rangle$ | coherent state, $\alpha \in \mathbb{C}$ |
| $\ell_0 = \sqrt{\hbar/m\omega}$ | the oscillator length |
