/* ============================================================
   اختبارات انحدار — معمل التفاعلات
   كل رقم محسوب بإيد من المعادلة والكتل المولية، والاختبار بيقارن.
   التشغيل:  node test-regression.js
   ============================================================ */
global.window = undefined;
require('./core-data.js');
require('./core-chem-data.js');
require('./core-chem.js');
var C = globalThis.UL.Chem;

var fails = 0, passes = 0;
function close(name, got, want, tolPct, unit) {
  var ok = got != null && isFinite(got) && Math.abs(got - want) <= Math.abs(want) * (tolPct / 100);
  if (ok) { passes++; console.log('  ✓ ' + name + ': ' + (got == null ? 'null' : got.toFixed(4)) + ' ' + (unit || '') + ' (متوقع ' + want + ')'); }
  else { fails++; console.log('  ✗ ' + name + ': ' + got + ' ' + (unit || '') + ' — المتوقع ' + want + ' (±' + tolPct + '%)'); }
}
function solve(a, b, ma, mb, opts) {
  var comb = C.combine(a, b);
  if (!comb.ok) throw new Error('مفيش تفاعل: ' + a + ' + ' + b + ' — ' + comb.reason);
  var am = {}; am[a] = ma; if (b !== a) am[b] = mb;
  return C.solve(comb.reaction, am, opts || { env: { T: 298.15, P: 101325 } });
}

/* ---------- 1) إطفاء الجير: CaO + H2O → Ca(OH)2 ----------
   100 جم CaO ÷ 56.077 = 1.7833 مول
   Ca(OH)2 = 1.7833 × 74.093 = 132.13 جم
   ΔH ≈ -63.7 kJ/mol → حرارة = 113.6 kJ
   1 كجم ماء زايد + الناتج: dT = Q / (Σ n·cp) = 116215 / (4186 + ~432) ≈ 25 K
*/
console.log('\n1) CaO + H2O (100 جم + 100 جم، 1 كجم ماء زايد)');
var r1 = solve('CaO', 'H2O', 100, 100, { env: { T: 298.15, P: 101325 }, waterKg: 1 });
close('مدى التفاعل', r1.extent, 1.7833, 0.5, 'mol');
close('كتلة Ca(OH)2', r1.products[0].mass, 132.13, 1, 'g');
close('حرارة التفاعل', r1.heatKJ, 113.6, 4, 'kJ');
close('ارتفاع الحرارة', r1.dT, 25.1, 8, 'K');

/* ---------- 2) صوديوم + ماء: 2Na + 2H2O → 2NaOH + H2 ----------
   2.3 جم Na ÷ 22.99 = 0.10004 مول → H2 = 0.05 مول = 1.224 لتر عند 25 °م و1 atm
   NaOH = 0.1 × 40.0 = 4.0 جم · ΔH = -184.6 kJ لكل مول Na → 0.1 × 184.6 = 18.44 kJ
*/
console.log('\n2) Na + H2O (2.3 جم + 100 جم)');
var r2 = solve('Na', 'H2O', 2.3, 100, { env: { T: 298.15, P: 101325 }, waterKg: 0.1 });
close('مدى التفاعل', r2.extent, 0.05, 1, 'mol');
close('مولات الهيدروجين', r2.gasMol, 0.05, 1, 'mol');
close('حجم الهيدروجين', r2.gasVolL, 1.224, 2, 'L');
close('حرارة التفاعل', r2.heatKJ, 18.44, 3, 'kJ');

/* ---------- 3) تعادل: NaOH + HCl → NaCl + H2O ----------
   4.0 جم NaOH = 0.1 مول · 3.65 جم HCl = 0.1 مول → 5.844 جم NaCl
   ΔH = -57.3 kJ/mol → 5.73 kJ
*/
console.log('\n3) NaOH + HCl (4.0 جم + 3.65 جم)');
var r3 = solve('NaOH_aq', 'HCl_aq', 4.0, 3.65, { env: { T: 298.15, P: 101325 }, waterKg: 0.1 });
close('مدى التفاعل', r3.extent, 0.1, 1.5, 'mol');
close('كتلة NaCl', r3.products[0].mass, 5.844, 1.5, 'g');
close('حرارة التفاعل', r3.heatKJ, 5.73, 6, 'kJ');

/* ---------- 4) ترسيب: AgNO3 + NaCl → AgCl + NaNO3 ----------
   1.7 جم AgNO3 = 0.0100 مول → AgCl = 0.01 × 143.32 = 1.433 جم
*/
console.log('\n4) AgNO3 + NaCl (1.7 جم + 5.85 جم)');
var r4 = solve('AgNO3', 'NaCl', 1.7, 5.85, { env: { T: 298.15, P: 101325 }, waterKg: 0.1 });
close('مدى التفاعل', r4.extent, 0.0100, 1.5, 'mol');
close('كتلة AgCl', r4.products[0].mass, 1.433, 2, 'g');

/* ---------- 5) اتساق الوحدات: مضاعفة الكمية = مضاعفة النواتج ---------- */
console.log('\n5) مضاعفة الكمية = مضاعفة النواتج (CaO + H2O)');
var rA = solve('CaO', 'H2O', 10, 100, { env: { T: 298.15, P: 101325 }, waterKg: 1 });
var rB = solve('CaO', 'H2O', 20, 100, { env: { T: 298.15, P: 101325 }, waterKg: 1 });
close('نسبة الكتلة (20/10 جم)', rB.products[0].mass / rA.products[0].mass, 2.0, 1, '×');
close('نسبة الحرارة (20/10 جم)', rB.heatKJ / rA.heatKJ, 2.0, 1, '×');
close('نسبة مولات الناتج', rB.products[0].mol / rA.products[0].mol, 2.0, 1, '×');

/* ---------- 6) حفظ الكتلة ---------- */
console.log('\n6) حفظ الكتلة (CaO + H2O)');
close('كتلة داخلة = كتلة خارجة + زايد', r1.massIn, r1.massOut, 0.5, 'g');

console.log('\n' + passes + ' نجحوا · ' + fails + ' فشلوا');
process.exit(fails ? 1 : 0);
