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

  // ── The navigator: one <dialog>, three views (Works, Passages, Study).
  // The work's name opens it on Works, the locator on Passages. Choosing a
  // destination navigates; it is not a trail, so there's no back within it.
  function openNavigator(view) {
    var dlg = document.querySelector('dialog.navigator');
    if (!dlg) return false;
    var tabs = dlg.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-view') === view;
      tabs[i].setAttribute('aria-selected', String(on));
      tabs[i].tabIndex = on ? 0 : -1;
    }
    var views = dlg.querySelectorAll('.nav-view');
    for (var j = 0; j < views.length; j++) views[j].hidden = views[j].getAttribute('data-view') !== view;
    if (!dlg.open) {
      dlg.showModal();
      dlg.focus();   // not the first tab: a tap shouldn't leave a focus ring
    }
    var here = dlg.querySelector('.nav-view[data-view="' + view + '"] [aria-current]');
    if (here) here.scrollIntoView({ block: 'center' });
    return true;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-navigator]');
    if (t && openNavigator(t.getAttribute('data-navigator'))) { e.preventDefault(); return; }
    var tab = e.target.closest && e.target.closest('dialog.navigator .nav-tab');
    if (tab) { openNavigator(tab.getAttribute('data-view')); return; }
    var dlg = e.target.closest && e.target.closest('dialog.navigator');
    if (e.target.closest && e.target.closest('dialog.navigator .nav-close')) { dlg.close(); return; }
    // The study hub is a popover step: close the navigator, then open it.
    if (dlg && e.target.closest('.study-button')) { dlg.close(); return; }
    // A tap on the backdrop (the dialog element itself, outside its panel).
    if (e.target.matches && e.target.matches('dialog.navigator')) {
      var r = e.target.getBoundingClientRect();
      if (e.clientY > r.bottom || e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) e.target.close();
    }
  });

  // Arrow keys move between the navigator's tabs.
  document.addEventListener('keydown', function (e) {
    var tab = e.target.closest && e.target.closest('dialog.navigator .nav-tab');
    if (!tab || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    var tabs = Array.prototype.slice.call(tab.parentNode.querySelectorAll('.nav-tab'));
    var next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    openNavigator(next.getAttribute('data-view'));
    next.focus();
    e.preventDefault();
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
