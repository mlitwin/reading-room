#!/usr/bin/env python3
"""Comparative and superlative grids (comp.*, superl.*) for adjective cards.

A comparative declines as a third-declension adjective of one ending
(fēcundior, fēcundius, fēcundiōris…), a superlative as one of the first and
second (fēcundissimus, -a, -um). Both are regular from their nominative, so a
card's grids follow from two head forms: Wiktionary's (the headword line's
comparative and superlative: capācior, capācissimus; maior, maximus), else
built on the positive's stem (fēcundus → fēcundior; ārdēns → ārdentior).
DEGREE_HEADS gives the ones neither source has; IRREGULAR the grids no rule
makes (multus: plūs, plūris, plūrēs).

The card's cells are unmarked, like every card; macronize_forms.py asks this
module for the macronized form of a comp./superl. parse, for the popover's
pronunciation.

    python3 site/latin/degree_forms.py ID [ID …] [--dry-run]

adds the grids a card lacks (a grid the card already has is kept) and drops
alt_forms the new cells now hold. Then retag the tokens (C15 wants every cell
a surface fills; C16 a cell, not an alt form) and rebuild.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from wiktionary_extract import strip_marks  # noqa: E402
from wiktionary_lookup import lookup, norm  # noqa: E402

ROOT = HERE.parents[1]
LEXICON = ROOT / "content" / "_language" / "latin" / "lexicon.json"

GENDERS = ("masc", "fem", "neut")

# Comparative endings after the stem (the nominative less -or).
COMP = {
    "nom.sg": ("or", "or", "us"), "voc.sg": ("or", "or", "us"),
    "gen.sg": ("ōris",) * 3, "dat.sg": ("ōrī",) * 3,
    "acc.sg": ("ōrem", "ōrem", "us"), "abl.sg": ("ōre",) * 3,
    "nom.pl": ("ōrēs", "ōrēs", "ōra"), "voc.pl": ("ōrēs", "ōrēs", "ōra"),
    "gen.pl": ("ōrum",) * 3, "dat.pl": ("ōribus",) * 3,
    "acc.pl": ("ōrēs", "ōrēs", "ōra"), "abl.pl": ("ōribus",) * 3,
}
# Superlative endings after the stem (the nominative less -us).
SUPERL = {
    "nom.sg": ("us", "a", "um"), "voc.sg": ("e", "a", "um"),
    "gen.sg": ("ī", "ae", "ī"), "dat.sg": ("ō", "ae", "ō"),
    "acc.sg": ("um", "am", "um"), "abl.sg": ("ō", "ā", "ō"),
    "nom.pl": ("ī", "ae", "a"), "voc.pl": ("ī", "ae", "a"),
    "gen.pl": ("ōrum", "ārum", "ōrum"), "dat.pl": ("īs",) * 3,
    "acc.pl": ("ōs", "ās", "a"), "abl.pl": ("īs",) * 3,
}

# Heads Wiktionary doesn't give and the positive's stem doesn't make.
DEGREE_HEADS = {
    "senex_n": ("senior", None),
}

# Grids no rule makes: multus's comparative is plūs (neuter singular, a noun
# of quantity) and plūrēs, plūra in the plural.
IRREGULAR = {
    "multus_pron": {
        "comp.nom.sg.neut": "plūs", "comp.acc.sg.neut": "plūs", "comp.gen.sg.neut": "plūris",
        "comp.abl.sg.neut": "plūre",
        **{f"comp.{c}.pl.{g}": "plūrēs" for c in ("nom", "acc", "voc") for g in ("masc", "fem")},
        **{f"comp.{c}.pl.neut": "plūra" for c in ("nom", "acc", "voc")},
        **{f"comp.gen.pl.{g}": "plūrium" for g in GENDERS},
        **{f"comp.{c}.pl.{g}": "plūribus" for c in ("dat", "abl") for g in GENDERS},
    },
}


def grid(prefix, head):
    """{comp.nom.sg.masc: 'fēcundior', …} for one degree's head form."""
    endings, cut = (COMP, 2) if prefix == "comp" else (SUPERL, 2)
    stem = head[:-cut]
    return {f"{prefix}.{case}.{g}": stem + e
            for case, ends in endings.items() for g, e in zip(GENDERS, ends)}


def positive_stem(word):
    """The stem degrees are built on, from the macronized positive."""
    for end, repl in (("ēns", "ent"), ("āns", "ant"), ("us", ""), ("is", ""), ("er", "r")):
        if word.endswith(end):
            return word[: -len(end)] + repl
    return None


def heads(card):
    """(comparative, superlative) nominatives, macronized; None where unknown."""
    if card["id"] in DEGREE_HEADS:
        return DEGREE_HEADS[card["id"]]
    comp = superl = None
    positive = card.get("headword")
    for e in lookup(card["lemma"], pos="adj", full=True):
        positive = positive or e["word"]
        # One-word degrees only (not "magis ānxius").
        comp = comp or next((c for c in e.get("comparative", []) if " " not in c), None)
        superl = superl or next((s for s in e.get("superlative", []) if " " not in s), None)
    for e in lookup(card["lemma"], full=True):
        positive = positive or e["word"]
    stem = positive_stem(positive or card["lemma"])
    if stem:
        comp = comp or stem + "ior"
        superl = superl or stem + "issimus"
    return comp, superl


def macronized_grids(card):
    """Every comp./superl. cell the card's degrees have, macronized."""
    out = {}
    comp, superl = heads(card)
    if comp:
        out.update(grid("comp", comp))
    if superl:
        out.update(grid("superl", superl))
    out.update(IRREGULAR.get(card["id"], {}))
    if card["id"] in IRREGULAR:
        out = {k: v for k, v in out.items() if not k.startswith("comp.") or k in IRREGULAR[card["id"]]}
    return out


def macronize(card, surface, parse):
    """The macronized form of `surface` as degree parse `parse`, or None."""
    form = macronized_grids(card).get(parse)
    if form is None and ".voc." in f".{parse}.":
        form = macronized_grids(card).get(parse.replace("voc.", "nom.", 1))
    return form if form and norm(form) == norm(surface) else None


def add_grids(card):
    """Add the card's missing degree cells (unmarked); return how many."""
    cells = card["paradigm"]["cells"]
    have = {k.split(".")[0] for k in cells if k.startswith(("comp.", "superl."))}
    new = {k: strip_marks(v) for k, v in macronized_grids(card).items()
           if k.split(".")[0] not in have and k not in cells}
    cells.update(new)
    if card.get("alt_forms"):
        # Only what the degree grids now hold: an alt form spelled like an
        # older cell (certe, the adverb, beside voc. certe) stays.
        held = {norm(v) for k, v in cells.items() if k.startswith(("comp.", "superl."))}
        card["alt_forms"] = [a for a in card["alt_forms"] if norm(a) not in held]
        if not card["alt_forms"]:
            del card["alt_forms"]
    return len(new)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv
    doc = json.loads(LEXICON.read_text(encoding="utf-8"))
    by_id = {e["id"]: e for e in doc["lemmata"]}
    for cid in args:
        card = by_id.get(cid)
        if not card:
            sys.exit(f"{cid}: no such card")
        comp, superl = heads(card)
        n = add_grids(card)
        print(f"{cid}: +{n} cells ({comp or '—'}, {superl or '—'})")
    if not dry:
        LEXICON.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
