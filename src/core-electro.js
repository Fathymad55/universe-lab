/* ============================================================
   مِعمل الكون — الكهرباء وحالات المادة
   • محلّل دواير DC بطريقة العُقد (Modified Nodal Analysis)
     يحل قوانين كيرشوف فعليًا (مصفوفة G وحل جبري) — مش صيغ جاهزة.
   • كشف القصر والحِمل الزائد من التيار والقدرة الحقيقية.
   • حالات المادة: انصهار/غليان مع تصحيح كلاوزيوس-كلايبيرون
     للمواد اللي عندنا حرارة تبخّر حقيقية ليها، وطاقة التسخين والتحول.
   ============================================================ */
(function (g) {
  'use strict';
  var U = (g.UL = g.UL || {});

  /* ---------- حل نظام خطي بطريقة جاوس ---------- */
  function solveLinear(A, b) {
    var n = b.length, i, j, k;
    var M = A.map(function (row, r) { return row.concat([b[r]]); });
    for (i = 0; i < n; i++) {
      var piv = i;
      for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[piv][i])) piv = j;
      if (Math.abs(M[piv][i]) < 1e-12) return null; // شبكة مفردة (مصدر تيار مفتوح/قصر مثالي)
      var tmp = M[i]; M[i] = M[piv]; M[piv] = tmp;
      for (j = i + 1; j < n; j++) {
        var f = M[j][i] / M[i][i];
        for (k = i; k <= n; k++) M[j][k] -= f * M[i][k];
      }
    }
    var x = new Array(n).fill(0);
    for (i = n - 1; i >= 0; i--) {
      var s = M[i][n];
      for (j = i + 1; j < n; j++) s -= M[i][j] * x[j];
      x[i] = s / M[i][i];
    }
    return x;
  }

  /* ---------- تحليل الدايرة ----------
     elements: [{type:'V'|'R', a, b, value, name}]
     العقدة 0 هي المرجع (أرضي). بترجع جهد كل عقدة، تيار كل عنصر، قدرته.
  */
  function analyze(elements, nodeCount) {
    var n = nodeCount - 1; // عدد العقد غير المرجعية
    var vs = elements.filter(function (e) { return e.type === 'V'; });
    var size = n + vs.length;
    var A = [], b = [], i, j;
    for (i = 0; i < size; i++) { A.push(new Array(size).fill(0)); b.push(0); }

    function idx(node) { return node - 1; } // العقدة 0 مرجع

    // المقاومات: G matrix
    elements.forEach(function (e) {
      if (e.type !== 'R') return;
      var g = 1 / Math.max(e.value, 1e-6);
      if (e.a !== 0) A[idx(e.a)][idx(e.a)] += g;
      if (e.b !== 0) A[idx(e.b)][idx(e.b)] += g;
      if (e.a !== 0 && e.b !== 0) { A[idx(e.a)][idx(e.b)] -= g; A[idx(e.b)][idx(e.a)] -= g; }
    });
    // المصادر: صف/عمود إضافي لكل مصدر
    vs.forEach(function (e, k) {
      var r = n + k;
      if (e.a !== 0) { A[idx(e.a)][r] += 1; A[r][idx(e.a)] += 1; }
      if (e.b !== 0) { A[idx(e.b)][r] -= 1; A[r][idx(e.b)] -= 1; }
      b[r] = e.value; // V(a) - V(b) = value
    });

    var x = solveLinear(A, b);
    if (!x) return { ok: false, reason: 'الدايرة مش قابلة للحل: قصر مباشر على المصدر أو مفيش مسار مقفول.' };

    var volts = [0].concat(x.slice(0, n));
    var out = elements.map(function (e) {
      var va = volts[e.a] || 0, vb = volts[e.b] || 0;
      var cur, pow;
      if (e.type === 'R') {
        cur = (va - vb) / Math.max(e.value, 1e-6);
        pow = cur * cur * e.value;
      } else {
        var k = vs.indexOf(e);
        cur = -x[n + k]; // تيار المصدر
        pow = Math.abs(cur * e.value);
      }
      return { name: e.name, type: e.type, a: e.a, b: e.b, value: e.value, v: va - vb, i: cur, p: pow };
    });
    return { ok: true, volts: volts, elements: out };
  }

  /* ---------- بناء التوبولوجيات ---------- */
  function buildCircuit(kind, opts) {
    var V = opts.V, r = opts.r, R1 = opts.R1, R2 = opts.R2, R3 = opts.R3;
    var el = [], nodes = 4;
    el.push({ type: 'V', a: 1, b: 0, value: V, name: 'البطارية' });
    if (r > 0) el.push({ type: 'R', a: 1, b: 2, value: r, name: 'المقاومة الداخلية' });
    else el.push({ type: 'R', a: 1, b: 2, value: 1e-4, name: 'سلك (مقاومة ضئيلة)' });
    if (kind === 'series') {
      el.push({ type: 'R', a: 2, b: 3, value: R1, name: 'مقاومة 1' });
      el.push({ type: 'R', a: 3, b: 4, value: R2, name: 'مقاومة 2' });
      el.push({ type: 'R', a: 4, b: 0, value: R3, name: 'مقاومة 3' });
      nodes = 5;
    } else if (kind === 'parallel') {
      el.push({ type: 'R', a: 2, b: 0, value: R1, name: 'مقاومة 1' });
      el.push({ type: 'R', a: 2, b: 0, value: R2, name: 'مقاومة 2' });
      el.push({ type: 'R', a: 2, b: 0, value: R3, name: 'مقاومة 3' });
      nodes = 3;
    } else { // mixed: R1 سلسلة ثم R2 || R3
      el.push({ type: 'R', a: 2, b: 3, value: R1, name: 'مقاومة 1 (سلسلة)' });
      el.push({ type: 'R', a: 3, b: 0, value: R2, name: 'مقاومة 2' });
      el.push({ type: 'R', a: 3, b: 0, value: R3, name: 'مقاومة 3' });
      nodes = 4;
    }
    return { elements: el, nodes: nodes };
  }

  function circuitReport(kind, opts) {
    var c = buildCircuit(kind, opts);
    var res = analyze(c.elements, c.nodes);
    if (!res.ok) return res;
    var total = Math.abs(res.elements[0].i);
    var warns = [];
    if (total > 100) warns.push('تيار ضخم (' + total.toFixed(1) + ' A) — ده قصر! الأسلاك هتسخن وتحرق.');
    else if (total > 10) warns.push('تيار عالي (' + total.toFixed(1) + ' A) — تأكد إن المقاومات تتحمل.');
    var maxP = 0;
    res.elements.forEach(function (e) { if (e.type === 'R') maxP = Math.max(maxP, e.p); });
    if (maxP > 5) warns.push('قدرة عالية على مقاومة (' + maxP.toFixed(1) + ' W) — هتسخن جدًا (حِمل زائد).');
    return { ok: true, total: total, elements: res.elements, volts: res.volts, warnings: warns, maxP: maxP };
  }

  /* ---------- حالات المادة ---------- */
  // حرارة تبخّر مولية (kJ/mol) عند نقطة الغليان — للمواد اللي عندنا قيمها
  var HVAP = { water: 40.65, ethanol: 38.56, mercury: 59.2, ln2: 5.56, lox: 6.82, lh2: 0.9 };
  var HFUS = { water: 6.01, ice: 6.01, ethanol: 4.93, iron: 13.8, aluminium: 10.7, copper: 13.0, lead: 4.77, steel: 13.8 };

  function stateAt(mat, T, P) {
    var Tm = mat.melt, Tb = mat.boil;
    var P0 = 101325;
    var TbEff = Tb;
    if (Tb && HVAP[mat.id] != null && P > 0) {
      var M = mat.id === 'water' ? 0.018 : mat.id === 'ethanol' ? 0.046 : 0.2;
      var L = HVAP[mat.id] * 1000 / M; // J/kg
      // كلاوزيوس-كلايبيرون: 1/Tb' = 1/Tb - R ln(P/P0)/ΔHvap(مولي)
      var Rg = 8.314;
      var inv = 1 / Tb - (Rg * Math.log(P / P0)) / (HVAP[mat.id] * 1000);
      if (inv > 0) TbEff = 1 / inv;
    }
    var state, note = '';
    if (Tm && T < Tm) state = 'صلب';
    else if (Tm && TbEff && T >= Tm && T < TbEff) state = 'سائل';
    else if (TbEff && T >= TbEff) state = 'غاز';
    else if (Tm && T >= Tm && !TbEff) state = 'سائل (الغليان غير معروف)';
    else state = 'غير معروف';
    if (mat.id === 'water' && P < 611) note = 'تحت 611 Pa المية بتتسامى (صلب → بخار) مباشرة.';
    return { state: state, TbEff: TbEff, Tm: Tm, note: note };
  }

  // الطاقة اللازمة لتسخين كتلة من T1 لـ T2 (مع التحولات)
  function heatEnergy(mat, massKg, T1, T2) {
    if (!(massKg > 0) || T2 === T1) return { Q: 0, steps: [] };
    var cp = mat.cp, steps = [], Q = 0;
    var dir = T2 > T1 ? 1 : -1;
    var pts = [T1];
    if (mat.melt && ((T1 < mat.melt && T2 > mat.melt) || (T1 > mat.melt && T2 < mat.melt))) pts.push(mat.melt);
    if (mat.boil && ((T1 < mat.boil && T2 > mat.boil) || (T1 > mat.boil && T2 < mat.boil))) pts.push(mat.boil);
    pts.push(T2);
    pts.sort(function (a, b) { return dir > 0 ? a - b : b - a; });
    for (var i = 1; i < pts.length; i++) {
      var dT = pts[i] - pts[i - 1];
      if (dT !== 0) {
        var q = massKg * cp * dT;
        Q += q; steps.push({ kind: 'تسخين', from: pts[i - 1], to: pts[i], Q: q });
      }
      var at = pts[i];
      if (mat.melt && Math.abs(at - mat.melt) < 1e-6 && HFUS[mat.id] != null) {
        var qf = massKg / (mat.id === 'water' ? 0.018 : 0.055) * HFUS[mat.id] * 1000;
        Q += dir > 0 ? qf : -qf;
        steps.push({ kind: 'انصهار/تجمّد', from: at, to: at, Q: dir > 0 ? qf : -qf });
      }
      if (mat.boil && Math.abs(at - mat.boil) < 1e-6 && HVAP[mat.id] != null) {
        var qv = massKg / (mat.id === 'water' ? 0.018 : 0.046) * HVAP[mat.id] * 1000;
        Q += dir > 0 ? qv : -qv;
        steps.push({ kind: 'تبخّر/تكثّف', from: at, to: at, Q: dir > 0 ? qv : -qv });
      }
    }
    return { Q: Q, steps: steps };
  }

  U.Electro = {
    analyze: analyze, circuitReport: circuitReport, buildCircuit: buildCircuit,
    stateAt: stateAt, heatEnergy: heatEnergy, solveLinear: solveLinear,
    HVAP: HVAP, HFUS: HFUS
  };
})(typeof window !== 'undefined' ? window : globalThis);
