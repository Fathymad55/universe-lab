/* ============================================================
   تدقيق وحدات على كل التفاعلات: كتلة، حرارة، غاز، مدى
   node audit-units.js
   ============================================================ */
global.window = undefined;
require('./core-data.js'); require('./core-chem-data.js'); require('./core-chem.js');
var C = globalThis.UL.Chem;

function mapId(raw) {
  var m = /^(.+)\(([a-z]+)\)$/.exec(raw);
  if (!m) return C.SUB[raw] ? raw : null;
  var base = m[1], st = m[2];
  if (C.SUB[base]) return base;
  var cand = base + '_' + st;
  if (C.SUB[cand]) return cand;
  if (st === 'l' && C.SUB[base + '_g']) return base;
  return null;
}


/* ---------- توازن المعادلة المعروضة نفسها: عدّ ذرات كل عنصر على الطرفين ---------- */
function displayedEquation(r) {
  function side(list) {
    return list.map(function (x) {
      var s = C.SUB[x[0]];
      return (x[1] > 1 ? x[1] : '') + (s ? s.f : x[0]);
    }).join(' + ');
  }
  return side(r.r) + ' -> ' + side(r.p);
}
function parseTerm(term) {
  var m = /^\s*(\d*)\s*(.+?)\s*$/.exec(term);
  var coef = m[1] ? parseInt(m[1], 10) : 1;
  return { coef: coef, formula: m[2] };
}
function checkDisplayed(r) {
  var eq = displayedEquation(r);
  var parts = eq.split('->');
  var counts = [{}, {}];
  parts.forEach(function (part, si) {
    part.split('+').forEach(function (term) {
      var t = parseTerm(term);
      var a = C.parseFormula(t.formula) || {};
      Object.keys(a).forEach(function (el) {
        counts[si][el] = (counts[si][el] || 0) + a[el] * t.coef;
      });
    });
  });
  var els = Object.keys(counts[0]).concat(Object.keys(counts[1]));
  var bad = [];
  els.forEach(function (el) {
    var l = counts[0][el] || 0, rr = counts[1][el] || 0;
    if (Math.abs(l - rr) > 1e-9) bad.push(el + ': ' + l + ' مقابل ' + rr);
  });
  return { eq: eq, bad: bad };
}

var bad = [], okCount = 0, noHeat = 0, skipped = [], unbalanced = [];
C.ALL.forEach(function (rxn) {
  var am = {};
  rxn.r.forEach(function (x) { am[x[0]] = 100; });
  var opts = { env: { T: 298.15, P: 101325 }, waterKg: 1 };
  if (rxn.cond && rxn.cond.catalyst) opts.catalyst = true;
  var res = C.solve(rxn, am, opts);
  var name = rxn.ar || rxn.id;
  if (!res.ok) { bad.push([name, 'solve failed: ' + res.reason]); return; }

  var relMass = Math.abs(res.massIn - res.massOut) / Math.max(res.massIn, 1e-9);
  if (relMass > 0.005) bad.push([name, 'كتلة غير متوازنة: داخل ' + res.massIn.toFixed(3) + ' جم، خارج ' + res.massOut.toFixed(3) + ' جم']);

  if (res.dH != null) {
    var want = -res.dH * res.extent;
    if (Math.abs(want - res.heatKJ) > Math.abs(want) * 0.01 + 0.01) {
      bad.push([name, 'حرارة غير متسقة: ' + res.heatKJ.toFixed(2) + ' kJ مقابل ' + want.toFixed(2) + ' kJ']);
    }
  } else { noHeat++; }

  if (res.gasMol > 0) {
    var wantV = res.gasMol * 24.465;
    if (Math.abs(wantV - res.gasVolL) > Math.abs(wantV) * 0.01 + 0.01) {
      bad.push([name, 'حجم غاز غير متسق: ' + res.gasVolL.toFixed(3) + ' لتر مقابل ' + wantV.toFixed(3)]);
    }
  }

  var bal = checkDisplayed(rxn);
  if (bal.bad.length) unbalanced.push(bal.eq + '  ||  ' + bal.bad.join(' · '));
  if (!(res.extent > 0)) bad.push([name, 'مدى التفاعل مش موجب']);
  res.products.forEach(function (p) { if (!(p.mass >= 0)) bad.push([name, 'كتلة ناتج سالبة: ' + p.sp.f]); });
  okCount++;
});


/* ---------- اختبار سلبي: لازم الفحص يمسك معادلة غلط ---------- */
(function () {
  var fake = { r: [['Fe2O3', 1], ['Al', 2]], p: [['Fe', 2], ['Al2O3', 2]] };
  var res = checkDisplayed(fake);
  if (!res.bad.length) {
    console.log('فشل الاختبار السلبي: الفحص مش بيمسك معادلة مش موزونة!');
    process.exit(1);
  }
  console.log('اختبار سلبي: الفحص بيمسك ' + res.bad.length + ' عنصر مش متوازن في معادلة مكسورة عن قصد');
})();

console.log('تفاعلات مفحوصة: ' + C.ALL.length + ' · سليمة: ' + okCount + ' · بدون بيانات حرارة: ' + noHeat);
if (skipped.length) { console.log('مش اتحلّت (محتاجة مراجعة):'); skipped.forEach(function (x) { console.log('  - ' + x); }); }
if (bad.length) {
  console.log('\nمشاكل (' + bad.length + '):');
  bad.forEach(function (b) { console.log('  x ' + b[0] + ' — ' + b[1]); });
  process.exit(1);
} else {
  if (unbalanced.length) {
  console.log('\nمعادلات مش موزونة (' + unbalanced.length + '):');
  unbalanced.forEach(function (u) { console.log('  ! ' + u); });
  process.exit(1);
}
console.log('\nكل المعادلات موزونة ذريًا وكل الوحدات متسقة');
}
