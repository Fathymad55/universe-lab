/* ============================================================
   مِعمل الكون — فيزياء الأعطال الكهربائية
   تسخين السلك بالتيار (P = I²R) + فقد حرارة بالحمل الطبيعي،
   ومنه: درجة حرارة السلك مع الزمن، ومتى يصهر العزل، ومتى يشتعل.
   وأيضًا RC / RL (شحن المكثف ونمو تيار الملف) بمعادلاتها الحقيقية.
   ============================================================ */
(function (g) {
  'use strict';
  var U = (g.UL = g.UL || {});

  var WIRE = {
    copper: { ar: 'نحاس', rhoE: 1.68e-8, rho: 8960, cp: 385, melt: 1358 },
    aluminium: { ar: 'ألومنيوم', rhoE: 2.82e-8, rho: 2700, cp: 897, melt: 933 },
    steel: { ar: 'فولاذ', rhoE: 1.43e-7, rho: 7850, cp: 490, melt: 1811 }
  };
  var INSUL = {
    pvc: { ar: 'PVC', ratedC: 70, softenC: 160, igniteC: 450 },
    silicone: { ar: 'سيليكون', ratedC: 180, softenC: 250, igniteC: 500 },
    none: { ar: 'بدون عزل', ratedC: 999, softenC: 999, igniteC: 999 }
  };

  // R = ρL/A · P = I²R · سخونة بحمل طبيعي h≈12 W/(m²·K)
  function wireFault(opts) {
    var w = WIRE[opts.metal || 'copper'];
    var ins = INSUL[opts.insulation || 'pvc'];
    var I = Math.abs(opts.current || 0);
    var L = Math.max(0.01, opts.lengthM || 1);
    var areaMM2 = Math.max(0.01, opts.areaMM2 || 1);
    var area = areaMM2 * 1e-6;              // m²
    var Ta = (opts.ambientC != null ? opts.ambientC : 25) + 273.15;
    var R = (w.rhoE * L) / area;            // Ω
    var P = I * I * R;                      // W
    var mass = w.rho * L * area;            // kg
    var d = Math.sqrt((4 * area) / Math.PI); // m
    var Asurf = Math.PI * d * L;            // m²
    var h = 12;                             // W/m²K
    var tau = (mass * w.cp) / (h * Asurf);  // s
    var Tinf = Ta + P / (h * Asurf);        // K (توازن)
    function T(t) { return Tinf + (Ta - Tinf) * Math.exp(-t / tau); }
    function tTo(Tthr) {
      if (Tinf <= Tthr) return null;
      var r = (Tthr - Tinf) / (Ta - Tinf);
      if (r <= 0) return 0;
      return -tau * Math.log(r);
    }
    var thresholds = [
      { name: 'حد العزل المقنن', C: ins.ratedC, t: tTo(ins.ratedC + 273.15) },
      { name: 'تلين/صهر العزل', C: ins.softenC, t: tTo(ins.softenC + 273.15) },
      { name: 'اشتعال العزل', C: ins.igniteC, t: tTo(ins.igniteC + 273.15) },
      { name: 'انصهار المعدن', C: w.melt - 273.15, t: tTo(w.melt) }
    ];
    var verdict, severity, note;
    if (Tinf > w.melt) { verdict = 'السلك بينصهر'; severity = 5; }
    else if (Tinf > ins.igniteC + 273.15) { verdict = 'حريق — العزل بيشتعل'; severity = 4; }
    else if (Tinf > ins.softenC + 273.15) { verdict = 'العزل بيصهر ودخان'; severity = 3; }
    else if (Tinf > ins.ratedC + 273.15) { verdict = 'السلك بيسخن فوق المعدل'; severity = 2; }
    else { verdict = 'سليم — السلك في أمان'; severity = 1; }
    note = 'التوازن الحراري عند ' + (Tinf - 273.15).toFixed(0) + ' °م بعد ~' + (5 * tau).toFixed(0) + ' ث.';
    return {
      R: R, P: P, I: I, mass: mass, tau: tau, Tinf: Tinf, TinfC: Tinf - 273.15,
      Ta: Ta, thresholdList: thresholds, verdict: verdict, severity: severity, note: note,
      T: T, ambientC: Ta - 273.15,
      powerPerM: P / L, currentDensity: I / area // A/m²
    };
  }

  /* RC / RL */
  function rc(v0, R, C, t) {
    var tau = R * C;
    var v = v0 * (1 - Math.exp(-t / tau));
    var q = C * v;
    return { tau: tau, v: v, q: q, i: (v0 / R) * Math.exp(-t / tau), energy: 0.5 * C * v * v, maxEnergy: 0.5 * C * v0 * v0 };
  }
  function rl(v0, R, L, t) {
    var tau = L / R;
    var i = (v0 / R) * (1 - Math.exp(-(R * t) / L));
    return { tau: tau, i: i, v: v0 - i * R, energy: 0.5 * L * i * i, emf: v0 * Math.exp(-(R * t) / L) };
  }

  U.Fault = { wireFault: wireFault, rc: rc, rl: rl, WIRE: WIRE, INSUL: INSUL };
})(typeof window !== 'undefined' ? window : globalThis);
