// Facing text: a Latin passage's English (a translation, or Marvell's
// parallel poem) shown with the Latin or hidden, the reader's choice.
//
// build-manuscript-md.js wraps the English in <section class="facing-text">
// on pages that also have Latin. This adds a "Latin | Latin + English" switch
// on the passage locator's row; the choice is remembered site-wide
// (localStorage rr.facing) and applied as <html data-facing="latin">, which an
// inline script in page.html sets before first paint so a hidden English never
// flashes. Without JS the English shows. At >= 900px the two sit side by side
// (11-facing.css).
(function () {
  'use strict';
  var KEY = 'rr.facing';

  function current() {
    return document.documentElement.dataset.facing === 'latin' ? 'latin' : 'both';
  }

  function apply(mode, buttons) {
    if (mode === 'latin') document.documentElement.dataset.facing = 'latin';
    else delete document.documentElement.dataset.facing;
    try { localStorage.setItem(KEY, mode); } catch (e) { /* not remembered; still applies */ }
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-facing') === mode));
    });
  }

  function init() {
    if (!document.querySelector('.facing-text') || !document.querySelector('.latin-passage')) return;
    var header = document.querySelector('article > header.piece');
    if (!header) return;
    var group = document.createElement('div');
    group.className = 'facing-toggle';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Show');
    var buttons = [['latin', 'Latin'], ['both', 'Latin + English']].map(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'facing-system';
      b.setAttribute('data-facing', o[0]);
      b.textContent = o[1];
      b.addEventListener('click', function () { apply(o[0], buttons); });
      group.appendChild(b);
      return b;
    });
    // On the locator's row, so the verse doesn't move down the screen.
    var locator = header.querySelector('.locator');
    if (locator) locator.appendChild(group);
    else header.insertBefore(group, header.querySelector('.meta'));
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-facing') === current()));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
