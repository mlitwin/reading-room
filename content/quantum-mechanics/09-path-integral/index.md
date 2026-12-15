---
title: The path integral
---

The amplitude to go from one point to another is a sum over every path between them, each weighted by the phase $e^{iS/\hbar}$ of its classical action. Classical mechanics picks out one path, the one where the action is stationary; quantum mechanics adds them all, and as $\hbar \to 0$ the paths near the stationary one dominate because elsewhere the phases cancel. Two pages:

1. [Propagator and paths](01-propagator.md): the propagator, its composition law, time slicing, the free particle.
2. [Stationary phase](02-stationary-phase.md): the classical path as the dominant one, the Van Vleck formula, and the oscillator.

**Classically.** The motion is the path that makes the action $S = \int L\, dt$ stationary ([chapter 10 of the tensor book](../../tensor-calculus-on-manifolds/10-lagrangian-mechanics/03-action-and-euler-lagrange.md#the-euler-lagrange-equations)), and the action as a function of the endpoints is [Hamilton's principal function](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/03-hamilton-jacobi.md#the-action-between-two-points).

## Notation

| Symbol | Meaning |
|---|---|
| $K(x_2, t_2; x_1, t_1)$ | propagator, $\langle x_2\vert e^{-iH(t_2 - t_1)/\hbar}\vert x_1\rangle$ |
| $T = t_2 - t_1$ | elapsed time |
| $S[q]$; $S_{\mathrm{cl}}$ | the action of a path; its value on the classical motion |
| $\mathcal{D}q$ | the formal measure over paths |
