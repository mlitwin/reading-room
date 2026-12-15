---
title: Orbital angular momentum
---

## Killing fields as operators

A vector field acts on functions by differentiation, and $-i\hbar$ times a Killing field of the round sphere is [self-adjoint](note:self-adjoint-operator) on $L^2(S^2)$, because a Killing field preserves the area form. The three rotations of [chapter 12 of the tensor book](../../tensor-calculus-on-manifolds/12-symmetry-and-noether/02-symmetry-and-the-sphere.md#killing-fields-are-noether-symmetries) give
$$L_Z = -i\hbar\, \partial_\varphi,$$
$$L_X = i\hbar\, \bigl(\sin\varphi\, \partial_\theta + \cot\theta\cos\varphi\, \partial_\varphi\bigr),$$
$$L_Y = -i\hbar\, \bigl(\cos\varphi\, \partial_\theta - \cot\theta\sin\varphi\, \partial_\varphi\bigr),$$
that is $L_a = -i\hbar\, \tens{\xi}_a$. They satisfy
$$\fml{angular-momentum-algebra}{[L_X, L_Y] = i\hbar\, L_Z,}$$
and cyclically, the [canonical quantization](../03-canonical-quantization/01-brackets-to-commutators.md) of $\{L_X, L_Y\} = L_Z$. Here Dirac's rule holds exactly: the components of $\tens{L}$ are quadratic in $q$ and $p$. No two components commute, so no state has two of them sharp (except $\tens{L} = 0$). Each commutes with
$$L^2 = L_X^2 + L_Y^2 + L_Z^2 = -\hbar^2\, \Delta_{S^2},$$
where $\Delta_{S^2} f = \frac{1}{\sin\theta}\, \partial_\theta(\sin\theta\, \partial_\theta f) + \frac{1}{\sin^2\theta}\, \partial_\varphi^2 f$ is the Laplace–Beltrami operator $\operatorname{div}\operatorname{grad}$ of the round [metric](note:metric) ([divergence](../../tensor-calculus-on-manifolds/07-integration/02-volume-form-and-hodge-star.md#the-volume-form)). The sum of the squares of the [Killing fields](note:killing-vector) is the Laplacian.

## The spectrum

Take $L^2$ and $L_Z$ together. The ladder operators $L_\pm = L_X \pm iL_Y$ satisfy $[L_Z, L_\pm] = \pm\hbar L_\pm$, so they raise and lower $L_Z$ by $\hbar$ without changing $L^2$. Since $L_X^2 + L_Y^2 \ge 0$, the ladder must stop at both ends, which fixes
$$\fml{angular-momentum-spectrum}{L^2 = \hbar^2\, \ell(\ell + 1), \qquad L_Z = \hbar m,}$$
with $m = -\ell, \ldots, \ell$ in steps of $1$. The algebra alone allows $\ell = 0, \tfrac12, 1, \tfrac32, \ldots$. On functions on the sphere the eigenfunctions of $L_Z$ are $e^{im\varphi}$, single-valued only for integer $m$, so orbital angular momentum has integer $\ell$ only. The simultaneous eigenfunctions are the **spherical harmonics** $Y_\ell^m(\theta, \varphi) \propto P_\ell^m(\cos\theta)\, e^{im\varphi}$, where $P_\ell^m$ are the associated Legendre functions; for instance $Y_1^0 \propto \cos\theta$ and $Y_1^{\pm 1} \propto \sin\theta\, e^{\pm i\varphi}$. They are the eigenfunctions of the Laplacian: $\Delta_{S^2} Y_\ell^m = -\ell(\ell + 1)\, Y_\ell^m$.

## The particle on the sphere

A free particle of mass $M$ on the sphere of radius $R$ has the classical Hamiltonian $\lvert\tens{L}\rvert^2 / 2MR^2$, the kinetic metric $MR^2$ times the round metric. Its quantization is
$$H = \frac{L^2}{2MR^2} = -\frac{\hbar^2}{2MR^2}\, \Delta_{S^2},$$
$$E_\ell = \frac{\hbar^2\, \ell(\ell + 1)}{2MR^2},$$
each level $(2\ell + 1)$-fold degenerate, the $m$ values. The degeneracy is the rotation symmetry: $H$ commutes with all three $L_a$, and the $2\ell + 1$ states of a level carry the spin-$\ell$ representation of the rotations. A diatomic molecule's rotational spectrum is this, with $MR^2$ its moment of inertia.

**Classically.** The particle moves on great circles with any $\lvert\tens{L}\rvert \ge 0$, and the energy $\lvert\tens{L}\rvert^2/2MR^2$ is continuous. For large $\ell$, $\hbar\sqrt{\ell(\ell + 1)} \approx \hbar(\ell + \tfrac12)$, and the levels approach a semiclassical quantization of $\lvert\tens{L}\rvert$ in steps of $\hbar$. What has no classical counterpart is the incompatibility of the components: a classical $\tens{L}$ has all three values at once.
