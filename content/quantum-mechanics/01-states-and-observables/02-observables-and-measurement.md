---
title: Observables and measurement
---

## Spectra

An observable is a self-adjoint operator $A$. In finite dimensions the **spectral theorem** says $A$ has real eigenvalues $a$ and an orthonormal basis of eigenvectors, so
$$A = \sum_a a\, P_a,$$
where $P_a$ is the orthogonal projection onto the eigenspace of $a$, and $\sum_a P_a = 1$. In infinite dimensions the sum becomes an integral over the spectrum, which may be continuous ($\hat q$ and $\hat p$ have every real number in their spectra and no eigenvectors), but the structure is the same.

## The Born rule

Measuring $A$ in the state $\lvert\psi\rangle$ gives one of its eigenvalues $a$, with probability
$$\fml{born-rule}{P(a) = \langle\psi\vert P_a\vert\psi\rangle = \lVert P_a\psi\rVert^2,}$$
which is $\lvert\langle a\vert\psi\rangle\rvert^2$ when the eigenvalue is non-degenerate. For a continuous spectrum it is a density: $\lvert\psi(x)\rvert^2$ is the probability density of position, and $\lvert\tilde\psi(p)\rvert^2$ that of momentum. Immediately after a measurement that gave $a$, the state is $P_a\lvert\psi\rangle$ normalized. A second measurement of $A$ gives $a$ again.

The **expectation value** and the spread follow:
$$\langle A\rangle_\psi = \sum_a a\, P(a) = \langle\psi\vert A\vert\psi\rangle,$$
$$\sigma_A^2 = \langle (A - \langle A\rangle)^2\rangle_\psi = \langle A^2\rangle - \langle A\rangle^2.$$
$\sigma_A = 0$ exactly when $\psi$ is an eigenvector of $A$: only then is the outcome certain.

## Compatible observables

Two observables can have definite values together only in a common eigenvector. A basis of common eigenvectors exists exactly when they **commute**, $[A, B] = AB - BA = 0$, and then the two can be measured in either order with the same statistics. Non-commuting observables are **incompatible**: for $\hat q$ and $\hat p$ no state makes both sharp, and the next page says how sharp they can be together.

The full set of states also includes mixtures: a **density operator** $\rho = \sum_k w_k\, \lvert\psi_k\rangle\langle\psi_k\rvert$, with weights $w_k \ge 0$ summing to $1$, describes ignorance of which $\lvert\psi_k\rangle$ was prepared, and $\langle A\rangle = \operatorname{tr}(\rho A)$. It is the quantum counterpart of a probability density on phase space.

**Classically.** A classical observable $f$ has the value $f(q, p)$ in the state $(q, p)$, with no distribution and no disturbance by measuring. Every pair of classical observables is compatible. The distribution of outcomes, the collapse after a measurement, and incompatibility have no classical counterpart.
