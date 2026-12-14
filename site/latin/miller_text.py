#!/usr/bin/env python3
"""Ovid's English: Miller's translation of Book I, from Wikisource.

The English came in as raw OCR of the Loeb volume — page numbers in the text
("27 08", "5T"), a footnote run into it ("…expressed by soror,"), broken and
misread words ("w eightless", "Jereids", "noenemy"). This rebuilds it from
Wikisource's proofread transcription of the same pages
(site/latin/sources/miller-book1/, see its README): running heads, page
numbers and the footnote dropped, paragraphs kept, then split into our pages.

Pages: each page's English begins with the sentence that renders the first
Latin sentence starting on that page (mid-line starts count; a title_head
page begins with its own first line; where Miller merges Latin sentences, the
English goes with most of its Latin, as at 1.26). ANCHORS records each page's
opening words and, in the comment, the Latin they render. The script refuses
to write unless every anchor occurs exactly once, in page order.

TRANSCRIPTION_FIXES corrects the transcription's own slips, checked against
the sense (the OCR of the print agreed with the correction).

    python3 site/latin/miller_text.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'site' / 'latin' / 'sources' / 'miller-book1'
ENGLISH = ROOT / 'content' / 'ovid-metamorphoses' / 'manuscript.english.json'
PAGES = range(23, 78, 2)

TRANSCRIPTION_FIXES = [
    ('a nighty fear', 'a mighty fear'),        # 1.202, tanto terrore
    ('the land of In lying', 'the land of Ind lying'),  # 1.778, Indos: Miller's "Ind"
]

ANCHORS = {
    '1.02': 'When thus he had released these elements',      # 24 Quae postquam evolvit
    '1.03': 'The central zone of these may not be dwelt in',  # 49 Quarum quae media est
    '1.04': 'Then man was born',                              # 78 Natus homo est
    '1.05': 'Anon the earth, untilled',                       # 109 Mox etiam fruges
    '1.06': 'And now baneful iron had come',                  # 141 Iamque nocens ferrum
    '1.07': "When Saturn's son from his high throne",         # 163 Quae pater ut
    '1.08': 'Or do you think that they will be safe',         # 196 An satis, o superi
    '1.09': 'Nor shall the truth be at all in doubt',         # 223 Nec erit dubitabile verum
    '1.10': 'And now he was in act to hurl',                  # 253 Iamque erat in totas
    '1.11': 'Put forth all your strength',                    # 278 Vires effundite vestras
    '1.12': 'The sea in unchecked liberty',                   # 309 Obruerat tumulos
    '1.13': 'He lifts his hollow, twisted shell',             # 335 Cava bucina sumitur
    '1.14': 'Oh, would that by my father',                    # 363 O utinam possim
    '1.15': 'Although Pyrrha is moved by her husband',        # 395 Coniugis augurio
    '1.16': 'So when the seven-mouthed Nile',                 # 422 Sic ubi deseruit
    '1.17': 'For as yet the laurel-tree was not',             # 450 nondum laurus erat (title_head)
    '1.18': 'Many sought her',                                # 478 Multi illam petiere
    '1.19': 'The region here is rough',                       # 510 Aspera, qua properas
    '1.20': 'But the chase drew to an end',                   # 530 Sed enim non sustinet
    '1.21': 'My hair, my lyre, my quiver',                    # 558 Semper habebunt
    '1.22': 'But if thou fearest to go alone',                # 593 Quodsi sola times
    '1.23': 'Shame on one side prompts',                      # 618 Pudor est qui suadeat
    '1.24': '"Ah, woe is me! art thou indeed',               # 653 me miserum! ingeminat, tune es
    '1.25': "Juno's guardsman is greatly taken",              # 678 Voce nova captus
    '1.26': 'It remained still to tell what he said',         # 700–708, mostly on 703ff
    '1.27': 'Thereupon Jove threw his arms',                  # 734 Coniugis ille suae
    '1.28': 'Ashamed am I that such an insult',               # 758 Pudet haec opprobria
}


def page_text(n):
    s = (SOURCE / f'page-{n}.wiki').read_text(encoding='utf-8')
    s = re.sub(r'<noinclude>.*?</noinclude>', '', s, flags=re.S)   # running heads, page numbers
    s = re.sub(r'<ref>.*?</ref>', '', s, flags=re.S)               # Miller's footnote
    s = re.sub(r'\{\{c\|\{\{[^}]*\}\}\}\}', '', s)                    # the book title
    s = s.replace('{{nop}}', '')
    s = re.sub(r'\{\{sc\|([^}]*)\}\}', r'\1', s)                      # small caps
    s = re.sub(r'\{\{SIC\|[^|}]*\|([^}]*)\}\}', r'\1', s)               # a misprint, corrected
    s = s.replace('{{...|4|last="}}', '...."')                    # spaced ellipsis
    if '{{' in s or '<' in s:
        raise SystemExit(f'page {n}: markup left over: {s[max(0, s.find("{{"), s.find("<")):][:60]!r}')
    return s.strip()


def book_text():
    text = ''
    for n in PAGES:
        p = page_text(n)
        if not text:
            text = p
        else:
            # A page that ends mid-sentence runs on; else a new paragraph.
            ends = re.search(r'[.!?"]$', text.rstrip()) and p[:1].isupper()
            text += ('\n\n' if ends else ' ') + p
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r' *\n *', '\n', text)
    text = re.sub(r'\n{3,}', '\n\n', text).strip()
    for wrong, right in TRANSCRIPTION_FIXES:
        if text.count(wrong) != 1:
            raise SystemExit(f'transcription fix {wrong!r}: found {text.count(wrong)} times')
        text = text.replace(wrong, right)
    return text


def main():
    text = book_text()
    doc = json.loads(ENGLISH.read_text(encoding='utf-8'))
    chapters = [s for s in doc['sections'] if s['level'] == 'chapter']
    cuts, errors, last = [0], [], 0
    for s in chapters[1:]:
        anchor = ANCHORS.get(s['path'])
        n = text.count(anchor) if anchor else 0
        if n != 1:
            errors.append(f"{s['path']}: anchor {anchor!r} found {n} times")
            continue
        at = text.index(anchor)
        if at <= last:
            errors.append(f"{s['path']}: anchor {anchor!r} out of order")
        cuts.append(at)
        last = at
    if errors:
        print('not written:', *errors, sep='\n  ')
        sys.exit(1)
    pieces = [text[a:b].strip() for a, b in zip(cuts, cuts[1:] + [len(text)])]
    changed = 0
    for s, piece in zip(chapters, pieces):
        if s['translation'] != piece:
            s['translation'] = piece
            changed += 1
    ENGLISH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{changed} pages written from the Wikisource transcription ({len(text.split())} words)')


if __name__ == '__main__':
    main()
