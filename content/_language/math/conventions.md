---
title: Conventions
---

Where standard texts disagree, the Mathematical Physics texts make one choice and keep it. Each section states the choice, then how other books write the same thing, so that a formula can be carried between them. Each text declares the choices its formulas assume in its front matter.

## Indices

| Indices | Range | Used for |
|---|---|---|
| $i, j, k, \ell$ | $1, \ldots, n$ | coordinate indices on a general manifold and on a configuration space $Q$ |
| $\mu, \nu, \rho, \sigma, \lambda$ (mu, nu, rho, sigma, lambda) | $1, \ldots, n$; $0, \ldots, 3$ on spacetime | tensor components |
| $i, j, k$ in a spacetime context | $1, 2, 3$ | spatial components |
| $A, B$ | $1, \ldots, N$ | particle labels: $\tens{r}_A$, $m_A$, $\sum_A$ |
| $a, b$ | $0, \ldots, 3$ | orthonormal-frame (tetrad) indices, Cartan formalism only |

- **Position.** An upper index marks a tangent-vector slot (contravariant), a lower index a covector slot (covariant). Coordinates carry upper indices, $x^\mu$. Momenta carry lower ones, $p_i$.
- **[Summation](note:einstein-summation).** An index appearing once up and once down in a term is summed over its range. Pairs in the same position are never summed; where a repeated index is deliberately not summed, the text says "(no sum)".
- **Coordinate names as indices.** A coordinate's name may replace its index value: $g_{\theta\varphi}$, $\Gamma^\theta{}_{\varphi\varphi}$.
- **Marks.** A prime or tilde marks a second chart: $x'^{\mu'}$, $\tilde\theta$. Brackets denote symmetrization and antisymmetrization, $T_{(\mu\nu)}$ and $T_{[\mu\nu]}$, with weight $1/k!$.

**Elsewhere.**

| Source | Indices |
|---|---|
| Einstein 1916 | Greek indices $1$ to $4$, coordinates written with lower indices $x_\nu$, time last. The paper introduced the summation convention. |
| Misner–Thorne–Wheeler, Carroll | as here: Greek $0$–$3$, Latin $1$–$3$ |
| Landau–Lifshitz | reversed: Latin $i, k$ run $0$–$3$, Greek $\alpha, \beta$ run $1$–$3$ |
| Wald | abstract indices: Latin $a, b$ name tensor slots, not components; Greek for components. (Here $a, b$ are frame indices.) |
| Goldstein | mechanics with every index down, $q_i$, $p_i$, and no up/down distinction |

## Signature

A Lorentzian metric has signature $(-, +, +, +)$ ("mostly plus"). Timelike vectors have $\tens{g}(\tens{v}, \tens{v}) < 0$, the Minkowski metric is $\eta_{\mu\nu} = \mathrm{diag}(-1, 1, 1, 1)$, and a particle of mass $m$ has $g^{\mu\nu} p_\mu p_\nu = -m^2$.

**Elsewhere.** Misner–Thorne–Wheeler, Wald and Carroll use $(-, +, +, +)$. Landau–Lifshitz and most of particle physics use $(+, -, -, -)$, where timelike vectors have positive norm and $p^2 = +m^2$. Einstein's 1916 paper made the spatial terms negative and put time fourth.

**Converting.** The two signatures differ by $\tens{g} \to -\tens{g}$. Under that change:

- $g_{\mu\nu}$ and $g^{\mu\nu}$ change sign, and so does every quantity built with an odd number of them: lowering an index on $u^\mu$ flips $u_\mu$; the scalar curvature $R$ flips;
- the Christoffel symbols $\Gamma^\rho{}_{\mu\nu}$, the Riemann tensor $R^\rho{}_{\sigma\mu\nu}$, the Ricci tensor $R_{\mu\nu}$ and the Einstein tensor $G_{\mu\nu}$ do not change;
- norms change sign: $u^\mu u_\mu = -1$ becomes $+1$, and the mass shell $p^2 = -m^2$ becomes $p^2 = m^2$.

## Connection coefficients

$$\nabla_{\partial_\mu} \partial_\nu = \Gamma^\rho{}_{\mu\nu}\, \partial_\rho, \qquad \ddot x^\rho + \Gamma^\rho{}_{\mu\nu}\, \dot x^\mu \dot x^\nu = 0.$$
The first lower index is the direction of differentiation. Torsion is $T^\rho{}_{\mu\nu} = \Gamma^\rho{}_{\mu\nu} - \Gamma^\rho{}_{\nu\mu}$.

