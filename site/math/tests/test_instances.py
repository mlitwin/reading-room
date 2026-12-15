import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import check  # noqa: E402


class InstanceTests(unittest.TestCase):
    def test_value_after_an_anchor(self):
        page = r"so $K = \frac{1}{r^2}.$ and $R = 2$, then"
        self.assertEqual(check.read_value(page, "$K = "), r"\frac{1}{r^2}")
        self.assertEqual(check.read_value(page, "$R = "), "2")
        self.assertEqual(check.read_value(r"$$g = a, \qquad h = b$$", "g = "), "a")
        self.assertEqual(check.read_value("&= x \\\\\n&= y", "&= "), "x")

    def test_every_check_passes(self):
        self.assertEqual(check.run(), 0)


if __name__ == "__main__":
    unittest.main()
