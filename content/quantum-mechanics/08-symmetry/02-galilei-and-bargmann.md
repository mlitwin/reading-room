---
title: Galilei and Bargmann
---

## A boost acts with a phase

A Galilean boost by velocity $\tens{v}$ takes a solution of the free Schrödinger equation to another solution, but not by relabelling coordinates alone:
$$\fml{galilean-boost}{\psi'(\tens{x}, t) = e^{i\Theta/\hbar}\, \psi(\tens{x} - \tens{v}t, t),}$$
$$\fml{galilean-boost}{\Theta = m\, \tens{v}\cdot\tens{x} - \tfrac12\, m\lvert\tens{v}\rvert^2 t.}$$
The phase is needed: it adds $m\tens{v}$ to every momentum, as a boost should. Applied to a plane wave of momentum $\tens{p}$, it returns the plane wave of momentum $\tens{p} + m\tens{v}$.

The phase depends on $\tens{x}$ and $t$, so boosts and translations compose only up to phases: a projective representation of the Galilei group. Its generators are the momentum $\tens{P}$ and the boost $\tens{K} = m\tens{q} - \tens{p}\, t$, and they fail to commute by a multiple of the identity:
$$\fml{galilean-boost}{[K_X, P_X] = i\hbar\, m,}$$
and likewise for the $Y$ and $Z$ components, while different components commute. The mass is a **central charge**: the [Lie algebra](note:lie-algebra) of the symmetries is the Galilei algebra extended by $m$, and the group is its central extension, the Bargmann group (Bargmann, 1954).

## Mass superselection

A consequence: states of different total mass can't be superposed meaningfully. Under a sequence of boosts and translations that returns to the identity, a state of mass $m$ acquires a phase proportional to $m$, so a superposition of two masses would change its relative phase under a symmetry that should do nothing. Non-relativistic quantum mechanics therefore splits into sectors of fixed mass. Relativity removes the paradox: the Poincaré group has no such central extension, and mass is an eigenvalue of a Casimir operator, not a central charge.

## The Eisenhart coordinate

The boost phase has met us before. In the [Eisenhart lift](../../tensor-calculus-on-manifolds/15-general-relativity/05-newton-cartan.md#one-dimension-up-the-eisenhart-lift) of Newtonian mechanics, a Galilean boost is an [isometry](note:isometry) only if the extra coordinate $s$ shifts too, by $s \to s - m\tens{v}\cdot\tens{q} - \tfrac12 m\lvert\tens{v}\rvert^2 t$. Written in the new coordinates $\tens{x} = \tens{q} + \tens{v}t$, the shift is $-\bigl(m\tens{v}\cdot\tens{x} - \tfrac12 m\lvert\tens{v}\rvert^2 t\bigr) = -\Theta$: the wave function's phase $\Theta/\hbar$ is $-1/\hbar$ times it. The extra dimension of the lift records the action, and the wave function's phase is the action over $\hbar$: the Bargmann group is the symmetry group of the lifted [metric](note:metric), and the quantum phase is the motion in its fifth coordinate.

**Classically.** The Noether charges already show the central term: $\{K_X, P_X\} = m$, because a boost is a symmetry of the Lagrangian only up to a total derivative, a [quasi-symmetry](../../tensor-calculus-on-manifolds/12-symmetry-and-noether/01-noethers-theorem.md#symmetries-as-flows). Classically it is harmless. Quantum mechanically it becomes a phase that forbids superposing different masses.
