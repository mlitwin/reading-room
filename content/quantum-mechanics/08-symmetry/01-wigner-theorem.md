---
title: Wigner's theorem
---

## Symmetries preserve probabilities

A symmetry of a quantum system is a map of states, rays in $\mathcal{H}$, that preserves every transition probability $\lvert\langle\phi\vert\psi\rangle\rvert^2$. **Wigner's theorem** (1931): every such map is implemented by an operator $U$ on $\mathcal{H}$ that is either [unitary](note:unitary-operator), or **antiunitary** (antilinear, with $\langle U\phi\vert U\psi\rangle = \overline{\langle\phi\vert\psi\rangle}$), unique up to a phase. A symmetry that can be reached continuously from the identity, such as a rotation or a translation, is unitary. Time reversal is antiunitary: it must reverse $e^{-iHt/\hbar}$ without reversing the sign of the energy, and only complex conjugation does that.

## Generators and conservation

A one-parameter group of unitary symmetries $U(s)$ is $e^{-iGs/\hbar}$ for a [self-adjoint](note:self-adjoint-operator) generator $G$ ([Stone's theorem](../02-dynamics/01-schrodinger-equation.md)): momentum generates translations, angular momentum rotations, and $H$ time translations. It is a symmetry of the dynamics when it commutes with $U(t)$, that is when
$$[G, H] = 0,$$
and then $G$ is conserved by the [Heisenberg equation](../02-dynamics/02-pictures.md). This is [Noether's theorem](note:noethers-theorem), quantum mechanically: the generator of a symmetry is the conserved quantity, and the converse holds too. Classically the same statement reads $\{J_\xi, H\} = 0$, the Noether charge generating the symmetry's [flow](note:flow) through the [Poisson bracket](note:poisson-bracket).

## Projective representations

Since $U(g)$ is fixed only up to a phase, the operators of a symmetry group need only compose up to phases:
$$U(g)\, U(h) = \omega(g, h)\, U(gh),$$
with $\lvert\omega\rvert = 1$.
Such a **projective representation** is not always equivalent to an ordinary one. Two cases matter. For rotations the phases are signs, and they give the half-integer spins of [chapter 5](../05-angular-momentum/02-spin.md): representations of $SU(2)$ that are only projective representations of $SO(3)$. For the Galilei group of non-relativistic mechanics, the phases cannot be removed for a particle of non-zero mass, and the mass appears as an extra term in the [commutators](note:commutator) ([next page](02-galilei-and-bargmann.md)). At the level of the [Lie algebra](note:lie-algebra), a projective representation is an ordinary representation of a **central extension**: the generators close up to multiples of the identity.

**Classically.** The Noether charges of a symmetry group close under the Poisson bracket up to constants, the classical form of a central extension, and a symmetry that is not reached from the identity, such as time reversal $t \to -t$, $p \to -p$, is anti-canonical. Phases and antilinearity are quantum; the constants in the brackets are already classical.
