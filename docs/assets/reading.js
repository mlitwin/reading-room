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
      var a = lines[i].querySelector('a');
      a.href = assetPrefix() + pos.path;
      lines[i].querySelector('.continue-title').textContent = pos.title || '';
      lines[i].hidden = false;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillContinue);
  else fillContinue();
})();
