#!/usr/bin/env python3
"""Make each token reading's parse list name every cell its surface fills.

A reading's parses are every paradigm cell the surface could fill, not the
one the passage wants (site/generator/build.js, renderLatinSpans); the card
highlights each one. Concordance C15 checks this. For every word token in
every manuscript.latin.json, and every reading it offers (lemma_id + parses,
and each chunk of __data_matches):

  - parses naming a cell the card no longer has (pruned by
    prune_spurious_cells.py) are dropped, judged against the glossary the
    last commit built (--old-glossary);
  - when the reading misses any non-vocative cell, every missing cell is
    appended (vocatives too, so the list is whole). Readings missing only a
    vocative are left alone, as C15 leaves them.

Invariant cross-tags (adv on a conj, num on a numeral adverb) are not cells
and are kept. Reads the built glossary, so run `node build.js` in
site/generator first; then make build, and macronize_forms.py.

    python3 site/latin/fill_parse_gaps.py [--old-glossary PATH]
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GLOSSARY = ROOT / "docs" / "assets" / "latin-glossary.json"
INVARIANT = {"adv", "prep", "conj", "interj", "enclit", "num"}
# Indeclinables the editors tagged as adverbs: tot/totidem are adjectives
# (plural-only grids), so their cells replace the tag.
ADV_ON_ADJ = {"tot_adj", "totidem_adj"}


def is_voc(p):
    return re.match(r"^(?:[a-z]+\.)?voc\.", p) is not None


def ungendered(p):
    return re.sub(r"\.(masc|fem|neut)$", "", p)


def fix(lid, parses, surface, new, old):
    """The reading's corrected parse list."""
    cells = new.get(surface, {}).get(lid)
    if not cells or "alt" in cells or "alt" in parses:
        return parses
    was = old.get(surface, {}).get(lid) or []
    out = [p for p in parses if p in cells or p not in was]
    if lid in ADV_ON_ADJ:
        out = [p for p in out if p != "adv"]
    have = set(out) | {ungendered(p) for p in out}
    missing = [p for p in cells if p not in INVARIANT and p not in have and ungendered(p) not in have]
    if any(not is_voc(p) for p in missing):
        out += missing
    return out


def load_glossary(text):
    entries = json.loads(text)["entries"]
    return {s: {c["lemma_id"]: c["parses"] for c in e["candidates"]} for s, e in entries.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--old-glossary", help="glossary JSON before pruning (default: HEAD's built one)")
    args = ap.parse_args()
    new = load_glossary(GLOSSARY.read_text())
    old_text = (Path(args.old_glossary).read_text() if args.old_glossary else
                subprocess.run(["git", "show", "HEAD:docs/assets/latin-glossary.json"], cwd=ROOT,
                               capture_output=True, text=True, check=True).stdout)
    old = load_glossary(old_text)
    for ms in sorted(ROOT.glob("content/*/manuscript.latin.json")):
        doc = json.loads(ms.read_text())
        changed = 0
        for line in doc["lines"]:
            for t in line["tokens"]:
                if t.get("kind") != "word":
                    continue
                s = t["surface"].lower().replace("j", "i").replace("v", "u")
                before = json.dumps(t)
                if t.get("lemma_id"):
                    t["parses"] = fix(t["lemma_id"], t.get("parses", []), s, new, old)
                if t.get("__data_matches"):
                    chunks = []
                    for ch in t["__data_matches"].split(";"):
                        lid, sep, ps = ch.partition(":")
                        if sep:
                            ps = ",".join(fix(lid, [p for p in ps.split(",") if p], s, new, old))
                        chunks.append(f"{lid}{sep}{ps}")
                    t["__data_matches"] = ";".join(chunks)
                if json.dumps(t) != before:
                    changed += 1
        ms.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
        print(f"{ms.parent.name}: {changed} tokens")


if __name__ == "__main__":
    main()
