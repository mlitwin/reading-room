---
title: Torsion and curvature
---

Out of any [connection](note:affine-connection) $\nabla$ come two [tensor fields](note:tensor-field): the **torsion** $\Tor$ and the **Riemann curvature** $\tens{R}$. Both are obstructions to "$\nabla$ behaves like the partial derivative":

- $\Tor = 0$ means the antisymmetrized covariant derivative reproduces the Lie bracket, $\nabla_{\tens{X}} \tens{Y} - \nabla_{\tens{Y}} \tens{X} = [\tens{X}, \tens{Y}]$, as partial derivatives do in flat space.
- $\tens{R} = 0$ means iterated [covariant derivatives](note:covariant-derivative) commute, $\nabla_{\tens{X}} \nabla_{\tens{Y}} - \nabla_{\tens{Y}} \nabla_{\tens{X}} - \nabla_{[\tens{X}, \tens{Y}]} = 0$.

Both are defined for any affine connection. Both vanish exactly when, near each point, there are coordinates in which every $\Gamma^\rho{}_{\mu\nu} = 0$: then $\nabla$ is locally the ordinary derivative of $\mathbb{R}^n$.

## Torsion

The **torsion tensor** of $\nabla$ is the $(1, 2)$-tensor
$$\Tor(\tens{X}, \tens{Y}) := \nabla_{\tens{X}} \tens{Y} - \nabla_{\tens{Y}} \tens{X} - [\tens{X}, \tens{Y}].$$
That this is tensorial (i.e. $C^\infty(M)$-bilinear) is a one-line check from the Leibniz rule and the [bracket identity](note:lie-bracket). In components,
$$T^\rho{}_{\mu\nu} = \Gamma^\rho{}_{\mu\nu} - \Gamma^\rho{}_{\nu\mu},$$
twice the antisymmetric part $\Gamma^\rho{}_{[\mu\nu]}$ of the Christoffels in their lower indices.

A connection is **torsion-free** iff $\Tor = 0$. The Levi-Civita connection is torsion-free by definition. In Einstein–Cartan gravity, torsion is allowed and couples to spinning matter.

**Geometric picture.** Take two infinitesimal vectors $\tens{u}, \tens{v}$ at $p$; transport $\tens{u}$ along $\tens{v}$ and $\tens{v}$ along $\tens{u}$ to form a small "parallelogram." With torsion it fails to close, by $\Tor(\tens{u}, \tens{v})$ at leading order. Curvature is a different defect: it measures how a vector *turns* when carried around a closed loop.

## Riemann curvature

The **Riemann curvature tensor** of $\nabla$ is the $(1, 3)$-tensor
$$\tens{R}(\tens{X}, \tens{Y}) \tens{Z} := \nabla_{\tens{X}} \nabla_{\tens{Y}} \tens{Z} - \nabla_{\tens{Y}} \nabla_{\tens{X}} \tens{Z} - \nabla_{[\tens{X}, \tens{Y}]} \tens{Z}.$$
In components,
$$R^\rho{}_{\sigma\mu\nu} = \partial_\mu \Gamma^\rho{}_{\nu\sigma} - \partial_\nu \Gamma^\rho{}_{\mu\sigma} + \Gamma^\rho{}_{\mu\lambda}\, \Gamma^\lambda{}_{\nu\sigma} - \Gamma^\rho{}_{\nu\lambda}\, \Gamma^\lambda{}_{\mu\sigma}.$$
Index conventions vary; the placement here — that of Misner–Thorne–Wheeler and Carroll — puts the output index $\rho$ up, the index $\sigma$ of the vector being transported next, and the two antisymmetrized loop directions $\mu, \nu$ last. Other texts (Wald, for one) permute the slots or differ by an overall sign.

**Geometric picture.** [Parallel-transport](note:parallel-transport) $\tens{Z} \in T_p M$ around the small parallelogram at $p$ with sides $\varepsilon \tens{u}, \varepsilon \tens{v}$, traversed first along $\tens{u}$, then $\tens{v}$. The returned vector $\tens{Z}'$ differs from $\tens{Z}$ by
$$\tens{Z}' - \tens{Z} = -\varepsilon^2\, \tens{R}(\tens{u}, \tens{v}) \tens{Z} + O(\varepsilon^3).$$
The Riemann tensor measures the leading-order failure of parallel-transport around a loop to return a vector to itself.

