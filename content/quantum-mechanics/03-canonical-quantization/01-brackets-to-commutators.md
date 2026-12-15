---
title: From brackets to commutators
---

## Dirac's rule

Compare the classical and quantum equations of motion: $\dot f = \{f, H\}$ on phase space, $\dot A = \tfrac{1}{i\hbar}[A, H]$ on operators ([pictures](../02-dynamics/02-pictures.md)). Both brackets are bilinear, antisymmetric, satisfy the Jacobi identity, and are derivations of the product, $\{f, gh\} = \{f, g\}h + g\{f, h\}$ and $[A, BC] = [A, B]C + B[A, C]$. Dirac proposed that quantization should carry one to the other:
$$\fml{canonical-quantization}{\{f, g\} \;\longmapsto\; \frac{1}{i\hbar}\, [\hat f, \hat g].}$$
The factor $i$ makes $\tfrac{1}{i\hbar}[\hat f, \hat g]$ [self-adjoint](note:self-adjoint-operator) when $\hat f$ and $\hat g$ are, and $\hbar$ gives it the units of a [Poisson bracket](note:poisson-bracket).

## The canonical commutation relations

Applied to coordinates and momenta, $\{q^i, p_j\} = \delta^i_j$ and $\{q^i, q^j\} = \{p_i, p_j\} = 0$ become
$$\fml{canonical-quantization}{[\hat q^i, \hat p_j] = i\hbar\, \delta^i_j,}$$
$$[\hat q^i, \hat q^j] = [\hat p_i, \hat p_j] = 0.$$
The **Schrödinger representation** satisfies them on $L^2(\mathbb{R}^n)$: $\hat q^i$ multiplies by $x^i$ and $\hat p_j = -i\hbar\, \partial_j$. Indeed $[\hat q, \hat p]\psi = -i\hbar\, x\psi' + i\hbar\, (x\psi)' = i\hbar\, \psi$.

**Why it matches the dynamics.** With $H = \hat p^2/2m + V(\hat q)$ the commutation relations give $\tfrac{1}{i\hbar}[\hat q, H] = \hat p/m$ and $\tfrac{1}{i\hbar}[\hat p, H] = -V'(\hat q)$, the quantum versions of $\{q, H\} = p/m$ and $\{p, H\} = -V'(q)$. For these brackets, between $q$ or $p$ and any function, Dirac's rule holds exactly. That is enough to make the Heisenberg equations of $\hat q$ and $\hat p$ the operator form of [Hamilton's equations](note:hamiltons-equations).

**Exponentiated form.** The [unitary](note:unitary-operator) groups $e^{ia\hat p/\hbar}$ and $e^{ib\hat q/\hbar}$ translate in position and in momentum,
$$e^{-ia\hat p/\hbar}\, \hat q\, e^{ia\hat p/\hbar} = \hat q - a,$$
and they satisfy the **Weyl relations**
$$e^{ia\hat p/\hbar}\, e^{ib\hat q/\hbar} = e^{iab/\hbar}\, e^{ib\hat q/\hbar}\, e^{ia\hat p/\hbar}.$$
These bounded operators are the rigorous form of the commutation relations. Their non-commutation is the phase $e^{iab/\hbar}$, $\hbar^{-1}$ times the area $ab$ of a phase-space rectangle.

**Classically.** The translations $q \to q + a$ and $p \to p + b$ commute: they are the flows of $p$ and of $-q$, and $\{p, -q\} = 1$ is a constant, whose [flow](note:flow) does nothing. The quantum translations commute only up to the phase $e^{iab/\hbar}$, which tends to $1$ as $\hbar \to 0$ only in the sense that it oscillates ever faster. This is the first appearance of the central extension that the symmetry chapter returns to.
