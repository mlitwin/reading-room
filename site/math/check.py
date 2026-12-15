#!/usr/bin/env python3
"""Run the instance checks (instances.py) against the texts.

    make math-check        # all checks
    make math-check ONLY=sphere-riemann

Exit status 1 when a check fails: the page lost its snippet, the expected
LaTeX doesn't parse, or the recomputed value differs.
"""

import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
CONTENT = os.path.join(HERE, "..", "..", "content")

import agree  # noqa: E402
import geometry as G  # noqa: E402
import instances  # noqa: E402
import tex  # noqa: E402


LINK = re.compile(r"\[([^\]\n]*)\]\((?:note|conv|guide):[a-z0-9-]+\)")

STOPS = ("$", ",", r"\qquad", r"\quad", r"\text", "\\\\", r"\end", "\n")


def read_value(page, anchor):
    """The value on the page right after the anchor: up to the end of the
    formula or statement (at brace depth 0), without a final period."""
    i = page.index(anchor) + len(anchor)
    depth = 0
    j = i
    while j < len(page):
        c = page[j]
        if depth == 0 and any(page.startswith(s, j) for s in STOPS):
            break
        if c == "\\":
            j += 2
            continue
        if c == "}" and depth == 0:
            break  # the end of an enclosing group, such as \fml{…}{…}
        depth += {"{": 1, "}": -1}.get(c, 0)
        j += 1
    return page[i:j].strip().rstrip(".").strip()


def run(only=None):
    failures = 0
    checks = [c for c in instances.CHECKS if not only or c.id == only]
    for c in checks:
        try:
            with open(os.path.join(CONTENT, c.page), encoding="utf-8") as f:
                page = f.read()
            # Anchors are prose; a link's markup ([term](note:key)) isn't part of it.
            page = LINK.sub(r"\1", page)
            # In a JSON page TeX is stored escaped; anchors are written as plain TeX.
            anchor = json.dumps(c.snippet)[1:-1] if c.page.endswith(".json") else c.snippet
            n = page.count(anchor)
            if n != 1:
                raise AssertionError(f"anchor found {n} times on the page (it must be once; edited?): {c.snippet!r}")
            if c.expect is None:
                value = read_value(page, c.snippet)
            else:
                if c.expect not in c.snippet and not c.note:
                    raise AssertionError(f"expect is not in the anchor and has no note: {c.expect!r}")
                value = c.expect
            want = tex.parse(value, c.symbols() if callable(c.symbols) else c.symbols)

            got = c.compute()
            if not G.same(got, want):
                raise AssertionError(f"page says {value!r} = {want}, recomputed {got}")
            print(f"  ✓ {c.id}")
        except Exception as e:  # report every failure, then exit 1
            failures += 1
            print(f"  ✗ {c.id} ({c.page}): {e}")
    print(f"{len(checks) - failures}/{len(checks)} checks pass")
    return failures


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--only")
    args = ap.parse_args()
    failed = run(args.only)
    if not args.only:
        failed += agree.run()
    sys.exit(1 if failed else 0)