## Symmetries (Levi-Civita)

Lower the first index: $R_{\rho\sigma\mu\nu} := g_{\rho\lambda}\, R^\lambda{}_{\sigma\mu\nu}$. For the [Levi-Civita connection](note:levi-civita), the lowered Riemann tensor has

- **Antisymmetry in the first pair:** $R_{\rho\sigma\mu\nu} = -R_{\sigma\rho\mu\nu}$.
- **Antisymmetry in the second pair:** $R_{\rho\sigma\mu\nu} = -R_{\rho\sigma\nu\mu}$.
- **Pair symmetry:** $R_{\rho\sigma\mu\nu} = R_{\mu\nu\rho\sigma}$.
- **First Bianchi identity:** $R_{\rho[\sigma\mu\nu]} = 0$, i.e. $R_{\rho\sigma\mu\nu} + R_{\rho\mu\nu\sigma} + R_{\rho\nu\sigma\mu} = 0$.

These reduce the $n^4$ component count down to $\tfrac{1}{12} n^2 (n^2 - 1)$ — in dimension $4$ that's $20$ independent components.

In the presence of torsion, the symmetries weaken: pair symmetry can fail and the first Bianchi identity acquires a torsion-dependent right-hand side.

## Ricci, scalar, Weyl

[Contractions](note:contraction) of the Riemann tensor:

- **Ricci tensor.** $R_{\mu\nu} := R^\lambda{}_{\mu\lambda\nu}$. Symmetric for Levi-Civita; $(0, 2)$-tensor; $n(n+1)/2$ independent components in dimension $n$.
- **Scalar curvature.** $R := g^{\mu\nu} R_{\mu\nu}$. A scalar function.
- **Weyl tensor.** The trace-free part of Riemann, which vanishes under every [metric](note:metric) contraction: the conformal part of the curvature, which Ricci does not see.

In dimensions $2$ and $3$ the Weyl tensor vanishes identically, and Riemann is determined by the scalar curvature ($n = 2$) or by Ricci ($n = 3$). In dimension $4$, Weyl is independent — and in vacuum GR ($R_{\mu\nu} = 0$), all curvature is Weyl curvature.

## Second Bianchi identity

A differential constraint on Riemann (Levi-Civita case):
$$\nabla_{[\lambda} R_{\rho\sigma]\mu\nu} = 0 \quad \Longleftrightarrow \quad \nabla_\lambda R_{\rho\sigma\mu\nu} + \nabla_\rho R_{\sigma\lambda\mu\nu} + \nabla_\sigma R_{\lambda\rho\mu\nu} = 0.$$
Contracting with $g^{\lambda\mu}$ and $g^{\rho\nu}$ gives the **contracted Bianchi identity**:
$$\nabla^\mu G_{\mu\nu} = 0, \qquad G_{\mu\nu} := R_{\mu\nu} - \tfrac{1}{2}\, R\, g_{\mu\nu}.$$
The tensor $G_{\mu\nu}$ is the **Einstein tensor**, and its automatic divergencelessness is what makes it the right object on the left of the [Einstein equations](note:einstein-equations) ([chapter 15](../15-general-relativity/01-einstein-equations.md)). Conservation of the [stress–energy tensor](note:stress-energy-tensor) on the right is enforced by the geometry on the left.

## Sectional curvature (Riemannian only)

For a $2$-plane $\Pi \subseteq T_p M$ spanned by $\tens{u}, \tens{v}$, the **sectional curvature** is
$$K(\tens{u}, \tens{v}) := \frac{\tens{g}\bigl(\tens{R}(\tens{u}, \tens{v})\, \tens{v},\; \tens{u}\bigr)}{\tens{g}(\tens{u}, \tens{u})\, \tens{g}(\tens{v}, \tens{v}) - \tens{g}(\tens{u}, \tens{v})^2},$$
a scalar depending only on $\Pi$, not on the basis. In dimension $2$, there's only one plane in each [tangent space](note:tangent-space), and $K$ is the **Gaussian curvature**. The sphere of radius $a$ has $K = 1/a^2$ everywhere.

In Lorentzian signature, sectional curvature has the same definition but the denominator can vanish or change sign, so it's less useful as a global classifier; the Ricci and scalar curvatures are the natural Lorentzian quantities.
