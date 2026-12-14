#!/usr/bin/env python3
"""Repair speech quotation marks in a manuscript against its TEI source.

The Ovid ingest lost the opening quote of every speech that begins a verse
(Magnus prints “quid” que “tibi…; we had quid”que “ tibi…) and left a space
after each opening quote and parenthesis (“ tibi, ( sic stat…). This restores
the marks from the vendored Perseus edition and fixes the spacing:

  - a verse the source opens with “ gets a leading “ punct token;
  - the space token after an opening “, and the space inside a "( " punct,
    are dropped;
  - two marks the source itself prints the wrong way round are corrected
    (SOURCE_FIXES).

Every line's words must match the source line of the same number, and its
sequence of quote marks the source's (after SOURCE_FIXES), or the script
exits non-zero and writes nothing. Word tokens
are untouched, so token ids and concordances don't change. Idempotent.

    python3 site/latin/restore_quotes.py
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANUSCRIPT = ROOT / 'content' / 'ovid-metamorphoses' / 'manuscript.latin.json'
SOURCE = ROOT / 'site' / 'latin' / 'sources' / 'phi0959.phi006.perseus-lat2.xml'
BOOK = '1'
TEI = '{http://www.tei-c.org/ns/1.0}'
QUOTES = '“”'
# line -> (wrong, right, which): misprints in the source edition, not in Ovid;
# `which` is the occurrence to correct (0 = first, -1 = last).
SOURCE_FIXES = {
    222: ('”', '“', 0),    # mox ait ”experiar — an opening quote
    710: ('“', '”', -1),   # manebit!“ — a closing quote
}


def fix_one(text, wrong, right, which):
    i = text.find(wrong) if which == 0 else text.rfind(wrong)
    return text if i < 0 else text[:i] + right + text[i + len(wrong):]


def source_lines():
    tree = ET.parse(SOURCE)
    for div in tree.iter(f'{TEI}div'):
        if div.get('subtype') == 'book' and div.get('n') == BOOK:
            # Verses in a <note> are the apparatus's deleted variants (e.g. the
            # bracketed 1.546), not the text.
            in_notes = {id(l) for note in div.iter(f'{TEI}note') for l in note.iter(f'{TEI}l')}
            out = {}
            for l in div.iter(f'{TEI}l'):
                n = (l.get('n') or '').strip()
                if n.isdigit() and id(l) not in in_notes:
                    text = re.sub(r'\s+', ' ', ''.join(l.itertext())).strip()
                    if int(n) in SOURCE_FIXES:
                        text = fix_one(text, *SOURCE_FIXES[int(n)])
                    out[int(n)] = text
            return out
    raise SystemExit(f'book {BOOK} not found in {SOURCE}')


def marks(s):
    return [c for c in s if c in QUOTES]


def words(s):
    return re.sub(r'[^a-z]', '', s.lower().replace('v', 'u').replace('j', 'i'))


def line_text(tokens):
    return ''.join(t.get('surface') or t.get('text') or '' for t in tokens)


def repair(n, tokens, src):
    out = [dict(t) for t in tokens]
    first = next((t for t in out if t['kind'] != 'ws'), None)
    if src.startswith('“') and not (first and first['kind'] == 'punct' and first['text'].startswith('“')):
        out.insert(0, {'kind': 'punct', 'text': '“'})
    # The source's own misprint, mirrored in ours — only while ours still
    # disagrees with the corrected source, so a rerun leaves it alone.
    if n in SOURCE_FIXES and marks(line_text(out)) != marks(src):
        wrong, right, which = SOURCE_FIXES[n]
        hits = [t for t in out if t['kind'] == 'punct' and wrong in t['text']]
        if hits:
            t = hits[which]
            t['text'] = fix_one(t['text'], wrong, right, which)
    fixed = []
    for t in out:
        if t['kind'] == 'punct' and t['text'] == '( ':
            t['text'] = '('
        if t['kind'] == 'ws' and fixed and fixed[-1]['kind'] == 'punct' and fixed[-1]['text'].endswith(('“', '(')):
            continue  # no space after an opening mark
        fixed.append(t)
    return fixed


def main():
    src = source_lines()
    doc = json.loads(MANUSCRIPT.read_text(encoding='utf-8'))
    changed, bad = 0, []
    for line in doc['lines']:
        s = src.get(line['n'], '')
        ours = ''.join(t.get('surface', '') for t in line['tokens'] if t['kind'] == 'word')
        if words(ours) != words(s):
            bad.append(f"{line['n']}: words differ from source line {line['n']} (line numbering?)")
            continue
        new = repair(line['n'], line['tokens'], s)
        if marks(line_text(new)) != marks(s):
            bad.append(f"{line['n']}: ours {''.join(marks(line_text(new)))!r} vs source {''.join(marks(s))!r}")
        if new != line['tokens']:
            line['tokens'] = new
            changed += 1
    if bad:
        print('quote marks still differ from the source:', *bad, sep='\n  ')
        sys.exit(1)
    MANUSCRIPT.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{changed} lines repaired; every line\'s quote marks match the source')


if __name__ == '__main__':
    main()
