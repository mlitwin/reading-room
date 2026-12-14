// One Latin word as the reader's tappable button — the one markup both the
// build (renderLatinSpans: every word on a page, and a `text:` passage) and
// cards.js (a line from "In these texts") write, so they can't drift
// (__tests__/latin-token.test.js renders a line both ways).
//
// `matches` is the data-matches string ("lemma:parse,…;lemma2:…"); the button
// opens its first reading's card. The stanza and the editorial selection ride
// along for the card's default tab.
(function (root) {
  'use strict';

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function primaryLemma(matches) {
    var first = String(matches).split(';')[0];
    var i = first.indexOf(':');
    return (i < 0 ? first : first.slice(0, i)).trim();
  }

  // t: { matches, inner (HTML), stanza?, selectedLemma?, selectedBy?,
  //      tokenId?, extraClass? }
  function tokenButton(t) {
    var attr = function (name, v) { return v ? ' ' + name + '="' + esc(v) + '"' : ''; };
    return '<button class="latin-token' + (t.extraClass ? ' ' + t.extraClass : '') + '" type="button"' +
      ' data-lemma="' + esc(primaryLemma(t.matches)) + '" data-matches="' + esc(t.matches) + '"' +
      attr('data-stanza', t.stanza) + attr('data-selected-lemma', t.selectedLemma) +
      attr('data-selected-by', t.selectedBy) + attr('data-token-id', t.tokenId) +
      '>' + t.inner + '</button>';
  }

  // A line from assets/latin-texts.json: strings are punctuation and spaces;
  // arrays are words, [surface, matches, stanza?, selectedLemma?, selectedBy?].
  // `mark(matches)` may return a class for a word (the card's own word).
  function renderLine(tokens, mark) {
    return tokens.map(function (tok) {
      if (typeof tok === 'string') return esc(tok);
      return tokenButton({
        inner: esc(tok[0]), matches: tok[1], stanza: tok[2] || '',
        selectedLemma: tok[3] || '', selectedBy: tok[4] || '',
        extraClass: mark ? mark(tok[1]) : '',
      });
    }).join('');
  }

  var api = { tokenButton: tokenButton, renderLine: renderLine, primaryLemma: primaryLemma };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LatinToken = api;
})(typeof window !== 'undefined' ? window : this);
