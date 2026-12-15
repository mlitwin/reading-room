---
title: Dirac
---

## A square root of Klein–Gordon

Dirac (1928) sought an equation first order in time, like Schrödinger's, whose solutions still satisfy the mass shell. He wrote it as
$$\fml{dirac-equation}{\bigl(i\hbar\, \gamma^\mu\, \partial_\mu + m\bigr)\, \psi = 0,}$$
which squares to Klein–Gordon if the coefficients anticommute:
$$\{\gamma^\mu, \gamma^\nu\} = -2\eta^{\mu\nu}.$$
Then applying $i\hbar\gamma^\nu\partial_\nu - m$ gives $(\hbar^2\Box - m^2)\psi = 0$. No numbers satisfy the anticommutation relation, but $4 \times 4$ matrices do, the smallest size in four dimensions; in the mostly-plus signature the standard Dirac matrices
$$\gamma^0 = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix},$$
$$\gamma^i = \begin{pmatrix} 0 & \sigma^i \\ -\sigma^i & 0 \end{pmatrix}$$
(in $2 \times 2$ blocks, with the Pauli matrices $\sigma^1, \sigma^2, \sigma^3 = \sigma_X, \sigma_Y, \sigma_Z$ of [chapter 5](../05-angular-momentum/02-spin.md)) satisfy it. So $\psi$ has four components, a **Dirac spinor**.

## Spin and antiparticles

Under a Lorentz transformation the [spinor](note:spinor) transforms by a matrix of $SL(2, \mathbb{C})$, the double cover of the Lorentz group, as a spin-$\tfrac12$ state transforms under $SU(2)$. Spin is therefore not added by hand: the equation describes a particle of spin $\tfrac12$, and in a magnetic field it predicts the electron's magnetic moment with $g = 2$. Its solutions also include negative energies. Dirac's reinterpretation of them as **antiparticles**, positrons, discovered in 1932, was the first prediction of antimatter; consistently, as for Klein–Gordon, the Dirac field is a field operator of quantum field theory.

In a curved spacetime, a spinor can't be differentiated with the Christoffel symbols, which act on tensors. It needs an orthonormal frame and the spin connection of the [Cartan formalism](note:cartan-formalism), the reason [Einstein–Cartan theory](../../tensor-calculus-on-manifolds/15-general-relativity/03-einstein-cartan.md#the-variables) works with tetrads.

**Classically.** The mass shell, again; but half-integer spin, the sign change under a rotation by $2\pi$, and the four-component spinor have no classical counterpart. The relativistic particle of the tensor book has no spin.
