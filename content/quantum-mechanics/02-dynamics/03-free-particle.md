---
title: The free particle
---

## Plane waves

For $H = \hat p^2 / 2m$ the momentum eigenstates are stationary, with $E = p^2/2m$. In the position basis they are plane waves,
$$\langle x\vert p\rangle = \frac{1}{\sqrt{2\pi\hbar}}\, e^{ipx/\hbar},$$
$$\psi_p(x, t) = \frac{1}{\sqrt{2\pi\hbar}}\, e^{i(px - Et)/\hbar},$$
with wavelength $2\pi\hbar/p$ (de Broglie) and wave number $k = p/\hbar$. They aren't normalizable, so they aren't states; a state is a superposition of them, a **wave packet**,
$$\psi(x, t) = \int \tilde\psi(p)\, \psi_p(x, t)\, dp.$$
The momentum distribution $\lvert\tilde\psi(p)\rvert^2$ doesn't change, since momentum is conserved. The position distribution does.

## The spreading Gaussian

Start with a Gaussian of width $\sigma$ at rest at the origin, $\psi(x, 0) = (2\pi\sigma^2)^{-1/4}\, e^{-x^2/4\sigma^2}$. Its momentum spread is $\sigma_p = \hbar/2\sigma$, the minimum the [uncertainty relation](../01-states-and-observables/03-uncertainty.md) allows. Evolving it, the position distribution stays Gaussian with width
$$\sigma(t) = \sigma\, \sqrt{1 + \Bigl(\frac{\hbar t}{2m\sigma^2}\Bigr)^2},$$
and for large $t$, $\sigma(t) \approx \sigma_p\, t / m$: the packet spreads at the speed set by its momentum spread. A narrower packet spreads faster.

**Classically.** A cloud of free particles with momentum spread $\sigma_p$ spreads in exactly the same way: for large $t$ its width grows as $\sigma_p t/m$, because each particle moves in a straight line at its own speed. The quantum packet's spreading is that classical spreading, with the momentum spread forced to be at least $\hbar/2\sigma$ by the uncertainty relation. What has no classical counterpart is the interference within one packet, which shows up when two of them overlap.
