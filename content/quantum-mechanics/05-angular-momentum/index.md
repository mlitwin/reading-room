---
title: Angular momentum and spin
---

Rotations are the symmetry the tensor book's running example was chosen for: the sphere $S^2$ has three [Killing fields](note:killing-vector), and their Noether charges are the components of the angular momentum. Quantum mechanically the Killing fields become operators, the angular momentum takes discrete values, and the same algebra admits representations, spin, that no function on the sphere carries. Two pages:

1. [Orbital angular momentum](01-orbital-angular-momentum.md): the Killing fields as operators, the spectrum $\hbar^2\ell(\ell + 1)$, spherical harmonics, the free particle on the sphere.
2. [Spin](02-spin.md): spin $\tfrac12$, the Pauli matrices, the double cover $SU(2) \to SO(3)$, and why a rotation by $2\pi$ gives $-1$.

**Classically.** The charges $L_X$, $L_Y$, $L_Z$ of the three rotations close under the [Poisson bracket](note:poisson-bracket), $\{L_X, L_Y\} = L_Z$ and cyclically ([symmetry on the sphere](../../tensor-calculus-on-manifolds/12-symmetry-and-noether/02-symmetry-and-the-sphere.md#killing-fields-are-noether-symmetries)), and $\lvert\tens{L}\rvert$ takes every value $\ge 0$.

## Notation

| Symbol | Meaning |
|---|---|
| $\tens{\xi}_X$, $\tens{\xi}_Y$, $\tens{\xi}_Z$ (xi) | the rotation Killing fields of the round sphere |
| $L_X$, $L_Y$, $L_Z$; $L^2$ | orbital angular momentum operators, $L_a = -i\hbar\, \tens{\xi}_a$; $L^2 = L_X^2 + L_Y^2 + L_Z^2$ |
| $\ell$, $m$ | angular momentum quantum numbers: $L^2 = \hbar^2\ell(\ell + 1)$, $L_Z = \hbar m$ |
| $Y_\ell^m$ | spherical harmonics |
| $\Delta_{S^2}$ | Laplace–Beltrami operator of the round [metric](note:metric) |
| $\sigma_X$, $\sigma_Y$, $\sigma_Z$ (sigma) | Pauli matrices; $S_a = \tfrac{\hbar}{2}\sigma_a$ for spin $\tfrac12$ |
| $M$, $R$ | mass and radius, for the particle on the sphere ($m$ is taken) |
