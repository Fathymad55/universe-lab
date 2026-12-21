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

var bad = [], okCount = 0, noHeat = 0, skipped = [];
globalThis.UL.DATA.REACTIONS.forEach(function (raw) {
  var a0 = mapId(raw.reactants[0][0]);
  var b0 = raw.reactants[1] ? mapId(raw.reactants[1][0]) : a0;
  if (!a0 || !b0) { skipped.push((raw.ar || raw.id) + ' (نوع مش موجود في القاعدة)'); return; }
  var opts = {};
  if (raw.needs === 'catalyst') opts.catalyst = true;
  if (raw.needs === 'heat') opts.heat = true;
  if (raw.needs === 'ignite') opts.ignite = true;
  var comb = C.combine(a0, b0, opts);
  if (!comb.ok) { skipped.push((raw.ar || raw.id) + ' (' + comb.reason + ')'); return; }
  var rxn = comb.reaction;
  var am = {};
  rxn.r.forEach(function (x) { am[x[0]] = 100; });
  var res = C.solve(rxn, am, { env: { T: 298.15, P: 101325 }, waterKg: 1 });
  var name = raw.ar || raw.id;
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

  if (!(res.extent > 0)) bad.push([name, 'مدى التفاعل مش موجب']);
  res.products.forEach(function (p) {
    if (!(p.mass >= 0)) bad.push([name, 'كتلة ناتج سالبة: ' + p.sp.f]);
  });
  okCount++;
});

console.log('تفاعلات مفحوصة: ' + globalThis.UL.DATA.REACTIONS.length + ' · سليمة: ' + okCount + ' · بدون بيانات حرارة: ' + noHeat);
if (skipped.length) { console.log('مش اتحلّت (محتاجة مراجعة):'); skipped.forEach(function (x) { console.log('  - ' + x); }); }
if (bad.length) {
  console.log('\nمشاكل (' + bad.length + '):');
  bad.forEach(function (b) { console.log('  x ' + b[0] + ' — ' + b[1]); });
  process.exit(1);
} else {
  console.log('\nكل التفاعلات متسقة الوحدات');
}
