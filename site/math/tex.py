"""The house LaTeX, scalar subset, to SymPy.

Enough to read a component or a scalar result off a page: numbers,
symbols (Latin letters and Greek commands, with subscripts and dots as part
of the name), \\frac, powers, products (implicit, \\cdot, \\times), sums,
parentheses, \\sqrt, and the elementary functions, including \\sin^2\\theta
for sin(theta)**2. \\pi is the constant. Anything else is an error, never a
guess: a check that can't read its formula fails loudly.

    parse(r"-\\sin\\theta\\cos\\theta")  ->  -sin(theta)*cos(theta)
    parse(r"\\dot\\varphi^2")            ->  dot_varphi**2
"""

import re
import sympy as sp

SPACING = {r"\,", r"\;", r"\!", r"\:", r"\ ", r"\quad", r"\qquad", "~"}
SIZERS = {r"\left", r"\right", r"\bigl", r"\bigr", r"\Bigl", r"\Bigr", r"\big", r"\Big"}
FUNCTIONS = {
    r"\sin": sp.sin, r"\cos": sp.cos, r"\tan": sp.tan, r"\cot": sp.cot,
    r"\sec": sp.sec, r"\csc": sp.csc, r"\exp": sp.exp, r"\ln": sp.log, r"\log": sp.log,
    r"\sinh": sp.sinh, r"\cosh": sp.cosh, r"\tanh": sp.tanh,
}
GREEK = {
    "alpha", "beta", "gamma", "delta", "epsilon", "varepsilon", "zeta", "eta", "theta", "vartheta",
    "iota", "kappa", "lambda", "mu", "nu", "xi", "rho", "sigma", "tau", "upsilon", "phi", "varphi",
    "chi", "psi", "omega", "Gamma", "Delta", "Theta", "Lambda", "Xi", "Sigma", "Phi", "Psi", "Omega",
    "hbar", "ell",
    # Operators read as opaque symbols, for algebraic agreement only:
    # nabla^2 Phi is the symbol nabla squared times Phi.
    "nabla",
}
ACCENTS = {r"\dot": "dot", r"\ddot": "ddot", r"\tilde": "tilde", r"\hat": "hat", r"\bar": "bar"}


class TexError(ValueError):
    pass


def tokenize(tex):
    out = []
    i = 0
    while i < len(tex):
        c = tex[i]
        if c.isspace():
            i += 1
            continue
        if c == "\\":
            m = re.match(r"\\([A-Za-z]+|.)", tex[i:])
            tok = m.group(0)
            i += len(tok)
            if tok not in SPACING and tok not in SIZERS:
                out.append(tok)
            continue
        if c.isdigit():
            m = re.match(r"\d+(\.\d+)?", tex[i:])
            out.append(m.group(0))
            i += len(m.group(0))
            continue
        if c == "~":
            i += 1
            continue
        out.append(c)
        i += 1
    return out


