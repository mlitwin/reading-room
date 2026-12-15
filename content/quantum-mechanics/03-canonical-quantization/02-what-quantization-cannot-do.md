---
title: What quantization cannot do
---

## No finite-dimensional solution

The canonical commutation relation has no solution by matrices. If $Q$ and $P$ were $n \times n$ matrices with $[Q, P] = i\hbar\, 1$, taking traces would give
$$\begin{aligned} 0 &= \operatorname{tr}(QP) - \operatorname{tr}(PQ) \\ &= \operatorname{tr}(i\hbar\, 1) = i\hbar\, n, \end{aligned}$$
which is impossible. So any representation of $[\hat q, \hat p] = i\hbar$ is infinite-dimensional, and at least one of $\hat q$, $\hat p$ is unbounded (Wielandt and Wintner showed that even bounded operators on a [Hilbert space](note:hilbert-space) can't satisfy it). Spin, whose observables are matrices, can't be the quantization of a pair of canonical coordinates.

## Uniqueness: Stone–von Neumann

For finitely many degrees of freedom the canonical commutation relations, in their Weyl form, have essentially one solution: every irreducible [unitary](note:unitary-operator) representation of the Weyl relations on a Hilbert space is unitarily equivalent to the Schrödinger representation (Stone, von Neumann, 1931). Heisenberg's matrix mechanics and Schrödinger's wave mechanics are therefore the same theory written in two bases. The theorem fails for infinitely many degrees of freedom, which is why quantum field theory has inequivalent representations.

## Not every observable: Groenewold–van Hove

Dirac's rule can't hold for all observables. There is no linear map $f \mapsto \hat f$ from the polynomials in $q$ and $p$ to operators on $L^2(\mathbb{R})$ that

- sends $1$, $q$ and $p$ to $1$, $\hat q$ and $\hat p$ of the Schrödinger representation, and
- satisfies $\widehat{\{f, g\}} = \tfrac{1}{i\hbar}[\hat f, \hat g]$ for all of them.

The obstruction appears already among polynomials of degree at most four (Groenewold, 1946; van Hove, 1951). It is the precise sense in which the correspondence between brackets and [commutators](note:commutator) is not an isomorphism: it holds for the polynomials of degree at most two, which include $q$, $p$, the oscillator Hamiltonian and the generators of linear canonical maps, and holds only to leading order in $\hbar$ beyond that.

## Ordering

The classical observable $qp = pq$ has no unique quantum counterpart: $\hat q\hat p$ and $\hat p\hat q$ differ by $i\hbar$, and neither is [self-adjoint](note:self-adjoint-operator). The symmetric choice $\tfrac12(\hat q\hat p + \hat p\hat q)$ is. Choosing a rule (symmetric or Weyl ordering, among others) fixes the ambiguity, which is of order $\hbar$ and vanishes in the classical limit. Different rules give different quantum theories of the same classical system, and experiment, not the classical theory, decides between them.

**Classically.** None of these limits has a classical counterpart: phase-space functions all commute, every observable has its bracket, and there's no ordering to choose. They mark where quantum mechanics is more than "classical mechanics with commutators".
