---
title: Spin
---

## Spin one half

The angular momentum algebra $[J_X, J_Y] = i\hbar\, J_Z$ has a representation on $\mathbb{C}^2$, by $J_a = S_a = \tfrac{\hbar}{2}\sigma_a$ with the **Pauli matrices**
$$\sigma_X = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}, \quad \sigma_Y = \begin{pmatrix} 0 & -i \\ i & 0 \end{pmatrix},$$
$$\sigma_Z = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}.$$
They satisfy $\fml{angular-momentum-algebra}{[\sigma_X, \sigma_Y] = 2i\, \sigma_Z}$ and cyclically, and $\sigma_X^2 = \sigma_Y^2 = \sigma_Z^2 = 1$, so $S^2 = \tfrac34\hbar^2 = \hbar^2\, \tfrac12(\tfrac12 + 1)$: this is $\ell = \tfrac12$, the case the ladder argument allowed and the sphere's functions did not. Electrons, protons and neutrons carry it. The states are the qubit of [chapter 1](../01-states-and-observables/01-hilbert-space.md), and the state $\cos(\theta/2)\lvert{\uparrow}\rangle + e^{i\varphi}\sin(\theta/2)\lvert{\downarrow}\rangle$ is the one with $\langle\tens{S}\rangle$ pointing in the direction $(\theta, \varphi)$: the Bloch sphere is the sphere of spin directions.

## Rotation by $2\pi$

A rotation by angle $\alpha$ about the $Z$-axis acts on spin states by $e^{-i\alpha S_Z/\hbar} = \mathrm{diag}(e^{-i\alpha/2}, e^{i\alpha/2})$. At $\alpha = 2\pi$ this is $-1$. The state is unchanged up to phase, so nothing observable has changed, but the vector has: a spinor needs a rotation by $4\pi$ to return to itself.

The reason is topological. The matrices $e^{-i\alpha\, \tens{n}\cdot\tens{\sigma}/2}$ form the group $SU(2)$, and each one acts on the traceless Hermitian matrices $\tens{v}\cdot\tens{\sigma}$, a copy of $\mathbb{R}^3$, by an ordinary rotation: $U(\tens{v}\cdot\tens{\sigma})U^\dagger = (R\tens{v})\cdot\tens{\sigma}$. This map $SU(2) \to SO(3)$ is two-to-one, $U$ and $-U$ giving the same $R$, and $SU(2)$ is the double cover of the rotation group. Integer spins are representations of $SO(3)$; half-integer spins are representations of $SU(2)$ only, which quantum mechanics allows because a state is a vector only *up to phase* ([chapter 1](../01-states-and-observables/01-hilbert-space.md)). The same double cover gives the [spinors](note:spinor) of the Einstein–Cartan theory.

**Classically.** The directions of a classical angular momentum of fixed length form a sphere. That sphere is a phase space, with the area form as its [symplectic form](note:symplectic-form) and the components of $\tens{L}$ as its functions, closing under the [Poisson bracket](note:poisson-bracket) as on the previous page. Spin $s$ is the quantization of that phase space, with $2s + 1$ states. But no classical rotating body has half-integer angular momentum, and nothing classical changes sign under a rotation by $2\pi$: half-integer spin has no classical counterpart.
