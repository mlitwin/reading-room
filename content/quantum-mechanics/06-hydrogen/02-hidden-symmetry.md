---
title: The hidden symmetry
---

## The Runge–Lenz vector

For $V = -e^2/r$ the classical vector
$$\tens{A} = \tens{p} \times \tens{L} - \mu e^2\, \hat{\tens{r}}$$
is conserved. It points along the major axis of the orbit, from the force centre to the perihelion, with length $\mu e^2$ times the eccentricity; its conservation is why Kepler orbits close. It is the Noether charge of a symmetry that mixes positions and momenta, and together with $\tens{L}$ it generates, on the bound orbits of one energy, the rotations of four-dimensional space: the [hidden $SO(4)$](../../tensor-calculus-on-manifolds/12-symmetry-and-noether/03-examples.md).

Pauli quantized it in 1926, before the Schrödinger equation was solved. Ordering is the only change: $\tens{p} \times \tens{L}$ is replaced by its symmetric form,
$$\fml{runge-lenz}{\tens{A} = \tfrac12\, \bigl(\tens{p} \times \tens{L} - \tens{L} \times \tens{p}\bigr) - \mu e^2\, \frac{\tens{r}}{r},}$$
which commutes with $H$. On the eigenspace of energy $E < 0$, $\tens{L}$ and $\tens{A}/\sqrt{-2\mu E}$ satisfy the commutation relations of $\mathfrak{so}(4)$, and two identities, $\tens{L}\cdot\tens{A} = 0$ and $A^2 = 2\mu H\,(L^2 + \hbar^2) + \mu^2 e^4$, fix the representation. What comes out is $E_n = -\mu e^4/2\hbar^2 n^2$ with degeneracy $n^2$: the whole spectrum, from the symmetry alone. The degeneracy in $\ell$ is the $SO(4)$ symmetry, not an accident.

## Breaking it

**Classically**, any departure from $1/r$ spoils the conservation of $\tens{A}$, and the orbit's major axis turns: the [Schwarzschild](../../tensor-calculus-on-manifolds/15-general-relativity/02-schwarzschild.md#test-particle-motion) term $-ML^2/r^3$ gives the perihelion precession of Mercury. Bertrand's theorem says only the $1/r$ and harmonic potentials close all their bound orbits.

**Quantum mechanically**, the same departures split the levels of one $n$. Relativistic corrections (the Dirac equation) make the energy depend on the total angular momentum $j$ as well as $n$, which splits part of the degeneracy, the fine structure. States of equal $n$ and $j$ but different $\ell$, such as $2s_{1/2}$ and $2p_{1/2}$, stay degenerate until quantum electrodynamics separates them, the Lamb shift. In both theories the size of the splitting measures how far the force is from exactly $1/r$.
