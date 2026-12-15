---
title: Hamiltonian mechanics
---

The Hamiltonian formulation trades the second-order [Euler–Lagrange equations](note:euler-lagrange-equations) on $TQ$ for a first-order system on phase space, the cotangent bundle $T^*Q$. The two are related by the Legendre transform. Phase space carries a canonical closed 2-form, the symplectic form $\tens{\omega} = d\tens{\theta}$, built from the [tautological 1-form](../01-manifolds/03-cotangent-space.md) of chapter 1. [Poisson brackets](note:poisson-bracket), canonical transformations and Liouville's theorem are all statements about it.

Three pages:

1. [Legendre transform and Hamilton's equations](01-legendre-and-hamiltons-equations.md): momenta as covectors, the Legendre transform as $\flat$, the general fiber derivative, Hamilton's equations.
2. [Phase space and the symplectic form](02-phase-space-and-symplectic-form.md): $\tens{\theta}$, $\tens{\omega}$, Hamiltonian vector fields, Poisson brackets, canonical maps, Liouville, and the flow as a unitary operator.
3. [The action as a function and Hamilton–Jacobi](03-hamilton-jacobi.md): Hamilton's principal function, its derivatives as momenta, generating functions, the Hamilton–Jacobi equation, separation for Kepler, and the wavefronts of the Jacobi metric.

**Without a metric:** the fiber derivative, Hamilton's equations, the whole of page 2, and page 3 except the Jacobi-metric reading. The symplectic form is canonical on every cotangent bundle; for a natural system the [metric](note:metric) enters only through $H$.

**Where this lands in GR.** A relativistic particle's Hamiltonian is $\tfrac12 g^{\mu\nu} p_\mu p_\nu$ on $T^*M$. The inverse metric appears because the Legendre transform of a quadratic Lagrangian is index lowering ([page 1](01-legendre-and-hamiltons-equations.md)), and the mass shell is the level set $g^{\mu\nu} p_\mu p_\nu = -m^2$ ([chapter 13](../13-special-relativity/index.md)).

## Notation

| Quantity | Convention |
|---|---|
| [Symplectic form](conv:symplectic-form) | $\tens{\theta} = p_i\, dq^i$, $\tens{\omega} = d\tens{\theta} = dp_i \wedge dq^i$, $\iota_{\tens{X}_H} \tens{\omega} = -dH$ (Arnold). Abraham–Marsden's $dq \wedge dp$ with $+dH$ gives the same equations |
| [Poisson bracket](note:poisson-bracket) | $\{f, g\} = \partial_{q^i} f\, \partial_{p_i} g - \partial_{p_i} f\, \partial_{q^i} g$, so $\{q^i, p_j\} = \delta^i_j$ |

| Symbol | Meaning |
|---|---|
| $H$ | [Hamiltonian](note:legendre-transform) |
| $\mathbb{F}L$ | fiber derivative $TQ \to T^*Q$ (the Legendre map) |
| $\tens{\theta}$ (theta), $\tens{\omega}$ (omega) | [tautological 1-form](note:symplectic-form) $p_i\, dq^i$; symplectic form $d\tens{\theta}$ |
| $\tens{X}_H$ | [Hamiltonian vector field](note:hamiltons-equations) |
| $\{f, g\}$ | Poisson bracket |
| $S(q_1, t_1; q_2, t_2)$; $S(q, t)$ | Hamilton's principal function (the action between two events); a solution of the [Hamilton–Jacobi equation](note:hamilton-jacobi-equation) |
| $W(q)$, $E$ | Hamilton's characteristic function, at energy $E$ |
| $K_t$ | the [flow](note:flow) as an operator on phase-space functions, $f \mapsto f \circ \Phi_t$ |
