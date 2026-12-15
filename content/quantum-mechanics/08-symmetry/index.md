---
title: Symmetry
---

A classical symmetry is a canonical map that preserves the Hamiltonian, and its generator is a conserved Noether charge. A quantum symmetry preserves transition probabilities; Wigner's theorem makes it [unitary](note:unitary-operator) or antiunitary, Stone's theorem gives a continuous one a [self-adjoint](note:self-adjoint-operator) generator, and that generator is conserved when it commutes with $H$. One feature has no counterpart in the classical picture of a point moving in phase space: because states are vectors only up to phase, a symmetry group may act only up to phases. Two pages:

1. [Wigner's theorem](01-wigner-theorem.md): unitary and antiunitary symmetries, generators as conserved quantities, projective representations.
2. [Galilei and Bargmann](02-galilei-and-bargmann.md): boosts act on wave functions with a phase, the mass is a central term, and the phase is the Eisenhart lift's extra coordinate.

**Classically.** [Noether's theorem](note:noethers-theorem) pairs each continuous symmetry with a conserved charge, and the charges' [Poisson brackets](note:poisson-bracket) reproduce the symmetry algebra up to constants ([chapter 12 of the tensor book](../../tensor-calculus-on-manifolds/12-symmetry-and-noether/01-noethers-theorem.md#hamiltonian-form)). For the Galilei group the constant is the mass.

## Notation

| Symbol | Meaning |
|---|---|
| $U(g)$ | the operator representing a symmetry $g$ |
| $\omega(g, h)$ | the phase in $U(g)\, U(h) = \omega(g, h)\, U(gh)$ |
| $\tens{P}$, $\tens{K}$ | momentum, and the boost generator $\tens{K} = m\tens{q} - \tens{p}\, t$ |
| $\tens{v}$ | boost velocity |
| $\Theta$ (Theta) | the phase a boost gives a wave function |
