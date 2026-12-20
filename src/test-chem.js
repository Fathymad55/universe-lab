global.window = globalThis;
require('./core-data.js'); require('./core-chem-data.js'); require('./core-chem.js');
const UL = globalThis.UL, C = UL.Chem;
let fails = 0;
function check(name, got, want, tolPct, unit) {
  const err = Math.abs(got - want) / Math.abs(want || 1) * 100;
  const ok = err <= tolPct;
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${got.toFixed(4)} ${unit||''} | متوقع ${want.toFixed(4)} | خطأ ${err.toFixed(2)}%`);
}
const ENV = { T: 298.15, P: 101325 };

// 1) صوديوم + ماء
{
  const r = C.combine('Na', 'H2O');
  const s = C.solve(r.reaction, { Na: 2.3, H2O: 100 }, { env: ENV, waterKg: 0.1 });
  check('صوديوم 2.3جم — مدى التفاعل ξ', s.extent, 0.1001 / 2, 0.5, 'mol');
  const h2 = s.products.find(p => p.sp.id === 'H2');
  check('هيدروجين ناتج (مول)', h2.mol, 0.05005, 0.5, 'mol');
  check('حرارة التفاعل (kJ)', s.heatKJ, 184.28 * 0.1001, 0.5, 'kJ');
  check('حجم الهيدروجين (لتر عند 25°C)', s.gasVolL, 0.05005 * 24.465, 1, 'L');
  check('توازن الكتلة', s.massOut, s.massIn, 0.1, 'g');
}

// 2) صدأ الحديد
{
  const r = C.combine('Fe', 'O2');
  const s = C.solve(r.reaction, { Fe: 55.845, O2: 100 }, { env: ENV });
  check('صدأ 1 مول حديد — كتلة Fe2O3', s.products[0].mass, 79.844, 0.5, 'g');
  check('حرارة الصدأ لكل مول حديد (kJ)', s.heatKJ, 412.1, 0.5, 'kJ');
}

// 3) ثرمايت — المتفاعل المحدِّد
{
  const r = C.combine('Fe2O3', 'Al');
  const s = C.solve(r.reaction, { Fe2O3: 100, Al: 50 }, { env: ENV });
  check('ثرمايت — المحدِّد أكسيد الحديد', s.limiting.id === 'Fe2O3' ? 1 : 0, 1, 0, '');
  const fe = s.products.find(p => p.sp.id === 'Fe');
  check('ثرمايت — كتلة الحديد الناتج', fe.mass, 0.6261 * 2 * 55.845, 0.6, 'g');
}

// 4) توازن الكتلة في كل التفاعلات المسجّلة
{
  let bad = 0;
  C.CURATED.forEach(r => {
    const amounts = {};
    r.r.forEach(([id, n]) => { amounts[id] = (amounts[id] || 0) + n * C.byId(id).M * 1.0; });
    const s = C.solve(r, amounts, { env: ENV, waterKg: 1 });
    if (!s.ok) { console.log('  (تخطي)', r.id); return; }
    const err = Math.abs(s.massOut - s.massIn) / Math.max(s.massIn, 1e-9);
    if (err > 1e-6) { bad++; console.log(`  FAIL توازن ${r.id}: ${s.massIn.toFixed(3)} ≠ ${s.massOut.toFixed(3)}`); }
  });
  console.log(`${bad === 0 ? 'PASS' : 'FAIL'}  توازن الكتلة في ${C.CURATED.length} تفاعل مسجّل`);
  if (bad) fails++;
}

// 5) مفيش اختراع تفاعل
{
  const r = C.combine('He', 'Ne');
  const ok = r.ok === false && /نبيلة/.test(r.detail);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  غازات نبيلة → «مفيش تفاعل» بصراحة`);
  const r2 = C.combine('Cu', 'Fe');
  const ok2 = r2.ok === false && /سبيكة/.test(r2.detail);
  if (!ok2) fails++;
  console.log(`${ok2 ? 'PASS' : 'FAIL'}  فلز + فلز → سبيكة مش تفاعل`);
}

// 6) قواعد الترسيب
{
  const r = C.combine('AgNO3_aq', 'NaCl_aq');
  const ok = r.ok && r.reaction.p.some(p => p[0] === 'AgCl');
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  نترات فضة + ملح → راسب AgCl`);
}

// 7) إحلال: حديد + كبريتات نحاس
{
  const r = C.combine('Fe', 'CuSO4_aq');
  const s = r.ok ? C.solve(r.reaction, { Fe: 5.5845, CuSO4_aq: 100 }, { env: ENV, waterKg: 0.2 }) : null;
  const ok = r.ok && s.products.some(p => p.sp.id === 'Cu');
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  حديد + كبريتات نحاس → نحاس مترسب`);
  if (s) check('كتلة النحاس المترسب من 0.1 مول حديد', s.products.find(p => p.sp.id === 'Cu').mass, 6.3546, 1, 'g');
}

// 8) الكتل المولية
{
  check('M(Ca(OH)2)', C.molarMass('Ca(OH)2'), 74.093, 0.1, 'g/mol');
  check('M(C12H22O11)', C.molarMass('C12H22O11'), 342.297, 0.1, 'g/mol');
  check('M(Fe2O3)', C.molarMass('Fe2O3'), 159.688, 0.1, 'g/mol');
}

// 9) سرعة التفاعل بتزيد مع الحرارة
{
  const r = C.combine('CH4', 'O2').reaction;
  const cold = C.estimateRate(r, { T: 300 }, {});
  const hot = C.estimateRate(r, { T: 400 }, {});
  const ok = hot.timeS < cold.timeS / 10;
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  الحرارة +100K تسرّع التفاعل (${cold.timeS.toFixed(3)}s → ${hot.timeS.toFixed(3)}s)`);
}

// 10) كل مادة في الفهرس ليها كثافة/لون/صيغة
{
  const bad = C.LIST.filter(s => !s.f || !s.color || !(s.M > 0));
  console.log(`${bad.length === 0 ? 'PASS' : 'FAIL'}  ${C.LIST.length} مادة كلها بصيغة وكتلة مولية ولون${bad.length ? ' — ناقص: ' + bad.map(b => b.id).join(',') : ''}`);
  if (bad.length) fails++;
}
console.log(fails === 0 ? '\nكل اختبارات الكيمياء نجحت ✅' : `\n${fails} اختبار فشل ❌`);
process.exit(fails ? 1 : 0);
