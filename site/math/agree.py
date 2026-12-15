"""Renderings of one formula card that must agree (formulas.json, "agree").

    { "renderings": ["With G, c", "G = c = 1"], "substitute": {"M": "\\\\frac{GM}{c^2}", "t": "c t"} }
        the two renderings, each read as lhs - rhs, agree up to a non-zero
        constant once the substitution is made in the second. For units, the
        substitution is the conversion out of geometrized units (M -> GM/c^2,
        t -> ct), not G = c = 1, which would hide every power of c;
    { "chain": "Energies", "substitute": {"a_0": "\\\\frac{\\\\hbar^2}{\\\\mu e^2}"} }
        every side of a chain a = b = c is equal, after the substitution (a
        leading bare symbol, the name being defined, is skipped).

This is the part of the LaTeX round trip (C3 in the plan) that tex.py can
read: scalar equations. Index, bra-ket and integral notation are out of its
reach by design.
"""

import json
import os

import sympy as sp

import geometry as G
import tex

FORMULAS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "content", "_language", "math", "formulas.json")


def _sides(t):
    """Split a rendering at its top-level = signs (ignoring trailing statements after a comma)."""
    depth, parts, cur = 0, [], ""
    for ch in t:
        depth += {"{": 1, "}": -1}.get(ch, 0)
        if ch == "=" and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    return [p.strip().rstrip(",.").strip() for p in parts]


def _subs(sub):
    return {sp.Symbol(k): tex.parse(v) for k, v in (sub or {}).items()}


def _difference(t, sub):
    a, b = _sides(t)[:2]
    return sp.simplify((tex.parse(a) - tex.parse(b)).subs(_subs(sub)))


def proportional(d1, d2):
    if G.same(d1, 0) and G.same(d2, 0):
        return True
    if G.same(d2, 0) or G.same(d1, 0):
        return False
    ratio = sp.simplify(d1 / d2)
    return not ratio.free_symbols and ratio != 0


def run():
    cards = json.load(open(FORMULAS, encoding="utf-8"))
    failures, count = 0, 0
    for fid, card in cards.items():
        if fid.startswith("_"):
            continue
        by_label = {r["label"]: r["tex"] for r in card["renderings"]}
        for a in card.get("agree", []):
            count += 1
            name = f"{fid}: " + (" ~ ".join(a["renderings"]) if "renderings" in a else f"chain {a['chain']}")
            try:
                if "renderings" in a:
                    first, second = a["renderings"]
                    ok = proportional(_difference(by_label[first], None), _difference(by_label[second], a.get("substitute")))
                else:
                    sides = [tex.parse(p).subs(_subs(a.get("substitute"))) for p in _sides(by_label[a["chain"]])]
                    if isinstance(sides[0], sp.Symbol):
                        sides = sides[1:]  # E_n = …: the name, not a value
                    ok = all(G.same(sides[0], s_) for s_ in sides[1:])
                if not ok:
                    raise AssertionError("the renderings don't agree")
                print(f"  ✓ agree {name}")
            except Exception as e:  # report and continue
                failures += 1
                print(f"  ✗ agree {name}: {e}")
    print(f"{count - failures}/{count} rendering agreements hold")
    return failures
