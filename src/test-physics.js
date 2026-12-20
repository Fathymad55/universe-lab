/* اختبارات محرك الفيزياء مقابل حلول تحليلية معروفة */
global.window = globalThis;
require('./core-data.js');
require('./core-physics.js');
const UL = globalThis.UL;
const P = UL.Physics;

let fails = 0;
function check(name, got, want, tolPct, unit) {
  const err = Math.abs(got - want) / Math.abs(want || 1) * 100;
  const ok = err <= tolPct;
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got.toFixed(4)} ${unit || ''} | want ${want.toFixed(4)} | err ${err.toFixed(2)}% (tol ${tolPct}%)`);
}

function run(w, seconds) {
  const n = Math.round(seconds / P.SUB);
  for (let i = 0; i < n; i++) w.step(P.SUB);
}

/* 1) سقوط حر في الفراغ: y=10m, t=sqrt(2h/g)=1.4283s, v=14.007 m/s */
{
  const w = new P.World({ env: 'space' });
  w.gravityOn = true; w.dragOn = false;
  w.env.g = 9.80665;
  const b = w.add({ mat: UL.DATA.MATERIALS.find(m => m.id === 'steel'), r: 0.05, x: 2, y: 10 });
  let t = 0;
  while (b.stats.impactSpeed === 0 && t < 5) { w.step(P.SUB); t += P.SUB; }
  check('سقوط حر 10م — الزمن', w.time, Math.sqrt(2 * 10 / 9.80665), 2, 's');
  check('سقوط حر 10م — سرعة الارتطام', b.stats.impactSpeed, Math.sqrt(2 * 9.80665 * 10), 3, 'm/s');
}

/* 2) مقاومة الهواء: سرعة نهائية تحليلية 84.6 m/s */
{
  const w = new P.World({ env: 'earth' });
  w.H = 1e6;
  const steel = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  const b = w.add({ mat: steel, r: 0.02, x: 5, y: 2000, vy: 0 });
  const m = b.mass, A = Math.PI * b.r * b.r, rho = P.gasDensity(w.env);
  const vt = Math.sqrt(2 * m * 9.80665 / (rho * b.cd * A));
  run(w, 90);
  check('السرعة النهائية في الهواء', b.stats.maxSpeed, vt, 2, 'm/s');
}

/* 3) الارتداد: apex2 = h * e²  (e=0.65, h=2m → 0.845m) */
{
  const w = new P.World({ env: 'space' });
  w.env.g = 9.80665; w.dragOn = false;
  const steel = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  const b = w.add({ mat: steel, r: 0.05, x: 2, y: 2, e: 0.65 });
  let hit = false, apex = 0, t = 0;
  while (t < 6) {
    w.step(P.SUB); t += P.SUB;
    if (!hit && b.y - b.r < 0.02 && b.vy > 0) { hit = true; }
    if (hit) apex = Math.max(apex, b.y - b.r);
  }
  check('ارتداد e=0.65 من 2م', apex, 2 * 0.65 * 0.65, 8, 'm');
}

/* 4) تدحرج كرة مصمتة على منحدر 20°: a = 5/7 g sinθ = 2.394 m/s² */
{
  const w = new P.World({ env: 'space' });
  w.env.g = 9.80665; w.dragOn = false;
  w.W = 200; w.H = 200;
  const th = 20 * Math.PI / 180;
  w.segments.push({ ax: 0, ay: 0, bx: 100 * Math.cos(th), by: 100 * Math.sin(th) });
  const steel = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  const b = w.add({ mat: steel, r: 0.1, x: 40, y: 40 * Math.tan(th) + 0.1 / Math.cos(th) });
  // استقرار أولي
  run(w, 0.3);
  const v0 = Math.hypot(b.vx, b.vy), t0 = w.time;
  run(w, 1.0);
  const v1 = Math.hypot(b.vx, b.vy);
  check('تسارع التدحرج على منحدر 20°', (v1 - v0) / (w.time - t0), 5 / 7 * 9.80665 * Math.sin(th), 6, 'm/s²');
}

/* 5) تصادم مرن متساوي الكتل: تبادل السرعات + حفظ الزخم */
{
  const w = new P.World({ env: 'space' });
  w.gravityOn = false; w.dragOn = false;
  const m1 = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  w.W = 1e4; w.H = 1e4;
  const a = w.add({ mat: m1, r: 0.2, x: 500, y: 500, vx: 4, e: 1, mu: 0 });
  const c = w.add({ mat: m1, r: 0.2, x: 500.5, y: 500, vx: -4, e: 1, mu: 0 });
  const p0 = w.momentum().x;
  run(w, 0.05);
  const p1 = w.momentum().x;
  check('تبادل السرعات في تصادم مرن', a.vx, -4, 5, 'm/s');
  check('حفظ الزخم', p1, p0, 0.5, 'kg·m/s');
}

/* 6) تصادم غير مرن (e=0.3) — الزخم محفوظ */
{
  const w = new P.World({ env: 'space' });
  w.gravityOn = false; w.dragOn = false;
  const m1 = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  const a = w.add({ mat: m1, r: 0.15, x: 1, y: 5, vx: 6, e: 0.3, mu: 0 });
  const c = w.add({ mat: m1, r: 0.25, x: 6, y: 5, vx: 0, e: 0.3, mu: 0 });
  const p0 = w.momentum().x;
  run(w, 3);
  check('حفظ الزخم (تصادم غير مرن)', w.momentum().x, p0, 0.5, 'kg·m/s');
  // نسبة سرعات الافتراق/الاقتراب = e
  const eMeas = Math.abs(c.vx - a.vx) / 6;
  check('معامل الارتداد الفعلي', eMeas, 0.3, 3, '');
}

/* 7) طفو: خشب 700 kg/m³ في ماء 997 → 70.2% مغمور */
{
  const w = new P.World({ env: 'space' });
  w.env.g = 9.80665; w.dragOn = false;
  w.liquid = { on: true, level: 5, rho: 997 };
  w.dragOn = true; w.env.P = 101325;
  const oak = UL.DATA.MATERIALS.find(m => m.id === 'oak');
  const b = w.add({ mat: oak, r: 0.3, x: 5, y: 5.2, vy: 0 });
  run(w, 40);
  const h = Math.max(0, Math.min(2 * b.r, 5 - b.y + b.r));
  const Vsub = Math.PI * h * h * (3 * b.r - h) / 3;
  const frac = Vsub / b.volume;
  check('نسبة الحجم المغمور لخشب في الماء', frac, 700 / 997, 3, '');
  check('جسم خشبي يطفو (مش يغرق)', b.y, 5, 30, 'm');
}

/* 8) كرة حديد على رمل: تستقر على عمق معقول (سنتيمترات) */
{
  const w = new P.World({ env: 'earth' });
  w.sand = { on: true, top: 1.2, k: 2.0e5, zeta: 0.55, mu: 0.7 };
  const steel = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  const b = w.add({ mat: steel, r: 0.05, x: 5, y: 3 });
  run(w, 8);
  const maxCm = b.stats.depth * 100;
  const restCm = (1.2 - (b.y - b.r)) * 100;
  const theoryCm = (b.mass * 9.80665) / (w.sand.k * Math.PI * b.r * b.r) * 100;
  console.log(`INFO  اختراق أقصى ${maxCm.toFixed(1)} سم · استقرار نهائي ${restCm.toFixed(2)} سم · المتوقع نظريًا ${theoryCm.toFixed(2)} سم`);
  check('عمق استقرار الكرة في الرمل', restCm, theoryCm, 35, 'cm');
  const okDepth = maxCm > 1 && maxCm < 40;
  if (!okDepth) fails++;
  console.log(`${okDepth ? 'PASS' : 'FAIL'}  أقصى اختراق في نطاق معقول (1–40 سم)`);
}

/* 9) طاقة محفوظة في الفراغ (بدون تصادم) */
{
  const w = new P.World({ env: 'space' });
  w.env.g = 9.80665; w.dragOn = false;
  const steel = UL.DATA.MATERIALS.find(m => m.id === 'steel');
  w.add({ mat: steel, r: 0.1, x: 5, y: 12 });
  const e0 = w.energy().total;
  run(w, 1.0);
  const e1 = w.energy().total;
  check('حفظ الطاقة الميكانيكية في الفراغ', e1, e0, 1, 'J');
}

console.log(fails === 0 ? '\nكل اختبارات الفيزياء نجحت ✅' : `\n${fails} اختبار فشل ❌`);
process.exit(fails === 0 ? 0 : 1);
