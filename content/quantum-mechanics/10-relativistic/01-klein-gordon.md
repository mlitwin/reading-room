---
title: Klein–Gordon
---

## The quantized mass shell

With $p_\mu \to -i\hbar\, \partial_\mu$, the constraint $\eta^{\mu\nu} p_\mu p_\nu + m^2 = 0$ becomes
$$\fml{klein-gordon}{\hbar^2\, \Box\phi = m^2\, \phi,}$$
where $\Box = \eta^{\mu\nu}\partial_\mu\partial_\nu = -\partial_t^2 + \nabla^2$. This is the field equation of the scalar field of [chapter 14 of the tensor book](../../tensor-calculus-on-manifolds/14-fields-and-stress-energy/01-lagrangian-field-theory.md#two-examples), there with $\hbar = 1$. In a curved spacetime $\Box$ becomes $\nabla^\mu\nabla_\mu$ and nothing else changes.

Plane waves $e^{i(\tens{p}\cdot\tens{x} - Et)/\hbar}$ solve it when $E^2 = \lvert\tens{p}\rvert^2 + m^2$, so both
$$E = +\sqrt{\lvert\tens{p}\rvert^2 + m^2}$$
$$E = -\sqrt{\lvert\tens{p}\rvert^2 + m^2}$$
occur. Classically one picks the future-pointing root; here the negative-energy solutions are needed for completeness and can't be discarded once interactions mix them in.

## No probability density

The equation is second order in time, so the initial data are $\phi$ and $\partial_t\phi$, and $\lvert\phi\rvert^2$ is not conserved. There is a conserved current, but its time component is proportional to $E\lvert\phi\rvert^2$: negative for the negative-energy solutions. It can be a charge density, not a probability density. A single relativistic scalar particle has no consistent one-particle quantum mechanics; in quantum field theory $\phi$ becomes a field operator whose negative-frequency part creates antiparticles.

## The slow limit

For a particle nearly at rest, factor out the rest energy: $\phi = e^{-imt/\hbar}\, \psi$. Substituting and dropping $\hbar^2\partial_t^2\psi$, which is small compared with $m\hbar\, \partial_t\psi$ when the kinetic energy is small compared with $m$,
$$i\hbar\, \partial_t\psi = -\frac{\hbar^2}{2m}\, \nabla^2\psi,$$
the free [Schrödinger equation](../02-dynamics/01-schrodinger-equation.md). Non-relativistic quantum mechanics is the slow limit of Klein–Gordon, as Newtonian mechanics is the slow limit of the [relativistic particle](../../tensor-calculus-on-manifolds/13-special-relativity/02-relativistic-particle.md#newtonian-limit).

**Classically.** The mass shell is the Hamiltonian constraint of the reparametrization-invariant particle, $p^2 + m^2 = 0$. Quantizing a constraint means imposing it on the states, and that is the Klein–Gordon equation.
