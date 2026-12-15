---
title: Fields and stress–energy
---

Matter in general relativity is described by fields on spacetime, not by finitely many particles. This chapter carries the Lagrangian machinery of Part III over to fields. The configuration "space" becomes a space of functions on $M$, the action becomes an integral over spacetime, and Noether charges become conserved currents. Its endpoint is the [stress–energy tensor](note:stress-energy-tensor), the source on the right of the [Einstein equations](note:einstein-equations). The material is kept to what [chapter 15](../15-general-relativity/01-einstein-equations.md) needs.

Three pages:

1. [Lagrangian field theory](01-lagrangian-field-theory.md): actions on spacetime, the field Euler–Lagrange equations, the scalar and Maxwell fields, Noether currents.
2. [The stress–energy tensor](02-stress-energy-tensor.md): $T_{\mu\nu}$ from metric variation, $\nabla_\mu T^{\mu\nu} = 0$, Killing currents and conserved charges, the perfect fluid.
3. [The electromagnetic potential as a connection](03-gauge-connection.md): gauge freedom, minimal coupling, the gauge-covariant derivative with $\tens{F}$ as its curvature, holonomy. A bridge to quantum mechanics; [chapter 15](../15-general-relativity/01-einstein-equations.md) doesn't need it.

## Notation

| Symbol | Meaning |
|---|---|
| $\tens{T}$; $T_{\mu\nu}$ | stress–energy tensor |
| $\rho$ (rho), $p$ | energy density, pressure |
| $\phi$ (phi), $V(\phi)$ | scalar field and its potential |
| $\Box$ | wave operator $\nabla^\mu \nabla_\mu$ |
| $\tens{A}$; $A_\mu$ | electromagnetic potential 1-form, $\tens{F} = d\tens{A}$ |
| $F_{\mu\nu}$ | electromagnetic field strength |
| $J^\mu$ | conserved (Noether) current; electric current in Maxwell's equations |
| $\mathcal{L}$ | Lagrangian density; action $\int \mathcal{L}\, \mathrm{vol}_g$ |
| $\chi$ (chi) | gauge function, $\tens{A} \to \tens{A} + d\chi$ |
| $D_\mu$ | [gauge-covariant derivative](note:gauge-connection) $\nabla_\mu - \tfrac{iq}{\hbar} A_\mu$ on a charged field |
| $q$, $\hbar$ | charge; Planck's constant, kept explicit ([units](conv:units)) |
