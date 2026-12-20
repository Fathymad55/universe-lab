/* ============================================================
   مِعمل الكون — واجهة الأعطال الكهربائية + RC/RL
   ============================================================ */
(function () {
  'use strict';
  var U = window.UL, F = U.Fault, A = window.LabAudio;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = window.LAB.fmt;

  function currentNow() {
    var manual = +$('#f-current').value || 0;
    if (manual > 0) return manual;
    var c = window.LAB.lastCircuit;
    return c ? c.total : 0;
  }

  function runFault() {
    var opts = {
      metal: $('#f-metal').value,
      insulation: $('#f-ins').value,
      lengthM: +$('#f-len').value || 1,
      areaMM2: +$('#f-area').value || 1,
      ambientC: +$('#f-amb').value || 25,
      current: currentNow()
    };
    var r = F.wireFault(opts);
    var h = '<div class="k">' +
      '<span>مقاومة السلك</span><span>' + fmt(r.R, 4) + ' Ω</span>' +
      '<span>القدرة المهدورة في السلك</span><span>' + fmt(r.P, 2) + ' W</span>' +
      '<span>القدرة لكل متر</span><span>' + fmt(r.powerPerM, 2) + ' W/m</span>' +
      '<span>كثافة التيار</span><span>' + fmt(r.currentDensity / 1e6, 2) + ' A/mm²</span>' +
      '<span>حرارة التوازن</span><span>' + fmt(r.TinfC, 0) + ' °م</span>' +
      '<span>ثابت الزمن الحراري</span><span>' + fmt(r.tau, 1) + ' ث</span>' +
      '</div>';
    h += '<div class="badge ' + (r.severity >= 4 ? 'b' : r.severity >= 2 ? 'w' : 'g') +
      '" style="display:inline-block;margin:8px 0">' + r.verdict + '</div>';
    h += '<div class="note">' + r.note + '</div>';
    h += '<table style="margin-top:8px"><thead><tr><th>الحد</th><th>الحرارة</th><th>الوقت للوصول</th></tr></thead><tbody>' +
      r.thresholdList.map(function (t) {
        return '<tr><td>' + t.name + '</td><td class="mono">' + fmt(t.C, 0) + ' °م</td><td class="mono">' +
          (t.t == null ? 'مش هيوصل' : t.t < 60 ? fmt(t.t, 1) + ' ث' : fmt(t.t / 60, 1) + ' دقيقة') + '</td></tr>';
      }).join('') + '</tbody></table>';
    h += '<div class="src" style="margin-top:6px">P = I²R · فقد حراري بالحمل الطبيعي h≈12 W/(m²·K) · خواص النحاس والألومنيوم من CRC.</div>';
    $('#f-out').innerHTML = h;
    animateFault(r, opts);
    if (r.severity >= 5) A.explosion(0.9);
    else if (r.severity === 4) { A.crackle(18, 0.8); setTimeout(function () { A.ignite(0.7); }, 400); }
    else if (r.severity === 3) { A.hiss(0.8); A.crackle(8, 0.5); }
    else if (r.severity === 2) A.hiss(0.4);
    else A.blip();
  }

  function animateFault(r, opts) {
    var cv = document.getElementById('f-canvas');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    cv.width = cv.clientWidth; cv.height = 130;
    var w = cv.width, hh = cv.height;
    var t0 = performance.now();
    var parts = [];
    function colorFor(tempC) {
      // نحاس → أحمر → برتقالي → أبيض
      if (tempC < 80) return '#b87333';
      if (tempC < 300) return mix('#b87333', '#d64a1e', (tempC - 80) / 220);
      if (tempC < 700) return mix('#d64a1e', '#ffb347', (tempC - 300) / 400);
      return mix('#ffb347', '#fff3c4', Math.min(1, (tempC - 700) / 600));
    }
    function mix(a, b, t) {
      function p(x) { return [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)]; }
      var A1 = p(a), B1 = p(b);
      return 'rgb(' + Math.round(A1[0] + (B1[0] - A1[0]) * t) + ',' + Math.round(A1[1] + (B1[1] - A1[1]) * t) + ',' + Math.round(A1[2] + (B1[2] - A1[2]) * t) + ')';
    }
    function frame(now) {
      var t = (now - t0) / 1000;
      var tempC = r.T(t) - 273.15;
      ctx.clearRect(0, 0, w, hh);
      ctx.fillStyle = '#070d16'; ctx.fillRect(0, 0, w, hh);
      // السلك
      var y = hh * 0.62;
      ctx.strokeStyle = colorFor(tempC);
      ctx.lineWidth = Math.max(4, Math.min(10, 3 + opts.areaMM2));
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(w * 0.08, y); ctx.lineTo(w * 0.92, y); ctx.stroke();
      // هالة حرارية
      if (tempC > 120) {
        var grd = ctx.createLinearGradient(0, y - 26, 0, y + 26);
        grd.addColorStop(0, 'rgba(255,120,40,0)');
        grd.addColorStop(0.5, 'rgba(255,120,40,' + Math.min(0.45, (tempC - 120) / 900) + ')');
        grd.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = grd; ctx.fillRect(w * 0.08, y - 26, w * 0.84, 52);
      }
      // شرر ودخان
      if (r.severity >= 3 && Math.random() < 0.35) {
        parts.push({ x: w * (0.1 + Math.random() * 0.8), y: y, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 90, life: 0.8, max: 0.8, type: r.severity >= 4 ? 'fire' : 'smoke' });
      }
      parts.forEach(function (p) {
        p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.life -= 0.016;
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.type === 'fire' ? '#ff9a3c' : '#8a97a8';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.type === 'fire' ? 3 : 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
      parts = parts.filter(function (p) { return p.life > 0; });
      // قراءة
      ctx.fillStyle = '#e8eefc'; ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText(fmt(tempC, 0) + ' °م', w - 12, 24);
      ctx.fillStyle = '#9fb0cc'; ctx.font = '11px system-ui';
      ctx.fillText(fmt(r.I, 1) + ' A · ' + fmt(r.P, 1) + ' W', w - 12, 42);
      if (t < 30) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* RC / RL */
  function runRC() {
    var v0 = +$('#rc-v').value || 0, R = +$('#rc-r').value || 1, C = (+$('#rc-c').value || 1) * 1e-6, t = +$('#rc-t').value || 0;
    var r = F.rc(v0, R, C, t);
    $('#rc-out').innerHTML = '<div class="k">' +
      '<span>ثابت الزمن τ = RC</span><span>' + fmt(r.tau * 1000, 2) + ' ms</span>' +
      '<span>الجهد عند ' + fmt(t, 2) + ' ms</span><span>' + fmt(r.v, 3) + ' V (' + fmt(r.v / v0 * 100, 0) + '%)</span>' +
      '<span>التيار</span><span>' + fmt(r.i * 1000, 3) + ' mA</span>' +
      '<span>الشحنة</span><span>' + fmt(r.q * 1e6, 1) + ' µC</span>' +
      '<span>الطاقة المخزنة</span><span>' + fmt(r.energy * 1e6, 1) + ' µJ (الحد الأقصى ' + fmt(r.maxEnergy * 1e6, 0) + ' µJ)</span>' +
      '</div>';
  }
  function runRL() {
    var v0 = +$('#rl-v').value || 0, R = +$('#rl-r').value || 1, L = (+$('#rl-l').value || 1) * 1e-3, t = +$('#rl-t').value || 0;
    var r = F.rl(v0, R, L, t);
    $('#rl-out').innerHTML = '<div class="k">' +
      '<span>ثابت الزمن τ = L/R</span><span>' + fmt(r.tau * 1000, 2) + ' ms</span>' +
      '<span>التيار عند ' + fmt(t, 2) + ' ms</span><span>' + fmt(r.i, 3) + ' A</span>' +
      '<span>الجهد على الملف (EMF عكسي)</span><span>' + fmt(r.emf, 3) + ' V</span>' +
      '<span>الطاقة المخزنة</span><span>' + fmt(r.energy * 1000, 2) + ' mJ</span>' +
      '</div>';
  }

  $('#f-run').addEventListener('click', function () { A.init(); A.resume(); runFault(); });
  ['#rc-v', '#rc-r', '#rc-c', '#rc-t'].forEach(function (s) { $(s).addEventListener('change', runRC); });
  ['#rl-v', '#rl-r', '#rl-l', '#rl-t'].forEach(function (s) { $(s).addEventListener('change', runRL); });
  runFault(); runRC(); runRL();
  window.LAB.runFault = runFault;
})();
