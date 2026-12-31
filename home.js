(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var grid = document.getElementById('grid'), empty = document.getElementById('empty');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));

  // featured preview plays on its own unless the visitor prefers less motion
  var fv = document.querySelector('.featured video');
  if (fv) { if (still) fv.removeAttribute('autoplay'); else fv.play().catch(function () {}); }

  // card previews play while hovered or focused
  cards.forEach(function (c) {
    var v = c.querySelector('video'); if (!v || still) return;
    function on() { v.currentTime = 0; v.play().then(function () { c.classList.add('playing'); }).catch(function () {}); }
    function off() { v.pause(); c.classList.remove('playing'); }
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
    c.addEventListener('pointerleave', off);
    c.addEventListener('focus', on); c.addEventListener('blur', off);
  });

  // filters: one chip at a time, plus search
  var tag = 'All', q = '';
  function apply() {
    var shown = 0;
    cards.forEach(function (c) {
      var okTag = tag === 'All' || (c.dataset.tags || '').split('|').indexOf(tag) >= 0;
      var okQ = !q || (c.dataset.search || '').indexOf(q) >= 0;
      c.hidden = !(okTag && okQ); if (!c.hidden) shown++;
    });
    document.querySelectorAll('.row').forEach(function (r) { r.hidden = !r.querySelector('.card:not([hidden])'); });
    if (empty) empty.hidden = shown > 0;
  }
  var chips = document.getElementById('chips'), qi = document.getElementById('q');
  if (chips) chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    document.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    tag = b.dataset.tag; apply();
  });
  if (qi) qi.addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); apply(); });

  // sort each book's row by chapter (story order) or popularity
  document.querySelectorAll('.sort-by').forEach(function (sel) {
    sel.addEventListener('change', function () {
      var grid = sel.closest('.row').querySelector('.grid'), k = sel.value;
      var list = Array.prototype.slice.call(grid.children);
      list.sort(function (a, b) {
        return k === 'pop' ? (+b.dataset.pop - +a.dataset.pop) || (+a.dataset.ch - +b.dataset.ch) : (+a.dataset.ch - +b.dataset.ch);
      });
      list.forEach(function (c) { grid.appendChild(c); });
    });
  });

  // share the featured game
  var sb = document.getElementById('shareF'), note = document.getElementById('toastF');
  if (sb) sb.addEventListener('click', function () {
    var url = new URL(sb.dataset.href, location.href).href, title = sb.dataset.title;
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    navigator.clipboard.writeText(url).then(function () { note.textContent = 'Link copied'; }, function () { note.textContent = url; });
  });
})();

// author email: posts to the Google Form in the background, then thanks them. No data is kept on this site.
(() => {
  const f = document.querySelector('.authors-form'); if (!f) return;
  f.addEventListener('submit', async e => {
    e.preventDefault(); const inp = f.querySelector('input'), v = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { f.classList.add('bad'); inp.focus(); return; }
    f.classList.remove('bad'); const btn = f.querySelector('button'); btn.disabled = true;
    const body = new FormData(); body.append(f.dataset.field, v);
    try { await fetch(f.dataset.action, { method: 'POST', mode: 'no-cors', body }); } catch (_) { }
    inp.hidden = true; btn.hidden = true; f.querySelector('.authors-note').hidden = true; f.querySelector('.authors-done').hidden = false;
  });
})();
