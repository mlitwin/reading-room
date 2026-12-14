// Reading under the bar (Plans/unified-latin-reading-plan.md, Parts B and D).
//
// A page of a work in a collection carries <meta name="reading-work"> (its
// work, collection, docs-root path and title). This records it as the reader's
// place in that work (localStorage rr.position.<work>), and the collection
// page turns each work's "continue reading" line on from it.
(function () {
  'use strict';
  var KEY = 'rr.position.';

  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* not remembered */ } }

  var meta = document.querySelector('meta[name="reading-work"]');
  if (meta) {
    set(KEY + meta.content, { path: meta.getAttribute('data-path'), title: meta.getAttribute('data-title') });
  }

  function assetPrefix() {
    var m = document.querySelector('meta[name="asset-prefix"]');
    return m ? m.content : './';
  }

  function fillContinue() {
    var lines = document.querySelectorAll('.continue[data-work]');
    for (var i = 0; i < lines.length; i++) {
      var pos = get(KEY + lines[i].getAttribute('data-work'));
      if (!pos || !pos.path) continue;
      // On the collection page the line is its own link; in the navigator it
      // sits inside the work's link, which then goes straight to the place.
      var a = lines[i].querySelector('a') || lines[i].closest('a');
      if (a) a.href = assetPrefix() + pos.path;
      lines[i].querySelector('.continue-title').textContent = pos.title || '';
      lines[i].hidden = false;
    }
  }

  // ── The bar's two dialogs: the title's library menu (data-navigator=
  // "library") and the contents ("contents"), opened scrolled to the current
  // row. Choosing a place navigates; neither is a trail. A row that looks
  // something up (a note, a grammar section) closes the dialog and opens the
  // popover — cards.js handles that click.
  function openNavigator(which) {
    var dlg = document.querySelector('dialog.nav-' + which);
    if (!dlg) return false;
    if (!dlg.open) {
      dlg.showModal();
      dlg.focus();   // not the first row: a tap shouldn't leave a focus ring
    }
    var here = dlg.querySelector('[aria-current]');
    if (here) here.scrollIntoView({ block: 'center' });
    return true;
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var t = e.target.closest('[data-navigator]');
    if (t && openNavigator(t.getAttribute('data-navigator'))) { e.preventDefault(); return; }
    var dlg = e.target.closest('dialog.navigator');
    if (!dlg) return;
    if (e.target.closest('.nav-close')) { dlg.close(); return; }
    if (e.target.closest('[popovertarget], [data-ag], [data-ag-toc]')) { dlg.close(); return; }
    // A tap on the backdrop (the dialog element itself, outside its panel).
    if (e.target === dlg) {
      var r = dlg.getBoundingClientRect();
      if (e.clientY > r.bottom || e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) dlg.close();
    }
  });

  // ── The bar gets out of the way: hidden while the reader scrolls down,
  // back on any scroll up, at the top, or while one of its dialogs is open.
  var bar = document.querySelector('.reading-bar');
  if (bar) {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var open = document.querySelector('dialog.navigator[open]');
      if (y < 60 || y < lastY - 4 || open) bar.classList.remove('bar-hidden');
      else if (y > lastY + 4) bar.classList.add('bar-hidden');
      lastY = y;
    }, { passive: true });
    bar.addEventListener('focusin', function () { bar.classList.remove('bar-hidden'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillContinue);
  else fillContinue();
})();
