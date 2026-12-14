#!/usr/bin/env python3
"""Drop paradigm cells the original Whitaker's Words seed invented.

The June seed generated third-declension alternates in -is for every noun:
an i-stem accusative plural on consonant stems (lux: acc. pl. lucis beside
luces) and an -is nominative/vocative plural on i-stems (mons: nom. pl. montis
beside montes). Neither is a form a reader should see highlighted: the
consonant-stem one is unattested, the i-stem nominative archaic to the point
of misleading (A&G §77 gives -īs for the accusative only). Concordance C15
surfaced them by asking tokens to list every cell their surface fills.

Rules, over the shared lexicon and every book's vocabulary/ overlay:
  - nouns, nom./voc. pl.: drop X-is where X-es is the same cell's other form;
  - nouns, acc. pl.: the same, but only for consonant stems (no gen. pl. in
    -ium), since the i-stem accusative in -īs is standard;
  - a few hand-listed cells (EXPLICIT) that the rules don't reach.

Idempotent. Re-run manuscript-md + build afterwards (make build), and
macronize_forms.py if any token's parses change.

    python3 site/latin/prune_spurious_cells.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEXICON = ROOT / "content" / "_language" / "latin" / "lexicon.json"

# card id -> {cell: forms to drop | None to drop the cell}
EXPLICIT = {
    # vīs: plural is vīrēs (acc. also vīrīs); bare "vis" as a plural is
    # Lucretian at most.
    "vis_n": {"nom.pl": ["vis"], "voc.pl": ["vis"], "acc.pl": ["vis"]},
    # pōns is abl. ponte; "ponti" made Met. 1.292 (licentia ponti, of the sea)
    # read as the bridge.
    "pons_n": {"abl.sg": ["ponti"]},
    # nefās is indeclinable and used only as nom./acc. (and in exclamation).
    "nefas_n": {"gen.sg": None, "dat.sg": None, "abl.sg": None},
    # A god's name has no plural (marked defective below, like aeas_n).
    "Phoebus_n": {c: None for c in ("nom.pl", "gen.pl", "dat.pl", "acc.pl", "abl.pl", "voc.pl")},
}
SINGULAR_ONLY = {"Phoebus_n"}
# tot / totidem: indeclinable, "so many" — plural only.
PLURAL_ONLY = {"tot_adj", "totidem_adj"}


def forms(v):
    return v if isinstance(v, list) else [v]


def drop(cells, key, bad):
    keep = [f for f in forms(cells[key]) if f not in bad]
    if len(keep) == len(forms(cells[key])):
        return False
    cells[key] = keep[0] if len(keep) == 1 else keep
    return True


def prune(card):
    """Prune one card in place; returns the cells it changed."""
    cells = (card.get("paradigm") or {}).get("cells")
    if not cells:
        return []
    changed = []
    if card.get("pos") == "noun":
        gen_pl = [f for k, v in cells.items() if k.split(".")[:2] == ["gen", "pl"] for f in forms(v)]
        consonant = gen_pl and not any(f.endswith("ium") for f in gen_pl)
        for key, v in list(cells.items()):
            case, num = (key.split(".") + [""])[:2]
            if num != "pl" or case not in ("nom", "voc", "acc"):
                continue
            if case == "acc" and not consonant:
                continue
            fs = forms(v)
            bad = [f for f in fs if f.endswith("is") and f[:-2] + "es" in fs]
            if bad and drop(cells, key, bad):
                changed.append(key)
    for key, bad in EXPLICIT.get(card["id"], {}).items():
        if key not in cells:
            continue
        if bad is None:
            del cells[key]
            changed.append(key)
        elif drop(cells, key, bad):
            changed.append(key)
    if card["id"] in SINGULAR_ONLY and not card.get("defective"):
        card["defective"] = True
        card["paradigm"]["cols"] = [c for c in card["paradigm"]["cols"] if c != "pl"]
        changed.append("defective")
    if card["id"] in PLURAL_ONLY:
        for key in [k for k in cells if ".sg" in k]:
            del cells[key]
            changed.append(key)
        p = card["paradigm"]
        p["cols"] = [c for c in p["cols"] if not c.startswith("sg")]
    return changed


def main():
    total = 0
    lex = json.loads(LEXICON.read_text())
    for card in lex["lemmata"]:
        if c := prune(card):
            total += 1
            print(f"{card['id']}: {', '.join(c)}")
    LEXICON.write_text(json.dumps(lex, indent=2, ensure_ascii=False) + "\n")
    for path in sorted(ROOT.glob("content/*/vocabulary/*.json")):
        card = json.loads(path.read_text())
        if c := prune(card):
            total += 1
            print(f"{path.relative_to(ROOT)}: {', '.join(c)}")
            path.write_text(json.dumps(card, indent=2, ensure_ascii=False) + "\n")
    print(f"{total} cards pruned")


if __name__ == "__main__":
    main()