**Elsewhere.** Einstein's 1916 paper wrote the Christoffel symbols in brackets, $\{\mu\nu, \tau\}$, and defined the "field components" $\Gamma^\tau_{\mu\nu} = -\{\mu\nu, \tau\}$, so its geodesic equation reads $d^2 x_\tau / ds^2 = +\Gamma^\tau_{\mu\nu}\, \dot x_\mu \dot x_\nu$. For the Levi-Civita connection $\Gamma$ is symmetric in its lower indices and their order is moot; with torsion it matters, and texts differ. <!-- math-lint: off: Einstein's own notation, every index lower -->

## Curvature

$$\tens{R}(\tens{X}, \tens{Y}) \tens{Z} = \nabla_{\tens{X}} \nabla_{\tens{Y}} \tens{Z} - \nabla_{\tens{Y}} \nabla_{\tens{X}} \tens{Z} - \nabla_{[\tens{X}, \tens{Y}]} \tens{Z},$$
and in components
$$R^\rho{}_{\sigma\mu\nu} = \partial_\mu \Gamma^\rho{}_{\nu\sigma} - \partial_\nu \Gamma^\rho{}_{\mu\sigma} + \Gamma^\rho{}_{\mu\lambda}\, \Gamma^\lambda{}_{\nu\sigma} - \Gamma^\rho{}_{\nu\lambda}\, \Gamma^\lambda{}_{\mu\sigma}:$$
the output index $\rho$ first, then the index $\sigma$ of the vector being transported, then the two antisymmetrized loop directions $\mu, \nu$. [Parallel transport](note:parallel-transport) of $\tens{Z}$ around the small loop with sides $\varepsilon \tens{u}$, $\varepsilon \tens{v}$ ($\tens{u}$ first) changes it by $-\varepsilon^2 \tens{R}(\tens{u}, \tens{v})\, \tens{Z}$.

The Ricci tensor is $R_{\mu\nu} = R^\lambda{}_{\mu\lambda\nu}$, and the Einstein equations are $G_{\mu\nu} + \Lambda g_{\mu\nu} = 8\pi G\, T_{\mu\nu}$.

**Elsewhere.** Misner–Thorne–Wheeler classify texts by three signs: of the metric, of the Riemann tensor and of the Einstein equations. These choices are MTW's own class, $(+, +, +)$. Carroll writes the same component formula. Wald's Riemann tensor has its slots in a different order, $R_{abc}{}^d$, with the output index last. Other texts permute slots or flip the overall sign, so check the convention before comparing formulas.

## Differential forms

A $k$-form is written in the $1/k!$ convention,
$$\tens{\omega} = \frac{1}{k!}\, \omega_{\mu_1 \cdots \mu_k}\, dx^{\mu_1} \wedge \cdots \wedge dx^{\mu_k},$$
with $\omega_{\mu_1 \cdots \mu_k}$ totally antisymmetric and the sum over all index tuples, and with the determinant (Spivak) wedge product.