class Parser:
    def __init__(self, tex, symbols=None):
        self.toks = tokenize(tex)
        self.p = 0
        self.symbols = symbols or {}
        self.tex = tex

    def peek(self):
        return self.toks[self.p] if self.p < len(self.toks) else None

    def take(self, want=None):
        t = self.peek()
        if t is None or (want is not None and t != want):
            raise TexError(f"expected {want!r}, got {t!r} in {self.tex!r}")
        self.p += 1
        return t

    def parse(self):
        e = self.expr()
        if self.peek() is not None:
            raise TexError(f"unexpected {self.peek()!r} in {self.tex!r}")
        return e

    def expr(self):
        if self.peek() in ("+", "-"):
            sign = -1 if self.take() == "-" else 1
            e = sign * self.term()
        else:
            e = self.term()
        while self.peek() in ("+", "-"):
            op = self.take()
            t = self.term()
            e = e + t if op == "+" else e - t
        return e

    def term(self):
        e = self.power()
        while True:
            t = self.peek()
            if t in (r"\cdot", r"\times"):
                self.take()
                e = e * self.power()
            elif t == "/":
                # Physics reads a/bc as a/(bc): the divisor is every factor
                # juxtaposed after the slash.
                self.take()
                d = self.power()
                while self.peek() is not None and self.peek() not in ("+", "-", ")", "}", "]", "=", ",", "/", r"\cdot", r"\times"):
                    d = d * self.power()
                e = e / d
            elif t is not None and t not in ("+", "-", ")", "}", "]", "=", ","):
                e = e * self.power()
            else:
                return e

    def power(self):
        base = self.atom()
        while self.peek() == "^":
            self.take()
            base = base ** self.group_or_atom()
        return base

    def group_or_atom(self):
        if self.peek() == "{":
            self.take("{")
            e = self.expr()
            self.take("}")
            return e
        return self.atom(allow_power=False)

    def frac_arg(self):
        """An unbraced argument is one character: \tfrac12 is 1/2."""
        t = self.peek()
        if t is not None and re.fullmatch(r"\d{2,}", t):
            self.toks[self.p] = t[1:]
            return sp.Rational(t[0])
        return self.group_or_atom()

    def name(self):
        """A symbol's name: a letter or Greek command, its accents and subscript."""
        t = self.take()
        if t in ACCENTS:
            inner = self.name_from_group()
            return f"{ACCENTS[t]}_{inner}"
        if t.startswith("\\") and t[1:] in GREEK:
            n = t[1:]
        elif re.fullmatch(r"[A-Za-z]", t):
            n = t
        else:
            raise TexError(f"not a symbol: {t!r} in {self.tex!r}")
        if self.peek() == "_":
            self.take()
            n += "_" + self.raw_group()
        return n

    def name_from_group(self):
        if self.peek() == "{":
            self.take("{")
            n = self.name()
            self.take("}")
            return n
        return self.name()

    def raw_group(self):
        if self.peek() == "{":
            self.take("{")
            parts = []
            while self.peek() != "}":
                t = self.take()
                parts.append(t.lstrip("\\"))
            self.take("}")
            return "".join(parts)
        return self.take().lstrip("\\")

    def atom(self, allow_power=True):
        t = self.peek()
        if t is None:
            raise TexError(f"unexpected end of {self.tex!r}")
        if re.fullmatch(r"\d+(\.\d+)?", t):
            self.take()
            return sp.Rational(t)
        if t in ("(", "[", "{"):
            close = {"(": ")", "[": "]", "{": "}"}[t]
            self.take()
            e = self.expr()
            self.take(close)
            return e
        if t in (r"\frac", r"\tfrac", r"\dfrac"):
            self.take()
            num = self.frac_arg()
            den = self.frac_arg()
            return num / den
        if t == r"\sqrt":
            self.take()
            return sp.sqrt(self.group_or_atom())
        if t == r"\pi":
            self.take()
            return sp.pi
        if t in FUNCTIONS:
            self.take()
            f = FUNCTIONS[t]
            exponent = None
            if self.peek() == "^":  # \sin^2\theta
                self.take()
                exponent = self.group_or_atom()
            if self.peek() == "(":
                self.take("(")
                arg = self.expr()
                self.take(")")
            else:
                arg = self.power()
            v = f(arg)
            return v ** exponent if exponent is not None else v
        if t in (r"\tens", r"\boldsymbol"):
            # A bold (index-free) object is its own symbol: bold_G is not Newton's G.
            self.take()
            self.take("{")
            n = "bold_" + self.name()
            self.take("}")
            return self.symbols.get(n) or sp.Symbol(n)
        n = self.name()
        return self.symbols.get(n) or sp.Symbol(n)


def parse(tex, symbols=None):
    """Parse a scalar LaTeX expression. `symbols` maps names to SymPy objects
    (so `\\Phi` can be a function of x, y, z where a check needs it)."""
    return Parser(tex, symbols).parse()
