/* ============================================================
   مِعمل الكون — محرك الكيمياء
   • يبني مادة من أي عنصر في الجدول الدوري أو أي مركبة مسجّلة
   • يخلط أي مادتين: تفاعلات مسجّلة + قواعد كيمياء عامة (أحماض/قواعد/أملاح/فلزات)
   • يحسب: المعاملات الموزونة، المتفاعل المحدِّد، كتلة/مولات/حجم/لون كل ناتج،
     الحرارة، الحرارة الأدياباتية، حجم الغاز، التركيز المولي
   • لو مفيش تفاعل معروف: يقول كده بصراحة مع السبب — مفيش اختراع نواتج
   ============================================================ */
(function (g) {
  'use strict';
  var U = (g.UL = g.UL || {});
  var R_GAS = 8.314462618;
  var ATOMS = U.DATA.ATOMS;

  /* ---------- حساب الكتلة المولية من الصيغة ---------- */
  function parseFormula(f) {
    var i = 0;
    function group() {
      var c = {};
      while (i < f.length) {
        var ch = f[i];
        if (ch === '(') { i++; var inner = group(); var num = ''; while (i < f.length && /\d/.test(f[i])) num += f[i++]; var m = num ? +num : 1; for (var k in inner) c[k] = (c[k] || 0) + inner[k] * m; }
        else if (ch === ')') { i++; return c; }
        else if (/[A-Z]/.test(ch)) { var el = ch; i++; while (i < f.length && /[a-z]/.test(f[i])) el += f[i++]; var n = ''; while (i < f.length && /\d/.test(f[i])) n += f[i++]; c[el] = (c[el] || 0) + (n ? +n : 1); }
        else i++;
      }
      return c;
    }
    return group();
  }
  function molarMass(f) {
    var c = parseFormula(f), m = 0, k;
    for (k in c) m += (ATOMS[k] || 0) * c[k];
    return m;
  }

  /* كمل الأوزان الذرية من جدول العناصر الكامل (118) */
  U.CHEM.ELEMENTS.forEach(function (e) { if (!ATOMS[e.sym]) ATOMS[e.sym] = e.M; });

  /* ---------- فهرس المواد ---------- */
  var SUB = {};   // id -> substance
  var LIST = [];  // للعرض

  var CAT_COLOR = {
    'فلز قلوي': '#d8d0a0', 'فلز قلوي أرضي': '#c8c6b4', 'فلز انتقالي': '#9aa7b6',
    'فلز بعد انتقالي': '#a9b4bc', 'شبه فلز': '#8d9a86', 'لا فلز': '#7fa8c8',
    'هالوجين': '#d8e07a', 'غاز نبيل': '#dfeef5', 'لانثانيد': '#c0a9b8', 'أكتينيد': '#b09a9a'
  };

  function addSub(s) {
    if (SUB[s.id]) return SUB[s.id];
    s.M = molarMass(s.f);
    s.tags = s.tags || [];
    SUB[s.id] = s;
    LIST.push(s);
    return s;
  }

  // المركبات
  U.CHEM.COMPOUNDS.forEach(function (c) { addSub(Object.assign({}, c)); });

  // العناصر كمواد بسيطة (لو مش موجودة كمركبة)
  var DIATOMIC = { H: 'H2', N: 'N2', O: 'O2', F: 'F2', Cl: 'Cl2', Br: 'Br2', I: 'I2' };
  U.CHEM.ELEMENTS.forEach(function (e) {
    var id = DIATOMIC[e.sym] || e.sym;
    if (SUB[id]) return;
    addSub({
      id: id, f: id, ar: e.ar, phase: e.state, dHf: 0, cp: null,
      rho: e.rho || null, color: CAT_COLOR[e.cat] || '#b0b8be',
      tags: ['element', e.cat], el: e, note: ''
    });
  });

  function byId(id) { return SUB[id] || null; }


  /* ---------- سلسلة النشاط الكيميائي للفلزات ---------- */
  var ACTIVITY = ['K', 'Na', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Pb', 'Cu', 'Ag', 'Hg', 'Au'];
  function activityIndex(id) {
    var base = id.replace(/[0-9]/g, '').replace('_aq', '');
    return ACTIVITY.indexOf(base);
  }
  function isMetal(s) { return s.tags.indexOf('metal') >= 0 || (s.el && /فلز/.test(s.el.cat)); }
  function isAcid(s) { return s.tags.indexOf('acid') >= 0; }
  function isBase(s) { return s.tags.indexOf('base') >= 0; }
  function isCarbonate(s) { return s.tags.indexOf('carbonate') >= 0; }
  function isOxide(s) { return s.tags.indexOf('oxide') >= 0; }

  /* ---------- أكاسيد الفلزات (للتفاعل مع الأكسجين) ---------- */
  var METAL_OXIDE = {
    Na: ['Na2O', 1], K: ['K2O', 1], Ca: ['CaO', 1], Mg: ['MgO', 1], Al: ['Al2O3', 1],
    Fe: ['Fe2O3', 1], Cu: ['CuO', 1], Zn: ['ZnO', 1], Pb: ['PbO', 1], Ag: ['Ag2O', 1],
    Li: ['Li2O', 1], Ba: ['BaO', 1]
  };

  /* ---------- التفاعلات المسجّلة (مصدرها NIST/CRC) ---------- */
  var CURATED = [
    { id: 'na_water', a: 'Na', b: 'H2O', ar: 'صوديوم + ماء', type: 'إحلال/أكسدة-اختزال',
      r: [['Na', 2], ['H2O', 2]], p: [['NaOH_aq', 2], ['H2', 1]],
      rate: 'انفجاري', timeS: 1, reason: 'الصوديوم فلز قلوي شديد النشاط: بياخد هيدروجين من الماء ويكوّن هيدروكسيد + هيدروجين، والحرارة الكبيرة بتشعل الهيدروجين.',
      cond: { needs: 'water' }, safety: 'خطير جدًا — بيولّع ويحرق الجلد والعين.' },
    { id: 'k_water', a: 'K', b: 'H2O', ar: 'بوتاسيوم + ماء', type: 'إحلال/أكسدة-اختزال',
      r: [['K', 2], ['H2O', 2]], p: [['KOH_aq', 2], ['H2', 1]],
      rate: 'انفجاري', timeS: 0.5, reason: 'البوتاسيوم أنشط من الصوديوم، فالتفاعل أسرع ولهب بنفسجي.',
      cond: { needs: 'water' }, safety: 'خطير جدًا.' },
    { id: 'li_water', a: 'Li', b: 'H2O', ar: 'ليثيوم + ماء', type: 'إحلال',
      r: [['Li', 2], ['H2O', 2]], p: [['LiOH', 2], ['H2', 1]],
      rate: 'سريع', timeS: 4, reason: 'ليثيوم أخف فلز قلوي — يتفاعل بهدوء نسبيًا مع فقاعات.', cond: { needs: 'water' } },
    { id: 'ca_water', a: 'Ca', b: 'H2O', ar: 'كالسيوم + ماء', type: 'إحلال',
      r: [['Ca', 1], ['H2O', 2]], p: [['CaOH2', 1], ['H2', 1]],
      rate: 'متوسط', timeS: 15, reason: 'الكالسيوم يتفاعل مع الماء البارد بفقاعات هيدروجين وحرارة.', cond: { needs: 'water' } },
    { id: 'iron_rust', a: 'Fe', b: 'O2', ar: 'صدأ الحديد', type: 'أكسدة',
      r: [['Fe', 4], ['O2', 3]], p: [['Fe2O3', 2]], rate: 'بطيء جدًا', timeS: 2592000,
      reason: 'الحديد بيتأكسد في وجود أكسجين ورطوبة: كل ذرتين حديد بتخدوا ٣ ذرات أكسجين. الحرارة بتطلع ببطء شديد فمش بتحس بيها.',
      cond: { needs: 'water', note: 'محتاج رطوبة (ماء) عشان الصدأ يبدأ' } },
    { id: 'methane_burn', a: 'CH4', b: 'O2', ar: 'احتراق الميثان', type: 'احتراق',
      r: [['CH4', 1], ['O2', 2]], p: [['CO2', 1], ['H2O_g', 2]], rate: 'سريع', timeS: 0.2,
      reason: 'احتراق كامل للهيدروكربون: الكربون يطلع CO₂ والهيدروجين يطلع بخار ماء. محتاج شرارة وخلط صح مع الأكسجين.',
      cond: { igniteC: 580 }, safety: 'غاز قابل للانفجار مع الهواء.' },
    { id: 'h2_burn', a: 'H2', b: 'O2', ar: 'احتراق الهيدروجين', type: 'احتراق',
      r: [['H2', 2], ['O2', 1]], p: [['H2O_g', 2]], rate: 'انفجاري', timeS: 0.1,
      reason: 'الهيدروجين بيحترق بلهب خفيف جدًا وحرارة عالية. الخليط ٤–٧٥% هيدروجين في الهواء بينفجر.',
      cond: { igniteC: 500 }, safety: 'خطر انفجار عالي.' },
    { id: 'propane_burn', a: 'C3H8', b: 'O2', ar: 'احتراق البروبان', type: 'احتراق',
      r: [['C3H8', 1], ['O2', 5]], p: [['CO2', 3], ['H2O_g', 4]], rate: 'سريع', timeS: 0.2,
      reason: '٣ ذرات كربون + ٨ هيدروجين محتاجين ٥ جزيئات أكسجين للاحتراق الكامل.', cond: { igniteC: 450 } },
    { id: 'ethanol_burn', a: 'C2H5OH', b: 'O2', ar: 'احتراق الإيثانول', type: 'احتراق',
      r: [['C2H5OH', 1], ['O2', 3]], p: [['CO2', 2], ['H2O_g', 3]], rate: 'سريع', timeS: 0.3,
      reason: 'الكحول الإيثيلي بيحترق بلهب أزرق خفيف.', cond: { igniteC: 363 } },
    { id: 'thermite', a: 'Fe2O3', b: 'Al', ar: 'ثرمايت', type: 'أكسدة-اختزال (ألومنيوم حراري)',
      r: [['Fe2O3', 1], ['Al', 2]], p: [['Fe', 2], ['Al2O3', 1]], rate: 'فوري', timeS: 2,
      reason: 'الألومنيوم أقوى من الحديد في سحب الأكسجين، فبياخده من الصدأ ويسيب حديد منصهر. حرارة ~2500 °C.',
      cond: { igniteC: 900 }, safety: 'خطر شديد — حرارة وصهر معادن.' },
    { id: 'mg_burn', a: 'Mg', b: 'O2', ar: 'احتراق الماغنسيوم', type: 'احتراق',
      r: [['Mg', 2], ['O2', 1]], p: [['MgO', 2]], rate: 'سريع', timeS: 0.5,
      reason: 'الماغنسيوم بيحترق بضوء أبيض ساطع جدًا.', cond: { igniteC: 650 }, safety: 'لا تنظر للهب مباشرة.' },
    { id: 'c_burn', a: 'C', b: 'O2', ar: 'احتراق الكربون', type: 'احتراق',
      r: [['C', 1], ['O2', 1]], p: [['CO2', 1]], rate: 'متوسط', timeS: 30,
      reason: 'احتراق كامل للكربون. لو الأكسجين قليل بيتكوّن أول أكسيد كربون سام.', cond: { igniteC: 700 } },
    { id: 's_burn', a: 'S', b: 'O2', ar: 'احتراق الكبريت', type: 'احتراق',
      r: [['S', 1], ['O2', 1]], p: [['SO2', 1]], rate: 'متوسط', timeS: 10,
      reason: 'الكبريت بيحترق بلهب أزرق وينتج ثاني أكسيد الكبريت (غاز خانق).', cond: { igniteC: 250 } },
    { id: 'al_burn', a: 'Al', b: 'O2', ar: 'احتراق الألومنيوم', type: 'احتراق',
      r: [['Al', 4], ['O2', 3]], p: [['Al2O3', 2]], rate: 'سريع', timeS: 1,
      reason: 'الألومنيوم بيحترق بحرارة عالية جدًا (طبقة الأكسيد بتحميه في الهواء العادي).', cond: { igniteC: 800 } },
    { id: 'cu_ox', a: 'Cu', b: 'O2', ar: 'أكسدة النحاس', type: 'أكسدة',
      r: [['Cu', 2], ['O2', 1]], p: [['CuO', 2]], rate: 'بطيء', timeS: 3600,
      reason: 'النحاس بيتأكسد على السطح ويكوّن طبقة سوداء (CuO) بالتسخين.', cond: { minTempC: 300 } },
    { id: 'fe_s', a: 'Fe', b: 'S', ar: 'حديد + كبريت', type: 'اتحاد',
      r: [['Fe', 1], ['S', 1]], p: [['FeS', 1]], rate: 'متوسط', timeS: 20,
      reason: 'الحديد والكبريت بيتحدوا بالحرارة ويكوّنوا كبريتيد الحديد.', cond: { igniteC: 200 } },
    { id: 'h2o2_dec', a: 'H2O2', b: 'H2O2', ar: 'تفكك فوق أكسيد الهيدروجين', type: 'تفكك',
      r: [['H2O2', 2]], p: [['H2O', 2], ['O2', 1]], rate: 'سريع مع عامل مساعد', timeS: 20,
      reason: 'فوق أكسيد الهيدروجين بيتفكك لماء وأكسجين. العامل المساعد (ثاني أكسيد المنجنيز) بيسرّعه جدًا.',
      cond: { catalyst: 'MnO2' }, safety: 'المحلول المركز بيحرق الجلد.' },
    { id: 'slaking', a: 'CaO', b: 'H2O', ar: 'إطفاء الجير', type: 'اتحاد',
      r: [['CaO', 1], ['H2O', 1]], p: [['CaOH2', 1]], rate: 'سريع', timeS: 5,
      reason: 'أكسيد الكالسيوم بياخد ماء ويكوّن هيدروكسيد الكالسيوم مع حرارة كبيرة (بتغلي المية).',
      cond: { needs: 'water' }, safety: 'قلوي كاوي — يحرق الجلد.' },
    { id: 'calcite', a: 'CaCO3', b: 'CaCO3', ar: 'تفكك الحجر الجيري', type: 'تفكك حراري',
      r: [['CaCO3', 1]], p: [['CaO', 1], ['CO2', 1]], rate: 'بطيء', timeS: 600,
      reason: 'بالحرارة العالية الكربونات بتفقد ثاني أكسيد الكربون وتتحول لجير حي. ده أساس صناعة الأسمنت.',
      cond: { minTempC: 840 } },
    { id: 'nahco3_heat', a: 'NaHCO3', b: 'NaHCO3', ar: 'تفكك بيكربونات الصوديوم', type: 'تفكك حراري',
      r: [['NaHCO3', 2]], p: [['Na2CO3', 1], ['H2O_g', 1], ['CO2', 1]], rate: 'متوسط', timeS: 60,
      reason: 'بيكربونات الصوديوم بتفقد ماء وCO₂ بالحرارة (عشان كده بتخمّر العجين).', cond: { minTempC: 80 } },
    { id: 'neutralize', a: 'HCl_aq', b: 'NaOH_aq', ar: 'تعادل حمض + قاعدة', type: 'تعادل',
      r: [['HCl_aq', 1], ['NaOH_aq', 1]], p: [['NaCl_aq', 1], ['H2O', 1]], rate: 'فوري', timeS: 0.5,
      reason: 'H⁺ + OH⁻ → H₂O. الحرارة الناتجة (~57 kJ لكل مول ماء) هي «حرارة التعادل».' },
    { id: 'zn_hcl', a: 'Zn', b: 'HCl_aq', ar: 'زنك + حمض', type: 'إحلال',
      r: [['Zn', 1], ['HCl_aq', 2]], p: [['ZnCl2_aq', 1], ['H2', 1]], rate: 'متوسط', timeS: 60,
      reason: 'الزنك أعلى من الهيدروجين في سلسلة النشاط، فبيحل محله ويطلع هيدروجين (فقاعات).' },
    { id: 'mg_hcl', a: 'Mg', b: 'HCl_aq', ar: 'ماغنسيوم + حمض', type: 'إحلال',
      r: [['Mg', 1], ['HCl_aq', 2]], p: [['MgCl2', 1], ['H2', 1]], rate: 'سريع', timeS: 10,
      reason: 'الماغنسيوم نشط جدًا فيحل محل الهيدروجين بسرعة.' },
    { id: 'fe_cuso4', a: 'Fe', b: 'CuSO4_aq', ar: 'حديد + كبريتات نحاس', type: 'إحلال',
      r: [['Fe', 1], ['CuSO4_aq', 1]], p: [['FeSO4', 1], ['Cu', 1]], rate: 'متوسط', timeS: 300,
      reason: 'الحديد أنشط من النحاس، فبيطرده من محله واللون الأزرق بيبهت والنحاس البني بيترسب.' },
    { id: 'hcl_caco3', a: 'CaCO3', b: 'HCl_aq', ar: 'حجر جيري + حمض', type: 'إزاحة/تفكك',
      r: [['CaCO3', 1], ['HCl_aq', 2]], p: [['CaCl2_aq', 1], ['H2O', 1], ['CO2', 1]], rate: 'سريع', timeS: 5,
      reason: 'الحمض بيطرد الكربونات على شكل CO₂ — ده اختبار الكشف عن الكربونات.' },
    { id: 'agno3_nacl', a: 'AgNO3_aq', b: 'NaCl_aq', ar: 'نترات فضة + ملح', type: 'ترسيب',
      r: [['AgNO3_aq', 1], ['NaCl_aq', 1]], p: [['AgCl', 1], ['NaNO3', 1]], rate: 'فوري', timeS: 0.2,
      reason: 'كلوريد الفضة غير قابل للذوبان فبيترسب فورًا كراسب أبيض (اختبار أيون الكلوريد).' },
    { id: 'bacl2_na2so4', a: 'BaCl2_aq', b: 'Na2SO4', ar: 'كلوريد باريوم + كبريتات', type: 'ترسيب',
      r: [['BaCl2_aq', 1], ['Na2SO4', 1]], p: [['BaSO4', 1], ['NaCl', 2]], rate: 'فوري', timeS: 0.2,
      reason: 'كبريتات الباريوم شبه غير ذائبة → راسب أبيض كثيف.' },
    { id: 'ki_pbno3', a: 'KI_aq', b: 'PbNO32_aq', ar: 'يوديد بوتاسيوم + نترات رصاص', type: 'ترسيب',
      r: [['KI_aq', 2], ['PbNO32_aq', 1]], p: [['PbI2', 1], ['KNO3', 2]], rate: 'فوري', timeS: 0.2,
      reason: 'يوديد الرصاص غير ذائب → راسب أصفر لامع (تجربة المطر الذهبي).', safety: 'الرصاص سام.' },
    { id: 'nox', a: 'N2', b: 'O2', ar: 'تكوين أكسيد النيتريك', type: 'اتحاد',
      r: [['N2', 1], ['O2', 1]], p: [['NO', 2]], rate: 'بطيء', timeS: 60,
      reason: 'النيتروجين خامل؛ محتاج حرارة أعلى من 1200 °C عشان يتحد مع الأكسجين (بيحصل في المحركات).',
      cond: { minTempC: 1200 } },
    { id: 'nh4no3_dec', a: 'NH4NO3', b: 'NH4NO3', ar: 'تفكك نترات الأمونيوم', type: 'تفكك',
      r: [['NH4NO3', 1]], p: [['N2O', 1], ['H2O_g', 2]], rate: 'متوسط', timeS: 30,
      reason: 'بالتسخين بتتفكك لأكسيد النيتروز وبخار ماء.', cond: { minTempC: 170 }, safety: 'مؤكسد قوي — انفجارات صناعية معروفة.' },
    { id: 'na_cl2', a: 'Na', b: 'Cl2', ar: 'صوديوم + كلور', type: 'اتحاد',
      r: [['Na', 2], ['Cl2', 1]], p: [['NaCl', 2]], rate: 'عنيف', timeS: 1,
      reason: 'فلز قلوي + هالوجين = ملح، بتفاعل شديد ولهب أصفر.', safety: 'الكلور سام.' },
    { id: 'h2_cl2', a: 'H2', b: 'Cl2', ar: 'هيدروجين + كلور', type: 'اتحاد',
      r: [['H2', 1], ['Cl2', 1]], p: [['HCl_g', 2]], rate: 'سريع بالضوء', timeS: 5,
      reason: 'بيتحدوا في وجود ضوء قوي أو حرارة، والناتج كلوريد هيدروجين (غاز يذوب في الماء لحمض).' },
    { id: 'cu_hno3', a: 'Cu', b: 'HNO3_aq', ar: 'نحاس + حمض نيتريك', type: 'أكسدة-اختزال',
      r: [['Cu', 1], ['HNO3_aq', 4]], p: [['CuNO32', 1], ['NO2', 2], ['H2O', 2]], rate: 'سريع', timeS: 20,
      reason: 'الحمض النيتريك مؤكسد قوي، بيحل النحاس وينتج غاز بني (NO₂).', safety: 'أبخرة سامة.' }
  ];

  /* ---------- مصدر واحد للتفاعلات: CURATED + DATA.REACTIONS بعد التطبيع ودمج التكرار ---------- */
  function normId(raw) {
    if (SUB[raw]) return raw;
    var m = /^(.+)\(([a-z]+)\)$/.exec(raw);
    if (!m) return null;
    var base = m[1], st = m[2];
    if (SUB[base]) return base;
    if (SUB[base + '_' + st]) return base + '_' + st;
    return null;
  }
  function rxKey(r, p) {
    return r.map(function (x) { return x[0] + ':' + x[1]; }).sort().join('+') + '>' +
           p.map(function (x) { return x[0] + ':' + x[1]; }).sort().join('+');
  }
  function catOf(r) {
    var t = (r.type || '') + ' ' + (r.ar || '');
    if (/احتراق/.test(t)) return 'احتراق';
    if (/تعادل/.test(t)) return 'تعادل';
    if (/ترسيب/.test(t)) return 'ترسيب';
    if (/تحلل|تفكك/.test(t)) return 'تحلل';
    if (/أكسدة|اختزال|ثرمايت/.test(t)) return 'أكسدة واختزال';
    if (/إحلال/.test(t)) return 'إحلال';
    return 'تفاعلات أخرى';
  }
  var ALL = CURATED.slice();
  var seenKeys = {};
  ALL.forEach(function (r) {
    r.cat = catOf(r);
    seenKeys[rxKey(r.r, r.p)] = r;
  });
  (U.DATA && U.DATA.REACTIONS ? U.DATA.REACTIONS : []).forEach(function (d) {
    var r = [], p = [], bad = false;
    d.reactants.forEach(function (x) { var id = normId(x[0]); if (!id) { bad = true; return; } r.push([id, x[1]]); });
    d.products.forEach(function (x) { var id = normId(x[0]); if (!id) { bad = true; return; } p.push([id, x[1]]); });
    if (bad || !r.length || !p.length) return;
    var k = rxKey(r, p);
    if (seenKeys[k]) {
      var e = seenKeys[k];
      if (!e.reason && d.note) e.reason = d.note;
      if (!e.src && d.src) e.src = d.src;
      if (e.timeS == null && d.timeS) e.timeS = d.timeS;
      if (!e.safety && d.safety) e.safety = d.safety;
      return;
    }
    var entry = {
      id: d.id, a: r[0][0], b: r[1] ? r[1][0] : r[0][0], ar: d.ar,
      type: d.type || 'تفاعل', r: r, p: p, rate: d.rate || 'متوسط',
      timeS: d.timeS != null ? d.timeS : null, reason: d.note || '', cond: {},
      src: d.src || null, safety: d.safety || null
    };
    if (d.needs === 'water') entry.cond.needs = 'water';
    if (d.needs === 'catalyst') entry.cond.catalyst = 'عامل مساعد';
    if (d.minTempC) entry.cond.igniteC = d.minTempC;
    entry.cat = catOf(entry);
    ALL.push(entry);
    seenKeys[k] = entry;
  });
  function allReactions() { return ALL; }
  function searchReactions(q, cat) {
    q = (q || '').trim().toLowerCase();
    return ALL.filter(function (r) {
      if (cat && cat !== 'all' && r.cat !== cat) return false;
      if (!q) return true;
      var names = r.r.concat(r.p).map(function (x) { return (SUB[x[0]] ? SUB[x[0]].ar + ' ' + SUB[x[0]].f : x[0]); }).join(' ');
      return ((r.ar || '') + ' ' + (r.type || '') + ' ' + names).toLowerCase().indexOf(q) >= 0;
    });
  }

  /* بعض المواد المساعدة اللي محتاجينها */
  [['LiOH', 'LiOH', 'هيدروكسيد الليثيوم', 's', -484.9, 49.6, 1460, '#f2f5f6', ['base']],
   ['NaNO3', 'NaNO3', 'نترات الصوديوم', 's', -467.9, 93.1, 2260, '#f4f4f0', ['salt'], { cat: 'Na+', an: 'NO3-' }],
   ['MgCl2', 'MgCl2', 'كلوريد الماغنسيوم', 's', -641.3, 71.4, 2320, '#f2f2ee', ['salt'], { cat: 'Mg2+', an: 'Cl-' }],
   ['CuNO32', 'Cu(NO3)2', 'نترات النحاس', 'aq', -560.0, null, 1300, '#2f7fd0', ['salt'], { cat: 'Cu2+', an: 'NO3-' }],
   ['ZnO', 'ZnO', 'أكسيد الزنك', 's', -350.5, 40.3, 5610, '#f0f0ea', ['oxide']],
   ['PbO', 'PbO', 'أكسيد الرصاص', 's', -219.0, 45.8, 9530, '#d8c25a', ['oxide']],
   ['Ag2O', 'Ag2O', 'أكسيد الفضة', 's', -31.1, 65.9, 7140, '#4a4a4a', ['oxide']],
   ['Na2O', 'Na2O', 'أكسيد الصوديوم', 's', -414.2, 69.0, 2270, '#f4f4f0', ['oxide', 'basic']],
   ['K2O', 'K2O', 'أكسيد البوتاسيوم', 's', -363.2, 83.0, 2320, '#f4f4f0', ['oxide', 'basic']],
   ['BaO', 'BaO', 'أكسيد الباريوم', 's', -553.5, 47.3, 5720, '#f4f4f0', ['oxide', 'basic']],
   ['HCl_g', 'HCl', 'كلوريد الهيدروجين (غاز)', 'g', -92.31, 29.1, 1.49, '#e8f2ea', ['gas', 'acid']]
  ].forEach(function (r) {
    addSub({ id: r[0], f: r[1], ar: r[2], phase: r[3], dHf: r[4], cp: r[5], rho: r[6], color: r[7], tags: r[8], ions: r[9] || null });
  });

  /* ---------- حساب الحرارة القياسية ---------- */
  function enthalpy(rxn) {
    var sum = 0, missing = [], i, s;
    for (i = 0; i < rxn.p.length; i++) { s = byId(rxn.p[i][0]); if (!s || s.dHf == null) { missing.push(rxn.p[i][0]); continue; } sum += s.dHf * rxn.p[i][1]; }
    for (i = 0; i < rxn.r.length; i++) { s = byId(rxn.r[i][0]); if (!s || s.dHf == null) { missing.push(rxn.r[i][0]); continue; } sum -= s.dHf * rxn.r[i][1]; }
    return missing.length ? { dH: null, missing: missing } : { dH: sum, missing: [] };
  }

  /* ---------- حل التفاعل: المحدِّد، النواتج، الحرارة، الحجم، التركيز ---------- */
  function solve(rxn, amounts, opts) {
    opts = opts || {};
    var env = opts.env || { T: 298.15, P: 101325 };
    var excessWater = opts.waterKg != null ? opts.waterKg : null;
    var rows = [], i, s;
    var ext = Infinity, limiting = null;

    // المتفاعلات مع كمياتها
    var feed = {};
    for (i = 0; i < rxn.r.length; i++) {
      s = byId(rxn.r[i][0]);
      var n = rxn.r[i][1];
      var m = amounts[rxn.r[i][0]] != null ? amounts[rxn.r[i][0]] : 0; // جرام
      var mol = m > 0 ? m / s.M : 0;
      feed[rxn.r[i][0]] = { sp: s, coef: n, mass: m, mol: mol };
      if (mol > 0) {
        var ratio = mol / n;
        if (ratio < ext) { ext = ratio; limiting = s; }
      }
    }
    if (!isFinite(ext)) return { ok: false, reason: 'مفيش كمية كافية من أي متفاعل.' };
    var scale = ext; // مدى التفاعل ξ بالمول

    var products = [];
    for (i = 0; i < rxn.p.length; i++) {
      s = byId(rxn.p[i][0]);
      if (!s) return { ok: false, reason: 'ناتج مش موجود في قاعدة البيانات: ' + rxn.p[i][0] };
      var np = rxn.p[i][1] * scale;
      var massG = np * s.M;
      var volL = s.rho && s.rho > 0 ? (massG / 1000) / (s.rho / 1000) / 1000 : null; // m³→L: (kg)/(kg/m³)*1000
      volL = s.rho && s.rho > 0 ? (massG / s.rho) : null; // = mL لو الكثافة kg/m³ والكتلة جرام... (g)/(kg/m³)=L*1e-3
      // تصحيح: جرام ÷ (كجم/م³) = 1e-3 م³ = 1 لتر لكل (جرام/كثافة كجم/م³)
      volL = s.rho && s.rho > 0 ? (massG / s.rho) : null;
      products.push({ sp: s, mol: np, mass: massG, volL: volL, color: s.color, phase: s.phase });
    }

    // الغازات وحجمها المولي
    var gasMol = 0, gasMass = 0;
    products.forEach(function (p) { if (p.phase === 'g') { gasMol += p.mol; gasMass += p.mass; } });
    var gasVolL = gasMol > 0 ? (gasMol * R_GAS * env.T / Math.max(env.P, 1)) * 1000 : 0;

    // الحرارة
    var en = enthalpy(rxn);
    var heatKJ = en.dH != null ? -en.dH * scale : null;

    // حرارة أدياباتية تقديرية
    var Csum = 0;
    products.forEach(function (p) {
      var cp = p.sp.cp;
      if (cp == null && p.sp.phase === 'aq') cp = 4.18 * p.sp.M; // محلول مخفف
      if (cp == null) cp = 25;
      Csum += p.mol * cp;
    });
    // سعة حرارية للمتفاعلات الزايدة (الماء الزايد أكبر خزان حراري في المعمل)
    for (var fk in feed) {
      var exG = Math.max(0, feed[fk].mass - feed[fk].coef * scale * feed[fk].sp.M);
      if (exG > 0) {
        var cpX = feed[fk].sp.cp;
        if (cpX == null && feed[fk].sp.phase === 'aq') cpX = 4.18 * feed[fk].sp.M;
        if (cpX == null) cpX = 25;
        Csum += (exG / feed[fk].sp.M) * cpX;
      }
    }
    // الماء الحر (المذيب) — أكبر خزان حراري في المعمل، لازم يدخل في الحساب
    if (excessWater != null && excessWater > 0) {
      Csum += excessWater * 1000 * 4.186; // كجم → جم × 4.186 J/(g·K) = J/K
    }
    var dT = (heatKJ != null && Csum > 0) ? (heatKJ * 1000) / Csum : null;
    // سقف واقعي: تقدير أدياباتي بسيط بيتجاهل الانصهار والتبخر والتفكك،
    // فبنحده عند 3300 K ونكتب إنه حد أعلى مش قيمة مضبوطة.
    if (dT != null && env.T + dT > 3300) dT = 3300 - env.T;

    // تركيز المحاليل (مول/لتر) — لو فيه ماء كافي
    var waterKg = excessWater != null ? excessWater : (amounts['H2O'] ? amounts['H2O'] / 1000 : null);
    var solVolL = null, conc = null;
    if (waterKg != null) {
      var solMass = waterKg * 1000;
      products.forEach(function (p) { if (p.phase === 'aq' || p.phase === 'l') solMass += p.mass; });
      solVolL = solMass / 1000; // تقريب: كثافة المحلول ~1 كجم/لتر
      var aqMol = products.filter(function (p) { return p.phase === 'aq'; }).reduce(function (a, p) { return a + p.mol; }, 0);
      if (aqMol > 0) conc = aqMol / solVolL;
    }

    // معدل السرعة: فئة + تأثير الحرارة (قاعدة تقريبية: ×2 لكل 10 °C)
    var rate = estimateRate(rxn, env, opts);

    return {
      ok: true, rxn: rxn, extent: scale, limiting: limiting,
      feed: feed, products: products,
      dH: en.dH, heatKJ: heatKJ, heatMissing: en.missing,
      dT: dT, finalT: dT != null ? env.T + dT : null,
      gasMol: gasMol, gasVolL: gasVolL, gasMass: gasMass,
      solVolL: solVolL, conc: conc,
      massIn: (function () { var t = 0; for (var k in feed) t += feed[k].coef * scale * feed[k].sp.M; return t; })(),
      massOut: products.reduce(function (a, p) { return a + p.mass; }, 0),
      excessMass: Object.keys(feed).reduce(function (a, k) { return a + Math.max(0, feed[k].mass - feed[k].coef * scale * feed[k].sp.M); }, 0),
      rate: rate,
      warnings: buildWarnings(rxn, feed, env, limiting, scale)
    };
  }

  function estimateRate(rxn, env, opts) {
    var base = rxn.timeS != null ? rxn.timeS : 60;
    var T = env.T || 298.15, Tref = 298.15;
    var factor = 1;
    // قاعدة أرهينيوس التقريبية: السرعة بتتضاعف كل ~10 كلفن
    if (T > Tref) factor = Math.pow(2, (T - Tref) / 10);
    else factor = Math.pow(0.5, (Tref - T) / 10);
    if (opts.catalyst) factor *= 1000;
    if (opts.surface) factor *= opts.surface; // مساحة سطح/تقليب
    var t = base / Math.max(factor, 1e-9);
    return {
      cls: rxn.rate || 'متوسط', baseTimeS: base, factor: factor, timeS: t,
      note: 'الزمن تقديري من فئة التفاعل، مع تصحيح الحرارة (قاعدة ×2 لكل 10 °C).'
    };
  }

  function buildWarnings(rxn, feed, env, limiting, scale) {
    var w = [];
    var c = rxn.cond || {};
    var T = env.T || 298.15;
    if (c.minTempC != null && (T - 273.15) < c.minTempC) w.push('الحرارة أقل من شرط البدء (' + c.minTempC + ' °C) — التفاعل مش هيبدأ بالسرعة دي، محتاج تسخين.');
    if (c.igniteC != null && (T - 273.15) < c.igniteC) w.push('محتاج إشعال: حرارة البدء ~' + c.igniteC + ' °C. المحرك بيحسب النواتج بافتراض وجود شرارة.');
    if (c.needs === 'water' && !feed['H2O']) w.push('التفاعل ده محتاج ماء كوسط — ضيف ماء.');
    if (c.catalyst) w.push('محتاج عامل مساعد (' + c.catalyst + ') — من غيره أبطأ بكتير.');
    if (limiting) w.push('المتفاعل المحدِّد: ' + limiting.ar + ' — باقي المواد هتفضل زايدة.');
    return w;
  }

  /* ---------- توليد معادلة نصية ---------- */
  var SUBD = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  function pretty(s) { return s.replace(/\d/g, function (d) { return SUBD[d]; }); }
  function equation(rxn) {
    var f = function (arr) {
      return arr.map(function (x) {
        var s = byId(x[0]);
        var coef = x[1] === 1 ? '' : x[1];
        var ph = s.phase === 'g' ? '(g)' : s.phase === 'l' ? '(l)' : s.phase === 'aq' ? '(aq)' : '(s)';
        return coef + pretty(s.f) + ph;
      }).join(' + ');
    };
    return f(rxn.r) + ' → ' + f(rxn.p);
  }

  /* ---------- محرك الخلط: تفاعلات مسجّلة + قواعد ---------- */
  function findCurated(a, b) {
    var out = [];
    ALL.forEach(function (r) {
      var rs = r.r.map(function (x) { return x[0]; });
      var hasA = rs.indexOf(a) >= 0, hasB = rs.indexOf(b) >= 0;
      if (hasA && hasB) {
        // تفاعل تفكك لمادة واحدة
        out.push(r);
      } else if (rs.length === 1 && (rs[0] === a || rs[0] === b)) {
        out.push(r);
      }
    });
    return out;
  }

  /* قواعد عامة تُبنى عند الطلب */
  function ruleReactions(a, b) {
    var A = byId(a), B = byId(b), out = [];
    if (!A || !B) return out;
    var pair = [A, B];

    // 1) حمض + قاعدة/هيدروكسيد → ملح + ماء
    var acid = pair.find(isAcid), base = pair.find(function (s) { return isBase(s) || s.tags.indexOf('hydroxide') >= 0; });
    if (acid && base && acid.ions && base.ions) {
      var salt = saltOf(acid.ions.cat === 'H+' ? base.ions.cat : acid.ions.cat, acid.ions.cat === 'H+' ? acid.ions.an : base.ions.an);
      out.push({ id: 'rule_neut', ar: acid.ar + ' + ' + base.ar, type: 'تعادل', rate: 'فوري', timeS: 1,
        r: [[acid.id, 1], [base.id, 1]], p: [[salt, 1], ['H2O', 1]],
        reason: 'الحمض بيدي أيون H⁺ والقاعدة بتدي OH⁻، وبيعملوا ماء. الملح الباقي بيذوب في المحلول.' });
    }

    // 2) حمض + كربونات → ملح + ماء + CO₂
    if (acid && acid.ions) {
      var carb = pair.find(isCarbonate);
      if (carb && carb !== acid) {
        var salt2 = saltOf(cationOf(carb), acid.ions.an);
        out.push({ id: 'rule_carb', ar: acid.ar + ' + ' + carb.ar, type: 'إزاحة/تفكك', rate: 'سريع', timeS: 5,
          r: [[acid.id, 2], [carb.id, 1]], p: [[salt2, 1], ['H2O', 1], ['CO2', 1]],
          reason: 'الحمض بيطرد الكربونات على شكل CO₂ — فقاعات، وده اللي بيخلي الخل مع البيكينج صودا يفور.' });
      }
    }

    // 3) فلز + حمض → ملح + هيدروجين
    var metal = pair.find(isMetal);
    if (metal && acid && acid.ions) {
      var ai = activityIndex(metal.id);
      if (ai >= 0 && ai < activityIndex('Cu')) {
        var salt3 = saltOf(metal.id.replace(/[0-9]/g, ''), acid.ions.an);
        var hcoef = valenceOf(metal.id);
        out.push({ id: 'rule_metal_acid', ar: metal.ar + ' + ' + acid.ar, type: 'إحلال', rate: 'متوسط', timeS: 60,
          r: [[metal.id, 1], [acid.id, hcoef]], p: [[salt3, 1], ['H2', hcoef / 2]],
          reason: metal.ar + ' أعلى من الهيدروجين في سلسلة النشاط، فبيحل محله ويطلع هيدروجين (فقاعات).' });
      }
    }

    // 4) فلز + ماء (القلويات والقلوية الأرضية)
    if (metal && (B.id === 'H2O' || A.id === 'H2O')) {
      var ai2 = activityIndex(metal.id);
      if (ai2 >= 0 && ai2 <= activityIndex('Ca')) {
        var hyd = metal.id.replace(/[0-9]/g, '') + 'OH' + (valenceOf(metal.id) > 1 ? valenceOf(metal.id) : '');
        if (!SUB[hyd]) hyd = metal.id.replace(/[0-9]/g, '') + 'OH2';
        out.push({ id: 'rule_metal_water', ar: metal.ar + ' + ماء', type: 'إحلال', rate: 'سريع', timeS: 10,
          r: [[metal.id, 1], ['H2O', valenceOf(metal.id)]], p: [[hyd, 1], ['H2', valenceOf(metal.id) / 2]],
          reason: 'الفلزات القلوية والقوية بتتفاعل مع الماء وتكوّن هيدروكسيد + هيدروجين.' });
      }
    }

    // 5) فلز + أكسجين → أكسيد
    if (metal && (B.id === 'O2' || A.id === 'O2')) {
      var ox = METAL_OXIDE[metal.id.replace(/[0-9]/g, '')];
      if (ox) {
        out.push({ id: 'rule_metal_ox', ar: metal.ar + ' + أكسجين', type: 'أكسدة', rate: 'متوسط', timeS: 60,
          r: [[metal.id, 2], ['O2', 1]], p: [[ox[0], 1]],
          reason: 'الفلز بيتحد مع الأكسجين ويكوّن أكسيد فلزي (عادةً طبقة سطحية).' });
      }
    }

    // 6) أكسيد أساسي + ماء → هيدروكسيد
    if (A.id === 'H2O' || B.id === 'H2O') {
      var ox2 = pair.find(function (s) { return s.tags.indexOf('basic') >= 0; });
      if (ox2) {
        var hyd2 = ox2.id === 'CaO' ? 'CaOH2' : (ox2.id === 'Na2O' ? 'NaOH_s' : ox2.id === 'K2O' ? 'KOH_aq' : null);
        if (hyd2) out.push({ id: 'rule_oxide_water', ar: ox2.ar + ' + ماء', type: 'اتحاد', rate: 'سريع', timeS: 10,
          r: [[ox2.id, 1], ['H2O', 1]], p: [[hyd2, 1]],
          reason: 'الأكاسيد الأساسية بتتفاعل مع الماء وتكوّن هيدروكسيد (قلوي).' });
      }
    }

    // 7) ملح + ملح → ترسيب (قواعد الذوبان)
    if (A.ions && B.ions && A.tags.indexOf('salt') >= 0 && B.tags.indexOf('salt') >= 0) {
      var s1 = saltOf(A.ions.cat, B.ions.an), s2 = saltOf(B.ions.cat, A.ions.an);
      var ins1 = s1 && SUB[s1] && SUB[s1].tags.indexOf('precipitate') >= 0;
      var ins2 = s2 && SUB[s2] && SUB[s2].tags.indexOf('precipitate') >= 0;
      if (ins1 || ins2) {
        out.push({ id: 'rule_precip', ar: A.ar + ' + ' + B.ar, type: 'ترسيب', rate: 'فوري', timeS: 1,
          r: [[A.id, 1], [B.id, 1]], p: [[s1 || 'H2O', 1], [s2 || 'H2O', 1]],
          reason: 'تبادل أيونات: الناتج غير الذائب بيترسب فورًا (قواعد الذوبان).' });
      }
    }

    // 8) فلز + ملح فلز أقل نشاط → إحلال
    if (metal && (A.ions || B.ions) && A.tags.indexOf('salt') >= 0 || metal && (A.ions || B.ions) && B.tags.indexOf('salt') >= 0) {
      var saltM = (A.ions && A !== metal) ? A : (B.ions && B !== metal ? B : null);
      if (saltM && saltM.ions && activityIndex(metal.id) >= 0) {
        var other = saltM.ions.cat.replace(/[0-9+]/g, '');
        if (activityIndex(other) > activityIndex(metal.id)) {
          var newSalt = saltOf(metal.id.replace(/[0-9]/g, ''), saltM.ions.an);
          out.push({ id: 'rule_displace', ar: metal.ar + ' + ' + saltM.ar, type: 'إحلال', rate: 'متوسط', timeS: 300,
            r: [[metal.id, 1], [saltM.id, 1]], p: [[newSalt, 1], [other, 1]],
            reason: metal.ar + ' أنشط من ' + (byId(other) ? byId(other).ar : other) + '، فبيحل محله في الملح.' });
        }
      }
    }

    return out;
  }

  function valenceOf(metalId) {
    var m = { Na: 1, K: 1, Li: 1, Ca: 2, Mg: 2, Ba: 2, Al: 3, Zn: 2, Fe: 2, Cu: 2, Pb: 2, Ag: 1, Hg: 2 };
    return m[metalId.replace(/[0-9]/g, '')] || 1;
  }
  function cationOf(s) {
    if (s.ions) return s.ions.cat.replace(/[0-9+]/g, '');
    var ar = { 'CaCO3': 'Ca', 'Na2CO3': 'Na', 'NaHCO3': 'Na' };
    return ar[s.id] || 'Na';
  }
  function saltOf(cat, an) {
    cat = (cat || '').replace(/[0-9+]/g, '');
    an = (an || '').replace(/[0-9-]/g, '');
    var table = {
      'Na|Cl': 'NaCl', 'Na|SO4': 'Na2SO4', 'Na|NO3': 'NaNO3', 'Na|OH': 'NaOH_s', 'Na|I': 'NaI',
      'K|Cl': 'KCl', 'K|SO4': 'K2SO4', 'K|NO3': 'KNO3', 'K|I': 'KI',
      'Ca|Cl': 'CaCl2', 'Ca|SO4': 'CaSO4', 'Ca|NO3': 'CaNO32', 'Ca|CO3': 'CaCO3',
      'Mg|Cl': 'MgCl2', 'Mg|SO4': 'MgSO4', 'Mg|NO3': 'MgNO32',
      'Fe|Cl': 'FeCl2', 'Fe|SO4': 'FeSO4', 'Fe|NO3': 'FeNO32',
      'Cu|Cl': 'CuCl2', 'Cu|SO4': 'CuSO4', 'Cu|NO3': 'CuNO32',
      'Zn|Cl': 'ZnCl2', 'Zn|SO4': 'ZnSO4', 'Zn|NO3': 'ZnNO32',
      'Ag|Cl': 'AgCl', 'Ag|NO3': 'AgNO3', 'Ag|SO4': 'Ag2SO4', 'Ag|I': 'AgI',
      'Pb|Cl': 'PbCl2', 'Pb|NO3': 'PbNO32', 'Pb|I': 'PbI2', 'Pb|SO4': 'PbSO4',
      'Ba|Cl': 'BaCl2', 'Ba|SO4': 'BaSO4', 'Ba|NO3': 'BaNO32',
      'NH4|Cl': 'NH4Cl', 'NH4|NO3': 'NH4NO3', 'NH4|SO4': 'NH42SO4',
      'Al|Cl': 'AlCl3', 'Al|SO4': 'Al2SO43', 'Al|NO3': 'AlNO33'
    };
    var key = cat + '|' + an;
    return table[key] || null;
  }

  /* ---------- الواجهة العامة للخلط ---------- */
  function combine(aId, bId, opts) {
    var A = byId(aId), B = byId(bId);
    if (!A || !B) return { ok: false, reason: 'مادة غير موجودة في قاعدة البيانات.' };

    var candidates = findCurated(aId, bId).concat(ruleReactions(aId, bId));
    // فلترة المرشحين اللي نواتجهم مش موجودة عندنا
    candidates = candidates.filter(function (r) {
      return r.p.every(function (p) { return !!byId(p[0]); }) && r.r.every(function (x) { return !!byId(x[0]); });
    });

    if (!candidates.length) {
      return {
        ok: false,
        reason: 'مفيش تفاعل معروف بين ' + A.ar + ' و' + B.ar + ' في الظروف العادية.',
        detail: explainNoReaction(A, B),
        suggestions: suggest(A, B)
      };
    }
    // نختار أقوى مرشح (الأكثر تحديدًا): المسجّل الأول
    var chosen = candidates[0];
    chosen.equation = equation(chosen);
    var en = enthalpy(chosen);
    chosen.dH = en.dH; chosen.heatMissing = en.missing;
    return { ok: true, candidates: candidates.length, reaction: chosen };
  }

  function explainNoReaction(A, B) {
    if (A.tags.indexOf('noble') >= 0 || B.tags.indexOf('noble') >= 0) return 'الغازات النبيلة (هيليوم/نيون/أرجون) مش بتتفاعل كيميائيًا في الظروف العادية — غلافها الإلكتروني كامل ومستقر.';
    if (isMetal(A) && isMetal(B)) return 'فلز + فلز: ممكن يعملوا سبيكة (خليط فيزيائي) لكن مفيش تفاعل كيميائي بينهم في الظروف العادية.';
    if (A.id === B.id) return 'نفس المادة مع نفسها: مفيش تفاعل جديد بدون شرط خارجي (حرارة/ضغط/كهرباء/عامل مساعد).';
    return 'المادتين مش بيتفاعلوا في الظروف العادية: مفيش ميل كيميائي كافي (الاتنين مستقرين، أو محتاجين ظروف مش موجودة في المحرك زي ضغط عالي جدًا أو عامل مساعد خاص).';
  }
  function suggest(A, B) {
    var out = [];
    if (A.id === 'O2' || B.id === 'O2') out.push('جرّب الأكسجين مع فلز أو وقود (حديد، ماغنسيوم، ميثان).');
    if (A.id === 'H2O' || B.id === 'H2O') out.push('جرّب الماء مع صوديوم أو أكسيد كالسيوم.');
    if (A.ions && B.ions) out.push('مادتين أيونيتين: جرّب ملح + ملح آخر لتكوين راسب (نترات فضة + ملح طعام).');
    return out;
  }

  /* ---------- مساعدات عرض ---------- */
  function allSubstances() {
    return LIST.slice().sort(function (a, b) {
      var ta = a.tags.join(','), tb = b.tags.join(',');
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    });
  }
  function search(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return LIST;
    return LIST.filter(function (s) {
      return s.ar.indexOf(q) >= 0 || s.f.toLowerCase().indexOf(q) >= 0 || s.id.toLowerCase().indexOf(q) >= 0;
    });
  }

  U.Chem = {
    SUB: SUB, LIST: LIST, CURATED: CURATED, ALL: ALL, allReactions: allReactions, searchReactions: searchReactions, catOf: catOf,
    molarMass: molarMass, parseFormula: parseFormula,
    combine: combine, solve: solve, equation: equation,
    enthalpy: enthalpy, estimateRate: estimateRate,
    allSubstances: allSubstances, search: search, byId: byId,
    elements: U.CHEM.ELEMENTS, pretty: pretty
  };
})(typeof window !== 'undefined' ? window : globalThis);
