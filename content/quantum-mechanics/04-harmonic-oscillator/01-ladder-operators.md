---
title: Ladder operators and the spectrum
---

## Ladder operators

For $H = \frac{\hat p^2}{2m} + \frac12 m\omega^2 \hat q^2$, define
$$a = \sqrt{\frac{m\omega}{2\hbar}}\, \Bigl(\hat q + \frac{i\hat p}{m\omega}\Bigr),$$
$$a^\dagger = \sqrt{\frac{m\omega}{2\hbar}}\, \Bigl(\hat q - \frac{i\hat p}{m\omega}\Bigr).$$
From $[\hat q, \hat p] = i\hbar$ ([chapter 3](../03-canonical-quantization/01-brackets-to-commutators.md)),
$$[a, a^\dagger] = 1, \qquad H = \hbar\omega\bigl(a^\dagger a + \tfrac12\bigr).$$
With $N = a^\dagger a$, the [commutators](note:commutator) $[N, a] = -a$ and $[N, a^\dagger] = a^\dagger$ say that $a$ lowers the eigenvalue of $N$ by $1$ and $a^\dagger$ raises it by $1$.

## The spectrum

$N$ is non-negative, since $\langle\psi\vert N\vert\psi\rangle = \lVert a\psi\rVert^2 \ge 0$. Lowering an eigenvector of $N$ repeatedly would eventually give a negative eigenvalue unless the ladder stops, and it stops only at a state with $a\lvert 0\rangle = 0$. So the eigenvalues of $N$ are $n = 0, 1, 2, \ldots$, with
$$\fml{oscillator-spectrum}{E_n = \hbar\omega\bigl(n + \tfrac12\bigr),}$$
and normalized eigenstates $\lvert n\rangle = (n!)^{-1/2}\, (a^\dagger)^n \lvert 0\rangle$, on which
$$a\lvert n\rangle = \sqrt{n}\, \lvert n - 1\rangle,$$
$$a^\dagger\lvert n\rangle = \sqrt{n + 1}\, \lvert n + 1\rangle.$$
In the position basis $a\lvert 0\rangle = 0$ is a first-order equation, $\bigl(x + \ell_0^2\, \tfrac{d}{dx}\bigr)\psi_0 = 0$ with $\ell_0 = \sqrt{\hbar/m\omega}$, solved by the Gaussian
$$\psi_0(x) = (\pi\ell_0^2)^{-1/4}\, e^{-x^2/2\ell_0^2}.$$
The higher eigenfunctions are $\psi_0$ times the Hermite polynomials of $x/\ell_0$.

## Zero-point energy

The lowest energy is $\tfrac12\hbar\omega$, not $0$. The ground state is a minimum-uncertainty Gaussian, with $\sigma_q = \ell_0/\sqrt2$ and $\sigma_p = \hbar/(\sqrt2\,\ell_0)$, and its energy is the least that $\langle H\rangle = \tfrac{\sigma_p^2}{2m} + \tfrac12 m\omega^2\sigma_q^2$ can be subject to $\sigma_q\sigma_p \ge \hbar/2$. A particle at rest at the bottom of the well would have $\sigma_q = \sigma_p = 0$; the [uncertainty relation](../01-states-and-observables/03-uncertainty.md) forbids it.

**Classically.** The energy takes every value $E \ge 0$, and $E = 0$ is the particle at rest at the bottom. The quantum levels are equally spaced by $\hbar\omega$, the energy of one quantum at the classical frequency, and the classical action of the orbit of energy $E$, $\oint p\, dq = 2\pi E/\omega$, is $2\pi\hbar(n + \tfrac12)$ at the levels: the Bohr–Sommerfeld rule, exact here. The zero-point energy has no classical counterpart.
