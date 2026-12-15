---
title: Canonical quantization
---

Dirac's recipe for passing from a classical system to a quantum one: replace phase-space functions by operators and [Poisson brackets](note:poisson-bracket) by [commutators](note:commutator) divided by $i\hbar$. It works for the brackets that matter most, $q$ and $p$, and determines them uniquely. It cannot work for all observables at once. Two pages:

1. [From brackets to commutators](01-brackets-to-commutators.md): the canonical commutation relation, the Schrödinger representation, and why the recipe matches the dynamics.
2. [What quantization cannot do](02-what-quantization-cannot-do.md): no finite-dimensional solution, the Stone–von Neumann uniqueness theorem, Groenewold–van Hove, and ordering.

**Classically.** The Poisson bracket makes the functions on phase space a [Lie algebra](note:lie-algebra), with $\{q^i, p_j\} = \delta^i_j$ ([chapter 11 of the tensor book](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#poisson-brackets)). Quantization asks for a representation of (part of) that algebra by operators; the commutator of operators is the only bracket that is automatic for them.

## Notation

| Symbol | Meaning |
|---|---|
| $\hat f$ | the operator assigned to a classical observable $f(q, p)$ |
| $\{f, g\}$ | Poisson bracket ([convention](conv:symplectic-form)) |
| $[A, B]$ | commutator |
| $\{A, B\}_+$ | anticommutator $AB + BA$, where it appears |
