---
title: The uncertainty relation
---

## Robertson's inequality

For observables $A$, $B$ and any state $\psi$,
$$\fml{uncertainty}{\sigma_A\, \sigma_B \ge \tfrac12\, \bigl\lvert \langle [A, B] \rangle_\psi \bigr\rvert.}$$

*Proof.* Set $\lvert f\rangle = (A - \langle A\rangle)\lvert\psi\rangle$ and $\lvert g\rangle = (B - \langle B\rangle)\lvert\psi\rangle$, so that $\sigma_A^2 = \langle f\vert f\rangle$ and $\sigma_B^2 = \langle g\vert g\rangle$. By Cauchy–Schwarz, $\sigma_A^2\, \sigma_B^2 \ge \lvert\langle f\vert g\rangle\rvert^2 \ge (\operatorname{Im}\langle f\vert g\rangle)^2$. And
$$\langle f\vert g\rangle - \langle g\vert f\rangle = \langle [A, B] \rangle_\psi,$$
since the cross terms in $\langle A\rangle$, $\langle B\rangle$ cancel, so $\operatorname{Im}\langle f\vert g\rangle = \tfrac{1}{2i}\langle [A, B]\rangle_\psi$. $\square$

The bound depends on the state through $\langle [A, B]\rangle$, and it is zero when $A$ and $B$ commute: compatible observables can be sharp together.

## Position and momentum

With $[\hat q, \hat p] = i\hbar$ ([chapter 3](../03-canonical-quantization/index.md)) the right side is the same for every state:
$$\sigma_q\, \sigma_p \ge \frac{\hbar}{2}.$$
This is **Heisenberg's uncertainty relation**. The Gaussian $\psi(x) \propto e^{-x^2 / 4\sigma^2}$ attains it, with $\sigma_q = \sigma$ and $\sigma_p = \hbar / 2\sigma$; so do its translates in position and momentum, the [coherent states](../04-harmonic-oscillator/02-coherent-states.md) of the oscillator.

It is not a statement about measurement disturbing the system, though that is how Heisenberg first motivated it. It says that no state assigns sharp distributions to both $\hat q$ and $\hat p$: the momentum distribution is the Fourier transform's, $\lvert\tilde\psi(p)\rvert^2$, and a function and its Fourier transform cannot both be narrow.

**Classically.** A point of phase space has $\sigma_q = \sigma_p = 0$, and a probability density on phase space can be as narrow as one likes in both. What survives is a statement about area. Liouville's theorem keeps phase-space volume constant ([chapter 11 of the tensor book](../../tensor-calculus-on-manifolds/11-hamiltonian-mechanics/02-phase-space-and-symplectic-form.md#canonical-transformations-and-liouville)), and the uncertainty relation says each quantum state occupies an area of order $\hbar$, which is why counting states is counting phase-space cells of area $2\pi\hbar$.
