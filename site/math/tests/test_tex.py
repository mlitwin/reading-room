import os
import sys
import unittest

import sympy as sp

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import tex  # noqa: E402

th, ph, r, M = sp.symbols("theta varphi r M")


class TexTests(unittest.TestCase):
    def eq(self, s, want):
        self.assertEqual(sp.simplify(tex.parse(s) - want), 0, s)

    def test_trig_and_products(self):
        self.eq(r"-\sin\theta\cos\theta", -sp.sin(th) * sp.cos(th))
        self.eq(r"\sin^2\theta", sp.sin(th) ** 2)
        self.eq(r"\cot\theta", sp.cot(th))
        self.eq(r"1/\sin^2\theta", 1 / sp.sin(th) ** 2)

    def test_fractions_powers_parens(self):
        self.eq(r"\left(1 - \frac{2M}{r}\right)^{-1}", 1 / (1 - 2 * M / r))
        self.eq(r"-\frac{M}{r} + \frac{L^2}{2 r^2}", -M / r + sp.Symbol("L") ** 2 / (2 * r ** 2))
        self.eq(r"4\pi\rho", 4 * sp.pi * sp.Symbol("rho"))
        self.eq(r"\tfrac12 x", x_half := sp.Symbol("x") / 2)
        self.eq(r"\frac{1}{2} x", x_half)

    def test_slash_takes_the_juxtaposed_product(self):
        hbar, sigma = sp.symbols("hbar sigma")
        self.eq(r"\hbar / 2\sigma", hbar / (2 * sigma))
        self.eq(r"1/r", 1 / r)
        self.eq(r"2\pi E/\omega", 2 * sp.pi * sp.Symbol("E") / sp.Symbol("omega"))

    def test_names(self):
        self.eq(r"\dot\varphi^2", sp.Symbol("dot_varphi") ** 2)
        self.eq(r"h_{00}", sp.Symbol("h_00"))
        self.eq(r"\alpha\sin^3\tilde\theta", sp.Symbol("alpha") * sp.sin(sp.Symbol("tilde_theta")) ** 3)

    def test_bold_is_its_own_symbol(self):
        self.assertEqual(tex.parse(r"\tens{G}"), sp.Symbol("bold_G"))
        self.assertNotEqual(tex.parse(r"\tens{G}"), sp.Symbol("G"))

    def test_unknown_is_an_error(self):
        with self.assertRaises(tex.TexError):
            tex.parse(r"\partial_\mu f")


if __name__ == "__main__":
    unittest.main()
