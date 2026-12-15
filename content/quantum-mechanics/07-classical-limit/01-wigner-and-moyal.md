---
title: The Wigner function and the Moyal bracket
---

## A state on phase space

For a particle on the line, the **Wigner function** of a state $\psi$ is
$$\fml{wigner-function}{W(q, p) = \frac{1}{2\pi\hbar} \int \bar\psi_+\, \psi_-\, e^{ipy/\hbar}\, dy,}$$
where $\psi_\pm = \psi(q \pm y/2)$. It is real, and its marginals are the two probability densities of the [Born rule](note:self-adjoint-operator):
$$\int W\, dp = \lvert\psi(q)\rvert^2,$$
$$\int W\, dq = \lvert\tilde\psi(p)\rvert^2.$$
Expectation values of Weyl-ordered observables are phase-space averages, $\langle\hat f\rangle = \iint f\, W\, dq\, dp$. So $W$ behaves like a probability density on phase space, except that it can be negative.

For the oscillator's ground state, $\psi_0 \propto e^{-q^2/2\ell_0^2}$ ([chapter 4](../04-harmonic-oscillator/01-ladder-operators.md)), it is a Gaussian on phase space,
$$W_0(q, p) = \frac{1}{\pi\hbar}\, \exp\Bigl(-\frac{q^2}{\ell_0^2} - \frac{\ell_0^2\, p^2}{\hbar^2}\Bigr),$$
positive, and occupying an area of order $\hbar$. For the first excited state, $W_1(0, 0) = -1/\pi\hbar$: negative at the origin. A pure state's Wigner function is everywhere non-negative only if the state is Gaussian (Hudson's theorem), and the negative regions are a signature of interference with no classical counterpart.

## The Moyal bracket

The state evolves on phase space by
$$\partial_t W = \{\!\{H, W\}\!\},$$
$$\{\!\{f, g\}\!\} = \{f, g\} + O(\hbar^2),$$
where the **Moyal bracket** is the [Poisson bracket](note:poisson-bracket) followed by an expansion in $\hbar^2$ involving higher derivatives: in full, $\{\!\{f, g\}\!\} = \tfrac{2}{\hbar}\, f \sin\bigl(\tfrac{\hbar}{2}(\overleftarrow{\partial_q}\overrightarrow{\partial_p} - \overleftarrow{\partial_p}\overrightarrow{\partial_q})\bigr)\, g$. As $\hbar \to 0$ this is the Liouville equation, $\partial_t\rho = \{H, \rho\}$. When $H$ is at most quadratic in $q$ and $p$, the correction terms vanish and $W$ moves along the classical [flow](note:flow) exactly: the oscillator's coherent states are the ground-state Gaussian carried around its orbits ([chapter 4](../04-harmonic-oscillator/02-coherent-states.md)).

The Moyal bracket is the bracket that Dirac's rule wanted. The map from operators to Weyl symbols turns the [commutator](note:commutator) into it exactly, $\tfrac{1}{i\hbar}[\hat f, \hat g] \mapsto \{\!\{f, g\}\!\}$, and [Groenewold–van Hove](../03-canonical-quantization/02-what-quantization-cannot-do.md) is the statement that the Moyal bracket is not the Poisson bracket.

**Classically.** A probability density $\rho \ge 0$ on phase space, moving by Liouville. The Wigner function is the closest quantum analogue, and its failure to be non-negative is exactly where the analogy breaks.
