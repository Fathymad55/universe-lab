/* ============================================================
   مِعمل الكون — الواجهة: الكيمياء + الجدول الدوري + المواد + المراجع
   ============================================================ */
(function () {
  'use strict';
  var U = window.UL, C = U.Chem, A = window.LabAudio;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = window.LAB.fmt;

  var GROUPS = [
    { label: 'عناصر', test: function (s) { return s.tags.indexOf('element') >= 0; } },
    { label: 'أحماض', test: function (s) { return s.tags.indexOf('acid') >= 0; } },
    { label: 'قواعد وهيدروكسيدات', test: function (s) { return s.tags.indexOf('base') >= 0 || s.tags.indexOf('hydroxide') >= 0; } },
    { label: 'أملاح وكربونات', test: function (s) { return s.tags.indexOf('salt') >= 0 || s.tags.indexOf('carbonate') >= 0; } },
    { label: 'أكاسيد', test: function (s) { return s.tags.indexOf('oxide') >= 0; } },
    { label: 'وقود ومواد عضوية', test: function (s) { return s.tags.indexOf('organic') >= 0 || s.tags.indexOf('fuel') >= 0; } },
    { label: 'غازات وسوائل', test: function (s) { return s.tags.indexOf('gas') >= 0 || s.phase === 'l'; } },
    { label: 'مواد أخرى', test: function () { return true; } }
  ];

  function fillSelect(sel, filter) {
    var val = sel.value;
    sel.innerHTML = '';
    var used = {};
    GROUPS.forEach(function (g) {
      var items = C.LIST.filter(function (s) {
        if (used[s.id]) return false;
        if (filter && !(s.ar.indexOf(filter) >= 0 || s.f.toLowerCase().indexOf(filter.toLowerCase()) >= 0)) return false;
        if (!g.test(s)) return false;
        used[s.id] = 1; return true;
      });
      if (!items.length) return;
      var og = document.createElement('optgroup');
      og.label = g.label;
      items.forEach(function (s) {
        var o = document.createElement('option');
        o.value = s.id;
        o.textContent = s.ar + '  (' + s.f + ')';
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
    if (val && C.byId(val)) sel.value = val;
  }

  fillSelect($('#a-select'));
  fillSelect($('#b-select'));
  $('#a-select').value = 'Na';
  $('#b-select').value = 'H2O';

  $('#a-search').addEventListener('input', function () { fillSelect($('#a-select'), this.value); });
  $('#b-search').addEventListener('input', function () { fillSelect($('#b-select'), this.value); });

  function productsHTML(res) {
    var h = '';
    res.products.forEach(function (p) {
      var volTxt = p.volL == null ? '—' :
        (p.phase === 'g' ? fmt(p.volL, 2) + ' لتر غاز' :
          p.volL < 1 ? fmt(p.volL * 1000, 1) + ' سم³' : fmt(p.volL, 2) + ' لتر');
      var conc = (p.phase === 'aq' && res.conc) ? '<span class="badge">' + fmt(res.conc, 2) + ' مول/لتر</span>' : '';
      h += '<div class="prod">' +
        '<div class="sw" style="background:' + p.color + '"></div>' +
        '<div style="flex:1">' +
        '<div style="font-size:13.5px"><b>' + p.sp.ar + '</b> <span class="src">' + p.sp.f + ' · ' +
        (p.phase === 'g' ? 'غاز' : p.phase === 'l' ? 'سائل' : p.phase === 'aq' ? 'محلول' : 'صلب') + '</span></div>' +
        '<div class="note">' + fmt(p.mass, 2) + ' جم · ' + fmt(p.mol, 4) + ' مول · ' + volTxt + '</div>' +
        '</div>' + conc + '</div>';
    });
    return h;
  }

  function animate(canvas, res) {
    var ctx = canvas.getContext('2d');
    canvas.width = canvas.clientWidth; canvas.height = 110;
    var w = canvas.width, h = canvas.height;
    var t0 = performance.now();
    var violent = /انفجار|عنيف|فوري/.test(res.rxn.rate) || res.rxn.type.indexOf('احتراق') >= 0;
    var cols = res.products.map(function (p) { return p.color; });
    if (!cols.length) cols = ['#37d6c3'];
    var bubbles = [];
    for (var i = 0; i < 26; i++) bubbles.push({
      x: Math.random() * w, y: h + Math.random() * 60, r: 2 + Math.random() * 5,
      sp: 20 + Math.random() * 70, c: cols[i % cols.length]
    });
    function frame(t) {
      var dt = (t - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = violent ? 'rgba(255,150,60,' + Math.max(0, 0.25 - dt * 0.08) + ')' : 'rgba(60,140,200,.10)';
      ctx.fillRect(0, 0, w, h);
      bubbles.forEach(function (b) {
        b.y -= b.sp * 0.016;
        if (b.y < -10) { b.y = h + 10; b.x = Math.random() * w; }
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = b.c;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
      if (dt < 3) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function playSound(res) {
    if (!$('#c-sound').checked || !A.isEnabled()) return;
    var t = res.rxn.type, r = res.rxn.rate;
    if (/انفجار|عنيف/.test(r)) A.explosion(0.9);
    else if (t.indexOf('احتراق') >= 0) { A.ignite(0.8); setTimeout(function () { A.crackle(14, 0.7); }, 250); }
    else if (t.indexOf('ترسيب') >= 0) { A.bubbles(3, 0.4); setTimeout(function () { A.blip(); }, 300); }
    else if (res.gasMol > 0) { A.hiss(0.7); A.bubbles(10, 0.7); }
    else if (t.indexOf('تعادل') >= 0) { A.hiss(0.4); }
    else { A.bubbles(5, 0.4); }
  }

  function runChem() {
    var aId = $('#a-select').value, bId = $('#b-select').value;
    var aMass = (+$('#a-mass').value || 0) * (+$('#a-unit').value || 1);
    var bMass = (+$('#b-mass').value || 0) * (+$('#b-unit').value || 1);
    var tempC = +$('#c-temp').value || 25;
    var pressAtm = +$('#c-press').value || 1;
    var waterKg = +$('#c-water').value || 0;
    var repeat = Math.max(1, Math.min(1000, +$('#c-repeat').value || 1));
    var env = { T: tempC + 273.15, P: pressAtm * 101325 };

    var out = $('#chem-out');
    var A_ = C.byId(aId), B_ = C.byId(bId);
    if (!A_ || !B_) { out.innerHTML = '<h2>النتيجة</h2><div class="note">اختار مادتين من القايمة.</div>'; return; }

    var comb = C.combine(aId, bId);
    if (!comb.ok) {
      out.innerHTML = '<h2>النتيجة</h2>' +
        '<div class="prod"><div class="sw" style="background:' + A_.color + '"></div><div><b>' + A_.ar + '</b> <span class="src">' + A_.f + '</span></div></div>' +
        '<div class="prod"><div class="sw" style="background:' + B_.color + '"></div><div><b>' + B_.ar + '</b> <span class="src">' + B_.f + '</span></div></div>' +
        '<div class="badge w" style="display:inline-block;margin:8px 0">مفيش تفاعل معروف</div>' +
        '<div class="note">' + comb.reason + '</div>' +
        '<div class="note" style="margin-top:6px"><b>السبب:</b> ' + (comb.detail || '') + '</div>' +
        (comb.suggestions && comb.suggestions.length ? '<div class="note" style="margin-top:6px"><b>اقتراحات:</b> ' + comb.suggestions.join(' ') + '</div>' : '') +
        '<div class="note" style="margin-top:8px;color:#7f8fab">المحرك مش بيخترع نواتج. لو التفاعل مش في قاعدة البيانات، بيقول كده بصراحة.</div>';
      A.blip();
      return;
    }

    var rxn = comb.reaction;
    var amounts = {};
    amounts[aId] = (aId === bId) ? aMass + bMass : aMass;
    if (bId !== aId) amounts[bId] = bMass;
    rxn.r.forEach(function (x) {
      if (x[0] === 'H2O' && !amounts['H2O'] && waterKg > 0) amounts['H2O'] = waterKg * 1000;
    });

    var res = C.solve(rxn, amounts, {
      env: env, waterKg: waterKg > 0 ? waterKg : null,
      catalyst: $('#c-catalyst').checked, surface: $('#c-powder').checked ? 4 : 1
    });
    if (!res.ok) {
      out.innerHTML = '<h2>النتيجة</h2><div class="note">' + res.reason + '</div>';
      return;
    }

    var totalHeat = res.heatKJ != null ? res.heatKJ * repeat : null;
    var h = '<h2>النتيجة</h2>';
    h += '<div class="eq">' + rxn.equation + '</div>';
    h += '<div class="row" style="margin:10px 0">' +
      '<span class="badge g">' + rxn.type + '</span>' +
      '<span class="badge ' + (/انفجار|عنيف/.test(rxn.rate) ? 'b' : 'w') + '">سرعة: ' + rxn.rate + '</span>' +
      '<span class="badge">' + (res.dH < 0 ? 'طارد للحرارة' : 'ماص للحرارة') + '</span>' +
      (res.limiting ? '<span class="badge">المحدِّد: ' + res.limiting.ar + '</span>' : '') +
      '</div>';
    h += '<div class="note" style="margin-bottom:8px"><b>السبب:</b> ' + rxn.reason + '</div>';
    h += '<h2>النواتج (بالكتلة والحجم واللون)</h2>' + productsHTML(res);
    h += '<h2 style="margin-top:10px">الأرقام</h2><div class="k">' +
      '<span>الحرارة الناتجة</span><span>' + (res.heatKJ == null ? 'غير متاح' : fmt(res.heatKJ, 1) + ' kJ') + '</span>' +
      '<span>لكل ' + repeat + ' مرة</span><span>' + (totalHeat == null ? '—' : fmt(totalHeat, 1) + ' kJ') + '</span>' +
      '<span>الحرارة الأدياباتية (تقدير)</span><span>' + (res.dT == null ? '—' : fmt(res.dT, 0) + ' K → ' + fmt(res.finalT - 273.15, 0) + ' °C') + '</span>' +
      '<span>الغاز الناتج</span><span>' + fmt(res.gasMol, 3) + ' مول · ' + fmt(res.gasVolL, 2) + ' لتر</span>' +
      '<span>كتلة داخلة</span><span>' + fmt(res.massIn, 2) + ' جم</span>' +
      '<span>كتلة خارجة</span><span>' + fmt(res.massOut, 2) + ' جم</span>' +
      '<span>زمن التفاعل التقديري</span><span>' + (res.rate.timeS < 1 ? fmt(res.rate.timeS, 3) + ' ث' : res.rate.timeS < 3600 ? fmt(res.rate.timeS, 1) + ' ث' : fmt(res.rate.timeS / 3600, 1) + ' ساعة') + '</span>' +
      '</div>';
    h += '<div class="note" style="margin-top:6px">' + res.rate.note + '</div>';
    if (res.warnings.length) {
      h += '<div class="note" style="margin-top:8px">' + res.warnings.map(function (w) { return '⚠️ ' + w; }).join('<br>') + '</div>';
    }
    if (rxn.safety) h += '<div class="note" style="margin-top:6px;color:#ff9a9a">⚠️ ' + rxn.safety + '</div>';
    h += '<canvas id="chem-anim" style="width:100%;height:110px;border-radius:12px;margin-top:10px;background:#08111c"></canvas>';
    h += '<div class="src" style="margin-top:6px">المصدر: ' + (rxn.src || 'NIST / CRC') + ' — ΔHf° عند 298 K.</div>';
    out.innerHTML = h;
    var cv = document.getElementById('chem-anim');
    if (cv) animate(cv, res);
    playSound(res);
    window.LAB.lastChem = res;
  }

  $('#run-chem').addEventListener('click', function () { A.init(); A.resume(); runChem(); });
  $('#chem-clear').addEventListener('click', function () {
    $('#chem-out').innerHTML = '<h2>النتيجة</h2><div class="note">اختار مادتين واضغط «اخلط ونفّذ».</div>';
  });
  window.LAB.runChem = runChem;
})();

/* ============================================================
   الجدول الدوري + مكتبة المواد + المراجع
   ============================================================ */
(function () {
  'use strict';
  var U = window.UL, C = U.Chem, D = U.DATA;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = window.LAB.fmt;

  var CAT_COLOR = {
    'فلز قلوي': '#e8d27a', 'فلز قلوي أرضي': '#d9cf9a', 'فلز انتقالي': '#9db4cc',
    'فلز بعد انتقالي': '#a9bcc4', 'شبه فلز': '#8fb08a', 'لا فلز': '#86b8d8',
    'هالوجين': '#d6e07a', 'غاز نبيل': '#cfe6f5', 'لانثانيد': '#d3b6c6', 'أكتينيد': '#c9a6a6'
  };

  function position(Z) {
    if (Z === 1) return [1, 1];
    if (Z === 2) return [1, 18];
    if (Z <= 10) return [2, [1, 2, 13, 14, 15, 16, 17, 18][Z - 3]];
    if (Z <= 18) return [3, [1, 2, 13, 14, 15, 16, 17, 18][Z - 11]];
    if (Z <= 36) return [4, Z - 18];
    if (Z <= 54) return [5, Z - 36];
    if (Z <= 56) return [6, Z - 54];
    if (Z <= 71) return [9, Z - 54];
    if (Z <= 86) return [6, Z - 68];
    if (Z <= 88) return [7, Z - 86];
    if (Z <= 103) return [10, Z - 86];
    return [7, Z - 100];
  }

  var grid = $('#ptable');
  C.elements.forEach(function (e) {
    var pos = position(e.Z);
    var d = document.createElement('button');
    d.className = 'el';
    d.style.gridRow = pos[0];
    d.style.gridColumn = pos[1];
    d.style.background = 'linear-gradient(160deg,' + (CAT_COLOR[e.cat] || '#9aa7b6') + ',#8fa2b8)';
    d.innerHTML = '<b>' + e.sym + '</b>' + e.Z;
    d.title = e.ar;
    d.addEventListener('click', function () {
      document.querySelectorAll('.el.sel').forEach(function (x) { x.classList.remove('sel'); });
      d.classList.add('sel');
      showElement(e);
    });
    grid.appendChild(d);
  });

  function showElement(e) {
    var act = /فلز قلوي$|فلز قلوي أرضي/.test(e.cat) ? 'نشط جدًا — يتفاعل مع الماء والهواء' :
      e.cat === 'غاز نبيل' ? 'خامل كيميائيًا (غلاف إلكتروني كامل)' :
        /فلز انتقالي|فلز بعد انتقالي/.test(e.cat) ? 'متوسط النشاط — يتأكسد ببطء في الهواء' :
          /هالوجين/.test(e.cat) ? 'نشط — يكوّن أملاح مع الفلزات' : 'متوسط إلى خامل';
    var miss = [];
    if (!e.rho) miss.push('الكثافة');
    if (!e.melt) miss.push('الانصهار');
    if (!e.boil) miss.push('الغليان');
    $('#el-detail').innerHTML = '<h2>' + e.ar + ' (' + e.sym + ') — العدد الذري ' + e.Z + '</h2>' +
      '<div class="k">' +
      '<span>الكتلة الذرية</span><span>' + fmt(e.M, 3) + ' u</span>' +
      '<span>الفئة</span><span>' + e.cat + '</span>' +
      '<span>الحالة (25 °C)</span><span>' + (e.state === 's' ? 'صلب' : e.state === 'l' ? 'سائل' : 'غاز') + '</span>' +
      '<span>الكثافة</span><span>' + (e.rho ? fmt(e.rho, 0) + ' kg/m³' : 'غير متاح') + '</span>' +
      '<span>الانصهار</span><span>' + (e.melt ? fmt(e.melt, 1) + ' K (' + fmt(e.melt - 273.15, 0) + ' °C)' : 'غير متاح') + '</span>' +
      '<span>الغليان</span><span>' + (e.boil ? fmt(e.boil, 1) + ' K (' + fmt(e.boil - 273.15, 0) + ' °C)' : 'غير متاح') + '</span>' +
      '<span>النشاط الكيميائي</span><span style="font-size:11.5px">' + act + '</span>' +
      '</div>' +
      (miss.length ? '<div class="note" style="margin-top:6px">قيم غير متاحة في الجداول المعتمدة: ' + miss.join('، ') + ' — مش هنخترعها.</div>' : '') +
      '<div class="src" style="margin-top:6px">المصدر: IUPAC 2021 (الكتل الذرية) · CRC Handbook · Engineering Toolbox (الكثافة).</div>';
  }

  var legend = $('#legend');
  Object.keys(CAT_COLOR).forEach(function (k) {
    var s = document.createElement('span');
    s.innerHTML = '<i style="background:' + CAT_COLOR[k] + '"></i>' + k;
    legend.appendChild(s);
  });

  function renderMats(q) {
    var tb = $('#mat-table tbody');
    var rows = D.MATERIALS.filter(function (m) {
      return !q || m.ar.indexOf(q) >= 0 || m.en.toLowerCase().indexOf(q.toLowerCase()) >= 0;
    });
    tb.innerHTML = rows.map(function (m) {
      return '<tr><td><b>' + m.ar + '</b><div class="src">' + m.en + '</div></td><td class="mono">' + fmt(m.rho, 0) +
        '</td><td class="mono">' + fmt(m.cp, 0) + '</td><td class="mono">' + fmt(m.k, 2) + '</td><td class="mono">' +
        (m.melt ? fmt(m.melt - 273.15, 0) + ' °C' : '—') + '</td><td class="mono">' + fmt(m.e, 2) + '</td><td class="mono">' + fmt(m.mu, 2) + '</td></tr>';
    }).join('');
  }
  renderMats('');
  $('#mat-search').addEventListener('input', function () { renderMats(this.value); });

  $('#refs-body').innerHTML =
    '<ul style="line-height:1.9;padding-inline-start:18px">' +
    '<li><b>NASA Planetary Fact Sheets</b> — جاذبية وضغط وحرارة كل بيئة: ' +
    '<a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener">nssdc.gsfc.nasa.gov/planetary/factsheet</a></li>' +
    '<li><b>CODATA 2018</b> — g = 9.80665 m/s² (قيمة مضبوطة).</li>' +
    '<li><b>NIST Chemistry WebBook</b> — حرارة التكوين القياسية ΔHf° لكل مادة: ' +
    '<a href="https://webbook.nist.gov/chemistry/" target="_blank" rel="noopener">webbook.nist.gov</a></li>' +
    '<li><b>CRC Handbook of Chemistry and Physics</b> — الحرارة النوعية، التوصيل الحراري، الانصهار والغليان.</li>' +
    '<li><b>Engineering Toolbox</b> — كثافات المواد الصلبة والسوائل: ' +
    '<a href="https://www.engineeringtoolbox.com/density-solids-d_1265.html" target="_blank" rel="noopener">density-solids</a></li>' +
    '<li><b>MechCodex</b> — معاملات الارتداد النموذجية: ' +
    '<a href="https://mechcodex.com/reference/coefficients-of-restitution" target="_blank" rel="noopener">coefficients-of-restitution</a></li>' +
    '<li><b>IUPAC 2021</b> — الأوزان الذرية القياسية.</li>' +
    '</ul>' +
    '<div class="note">القيم اللي مش موجودة في المصادر مكتوب عليها «غير متاح» أو «تقديري» — مفيش رقم مخترع.</div>';

  $('#limits-body').innerHTML =
    '<ul style="line-height:1.9;padding-inline-start:18px">' +
    '<li><b>الفيزياء:</b> محاكاة 2D بأجسام كروية. الأشكال الحرة (صناديق/مضلعات) <b>قيد التنفيذ</b>.</li>' +
    '<li>الجاذبية مجال منتظم لكل بيئة (مش جذب متبادل بين الأجسام). المدارات الحقيقية <b>قيد التنفيذ</b>.</li>' +
    '<li>الهواء: مقاومة تربيعية بكثافة محسوبة من الضغط والحرارة (غاز مثالي) — بدون رياح أو دوامات.</li>' +
    '<li>الرمل: نموذج زنبرك-مخمد (مش محاكاة حبيبات) — أرقام الاختراق تقديرية.</li>' +
    '<li>الاصطدامات: نبضات بارتداد واحتكاك كولوم؛ الحرارة الناتجة من فقد الطاقة الحركية.</li>' +
    '<li><b>الكيمياء:</b> قاعدة تفاعلات مسجّلة + قواعد عامة (أحماض/قواعد/أملاح/فلزات) — مش محاكاة جزيئية.</li>' +
    '<li>الحرارة عند 298 K، والحرارة الأدياباتية تقديرية (بدون فقد حرارة أو تفكك أو اتزان).</li>' +
    '<li>معدل السرعة: فئة نوعية + تصحيح حراري تقريبي (×2 لكل 10 °C) — مش قانون سرعة مقاس لكل تفاعل.</li>' +
    '<li>التفاعلات النووية والتحلل الإشعاعي <b>قيد التنفيذ</b>.</li>' +
    '<li>الأصوات مولّدة رياضيًا (Web Audio) — مش تسجيلات، وبتتغير حسب المادة والسرعة والقوة.</li>' +
    '</ul>';

  window.LAB.showElement = showElement;
})();

/* ---------- روابط مباشرة للقطات الشاشة ---------- */
(function () {
  var q = new URLSearchParams(location.search);
  var hash = (location.hash || '').replace('#', '');
  var map = { chem: 1, lab: 1, periodic: 1, materials: 1, refs: 1, electro: 1 };
  if (map[hash]) {
    var b = document.querySelector('.tab-btn[data-tab="' + hash + '"]');
    if (b) b.click();
  }
  if (q.get('mix')) {
    var parts = q.get('mix').split(',');
    setTimeout(function () {
      var b = document.querySelector('.tab-btn[data-tab="chem"]');
      if (b) b.click();
      var a = document.querySelector('#a-select'), bb = document.querySelector('#b-select');
      if (a && parts[0]) a.value = parts[0];
      if (bb && parts[1]) bb.value = parts[1];
      if (q.get('am')) document.querySelector('#a-mass').value = q.get('am');
      if (q.get('bm')) document.querySelector('#b-mass').value = q.get('bm');
      if (q.get('t')) document.querySelector('#c-temp').value = q.get('t');
      if (window.LAB.runChem) window.LAB.runChem();
    }, 80);
  }
  if (q.get('preset') != null) {
    setTimeout(function () {
      var btns = document.querySelectorAll('#presets button');
      var idx = +q.get('preset');
      if (btns[idx]) btns[idx].click();
    }, 80);
  }
})();
