/* ============================================================
   مِعمل الكون — فهرس التفاعلات: بحث + فلترة بالتصنيف
   ============================================================ */
(function () {
  'use strict';
  var U = window.UL, C = U.Chem;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = window.LAB.fmt;
  var q = '', cat = 'all';

  var box = $('#rx-list');
  if (!box) return;

  var cats = ['all'].concat(Object.keys(C.ALL.reduce(function (m, r) { m[r.cat] = 1; return m; }, {})));

  function chips() {
    var el = $('#rx-cats');
    el.innerHTML = cats.map(function (c) {
      var label = c === 'all' ? 'الكل (' + C.ALL.length + ')' : c + ' (' + C.ALL.filter(function (r) { return r.cat === c; }).length + ')';
      return '<button class="cs-chip' + (c === cat ? ' on' : '') + '" data-cat="' + c + '">' + label + '</button>';
    }).join('');
    el.querySelectorAll('[data-cat]').forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.getAttribute('data-cat');
        window.LabAudio.blip();
        render();
      });
    });
  }

  function formula(r) {
    var eq = '';
    r.r.forEach(function (x, i) {
      var s = C.SUB[x[0]];
      eq += (i ? ' + ' : '') + (x[1] > 1 ? x[1] : '') + (s ? s.f : x[0]);
    });
    eq += '  \u2192  ';
    r.p.forEach(function (x, i) {
      var s = C.SUB[x[0]];
      eq += (i ? ' + ' : '') + (x[1] > 1 ? x[1] : '') + (s ? s.f : x[0]);
    });
    return eq;
  }

  function render() {
    chips();
    var list = C.searchReactions(q, cat);
    var h = '<div class="note" style="margin:6px 0 10px">' + fmt(list.length, 0) + ' تفاعل من ' + fmt(C.ALL.length, 0) + '</div>';
    h += list.map(function (r) {
      var idx = C.ALL.indexOf(r);
      return '<button class="rxrow" data-i="' + idx + '">' +
        '<span class="rxeq">' + formula(r) + '</span>' +
        '<span class="rxmeta"><b>' + r.ar + '</b>' +
        (r.type ? ' · ' + r.type : '') +
        (r.rate ? ' · ' + r.rate : '') + '</span></button>';
    }).join('');
    if (!list.length) h += '<div class="note">مفيش تفاعل بالكلمة دي. جرّب «ماء» أو «احتراق» أو صيغة زي H2SO4.</div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-i]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = C.ALL[+b.getAttribute('data-i')];
        var aSel = $('#a-select'), bSel = $('#b-select');
        if (!aSel || !bSel) return;
        aSel.value = r.r[0][0];
        bSel.value = r.r[1] ? r.r[1][0] : r.r[0][0];
        window.LabAudio.init(); window.LabAudio.resume();
        var runBtn = $('#run-chem');
        if (runBtn) runBtn.click();
        var out = $('#chem-out');
        if (out && out.scrollIntoView) out.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  var qEl = $('#rx-q');
  if (qEl) qEl.addEventListener('input', function () { q = this.value; render(); });
  render();
})();
