// Secondary matter (development/ux-standards.md): a passage's translation,
// parallel poem, and notes are closed <details class="secondary"> rows under
// the Latin (build-manuscript-md.js), each with a data-kind. Opening or
// closing one is remembered for that kind, site-wide (localStorage
// rr.disclose.<kind>): open Ovid's translation once and every translation
// opens until closed. An inline script after the article in page.html applies
// the remembered state as the page is parsed, so an open row never jumps open
// after first paint. Disclosure is not navigation: no popover step, no #g=.
(function () {
  'use strict';
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d.matches || !d.matches('details.secondary') || !d.dataset.kind) return;
    if (d._byLink) { d._byLink = false; return; } // opened by a link, not a choice
    try { localStorage.setItem('rr.disclose.' + d.dataset.kind, d.open ? 'open' : 'closed'); } catch (err) { /* not remembered */ }
  }, true);

  // A link into a closed row (a moved page's redirect lands on
  // #the-garden-v) opens the row and shows its target.
  function revealHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    var d = el && el.closest && el.closest('details.secondary');
    if (d && !d.open) {
      d._byLink = true;
      d.open = true;
      el.scrollIntoView();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revealHash);
  else revealHash();
  window.addEventListener('hashchange', revealHash);
})();
