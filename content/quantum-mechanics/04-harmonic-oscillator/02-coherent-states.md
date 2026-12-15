---
title: Coherent states
---

## Eigenvectors of the lowering operator

For any complex number $\alpha$, the **coherent state**
$$\lvert\alpha\rangle = e^{-\lvert\alpha\rvert^2/2} \sum_{n=0}^\infty \frac{\alpha^n}{\sqrt{n!}}\, \lvert n\rangle$$
is normalized and satisfies $a\lvert\alpha\rangle = \alpha\lvert\alpha\rangle$. Its photon-number, or quantum-number, distribution is Poisson with mean $\lvert\alpha\rvert^2$. Writing $a$ in terms of $\hat q$ and $\hat p$,
$$\langle\hat q\rangle = \sqrt{\frac{2\hbar}{m\omega}}\, \operatorname{Re}\alpha,$$
$$\langle\hat p\rangle = \sqrt{2\hbar m\omega}\, \operatorname{Im}\alpha,$$
so $\alpha$ is the phase-space point $(\langle\hat q\rangle, \langle\hat p\rangle)$ in the complex coordinate of the [chapter index](index.md). Every coherent state is a translate of the ground state in phase space, so it has the ground state's spreads and the minimum product $\sigma_q\sigma_p = \hbar/2$.

## They move classically

Since $E_n = \hbar\omega(n + \tfrac12)$, evolving term by term gives
$$e^{-iHt/\hbar}\, \lvert\alpha\rangle = e^{-i\omega t/2}\, \lvert \alpha e^{-i\omega t} \rangle:$$
a coherent state stays coherent, and its label turns uniformly, $\alpha(t) = \alpha\, e^{-i\omega t}$, exactly as the classical complex coordinate does. So $\langle\hat q\rangle$ and $\langle\hat p\rangle$ follow the classical orbit, and the packet keeps its minimal width forever: unlike the [free particle's](../02-dynamics/03-free-particle.md), it never spreads. This is the most classical a quantum state can be, which is why a laser's field is described by one.

**Classically.** A point on a circular phase-space orbit. The coherent state is that point smeared over an area of order $\hbar$, and as $\lvert\alpha\rvert \to \infty$ at fixed $\hbar$, or $\hbar \to 0$ at fixed orbit, the relative spread $\sigma_q / \lvert\langle\hat q\rangle\rvert$ goes to zero: the classical limit, reached exactly by the oscillator.