**Elsewhere.** The common alternative is the strictly-increasing-index convention,
$$\tens{\omega} = \sum_{\mu_1 < \cdots < \mu_k} \omega_{\mu_1 \cdots \mu_k}\, dx^{\mu_1} \wedge \cdots \wedge dx^{\mu_k},$$
with no prefactor and a sum over ordered tuples only. The two give the same component array on ordered tuples (the sphere's area form has $\omega_{\theta\varphi} = \sin\theta$ either way). They differ in whether the basis is reduced to ordered tuples or the components are antisymmetrized and divided by $k!$, so watch for the factor when comparing formulas across textbooks.

## Symplectic form

$$\tens{\theta} = p_i\, dq^i, \qquad \tens{\omega} = d\tens{\theta} = dp_i \wedge dq^i,$$
$$\iota_{\tens{X}_H} \tens{\omega} = -dH,$$
as in Arnold. The [Poisson bracket](note:poisson-bracket) is $\{f, g\} = \partial_{q^i} f\, \partial_{p_i} g - \partial_{p_i} f\, \partial_{q^i} g$, so $\{q^i, p_j\} = \delta^i_j$ and $\dot f = \{f, H\}$.

**Elsewhere.** Abraham–Marsden and Marsden–Ratiu take $\tens{\omega} = dq^i \wedge dp_i$ with $\iota_{\tens{X}_H} \tens{\omega} = +dH$. Both pairs give the same Hamilton's equations, $\dot q^i = \partial H / \partial p_i$ and $\dot p_i = -\partial H / \partial q^i$: no symplectic sign convention is "the" standard. Some texts define the Poisson bracket with the opposite sign, and then $\dot f = \{H, f\}$.

## Units

Special relativity sets $c = 1$ and gravity sets $G = 1$ unless the constants are shown. Restoring them: $\tens{\eta} = -c^2 dt^2 + dx^2 + dy^2 + dz^2$, and the Einstein equations read $G_{\mu\nu} + \Lambda g_{\mu\nu} = (8\pi G / c^4)\, T_{\mu\nu}$. Electromagnetism is in Gaussian units: the field's stress–energy tensor carries a $1/4\pi$. Planck's constant $\hbar$ is kept explicit, since its limit $\hbar \to 0$ is how quantum statements reduce to classical ones.

**Elsewhere.** Misner–Thorne–Wheeler use geometrized units, $c = G = 1$, as here. Particle physics sets $\hbar = c = 1$. Engineering and most undergraduate electromagnetism use SI units.

## Typefaces

| Kind | Typeface | Examples |
|---|---|---|
| Scalars, functions, components, coordinates | italic | $f$, $L$, $H$, $V$, $g_{\mu\nu}$, $v^i$, $\theta$ |
| Index-free vectors, covectors, forms, tensors | **bold italic** | $\tens{v}$, $\tens{X}$, $\tens{\omega}$, $\tens{g}$, $\tens{T}$, $\tens{R}$ |
| Named operators and functions | upright | $\operatorname{tr}$, $\det$, $\operatorname{grad}$, $\operatorname{sgn}$, $\mathrm{vol}_g$, $\mathrm{Sym}$ |
| Spaces of fields, Lie algebras | fraktur | $\mathfrak{X}(M)$, $\mathfrak{so}(3)$ |
| Number sets | blackboard | $\mathbb{R}$, $\mathbb{H}^n$ |
| [Lie derivative](note:lie-derivative) | pound sign | $\Lie_{\tens{X}}$ |
| Flow domain, Lagrangian density | calligraphic | $\mathcal{D}$, $\mathcal{L}$ |

- **Bold applies to a tensor named without indices.** The same object written by its components is italic: $\tens{g}(\tens{v}, \tens{w}) = g_{\mu\nu}\, v^\mu w^\nu$. A single label on a bold object names a member of a family ($\tens{v}_1$, the frame $\tens{e}^a$), not a component.
- **Bold separates letters that would otherwise collide:** the Lagrangian $L$ and the angular-momentum vector $\tens{L}$; kinetic energy $T$ and the [stress–energy tensor](note:stress-energy-tensor) $\tens{T}$; scalar curvature $R$ and the Riemann tensor $\tens{R}$.
- **Basis elements stay plain.** $\partial_\mu$ and $dx^\mu$ carry their index.
- **The differential stays italic:** $d$, as in $dx$ and $d\tens{\omega}$.

**Elsewhere.** The bold register follows Misner–Thorne–Wheeler, who set index-free vectors and tensors in bold (and 1-forms with a tilde, $\tilde\sigma$). The ISO 80000-2 typography standard sets vectors in bold italic, tensors in bold sans-serif italic, and the differential $\mathrm{d}$ upright. The pound sign £ for the Lie derivative is MTW's; most texts write $\mathcal{L}_{\tens{X}}$, which here is kept for Lagrangian densities.

## Quantum mechanics

- **Inner product.** $\langle \phi | \psi \rangle$ is antilinear in its first slot and linear in its second, so $\langle \phi | c\psi \rangle = c \langle \phi | \psi \rangle$ and $\langle c\phi | \psi \rangle = \bar c \langle \phi | \psi \rangle$. On wave functions, $\langle \phi | \psi \rangle = \int \bar\phi\, \psi\, dx$.
- **Planck's constant.** $\hbar$ is kept explicit ([units](conv:units)).
- **Dynamics.** $i\hbar\, \partial_t |\psi\rangle = H |\psi\rangle$, so $U(t) = e^{-iHt/\hbar}$, and in the Heisenberg picture $\dot A = \tfrac{1}{i\hbar}[A, H]$. With the [Poisson bracket](conv:symplectic-form) $\{f, g\}$ of the tensor book, the correspondence is $\{f, g\} \mapsto \tfrac{1}{i\hbar}[\hat f, \hat g]$, and $\{q, p\} = 1$ becomes $[\hat q, \hat p] = i\hbar$.
- **Fourier transform.** $\tilde\psi(p) = (2\pi\hbar)^{-1/2} \int e^{-ipx/\hbar}\, \psi(x)\, dx$, unitary, so $\langle x | p \rangle = (2\pi\hbar)^{-1/2}\, e^{ipx/\hbar}$.

**Elsewhere.** Mathematicians usually make the inner product linear in its *first* slot; Dirac's notation, and physics generally, make it linear in the second. Many texts set $\hbar = 1$, and some put the factor $(2\pi\hbar)^{-1}$ of the Fourier pair entirely on one side.

