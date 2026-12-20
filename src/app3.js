/* ============================================================
   مِعمل الكون — الواجهة: الكهرباء وحالات المادة
   ============================================================ */
(function () {
  'use strict';
  var U = window.UL, E = U.Electro, D = U.DATA;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = window.LAB.fmt;

  /* ---------- اختيار المادة لحالات المادة ---------- */
  var ps = $('#phase-mat');
  D.MATERIALS.forEach(function (m) {
    var o = document.createElement('option');
    o.value = m.id;
    o.textContent = m.ar + (m.melt ? ' — ينصهر عند ' + Math.round(m.melt - 273.15) + ' °C' : '');
    ps.appendChild(o);
  });
  ps.value = 'water';

  function matOf(id) { return D.MATERIALS.find(function (m) { return m.id === id; }); }

  function runPhase() {
    var m = matOf(ps.value);
    var mass = +$('#phase-mass').value || 1;
    var T1 = (+$('#phase-t1').value) + 273.15;
    var T2 = (+$('#phase-t2').value) + 273.15;
    var P = (+$('#phase-p').value || 1) * 101325;
    var s1 = E.stateAt(m, T1, P);
    var s2 = E.stateAt(m, T2, P);
    var en = E.heatEnergy(m, mass, T1, T2);
    var h = '<div class="k">' +
      '<span>الحالة عند ' + fmt(T1 - 273.15, 0) + ' °C</span><span>' + s1.state + '</span>' +
      '<span>الحالة عند ' + fmt(T2 - 273.15, 0) + ' °C</span><span>' + s2.state + '</span>' +
      '<span>نقطة الانصهار</span><span>' + (m.melt ? fmt(m.melt - 273.15, 0) + ' °C' : 'غير متاح') + '</span>' +
      '<span>نقطة الغليان (عند الضغط المحدد)</span><span>' + (s1.TbEff ? fmt(s1.TbEff - 273.15, 0) + ' °C' : 'غير متاح') + '</span>' +
      '<span>الطاقة اللازمة</span><span>' + fmt(en.Q / 1000, 1) + ' kJ</span>' +
      '</div>';
    if (en.steps.length) {
      h += '<div class="note" style="margin-top:8px">' + en.steps.map(function (s) {
        return '• ' + s.kind + ': ' + fmt(s.Q / 1000, 1) + ' kJ' + (s.from !== s.to ? ' (' + fmt(s.from - 273.15, 0) + ' → ' + fmt(s.to - 273.15, 0) + ' °C)' : '');
      }).join('<br>') + '</div>';
    }
    if (s1.note) h += '<div class="note" style="margin-top:6px">' + s1.note + '</div>';
    if (E.HVAP[m.id] == null && m.boil) h += '<div class="note" style="margin-top:6px">حرارة التبخّر لهذه المادة غير متاحة في البيانات — نقطة الغليان معروضة عند 1 ضغط جوي فقط.</div>';
    $('#phase-out').innerHTML = h;
  }

  /* ---------- الدايرة الكهربائية ---------- */
  function runCircuit() {
    var kind = $('#c-topo').value;
    var opts = {
      V: +$('#c-v').value || 0,
      r: +$('#c-r').value || 0,
      R1: Math.max(0.001, +$('#c-r1').value || 0),
      R2: Math.max(0.001, +$('#c-r2').value || 0),
      R3: Math.max(0.001, +$('#c-r3').value || 0)
    };
    var rep = E.circuitReport(kind, opts);
    if (!rep.ok) {
      $('#circ-out').innerHTML = '<div class="badge b">الدايرة مش شغالة</div><div class="note">' + rep.reason + '</div>';
      return;
    }
    var rows = rep.elements.map(function (e) {
      return '<tr><td>' + e.name + '</td><td class="mono">' + (e.type === 'R' ? fmt(e.value, 3) + ' Ω' : fmt(e.value, 1) + ' V') +
        '</td><td class="mono">' + fmt(e.v, 3) + ' V</td><td class="mono">' + fmt(Math.abs(e.i), 4) + ' A</td><td class="mono">' + fmt(e.p, 3) + ' W</td></tr>';
    }).join('');
    var h = '<div class="k" style="margin-bottom:8px">' +
      '<span>التيار الكلي</span><span>' + fmt(rep.total, 4) + ' A</span>' +
      '<span>القدرة الكلية</span><span>' + fmt(opts.V * rep.total, 2) + ' W</span>' +
      '<span>المقاومة المكافئة</span><span>' + (rep.total > 1e-9 ? fmt(opts.V / rep.total, 2) + ' Ω' : '—') + '</span>' +
      '</div>';
    h += '<table><thead><tr><th>العنصر</th><th>القيمة</th><th>فرق الجهد</th><th>التيار</th><th>القدرة</th></tr></thead><tbody>' + rows + '</tbody></table>';
    if (rep.warnings.length) h += '<div class="note" style="margin-top:8px;color:#ffb84d">' + rep.warnings.map(function (w) { return '⚠️ ' + w; }).join('<br>') + '</div>';
    else h += '<div class="note" style="margin-top:8px;color:#5ee38a">✓ الدايرة في نطاق آمن.</div>';
    h += '<div class="src" style="margin-top:6px">الحل بطريقة العُقد (Kirchhoff) — مش صيغ تقريبية.</div>';
    $('#circ-out').innerHTML = h;
    window.LAB.lastCircuit = rep;
    if (window.LabAudio && $('#c-sound2').checked) {
      if (rep.total > 100) window.LabAudio.explosion(0.7);
      else window.LabAudio.blip();
    }
  }

  $('#run-circuit').addEventListener('click', function () { window.LabAudio.init(); window.LabAudio.resume(); runCircuit(); });
  $('#run-phase').addEventListener('click', runPhase);
  ['#phase-t1', '#phase-t2', '#phase-mass', '#phase-p'].forEach(function (s) {
    $(s).addEventListener('change', runPhase);
  });
  ps.addEventListener('change', runPhase);

  // أول تشغيل
  runPhase();
  runCircuit();
  window.LAB.runCircuit = runCircuit;
  window.LAB.runPhase = runPhase;
})();
