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

// The notation switch (Dirac | wave function) on a page of a text that offers
// both: a tagged formula carries both forms (.fml-form[data-notation]), and
// the switch shows one, remembered site-wide (localStorage rr.notation). Its
// card then opens on the matching tab. An inline script in page.html applies
// the stored choice as the page is parsed.
(function () {
  'use strict';
  function apply(notation) {
    var sw = document.querySelector('.notation-switch');
    if (!sw) return;
    var offered = Array.prototype.map.call(sw.querySelectorAll('.notation-choice'), function (b) { return b.dataset.notation; });
    if (offered.indexOf(notation) < 0) notation = sw.dataset.default;
    sw.querySelectorAll('.notation-choice').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.notation === notation)); });
    document.querySelectorAll('.fml-link').forEach(function (btn) {
      var forms = btn.querySelectorAll('.fml-form');
      if (!forms.length) return;
      forms.forEach(function (f) { f.hidden = f.dataset.notation !== notation; });
      var tab = btn.getAttribute('data-fml-tab-' + notation);
      if (tab !== null) btn.setAttribute('data-fml-tab', tab);
    });
  }
  window.readingRoomApplyNotation = apply;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.notation-choice');
    if (!b) return;
    try { localStorage.setItem('rr.notation', b.dataset.notation); } catch (err) { /* not remembered */ }
    apply(b.dataset.notation);
  });
  var stored = null;
  try { stored = localStorage.getItem('rr.notation'); } catch (err) { /* none */ }
  if (stored) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { apply(stored); });
    else apply(stored);
  }
})();
