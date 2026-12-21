/* ============================================================
   مِعمل الكون — الواجهة: القسم الفيزيائي
   ============================================================ */
(function () {
  'use strict';
  var U = window.UL, P = U.Physics, C = U.Chem, D = U.DATA, A = window.LabAudio;
  var $ = function (s) { return document.querySelector(s); };
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  var LRI = '\u2066', PDI = '\u2069';   // عزل اتجاه: الرقم يفضل LTR جوه نص عربي
  function group(s) {                     // 142984 -> 142,984
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }
  var fmt = function (v, d) {
    if (v == null || !isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a === 0) return '0';
    var dec = d == null ? 2 : d;
    // أرقام عادية: أقل من 1e12 — تتكتب كاملة بفواصل آلاف
    if (a < 1e12 && a >= 1e-3) {
      if (a >= 1e4) return LRI + group(v.toFixed(0)) + PDI;
      return LRI + group(v.toFixed(dec)) + PDI;
    }
    // علمي: 1.99 × 10³⁰ — بأُس مرتفع وعزل اتجاه
    var e = Math.floor(Math.log10(a));
    var m = v / Math.pow(10, e);
    if (Math.abs(m) >= 9.995) { m /= 10; e += 1; }
    var exp = String(Math.abs(e)).split('').map(function (ch) { return SUP[ch]; }).join('');
    return LRI + m.toFixed(2) + ' × 10' + (e < 0 ? SUP['-'] : '') + exp + PDI;
  };
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  window.LAB = { fmt: fmt, toast: toast };

  /* ---------- التبويبات ---------- */
  var tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.remove('active'); });
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      document.getElementById('tab-' + b.dataset.tab).classList.add('active');
      if (b.dataset.tab === 'lab') resizeCanvas();
      A.init();
    });
  });

  /* ============================================================
     القسم الفيزيائي
     ============================================================ */
  var world = new P.World({ env: 'earth' });
  var running = false, raf = null, lastT = 0, paused = true;
  var particles = [], flashes = [];
  var canvas = $('#lab-canvas'), ctx = canvas.getContext('2d');
  var matSel = $('#mat-select'), envSel = $('#env-select');

  D.MATERIALS.forEach(function (m) {
    var o = document.createElement('option');
    o.value = m.id; o.textContent = m.ar + ' — ' + m.en;
    matSel.appendChild(o);
  });
  matSel.value = 'steel';

  D.ENVIRONMENTS.forEach(function (e) {
    var o = document.createElement('option');
    o.value = e.id; o.textContent = e.ar;
    envSel.appendChild(o);
  });

  function envById(id) {
    for (var i = 0; i < D.ENVIRONMENTS.length; i++) if (D.ENVIRONMENTS[i].id === id) return D.ENVIRONMENTS[i];
    return D.ENVIRONMENTS[0];
  }
  function setEnv(id) {
    var e = Object.assign({}, envById(id));
    if (id === 'custom' || id === 'lab') {
      e.g = +$('#env-g').value; e.P = +$('#env-p').value; e.T = +$('#env-t').value;
    }
    world.setEnv(e);
    world.dragOn = $('#t-drag').checked;
    world.liquid.on = $('#t-water').checked && (e.liquid || false);
    world.sand.on = $('#t-sand').checked;
    $('#env-custom').style.display = (id === 'custom' || id === 'lab') ? 'flex' : 'none';
    renderEnvFacts(e);
  }
  function renderEnvFacts(e) {
    var rho = P.gasDensity(e), c = P.speedOfSound(e);
    var rhoTxt = e.P > 0 ? fmt(rho, 4) + ' kg/m³' : 'فراغ (0)';
    var sndTxt = c > 0 ? fmt(c, 0) + ' m/s' : 'لا يوجد صوت';
    $('#env-facts').innerHTML =
      '<div class="k">' +
      '<span>الجاذبية</span><span>' + fmt(e.g, 2) + ' m/s²</span>' +
      '<span>الضغط</span><span>' + (e.P > 0 ? fmt(e.P / 101325, 3) + ' ضغط جوي' : '≈ صفر') + '</span>' +
      '<span>الحرارة</span><span>' + fmt(e.T, 1) + ' K (' + fmt(e.T - 273.15, 0) + ' °C)</span>' +
      '<span>كثافة الوسط</span><span>' + rhoTxt + '</span>' +
      '<span>سرعة الصوت</span><span>' + sndTxt + '</span>' +
      '</div>' + (e.note ? '<div class="note" style="margin-top:6px">' + e.note + '</div>' : '');
  }

  envSel.addEventListener('change', function () { setEnv(envSel.value); });
  ['#env-g', '#env-p', '#env-t'].forEach(function (s) {
    $(s).addEventListener('change', function () { setEnv(envSel.value); });
  });
  ['#t-drag', '#t-water', '#t-sand'].forEach(function (s) {
    $(s).addEventListener('change', function () {
      world.dragOn = $('#t-drag').checked;
      world.liquid.on = $('#t-water').checked;
      world.sand.on = $('#t-sand').checked;
      world.bodies.forEach(function (b) { b.awake = true; b.sleepT = 0; });
    });
  });
  $('#t-grav').addEventListener('change', function () {
    world.gravityOn = this.checked;
    world.bodies.forEach(function (b) { b.awake = true; b.sleepT = 0; });
  });
  $('#t-sound').addEventListener('change', function () { A.setEnabled(this.checked); });
  $('#r-range').addEventListener('input', function () { $('#r-val').textContent = this.value; });

  /* ---------- الرسم ---------- */
  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(r.width * dpr));
    canvas.height = Math.max(220, Math.floor(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);

  function toScreen(x, y, scale, ox, oy) { return [ox + x * scale, oy - y * scale]; }

  function draw() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    // كاميرا تلقائية: تظبط على الأجسام الموجودة وتشمل مرجع المقاس
    var viewW = world.W, viewH = world.H, cx = world.W / 2, cy = world.H / 2;
    var bs = world.bodies.filter(function (b) { return isFinite(b.x) && isFinite(b.y); });
    if (bs.length) {
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      bs.forEach(function (b) {
        minX = Math.min(minX, b.x - b.r); maxX = Math.max(maxX, b.x + b.r);
        minY = Math.min(minY, b.y - b.r); maxY = Math.max(maxY, b.y + b.r);
      });
      var bw = Math.max(maxX - minX, 0.02), bh = Math.max(maxY - minY, 0.02);
      var pad = Math.max(0.12, Math.max(bw, bh) * 0.55);
      viewW = bw + pad * 2; viewH = bh + pad * 2;
      cx = (minX + maxX) / 2; cy = (minY + maxY) / 2;
    }
    var scale = Math.min(w / viewW, h / viewH);
    scale = Math.min(scale, 900);
    var ox = w / 2 - cx * scale;
    var oy = h / 2 + cy * scale;
    ctx.clearRect(0, 0, w, h);
    // خلفية متدرجة
    var grd = ctx.createLinearGradient(0, 0, 0, h);
    if (world.env.g > 0) { grd.addColorStop(0, '#1b2b46'); grd.addColorStop(0.55, '#16243a'); grd.addColorStop(1, '#243a56'); }
    else { grd.addColorStop(0, '#101c30'); grd.addColorStop(1, '#1a2740'); }
    ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);

    // شبكة مترية
    var CAND = [1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20];
    var step = CAND[CAND.length - 1];
    for (var ci = 0; ci < CAND.length; ci++) { if (CAND[ci] * scale >= 45) { step = CAND[ci]; break; } }
    ctx.strokeStyle = 'rgba(150,190,235,.13)'; ctx.lineWidth = 1;
    var gx0 = Math.floor((0 - ox) / scale / step) * step, gx1 = (w - ox) / scale;
    for (var gx = gx0; gx <= gx1; gx += step) {
      var p1 = toScreen(gx, 0, scale, ox, oy);
      ctx.beginPath(); ctx.moveTo(p1[0], 0); ctx.lineTo(p1[0], h); ctx.stroke();
    }
    for (var gy = 0; gy <= oy / scale; gy += step) {
      var p2 = toScreen(0, gy, scale, ox, oy);
      ctx.beginPath(); ctx.moveTo(0, p2[1]); ctx.lineTo(w, p2[1]); ctx.stroke();
    }

    // ماء
    if (world.liquid.on) {
      var wl = toScreen(0, world.liquid.level, scale, ox, oy);
      ctx.fillStyle = 'rgba(60,150,220,.22)';
      ctx.fillRect(ox, wl[1], world.W * scale, oy - wl[1]);
      ctx.strokeStyle = 'rgba(120,200,255,.55)'; ctx.beginPath();
      ctx.moveTo(ox, wl[1]); ctx.lineTo(ox + world.W * scale, wl[1]); ctx.stroke();
    }
    // رمل
    if (world.sand.on) {
      var st = toScreen(0, world.sand.top, scale, ox, oy);
      ctx.fillStyle = '#8a7440';
      ctx.fillRect(ox, st[1], world.W * scale, oy - st[1]);
      ctx.fillStyle = 'rgba(255,230,160,.25)';
      for (var i = 0; i < 400; i++) {
        var rx = Math.random() * world.W, ry = Math.random() * world.sand.top;
        var ps = toScreen(rx, ry, scale, ox, oy);
        ctx.fillRect(ps[0], ps[1], 1.5, 1.5);
      }
    }
    // الأرض
    var g0 = toScreen(0, 0, scale, ox, oy);
    ctx.fillStyle = '#111c2e'; ctx.fillRect(ox, g0[1], world.W * scale, h - g0[1]);
    ctx.strokeStyle = 'rgba(120,170,230,.5)'; ctx.beginPath();
    ctx.moveTo(ox, g0[1]); ctx.lineTo(ox + world.W * scale, g0[1]); ctx.stroke();

    // المقاطع
    world.segments.forEach(function (s) {
      var a = toScreen(s.ax, s.ay, scale, ox, oy), b = toScreen(s.bx, s.by, scale, ox, oy);
      ctx.strokeStyle = '#3a4f70'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = 'rgba(140,190,255,.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    });

    // مرجع مقاس حقيقي: مسطرة مترية + مجسم إنسان 1.75 م
    if (scale * 1.9 < h * 0.95) (function () {
      var hx = (0 - ox) / scale + 0.35;
      var hp = toScreen(hx, 0, scale, ox, oy);
      var hTop = toScreen(hx, 1.75, scale, ox, oy);
      ctx.fillStyle = 'rgba(170,205,245,.38)';
      ctx.beginPath();
      ctx.arc(hp[0], hTop[1] + 0.22 * scale, 0.11 * scale, 0, Math.PI * 2); // الرأس
      ctx.fill();
      ctx.fillRect(hp[0] - 0.20 * scale, hTop[1] + 0.34 * scale, 0.40 * scale, 0.62 * scale); // الجذع
      ctx.fillRect(hp[0] - 0.13 * scale, hTop[1] + 0.96 * scale, 0.11 * scale, 0.78 * scale); // رجل
      ctx.fillRect(hp[0] + 0.02 * scale, hTop[1] + 0.96 * scale, 0.11 * scale, 0.78 * scale);
      ctx.fillStyle = 'rgba(160,190,230,.55)';
      ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('1.75 م', hp[0], hTop[1] - 6);
    })();
    var unit = scale > 600 ? { s: 0.001, label: 'مم', mul: 1000 } : scale > 40 ? { s: 0.01, label: 'سم', mul: 100 } : { s: 1, label: 'م', mul: 1 };
    var tickStep = unit.s;
    while (tickStep * scale < 70) tickStep *= 2;
    var rp0 = toScreen(0, 0, scale, ox, oy);
    ctx.strokeStyle = 'rgba(210,232,255,.6)'; ctx.lineWidth = 1.5;
    if (rp0[1] > 0 && rp0[1] < h) { ctx.beginPath(); ctx.moveTo(0, rp0[1]); ctx.lineTo(w, rp0[1]); ctx.stroke(); }
    var first = Math.ceil((-ox) / scale / tickStep) * tickStep;
    if (rp0[1] > 0 && rp0[1] < h) for (var mm = first; mm <= (w - ox) / scale; mm += tickStep) {
      var rp = toScreen(mm, 0, scale, ox, oy);
      ctx.beginPath(); ctx.moveTo(rp[0], rp[1]); ctx.lineTo(rp[0], rp[1] + 8); ctx.stroke();
      ctx.fillStyle = 'rgba(210,232,255,.75)'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(Math.round(mm * unit.mul) + ' ' + unit.label, rp[0], rp[1] + 20);
    }

    // الأجسام
    world.bodies.forEach(function (b) {
      var p = toScreen(b.x, b.y, scale, ox, oy);
      var R = Math.max(b.r * scale, 3.5);
      // أثر الحركة
      if (b.trail.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(120,200,255,.25)'; ctx.lineWidth = 2;
        for (var k = 0; k < b.trail.length; k++) {
          var tp = toScreen(b.trail[k].x, b.trail[k].y, scale, ox, oy);
          if (k === 0) ctx.moveTo(tp[0], tp[1]); else ctx.lineTo(tp[0], tp[1]);
        }
        ctx.stroke();
      }
      var g2 = ctx.createRadialGradient(p[0] - R * 0.35, p[1] - R * 0.35, R * 0.1, p[0], p[1], R);
      g2.addColorStop(0, '#ffffff');
      g2.addColorStop(0.25, b.color);
      g2.addColorStop(1, shade(b.color, -55));
      ctx.beginPath(); ctx.arc(p[0], p[1], R, 0, Math.PI * 2);
      ctx.fillStyle = g2; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
      // خط الدوران
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(p[0] + Math.cos(b.angle) * R * 0.85, p[1] + Math.sin(b.angle) * R * 0.85);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
    });

    // الجزيئات (شرر/غبار/شظايا)
    for (var q = particles.length - 1; q >= 0; q--) {
      var pt = particles[q];
      var pp = toScreen(pt.x, pt.y, scale, ox, oy);
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.type === 'spark') {
        ctx.fillRect(pp[0], pp[1], 2.5, 2.5);
      } else if (pt.type === 'shard') {
        ctx.beginPath(); ctx.moveTo(pp[0], pp[1]);
        ctx.lineTo(pp[0] + 4, pp[1] + 6); ctx.lineTo(pp[0] - 3, pp[1] + 5);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(pp[0], pp[1], pt.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  function shade(hex, amt) {
    var n = parseInt(hex.replace('#', ''), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- تأثيرات حسب المادة ---------- */
  function spawnParticles(b, power) {
    var mat = b.mat, id = mat.id;
    var n = Math.round(6 + 26 * Math.min(1, power));
    var kind = 'spark';
    var color = '#ffd166';
    if (/glass|ice|diamond/.test(id)) { kind = 'shard'; color = '#bfe9f5'; }
    else if (/concrete|granite|sandstone|limestone|brick|basalt|clay|stone/.test(id)) { kind = 'dust'; color = '#c9c3b4'; }
    else if (/sand|wetsand|gravel|snow/.test(id)) { kind = 'dust'; color = '#d9c48a'; }
    else if (/wood|oak|pine|balsa|cork|bamboo|paper/.test(id)) { kind = 'dust'; color = '#c49a63'; }
    else if (/rubber|foam|silicone|pet|pvc|poly/.test(id)) { kind = 'dust'; color = '#9aa3a8'; }
    else if (/water|seawater|ethanol|oil|honey/.test(id)) { kind = 'dust'; color = '#8fc9ee'; }
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = (0.5 + Math.random() * 2.4) * (0.4 + power);
      particles.push({
        x: b.x, y: b.y - b.r * 0.6,
        vx: Math.cos(ang) * sp, vy: Math.abs(Math.sin(ang)) * sp * 1.4,
        life: 0.5 + Math.random() * 0.8, maxLife: 1.3,
        color: color, size: 1 + Math.random() * 2.2, type: kind
      });
    }
  }

  function soundFor(b, power) {
    var id = b.mat.id;
    if (!A.isEnabled()) return;
    if (world.rho < 1e-6 && !world.liquid.on) return; // الفراغ: مفيش وسط ناقل
    if (/glass|ice|diamond/.test(id)) A.glass(power);
    else if (/concrete|granite|sandstone|limestone|brick|basalt|stone|clay/.test(id)) A.thud(power);
    else if (/wood|oak|pine|balsa|cork|bamboo/.test(id)) A.knock(power);
    else if (/rubber|foam|silicone|pet|pvc|poly/.test(id)) A.muffled(power);
    else if (/sand|snow|gravel/.test(id)) A.muffled(power * 0.6);
    else A.metal(power);
  }

  /* ---------- سجل الأحداث ---------- */
  var logEl = $('#lab-log');
  function addLog(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    logEl.prepend(d);
    while (logEl.children.length > 40) logEl.removeChild(logEl.lastChild);
  }

  world.onImpact = function (b, vn, jn, other, nx, ny) {
    var speed = Math.abs(vn);
    var ke = 0.5 * b.mass * speed * speed;
    var power = Math.min(1, speed / 12);
    spawnParticles(b, power);
    soundFor(b, power);
    // قوة الصدمة التقديرية: النبضة ÷ زمن التلامس (~4 ms)
    var forceN = jn / 0.004;
    var otherTxt = other ? (' مع ' + other.mat.ar) : '';
    var vacTxt = (world.rho < 1e-6 && !world.liquid.on) ? ' — <b>مفيش صوت في الفراغ</b>' : '';
    addLog('<b>' + b.mat.ar + '</b>' + otherTxt + ': اصطدام بـ ' + fmt(speed, 1) + ' m/s · طاقة حركة ' +
      fmt(ke, 0) + ' J · قوة صدمة ≈ ' + fmt(forceN / 1000, 1) + ' kN' + vacTxt);
  };

  /* ---------- الحلقة الرئيسية ---------- */
  function loop(t) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (!paused) {
      world.step(dt);
      world.bodies.forEach(function (b) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 60) b.trail.shift();
      });
    }
    // تحديث الجزيئات
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.vy -= (world.env.g || 0) * 0.35 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y < -1) particles.splice(i, 1);
    }
    draw();
    updateHud();
    if (Math.floor(t / 250) !== Math.floor(lastT / 250)) updateTable();
  }

  function updateHud() {
    var e = world.energy();
    var fps = 0;
    $('#lab-hud').innerHTML =
      '<span class="chip">الزمن <b>' + fmt(world.time, 2) + '</b> ث</span>' +
      '<span class="chip">طاقة كلية <b>' + fmt(e.total, 0) + '</b> J</span>' +
      '<span class="chip">حركة <b>' + fmt(e.ke, 0) + '</b> J</span>' +
      '<span class="chip">وضع <b>' + fmt(e.pe, 0) + '</b> J</span>' +
      '<span class="chip">' + (paused ? 'متوقف' : 'شغال') + '</span>';
  }

  function updateTable() {
    var hint = document.getElementById('lab-empty');
    if (hint) hint.hidden = world.bodies.length > 0;
    var tb = $('#body-table tbody');
    var html = '';
    world.bodies.forEach(function (b) {
      var v = Math.hypot(b.vx, b.vy);
      var ke = 0.5 * b.mass * v * v;
      html += '<tr><td>' + b.mat.ar + '<div class="src">قطر ' + fmt(b.r * 200, 1) + ' سم</div></td><td class="mono">' + fmt(b.mass, 2) + ' كجم</td><td class="mono">' +
        fmt(v, 2) + '</td><td class="mono">' + fmt(b.y - b.r, 2) + ' م</td><td class="mono">' + fmt(ke, 0) + ' J</td></tr>';
    });
    tb.innerHTML = html || '<tr><td colspan="5" class="note">مفيش أجسام — أضف جسم أو اختار تجربة جاهزة.</td></tr>';
  }

  /* ---------- الأزرار ---------- */
  $('#spawn').addEventListener('click', function () {
    var mat = D.MATERIALS.find(function (m) { return m.id === matSel.value; });
    var r = (+$('#r-range').value) / 100;
    var n = +$('#count-sel').value;
    for (var i = 0; i < n; i++) {
      world.add({
        mat: mat, r: r,
        x: world.W / 2 + (i - (n - 1) / 2) * (r * 2.6 + 0.15),
        y: world.H * 0.75
      });
    }
    paused = false; $('#play').textContent = 'إيقاف مؤقت';
    A.blip();
    toast('أضفت ' + n + ' × ' + mat.ar);
  });

  $('#play').addEventListener('click', function () {
    paused = !paused;
    this.textContent = paused ? 'تشغيل' : 'إيقاف مؤقت';
    A.init(); A.resume();
  });
  $('#reset').addEventListener('click', function () {
    world.clear(); particles = []; logEl.innerHTML = '';
    paused = true; $('#play').textContent = 'تشغيل';
    updateTable();
  });

  /* ---------- التجارب الجاهزة ---------- */
  var PRESETS = [
    { id: 'vacuum', ar: 'سقوط حر في الفراغ', run: function () {
        setup('custom', { g: 9.80665, P: 0, T: 288.15 }, false, false, false);
        addBall('steel', 0.05, 4, 10);
        addLog('كرة فولاذ من 10 م في فراغ: الزمن المتوقع 1.43 ث وسرعة الارتطام 14.0 m/s.');
      } },
    { id: 'air', ar: 'نفس السقوط في الهواء', run: function () {
        setup('earth', null, true, false, false);
        addBall('steel', 0.05, 4, 10);
        addLog('نفس الكرة في الهواء: مقاومة الهواء بتقلل السرعة النهائية — قارن الأرقام.');
      } },
    { id: 'elastic', ar: 'تصادم مرن في الفراغ', run: function () {
        setup('space', { g: 0, P: 0, T: 2.7 }, false, false, false);
        world.bodies.push(new P.Body({ mat: matOf('steel'), r: 0.3, x: 6, y: 7, vx: 4, e: 1, mu: 0 }));
        world.bodies.push(new P.Body({ mat: matOf('steel'), r: 0.3, x: 18, y: 7, vx: -4, e: 1, mu: 0 }));
        addLog('كرتين متساويتين بسرعة 4 m/s في الفراغ: الزخم محفوظ والسرعات بتتبادل.');
      } },
    { id: 'inelastic', ar: 'تصادم غير مرن', run: function () {
        setup('space', { g: 0, P: 0, T: 2.7 }, false, false, false);
        world.bodies.push(new P.Body({ mat: matOf('lead'), r: 0.3, x: 6, y: 7, vx: 5, e: 0.1, mu: 0.4 }));
        world.bodies.push(new P.Body({ mat: matOf('lead'), r: 0.3, x: 18, y: 7, vx: 0, e: 0.1, mu: 0.4 }));
        addLog('تصادم غير مرن: جزء من الطاقة بيتحول حرارة وتشوّه، والزخم برضه محفوظ.');
      } },
    { id: 'bounce', ar: 'قياس معامل الارتداد', run: function () {
        setup('custom', { g: 9.80665, P: 0, T: 288 }, false, false, false);
        addBall('steel', 0.1, 4, 4);
        addLog('كرة فولاذ من 4 م: ارتفاع الارتداد المتوقع = h × e² = 4 × 0.65² = 1.69 م.');
      } },
    { id: 'ramp', ar: 'تدحرج على منحدر 20°', run: function () {
        setup('custom', { g: 9.80665, P: 0, T: 288 }, false, false, false);
        var th = 20 * Math.PI / 180;
        world.segments.push({ ax: 1, ay: 0.2, bx: 1 + 16 * Math.cos(th), by: 0.2 + 16 * Math.sin(th) });
        world.bodies.push(new P.Body({ mat: matOf('steel'), r: 0.25, x: 13, y: 0.2 + 12 * Math.tan(th) + 0.25 / Math.cos(th) }));
        addLog('كرة مصمتة على منحدر 20°: التسارع النظري = (5/7)·g·sinθ = 2.40 m/s².');
      } },
    { id: 'float', ar: 'طفو: خشب وحديد في الماء', run: function () {
        setup('earth', null, true, true, false);
        world.liquid = { on: true, level: 6, rho: 997 };
        world.bodies.push(new P.Body({ mat: matOf('oak'), r: 0.4, x: 8, y: 8 }));
        world.bodies.push(new P.Body({ mat: matOf('steel'), r: 0.4, x: 16, y: 8 }));
        addLog('خشب 700 kg/m³ يطفو (70% مغمور)، فولاذ 7850 kg/m³ يغرق — الطفو بيعتمد على الكثافة.');
      } },
    { id: 'sand', ar: 'كرة حديد على رمل', run: function () {
        setup('earth', null, true, false, true);
        world.sand = { on: true, top: 1.4, k: 2.0e5, zeta: 0.55, mu: 0.7 };
        addBall('steel', 0.05, 6, 4);
        addLog('كرة حديد من 4 م على رمل: بتغرس ~15 سم لحظة الارتطام وبعدين تستقر على ~2.5 سم.');
      } },
    { id: 'moon', ar: 'نفس السقوط على القمر', run: function () {
        setup('moon', null, false, false, false);
        addBall('steel', 0.05, 4, 10);
        addLog('على القمر (1.62 m/s²): الزمن = √(2h/g) = 3.51 ث — أبطأ بكتير من الأرض.');
      } },
    { id: 'feather', ar: 'مطرقة وريشة في الفراغ', run: function () {
        setup('custom', { g: 9.80665, P: 0, T: 288 }, false, false, false);
        world.bodies.push(new P.Body({ mat: matOf('steel'), r: 0.12, x: 7, y: 9 }));
        world.bodies.push(new P.Body({ mat: matOf('foam'), r: 0.12, x: 13, y: 9 }));
        addLog('في الفراغ كل الأجسام بتقع بنفس التسارع مهما كانت كتلتها (تجربة أبولو 15).');
      } }
  ];

  function matOf(id) { return D.MATERIALS.find(function (m) { return m.id === id; }); }
  function addBall(matId, r, x, y) {
    world.add({ mat: matOf(matId), r: r, x: x, y: y });
  }
  function setup(envId, custom, drag, water, sand) {
    world.clear(); particles = []; logEl.innerHTML = '';
    envSel.value = envId;
    if (custom) {
      $('#env-g').value = custom.g; $('#env-p').value = custom.P; $('#env-t').value = custom.T;
    }
    $('#t-drag').checked = !!drag;
    $('#t-water').checked = !!water;
    $('#t-sand').checked = !!sand;
    setEnv(envId);
    world.liquid = { on: !!water, level: 5, rho: 997 };
    world.sand = { on: !!sand, top: 1.4, k: 2.0e5, zeta: 0.55, mu: 0.7 };
    paused = false; $('#play').textContent = 'إيقاف مؤقت';
  }

  var pdiv = $('#presets');
  PRESETS.forEach(function (p) {
    var b = document.createElement('button');
    b.className = 'b'; b.textContent = p.ar;
    b.addEventListener('click', function () { A.init(); A.resume(); p.run(); updateTable(); });
    pdiv.appendChild(b);
  });

  /* ---------- تشغيل ---------- */
  resizeCanvas();
  setEnv('earth');
  raf = requestAnimationFrame(function (t) { lastT = t; loop(t); });
  updateTable();
  window.LAB.world = world;
})();
