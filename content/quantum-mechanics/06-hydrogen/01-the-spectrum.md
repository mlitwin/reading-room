---
title: The spectrum
---

## Separation

For $H = \frac{\hat p^2}{2\mu} - \frac{e^2}{r}$ the potential is rotation-invariant, so $H$ commutes with $L^2$ and $L_Z$ ([chapter 5](../05-angular-momentum/01-orbital-angular-momentum.md)), and eigenfunctions separate as $\psi = R(r)\, Y_\ell^m(\theta, \varphi)$. With $\hat p^2 = -\hbar^2\nabla^2$ and the Laplacian of flat space in spherical coordinates, whose angular part is $\Delta_{S^2}/r^2$, the radial equation is
$$\begin{aligned} &-\frac{\hbar^2}{2\mu}\, \frac{1}{r^2}\, \frac{d}{dr}\Bigl(r^2\, \frac{dR}{dr}\Bigr) \\ &\quad + \Bigl(\frac{\hbar^2\, \ell(\ell + 1)}{2\mu r^2} - \frac{e^2}{r}\Bigr) R = E\, R. \end{aligned}$$
The bracket is an effective potential: the Coulomb attraction plus the centrifugal barrier, as in the classical reduction of Kepler to one dimension, with $\lvert\tens{L}\rvert^2$ replaced by $\hbar^2\ell(\ell + 1)$.

## The energies

Normalizable solutions with $E < 0$ exist only for
$$\fml{hydrogen-energies}{E_n = -\frac{\mu e^4}{2\hbar^2 n^2} = -\frac{e^2}{2a_0\, n^2},}$$
with $n = 1, 2, 3, \ldots$ and $\ell = 0, 1, \ldots, n - 1$. The Bohr radius $a_0 = \hbar^2/\mu e^2$ is about $0.53 \times 10^{-10}$ m, and $E_1 \approx -13.6$ eV. The energy depends on $n$ alone, so the level $n$ holds $\sum_{\ell=0}^{n-1} (2\ell + 1) = n^2$ states (twice that with the electron's spin). Rotation symmetry accounts only for the $2\ell + 1$ values of $m$; the rest is the [hidden symmetry](02-hidden-symmetry.md).

The ground state and the first excited radial functions are
$$\psi_{100} = \frac{e^{-r/a_0}}{\sqrt{\pi a_0^3}},$$
$$R_{21} \propto r\, e^{-r/2a_0}.$$
The ground state is spherically symmetric, with $\ell = 0$: zero angular momentum, which no classical bound orbit has. Its mean radius is $\langle r\rangle = \tfrac32 a_0$.

## Stability

Classically the electron of an atom radiates, loses energy, and spirals into the nucleus in about $10^{-11}$ s; the Kepler energy $-e^2/2a$ has no lower bound as the orbit shrinks. Quantum mechanically there is a lowest energy, $E_1$. A rough version of the reason: confining the electron within $r$ costs kinetic energy of order $\hbar^2/\mu r^2$ by the [uncertainty relation](../01-states-and-observables/03-uncertainty.md), while the Coulomb energy gains only $e^2/r$, so the total is least at $r \sim a_0$.

**Classically.** The Kepler orbits of energy $E$ have semi-major axis $a = e^2/2\lvert E\rvert$ and any eccentricity. The quantum levels sit at $a = n^2 a_0$, the sizes of Bohr's orbits, which his 1913 model obtained by quantizing the angular momentum in units of $\hbar$; the old quantum theory got the energies right and the angular momenta wrong ($\ell$ runs to $n - 1$, not $n$).
