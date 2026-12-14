// Reading in a collection (Plans/unified-latin-reading-plan.md, Part B).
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

  // ── The navigator: one <dialog> listing the collection's works, the
  // current work's passages under it and the current page marked. The bar's
  // location control opens it, scrolled to the current page. Choosing a row
  // navigates; it is not a trail, so there's no back within it.
  function openNavigator() {
    var dlg = document.querySelector('dialog.navigator');
    if (!dlg) return false;
    if (!dlg.open) {
      dlg.showModal();
      dlg.focus();   // not the first link: a tap shouldn't leave a focus ring
    }
    var here = dlg.querySelector('[aria-current="page"]');
    if (here) here.scrollIntoView({ block: 'center' });
    return true;
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var t = e.target.closest('[data-navigator]');
    if (t && openNavigator()) { e.preventDefault(); return; }
    var dlg = e.target.closest('dialog.navigator');
    if (e.target.closest('dialog.navigator .nav-close')) { dlg.close(); return; }
    // A tap on the backdrop (the dialog element itself, outside its panel).
    if (e.target.matches('dialog.navigator')) {
      var r = e.target.getBoundingClientRect();
      if (e.clientY > r.bottom || e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) e.target.close();
    }
  });

  // ── The bar gets out of the way: hidden while the reader scrolls down,
  // back on any scroll up, at the top, or while the navigator is open.
  var bar = document.querySelector('.reading-bar');
  if (bar) {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var dlg = document.querySelector('dialog.navigator');
      if (y < 60 || y < lastY - 4 || (dlg && dlg.open)) bar.classList.remove('bar-hidden');
      else if (y > lastY + 4) bar.classList.add('bar-hidden');
      lastY = y;
    }, { passive: true });
    bar.addEventListener('focusin', function () { bar.classList.remove('bar-hidden'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillContinue);
  else fillContinue();
})();
