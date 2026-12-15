import os
import sys
import unittest

import sympy as sp

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import geometry as G  # noqa: E402


class GeometryTests(unittest.TestCase):
    def test_flat_plane_in_polar_coordinates(self):
        r, ph = sp.symbols("r varphi", positive=True)
        g = sp.diag(1, r ** 2)
        gam = G.christoffel(g, [r, ph])
        self.assertEqual(gam[0][1][1], -r)
        self.assertEqual(gam[1][0][1], 1 / r)
        self.assertEqual(G.gaussian_curvature(g, [r, ph]), 0)

    def test_round_sphere(self):
        th, ph = sp.symbols("theta varphi")
        g = sp.diag(1, sp.sin(th) ** 2)
        self.assertEqual(G.gaussian_curvature(g, [th, ph]), 1)

    def test_sign_convention(self):
        # The sphere has positive curvature in this convention: R^theta_{phi theta phi} = sin^2 theta > 0.
        th, ph = sp.symbols("theta varphi")
        g = sp.diag(1, sp.sin(th) ** 2)
        riem = G.riemann(G.christoffel(g, [th, ph]), [th, ph])
        self.assertTrue(G.same(riem[0][1][0][1], sp.sin(th) ** 2))

    def test_same_is_seeded(self):
        x = sp.Symbol("x")
        self.assertTrue(G.same(sp.sin(x) ** 2 + sp.cos(x) ** 2, 1))
        self.assertFalse(G.same(x, x + 1))


if __name__ == "__main__":
    unittest.main()
