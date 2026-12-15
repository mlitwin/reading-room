---
title: Covariant derivative, transport, geodesics
---

The connection extends to all [tensor fields](note:tensor-field), with a Christoffel correction for every index. This page records the rules, then parallel transport and geodesics.

## Extension to all tensors

Once $\nabla$ is defined on vector fields, it extends uniquely to all tensor fields by the rules:

- **On scalars:** $\nabla_{\tens{X}} f = \tens{X}(f) = X^\mu \partial_\mu f$, the ordinary derivative.
- **Leibniz on tensor products:** $\nabla_{\tens{X}} (\tens{S} \otimes \tens{T}) = (\nabla_{\tens{X}} \tens{S}) \otimes \tens{T} + \tens{S} \otimes (\nabla_{\tens{X}} \tens{T})$.
- **Commutes with [contraction](note:contraction).**

These force the action on a [covector](note:cotangent-space) $\tens{\omega}$ to be
$$(\nabla_{\tens{X}} \tens{\omega})(\tens{Y}) = \tens{X}(\tens{\omega}(\tens{Y})) - \tens{\omega}(\nabla_{\tens{X}} \tens{Y}),$$
and they fix the components in general:

## Components

For an $(r, s)$-tensor field $\tens{T}$, the covariant derivative $\nabla \tens{T}$ is the $(r, s+1)$-tensor field with components
$$\nabla_\rho T^{\mu_1 \cdots \mu_r}{}_{\nu_1 \cdots \nu_s} = \partial_\rho T^{\mu_1 \cdots \mu_r}{}_{\nu_1 \cdots \nu_s} + \sum_{k=1}^{r} \Gamma^{\mu_k}{}_{\rho \lambda}\, T^{\mu_1 \cdots \lambda \cdots \mu_r}{}_{\nu_1 \cdots \nu_s} - \sum_{\ell=1}^{s} \Gamma^{\lambda}{}_{\rho \nu_\ell}\, T^{\mu_1 \cdots \mu_r}{}_{\nu_1 \cdots \lambda \cdots \nu_s}.$$
One $+\Gamma$ correction for every upper index; one $-\Gamma$ correction for every lower index. Often written in the equivalent semicolon notation $T^{\mu \cdots}{}_{\nu \cdots ; \rho} := \nabla_\rho T^{\mu \cdots}{}_{\nu \cdots}$.

Examples:

- **Scalar:** $\nabla_\mu f = \partial_\mu f$.
- **Vector:** $\nabla_\mu v^\nu = \partial_\mu v^\nu + \Gamma^\nu{}_{\mu\rho}\, v^\rho$.
- **Covector:** $\nabla_\mu \omega_\nu = \partial_\mu \omega_\nu - \Gamma^\rho{}_{\mu\nu}\, \omega_\rho$.
- **$(0, 2)$-tensor:** $\nabla_\rho g_{\mu\nu} = \partial_\rho g_{\mu\nu} - \Gamma^\lambda{}_{\rho\mu}\, g_{\lambda\nu} - \Gamma^\lambda{}_{\rho\nu}\, g_{\mu\lambda}$.

The **covariant divergence** of a vector field is $\nabla_\mu v^\mu = \partial_\mu v^\mu + \Gamma^\mu{}_{\mu\rho} v^\rho$. For Levi-Civita, $\Gamma^\mu{}_{\mu\rho} = \partial_\rho \ln \sqrt{|\det g|}$ turns it into
$$\nabla_\mu v^\mu = \frac{1}{\sqrt{|\det g|}}\, \partial_\mu\bigl(\sqrt{|\det g|}\, v^\mu\bigr),$$
the divergence $\operatorname{div} \tens{v}$ of the [volume form](../07-integration/02-volume-form-and-hodge-star.md). This is what lets conservation laws $\nabla_\mu J^\mu = 0$ be integrated with [Stokes's theorem](note:stokess-theorem).

## Parallel transport

A vector field $\tens{V}(t)$ along a curve $\gamma(t)$ is **parallel-transported** if $\nabla_{\dot\gamma} \tens{V} = 0$. In coordinates,
$$\frac{dV^\rho}{dt} + \Gamma^\rho{}_{\mu\nu}\, \dot\gamma^\mu\, V^\nu = 0.$$
This is a linear ODE for $V^\rho(t)$. Its solution exists on the whole interval of $\gamma$ for any initial value, and defines a linear isomorphism
$$P_\gamma^{t_0, t_1}: T_{\gamma(t_0)} M \to T_{\gamma(t_1)} M,$$
the **parallel transport** along $\gamma$ from $t_0$ to $t_1$. For metric-compatible $\nabla$, parallel transport preserves the inner product.

Parallel transport depends on the *path*, not just the endpoints. The path dependence is curvature, made tensorial on [page 4](04-torsion-and-curvature.md).

## Geodesics

A curve $\gamma$ is a **geodesic** if its velocity is parallel-transported along itself:
$$\fml{geodesic-equation}{\nabla_{\dot\gamma} \dot\gamma = 0.}$$
In coordinates,
$$\ddot\gamma^\rho + \Gamma^\rho{}_{\mu\nu}\, \dot\gamma^\mu \dot\gamma^\nu = 0,$$
the **geodesic equation**. This is a system of $n$ second-order ODEs; given $\gamma(0)$ and $\dot\gamma(0)$, a unique geodesic exists on some interval around $0$.

For the [Levi-Civita connection](note:levi-civita), geodesics are the critical curves of length: locally shortest in Riemannian signature; in Lorentzian signature, timelike geodesics locally *maximize* [proper time](note:proper-time).

In Lorentzian signature, geodesics inherit a causal classification from their initial velocity: a geodesic with timelike initial velocity stays timelike, since [metric](note:metric) compatibility makes $\tens{g}(\dot\gamma, \dot\gamma)$ constant along it. **Timelike geodesics are the worldlines of free-falling massive particles in GR; null geodesics, the worldlines of light.**

The geodesic equation is also the [Euler–Lagrange equation](note:euler-lagrange-equations) of the action $\int \tfrac12\, g_{\mu\nu}\, \dot\gamma^\mu \dot\gamma^\nu\, d\lambda$ ([chapter 10](../10-lagrangian-mechanics/04-covariant-newton.md) does the computation). The Christoffels come from differentiating the position-dependent $g_{\mu\nu}$ in the Euler–Lagrange equations.

Symmetries of the geodesic action give conserved quantities along geodesics; the [next page](03-killing-vectors.md) derives them from [Killing vectors](note:killing-vector).
