#!/usr/bin/env python3
"""Title a text's pages by their opening words (incipits).

A page whose first verse starts a sentence (the verse before it ends in
. ! or ?, a closing quote or parenthesis allowed) is titled by its first three
words, an enclitic not counting as a word (*Iamque erat in*). A page that
opens mid-sentence continues the last titled page's incipit with a Roman
numeral, counted inclusively as the Romans counted: the titled page is the
first, so its first continuation is II (*In nova fert*, *In nova fert II*).
The sentence test only keeps titles short: `title_head: true` on a section
makes it a new head with its own opening words regardless.

Writes `title` on the latin manuscript's chapter sections, and the same title
on the english sections of the same path (the old episode titles go). Titles
are data after this; edit them by hand.

    python3 site/latin/incipit_titles.py [--text ovid-metamorphoses] [--dry-run]
"""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENCLITICS = {'que', 've', 'ne'}
SENTENCE_END = re.compile(r'[.!?][”"’)]*$')


def roman(n):
    out = ''
    for sym, val in (('X', 10), ('IX', 9), ('V', 5), ('IV', 4), ('I', 1)):
        while n >= val:
            out += sym
            n -= val
    return out


def text(line):
    return ''.join(t['surface'] if t['kind'] == 'word' else (t['text'] if t['kind'] == 'punct' else (t.get('text') or ' '))
                   for t in line['tokens']).strip()


def incipit(line, n=3):
    words = []
    for t in line['tokens']:
        if t['kind'] != 'word':
            continue
        if (t.get('pos_hint') == 'enclitic' or t['surface'] in ENCLITICS) and words:
            words[-1] += t['surface']
            continue
        if len(words) == n:
            break
        words.append(t['surface'])
    return ' '.join(words)


def titles(latin):
    by_n = {l['n']: l for l in latin['lines']}
    out = {}
    head, count = None, 1
    for s in (s for s in latin['sections'] if s['level'] == 'chapter'):
        first = by_n[s['line_range'][0]]
        before = [n for n in by_n if n < first['n']]
        opens = not before or SENTENCE_END.search(text(by_n[max(before)])) is not None
        if opens or s.get('title_head') or head is None:
            head, count = incipit(first), 1
            out[s['path']] = head
        else:
            count += 1
            out[s['path']] = f'{head} {roman(count)}'
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--text', default='ovid-metamorphoses')
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    paths = {lang: ROOT / 'content' / args.text / f'manuscript.{lang}.json' for lang in ('latin', 'english')}
    docs = {lang: json.loads(p.read_text(encoding='utf-8')) for lang, p in paths.items()}
    new = titles(docs['latin'])
    for path, title in new.items():
        print(f'{path}  {title}')
    if args.dry_run:
        return
    for lang, doc in docs.items():
        for s in doc['sections']:
            if s['path'] in new:
                s['title'] = new[s['path']]
        paths[lang].write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
