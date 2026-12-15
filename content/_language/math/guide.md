---
title: Reading formulas
---

How to read the formulas in the Mathematical Physics texts: what the marks mean, how to say them, and the two notations the texts run side by side.

## Reading aloud

Indices are read in order, upper ones first, each with its position when it matters:

| Written | Said |
|---|---|
| $g_{\mu\nu}$ | "g mu nu" |
| $T^\mu{}_\nu$ | "T upper mu, lower nu" |
| $R^\rho{}_{\sigma\mu\nu}$ | "R upper rho, lower sigma mu nu" |
| $\Gamma^\rho{}_{\mu\nu}$ | "Gamma rho mu nu", or "Christoffel rho mu nu" |
| $\partial_\mu f$ | "d mu f", or "partial mu of f" |
| $\nabla_\mu v^\nu$ | "nabla mu of v nu", or "del mu v nu" |
| $\nabla_{\dot q}\, \dot q$ | "nabla along q-dot of q-dot" |
| $\dot q^i$, $\ddot q^i$ | "q-dot i", "q-double-dot i" |
| $\Lie_{\tens{X}} \tens{g}$ | "the Lie derivative of g along X" |
| $\iota_{\tens{X}} \tens{\omega}$ | "X into omega", "the interior product of X with omega" |
| $dx \wedge dy$ | "dx wedge dy" |
| $\tens{v}^\flat$, $\tens{\alpha}^\sharp$ | "v flat", "alpha sharp" |
| $\{f, g\}$ | "the Poisson bracket of f and g" |

A bold letter is the object itself and is read by its name: $\tens{g}$ is "the metric g". The Greek letters are spelled out in the [Greek alphabet](guide:greek-alphabet).

## Two notations

Tensor calculus is written in two notations, and the texts use both:

- **Index notation** (the physicist's) writes a tensor by its components in a chart: $g_{\mu\nu}\, v^\mu w^\nu$. The indices say what kind of object each factor is and how it transforms, and the [summation convention](note:einstein-summation) does the bookkeeping.
- **Index-free notation** (the mathematician's) names the object and its arguments: $\tens{g}(\tens{v}, \tens{w})$. It says what is computed without choosing a chart.

The two say the same thing. Each formula is given in whichever reads more clearly, often both:
$$\tens{g}(\tens{v}, \tens{w}) = g_{\mu\nu}\, v^\mu w^\nu, \qquad \nabla_{\tens{X}} \tens{Y} = X^\mu\, \nabla_\mu Y^\nu\, \partial_\nu.$$
Bold marks the index-free object and italic its components ([typefaces](conv:typefaces)). Where the [conventions](conv:indices) differ from another textbook's, the Conventions section says how to convert.

## Bras and kets

Quantum mechanics has two notations for the same vectors, as tensor calculus has index and index-free notation:

| Dirac | Wave function | Said |
|---|---|---|
| $\lvert\psi\rangle$ | $\psi(x)$ | "ket psi" |
| $\langle\phi\vert\psi\rangle$ | $\int \bar\phi(x)\, \psi(x)\, dx$ | "phi bracket psi", the inner product |
| $\langle\phi\vert A\vert\psi\rangle$ | $\int \bar\phi(x)\, (A\psi)(x)\, dx$ | "phi A psi", a matrix element |
| $\lvert a\rangle\langle b\rvert$ | the kernel $a(x)\, \bar b(x')$ | "ket a bra b", an operator |
| $\langle x\vert\psi\rangle$ | $\psi(x)$ | the components in the position basis |

A ket is a vector; a bra is the functional "inner product with it", so a bra followed by a ket closes into a number, a "bracket". Dirac notation says what is computed without choosing a basis; the wave function is the vector's components in the position basis, which is the right choice when the Hamiltonian is a differential operator.

## Greek alphabet

| Letter | Name | Letter | Name | Letter | Name |
|---|---|---|---|---|---|
| $\alpha$, A | alpha | $\iota$, I | iota | $\rho$, P | rho |
| $\beta$, B | beta | $\kappa$, K | kappa | $\sigma$, $\Sigma$ | sigma |
| $\gamma$, $\Gamma$ | gamma | $\lambda$, $\Lambda$ | lambda | $\tau$, T | tau |
| $\delta$, $\Delta$ | delta | $\mu$, M | mu | $\upsilon$, $\Upsilon$ | upsilon |
| $\epsilon$ / $\varepsilon$, E | epsilon | $\nu$, N | nu | $\phi$ / $\varphi$, $\Phi$ | phi |
| $\zeta$, Z | zeta | $\xi$, $\Xi$ | xi | $\chi$, X | chi |
| $\eta$, H | eta | $o$, O | omicron | $\psi$, $\Psi$ | psi |
| $\theta$ / $\vartheta$, $\Theta$ | theta | $\pi$, $\Pi$ | pi | $\omega$, $\Omega$ | omega |

The variant forms are distinct symbols. In the texts, $\varepsilon$ is the Levi-Civita symbol (or a small parameter), and $\epsilon$ the Levi-Civita tensor or a family parameter. $\varphi$ is an azimuth or a chart map, and $\phi$ a scalar field.
