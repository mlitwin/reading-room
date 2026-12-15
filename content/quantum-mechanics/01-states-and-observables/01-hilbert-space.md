---
title: Hilbert space and Dirac notation
---

## States

The states of a quantum system are the unit vectors of a complex Hilbert space $\mathcal{H}$, with two vectors that differ by a phase, $\lvert\psi\rangle$ and $e^{i\alpha}\lvert\psi\rangle$, describing the same state. Superposition is the new feature: for states $\lvert\psi_1\rangle$, $\lvert\psi_2\rangle$, any normalized $c_1\lvert\psi_1\rangle + c_2\lvert\psi_2\rangle$ is a state, and the relative phase of $c_1$ and $c_2$ is physical even though an overall phase is not.

The simplest example is a **qubit**, or spin $\tfrac12$: $\mathcal{H} = \mathbb{C}^2$ with basis $\lvert{\uparrow}\rangle$, $\lvert{\downarrow}\rangle$. Every state is $\cos(\theta/2)\,\lvert{\uparrow}\rangle + e^{i\varphi}\sin(\theta/2)\,\lvert{\downarrow}\rangle$ up to phase, so the states form a sphere, the Bloch sphere, with coordinates $(\theta, \varphi)$. A particle on a line has $\mathcal{H} = L^2(\mathbb{R})$, the square-integrable functions.

## Kets, bras, and the inner product

Dirac writes a vector as a **ket** $\lvert\psi\rangle$ and the inner product of two as $\langle\phi\vert\psi\rangle$. It is antilinear in the first slot and linear in the second ([convention](conv:quantum-mechanics)), with $\langle\phi\vert\psi\rangle = \overline{\langle\psi\vert\phi\rangle}$ and $\langle\psi\vert\psi\rangle > 0$ for $\psi \ne 0$.

A **bra** $\langle\phi\rvert$ is the linear functional $\lvert\psi\rangle \mapsto \langle\phi\vert\psi\rangle$. By the Riesz theorem every continuous linear functional on $\mathcal{H}$ is a bra, so bras and kets correspond one to one, antilinearly. This is the Hilbert-space version of the [musical isomorphism](note:musical-isomorphism) $\flat$ of a [metric](note:metric), with the inner product in the metric's role and a complex conjugation added.

An **orthonormal basis** $\{\lvert n\rangle\}$ has $\langle m\vert n\rangle = \delta_{mn}$ and gives every vector its components $c_n = \langle n\vert\psi\rangle$:
$$\lvert\psi\rangle = \sum_n \lvert n\rangle\langle n\vert\psi\rangle,$$
$$\text{that is}$$
$$\sum_n \lvert n\rangle\langle n\rvert = 1.$$
The second form, the **resolution of the identity**, is the reason for the notation: an outer product $\lvert a\rangle\langle b\rvert$ is the operator $\lvert\psi\rangle \mapsto \lvert a\rangle\, \langle b\vert\psi\rangle$, and inserting $1$ between any two factors expands in a basis.

## Wave functions

For a particle on the line, the "basis" of position eigenstates $\lvert x\rangle$ is continuous and not normalizable, $\langle x\vert x'\rangle = \delta(x - x')$, but it still resolves the identity, $\int \lvert x\rangle\langle x\rvert\, dx = 1$. The components of a state in it are the **wave function**,
$$\psi(x) = \langle x\vert\psi\rangle,$$
$$\langle\phi\vert\psi\rangle = \int \bar\phi(x)\, \psi(x)\, dx.$$
The momentum eigenstates have $\langle x\vert p\rangle = (2\pi\hbar)^{-1/2}\, e^{ipx/\hbar}$, so the components in the momentum basis are the Fourier transform, $\tilde\psi(p) = \langle p\vert\psi\rangle$. Bra–ket and wave function are two notations for one vector, as index and index-free notation are for one tensor ([reading formulas](guide:bras-and-kets)).

## Operators

A linear operator $A$ on $\mathcal{H}$ has an **adjoint** $A^\dagger$, defined by $\langle\phi\vert A\psi\rangle = \langle A^\dagger\phi\vert\psi\rangle$; in Dirac's notation $\langle\phi\vert A\vert\psi\rangle$ means either side. In an orthonormal basis $A$ has the matrix $A_{mn} = \langle m\vert A\vert n\rangle$, and $A^\dagger$ is its conjugate transpose.

- **Self-adjoint** operators, $A^\dagger = A$, are the observables ([next page](02-observables-and-measurement.md)).
- **Unitary** operators, $U^\dagger U = U U^\dagger = 1$, preserve every inner product. They are the quantum maps of states that preserve all probabilities, and the time evolution is one ([chapter 2](../02-dynamics/index.md)), as the classical [flow](note:flow) is [canonical](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#canonical-transformations-and-liouville).

On $L^2(\mathbb{R})$ the position operator multiplies by $x$ and the momentum operator differentiates:
$$(\hat q\psi)(x) = x\, \psi(x),$$
$$(\hat p\psi)(x) = -i\hbar\, \frac{d\psi}{dx}.$$
Both are unbounded, defined only on suitable subspaces of $\mathcal{H}$, and neither has a normalizable eigenvector; the continuous "bases" $\lvert x\rangle$, $\lvert p\rangle$ are a precise way of handling that, not an error in it. This reference states results in the form that holds for finite dimensions and says where the infinite-dimensional case needs care.
