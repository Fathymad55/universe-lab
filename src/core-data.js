/* ============================================================
   مِعمل الكون — بيانات المواد والبيئات والتفاعلات
   Universe Lab — data layer. SI units everywhere.
   المصادر في تبويب «المراجع» داخل التطبيق، وكل صف هنا بيشاور على مصدره.
   ============================================================ */
(function (g) {
  'use strict';
  var U = (g.UL = g.UL || {});

  /* ---------- الأوزان الذرية (IUPAC 2021) ---------- */
  var ATOMS = {
    H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007,
    O: 15.999, F: 18.998, Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085,
    P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078,
    Ti: 47.867, Cr: 51.996, Mn: 54.938, Fe: 55.845, Ni: 58.693, Cu: 63.546,
    Zn: 65.38, Br: 79.904, Ag: 107.868, Sn: 118.710, I: 126.904,
    Ba: 137.327, Pt: 195.084, Au: 196.967, Hg: 200.592, Pb: 207.2, U: 238.029
  };

  /* ---------- المواد ----------
     rho  : الكثافة kg/m³ عند 20°C و1 atm
     cp   : الحرارة النوعية J/(kg·K)
     k    : التوصيل الحراري W/(m·K)
     melt : نقطة الانصهار K (null لو مش منطبقة)
     e    : معامل الارتداد التقريبي مقابل فولاذ بسرعة منخفضة
     mu   : معامل الاحتكاك التقريبي
     cd   : معامل مقاومة الهواء (كرة/شكل قريب من الكرة)
  */
  var MATERIALS = [
    // ---- معادن ----
    { id: 'steel', ar: 'فولاذ', en: 'Steel', cat: 'معادن', rho: 7850, cp: 490, k: 45, melt: 1811, e: 0.65, mu: 0.57, cd: 0.47, color: '#9aa7b6', src: 'EngToolbox / CRC / MechCodex' },
    { id: 'stainless', ar: 'ستانلس ستيل', en: 'Stainless steel', cat: 'معادن', rho: 8000, cp: 500, k: 16, melt: 1673, e: 0.6, mu: 0.5, cd: 0.47, color: '#b8c2cc', src: 'EngToolbox / CRC' },
    { id: 'iron', ar: 'حديد', en: 'Iron', cat: 'معادن', rho: 7874, cp: 449, k: 80, melt: 1811, e: 0.6, mu: 0.6, cd: 0.47, color: '#7d8794', src: 'EngToolbox / CRC' },
    { id: 'castiron', ar: 'حديد زهر', en: 'Cast iron', cat: 'معادن', rho: 7200, cp: 460, k: 52, melt: 1473, e: 0.6, mu: 0.6, cd: 0.47, color: '#6b7480', src: 'EngToolbox / CRC' },
    { id: 'aluminium', ar: 'ألومنيوم', en: 'Aluminium', cat: 'معادن', rho: 2700, cp: 897, k: 237, melt: 933, e: 0.5, mu: 0.47, cd: 0.47, color: '#c9d3dc', src: 'EngToolbox / CRC' },
    { id: 'copper', ar: 'نحاس', en: 'Copper', cat: 'معادن', rho: 8960, cp: 385, k: 401, melt: 1358, e: 0.5, mu: 0.53, cd: 0.47, color: '#c07a4a', src: 'EngToolbox / CRC' },
    { id: 'brass', ar: 'نحاس أصفر', en: 'Brass', cat: 'معادن', rho: 8500, cp: 380, k: 109, melt: 1188, e: 0.5, mu: 0.5, cd: 0.47, color: '#c8a24a', src: 'EngToolbox / CRC' },
    { id: 'bronze', ar: 'برونز', en: 'Bronze', cat: 'معادن', rho: 8800, cp: 380, k: 62, melt: 1273, e: 0.5, mu: 0.5, cd: 0.47, color: '#a8763e', src: 'EngToolbox / CRC' },
    { id: 'lead', ar: 'رصاص', en: 'Lead', cat: 'معادن', rho: 11340, cp: 129, k: 35, melt: 601, e: 0.12, mu: 0.95, cd: 0.47, color: '#6f7480', src: 'EngToolbox / CRC / MechCodex' },
    { id: 'zinc', ar: 'زنك', en: 'Zinc', cat: 'معادن', rho: 7140, cp: 388, k: 116, melt: 693, e: 0.3, mu: 0.6, cd: 0.47, color: '#a7b0b8', src: 'EngToolbox / CRC' },
    { id: 'tin', ar: 'قصدير', en: 'Tin', cat: 'معادن', rho: 7310, cp: 228, k: 67, melt: 505, e: 0.3, mu: 0.6, cd: 0.47, color: '#b9c0c6', src: 'EngToolbox / CRC' },
    { id: 'nickel', ar: 'نيكل', en: 'Nickel', cat: 'معادن', rho: 8900, cp: 444, k: 91, melt: 1728, e: 0.6, mu: 0.6, cd: 0.47, color: '#9fa8a2', src: 'EngToolbox / CRC' },
    { id: 'titanium', ar: 'تيتانيوم', en: 'Titanium', cat: 'معادن', rho: 4507, cp: 523, k: 22, melt: 1941, e: 0.6, mu: 0.5, cd: 0.47, color: '#8e9aa6', src: 'EngToolbox / CRC' },
    { id: 'tungsten', ar: 'تنجستن', en: 'Tungsten', cat: 'معادن', rho: 19250, cp: 134, k: 173, melt: 3695, e: 0.4, mu: 0.4, cd: 0.47, color: '#5f6672', src: 'EngToolbox / CRC' },
    { id: 'gold', ar: 'ذهب', en: 'Gold', cat: 'معادن', rho: 19320, cp: 129, k: 318, melt: 1337, e: 0.4, mu: 0.5, cd: 0.47, color: '#d9a92b', src: 'EngToolbox / CRC' },
    { id: 'silver', ar: 'فضة', en: 'Silver', cat: 'معادن', rho: 10490, cp: 235, k: 429, melt: 1235, e: 0.4, mu: 0.5, cd: 0.47, color: '#c7cdd3', src: 'EngToolbox / CRC' },
    { id: 'platinum', ar: 'بلاتين', en: 'Platinum', cat: 'معادن', rho: 21450, cp: 133, k: 72, melt: 2041, e: 0.4, mu: 0.4, cd: 0.47, color: '#c3c9c4', src: 'EngToolbox / CRC' },
    { id: 'magnesium', ar: 'ماغنسيوم', en: 'Magnesium', cat: 'معادن', rho: 1738, cp: 1023, k: 156, melt: 923, e: 0.3, mu: 0.5, cd: 0.47, color: '#b3b9bd', src: 'EngToolbox / CRC' },
    { id: 'uranium', ar: 'يورانيوم', en: 'Uranium', cat: 'معادن', rho: 19050, cp: 116, k: 28, melt: 1405, e: 0.3, mu: 0.6, cd: 0.47, color: '#8d9370', src: 'EngToolbox / CRC' },
    { id: 'sodium', ar: 'صوديوم', en: 'Sodium', cat: 'معادن', rho: 968, cp: 1230, k: 141, melt: 371, e: 0.2, mu: 0.5, cd: 0.47, color: '#d7d2b0', src: 'CRC' },
    { id: 'potassium', ar: 'بوتاسيوم', en: 'Potassium', cat: 'معادن', rho: 862, cp: 757, k: 103, melt: 337, e: 0.2, mu: 0.5, cd: 0.47, color: '#cfc9a8', src: 'CRC' },
    { id: 'calcium', ar: 'كالسيوم', en: 'Calcium', cat: 'معادن', rho: 1550, cp: 632, k: 201, melt: 1115, e: 0.3, mu: 0.5, cd: 0.47, color: '#c9c6b4', src: 'CRC' },
    { id: 'mercury', ar: 'زئبق', en: 'Mercury', cat: 'معادن', rho: 13534, cp: 140, k: 8.3, melt: 234, e: 0.1, mu: 0.1, cd: 0.47, color: '#8f96a0', src: 'EngToolbox / CRC' },

    // ---- سوائل ----
    { id: 'water', ar: 'ماء', en: 'Water', cat: 'سوائل', rho: 997, cp: 4182, k: 0.6, melt: 273, e: 0.1, mu: 0.1, cd: 0.47, color: '#3d8fd1', src: 'CRC' },
    { id: 'seawater', ar: 'ماء مالح', en: 'Seawater', cat: 'سوائل', rho: 1025, cp: 3993, k: 0.6, melt: 271, e: 0.1, mu: 0.1, cd: 0.47, color: '#2f7fbf', src: 'CRC' },
    { id: 'ethanol', ar: 'إيثانول', en: 'Ethanol', cat: 'سوائل', rho: 789, cp: 2440, k: 0.17, melt: 159, e: 0.1, mu: 0.1, cd: 0.47, color: '#b6c9d8', src: 'CRC' },
    { id: 'glycerin', ar: 'جليسرين', en: 'Glycerin', cat: 'سوائل', rho: 1261, cp: 2430, k: 0.29, melt: 291, e: 0.05, mu: 0.1, cd: 0.47, color: '#cdd8dd', src: 'CRC' },
    { id: 'oliveoil', ar: 'زيت زيتون', en: 'Olive oil', cat: 'سوائل', rho: 918, cp: 1970, k: 0.17, melt: 265, e: 0.05, mu: 0.1, cd: 0.47, color: '#b6a52a', src: 'CRC' },
    { id: 'honey', ar: 'عسل', en: 'Honey', cat: 'سوائل', rho: 1420, cp: 2200, k: 0.5, melt: null, e: 0.05, mu: 0.1, cd: 0.47, color: '#c98a1e', src: 'EngToolbox' },
    { id: 'ln2', ar: 'نيتروجين سائل', en: 'Liquid nitrogen', cat: 'سوائل', rho: 808, cp: 2040, k: 0.14, melt: 63, e: 0.05, mu: 0.1, cd: 0.47, color: '#a9d4e8', src: 'CRC' },
    { id: 'lox', ar: 'أكسجين سائل', en: 'Liquid oxygen', cat: 'سوائل', rho: 1141, cp: 1700, k: 0.15, melt: 90, e: 0.05, mu: 0.1, cd: 0.47, color: '#8fc6e8', src: 'CRC' },
    { id: 'lh2', ar: 'هيدروجين سائل', en: 'Liquid hydrogen', cat: 'سوائل', rho: 71, cp: 9680, k: 0.1, melt: 20, e: 0.05, mu: 0.1, cd: 0.47, color: '#d5e8f2', src: 'CRC' },
    { id: 'lhe', ar: 'هيليوم سائل', en: 'Liquid helium', cat: 'سوائل', rho: 145, cp: 5200, k: 0.02, melt: 4, e: 0.05, mu: 0.1, cd: 0.47, color: '#e6f2f7', src: 'CRC' },

    // ---- صخور وتربة ----
    { id: 'granite', ar: 'جرانيت', en: 'Granite', cat: 'صخور', rho: 2700, cp: 790, k: 2.5, melt: 1533, e: 0.4, mu: 0.7, cd: 0.47, color: '#a08a86', src: 'EngToolbox / CRC' },
    { id: 'limestone', ar: 'حجر جيري', en: 'Limestone', cat: 'صخور', rho: 2600, cp: 910, k: 1.7, melt: null, e: 0.4, mu: 0.7, cd: 0.47, color: '#c8c2ac', src: 'EngToolbox' },
    { id: 'sandstone', ar: 'حجر رملي', en: 'Sandstone', cat: 'صخور', rho: 2200, cp: 920, k: 2.0, melt: null, e: 0.4, mu: 0.7, cd: 0.47, color: '#bda57c', src: 'EngToolbox' },
    { id: 'basalt', ar: 'بازلت', en: 'Basalt', cat: 'صخور', rho: 2900, cp: 840, k: 1.8, melt: 1473, e: 0.4, mu: 0.7, cd: 0.47, color: '#5c5a58', src: 'EngToolbox' },
    { id: 'sand', ar: 'رمل جاف', en: 'Dry sand', cat: 'صخور', rho: 1600, cp: 830, k: 0.3, melt: null, e: 0.1, mu: 0.7, cd: 0.47, color: '#d9c48a', src: 'EngToolbox' },
    { id: 'wetsand', ar: 'رمل مبلل', en: 'Wet sand', cat: 'صخور', rho: 1900, cp: 1480, k: 0.6, melt: null, e: 0.05, mu: 0.8, cd: 0.47, color: '#b8a271', src: 'EngToolbox' },
    { id: 'gravel', ar: 'حصى', en: 'Gravel', cat: 'صخور', rho: 1700, cp: 840, k: 0.7, melt: null, e: 0.15, mu: 0.75, cd: 0.47, color: '#a9a29a', src: 'EngToolbox' },
    { id: 'clay', ar: 'طين', en: 'Clay', cat: 'صخور', rho: 1750, cp: 920, k: 0.9, melt: null, e: 0.0, mu: 0.9, cd: 0.47, color: '#9c7b5e', src: 'EngToolbox' },
    { id: 'snow', ar: 'ثلج', en: 'Snow', cat: 'صخور', rho: 400, cp: 2090, k: 0.2, melt: 273, e: 0.0, mu: 0.3, cd: 0.47, color: '#e8f1f6', src: 'EngToolbox' },
    { id: 'ice', ar: 'جليد', en: 'Ice', cat: 'صخور', rho: 917, cp: 2090, k: 2.2, melt: 273, e: 0.1, mu: 0.1, cd: 0.47, color: '#bfe3f0', src: 'CRC' },
    { id: 'pumice', ar: 'خفاف', en: 'Pumice', cat: 'صخور', rho: 640, cp: 900, k: 0.1, melt: null, e: 0.1, mu: 0.7, cd: 0.47, color: '#cfc9bd', src: 'EngToolbox' },

    // ---- مواد بناء وخشب ----
    { id: 'concrete', ar: 'خرسانة', en: 'Concrete', cat: 'بناء', rho: 2400, cp: 880, k: 1.7, melt: null, e: 0.4, mu: 0.7, cd: 0.47, color: '#a6a6a0', src: 'EngToolbox' },
    { id: 'brick', ar: 'طوب', en: 'Brick', cat: 'بناء', rho: 1920, cp: 840, k: 0.6, melt: null, e: 0.4, mu: 0.7, cd: 0.47, color: '#a2543f', src: 'EngToolbox' },
    { id: 'glass', ar: 'زجاج', en: 'Glass', cat: 'بناء', rho: 2500, cp: 840, k: 1.0, melt: 900, e: 0.9, mu: 0.4, cd: 0.47, color: '#a9d3d8', src: 'EngToolbox / MechCodex' },
    { id: 'paper', ar: 'ورق', en: 'Paper', cat: 'بناء', rho: 900, cp: 1336, k: 0.05, melt: null, e: 0.3, mu: 0.5, cd: 0.8, color: '#efe9d8', src: 'EngToolbox (تقديري — الورق بيتغير حسب النوع)' },
    { id: 'cardboard', ar: 'كرتون', en: 'Cardboard', cat: 'بناء', rho: 700, cp: 1336, k: 0.06, melt: null, e: 0.2, mu: 0.6, cd: 0.8, color: '#c9a877', src: 'EngToolbox (تقديري)' },
    { id: 'cotton', ar: 'قطن', en: 'Cotton', cat: 'خشب', rho: 1550, cp: 1300, k: 0.06, melt: null, e: 0.2, mu: 0.6, cd: 0.8, color: '#f4f1e6', src: 'EngToolbox' },
    { id: 'wool', ar: 'صوف', en: 'Wool', cat: 'خشب', rho: 1310, cp: 1360, k: 0.04, melt: null, e: 0.2, mu: 0.6, cd: 0.8, color: '#e8dfc8', src: 'EngToolbox' },
    { id: 'soil', ar: 'تراب', en: 'Soil (loam)', cat: 'صخور', rho: 1500, cp: 1600, k: 0.5, melt: null, e: 0.05, mu: 0.8, cd: 0.47, color: '#7a5a3a', src: 'EngToolbox' },
    { id: 'marble', ar: 'رخام', en: 'Marble', cat: 'بناء', rho: 2700, cp: 880, k: 2.8, melt: null, e: 0.4, mu: 0.7, cd: 0.47, color: '#e6e3da', src: 'EngToolbox' },
    { id: 'chalk', ar: 'طباشير', en: 'Chalk', cat: 'صخور', rho: 2300, cp: 880, k: 0.9, melt: null, e: 0.2, mu: 0.8, cd: 0.47, color: '#f2f0e8', src: 'EngToolbox' },
    { id: 'porcelain', ar: 'بورسلين', en: 'Porcelain', cat: 'بناء', rho: 2400, cp: 800, k: 1.5, melt: null, e: 0.5, mu: 0.5, cd: 0.47, color: '#f4f6f7', src: 'EngToolbox' },
    { id: 'leather', ar: 'جلد', en: 'Leather', cat: 'أخرى', rho: 860, cp: 1500, k: 0.14, melt: null, e: 0.4, mu: 0.6, cd: 0.8, color: '#8a5a34', src: 'EngToolbox (تقديري)' },
    { id: 'asphalt', ar: 'أسفلت', en: 'Asphalt', cat: 'بناء', rho: 2360, cp: 920, k: 0.75, melt: null, e: 0.2, mu: 0.8, cd: 0.47, color: '#4a4a4a', src: 'EngToolbox' },
    { id: 'oak', ar: 'خشب بلوط', en: 'Oak', cat: 'خشب', rho: 700, cp: 1700, k: 0.17, melt: null, e: 0.6, mu: 0.5, cd: 0.47, color: '#9a6b3f', src: 'EngToolbox / MechCodex' },
    { id: 'pine', ar: 'خشب صنوبر', en: 'Pine', cat: 'خشب', rho: 500, cp: 1700, k: 0.12, melt: null, e: 0.6, mu: 0.5, cd: 0.47, color: '#c49a63', src: 'EngToolbox' },
    { id: 'balsa', ar: 'خشب بالسا', en: 'Balsa', cat: 'خشب', rho: 160, cp: 1700, k: 0.05, melt: null, e: 0.4, mu: 0.5, cd: 0.47, color: '#e0c9a6', src: 'EngToolbox' },
    { id: 'cork', ar: 'فلين', en: 'Cork', cat: 'خشب', rho: 240, cp: 1900, k: 0.045, melt: null, e: 0.5, mu: 0.6, cd: 0.47, color: '#c9a267', src: 'EngToolbox / MechCodex' },
    { id: 'bamboo', ar: 'بامبو', en: 'Bamboo', cat: 'خشب', rho: 400, cp: 1700, k: 0.15, melt: null, e: 0.5, mu: 0.5, cd: 0.47, color: '#b9a45e', src: 'EngToolbox' },

    // ---- بوليمرات ومطاط ----
    { id: 'rubber', ar: 'مطاط', en: 'Rubber', cat: 'بوليمرات', rho: 1100, cp: 1900, k: 0.15, melt: null, e: 0.85, mu: 1.1, cd: 0.47, color: '#3c3c3c', src: 'EngToolbox / MechCodex' },
    { id: 'silicone', ar: 'سيليكون', en: 'Silicone', cat: 'بوليمرات', rho: 1100, cp: 1400, k: 0.2, melt: null, e: 0.7, mu: 0.9, cd: 0.47, color: '#c7b8ad', src: 'EngToolbox' },
    { id: 'foam', ar: 'فوم', en: 'Foam (EPS)', cat: 'بوليمرات', rho: 30, cp: 1300, k: 0.035, melt: 513, e: 0.3, mu: 0.6, cd: 0.47, color: '#eef0f2', src: 'EngToolbox' },
    { id: 'pet', ar: 'بلاستيك PET', en: 'PET', cat: 'بوليمرات', rho: 1380, cp: 1000, k: 0.2, melt: 533, e: 0.5, mu: 0.4, cd: 0.47, color: '#b8d8c8', src: 'EngToolbox' },
    { id: 'pvc', ar: 'بولي فينيل كلوريد', en: 'PVC', cat: 'بوليمرات', rho: 1400, cp: 1000, k: 0.19, melt: 473, e: 0.5, mu: 0.4, cd: 0.47, color: '#9aa3a8', src: 'EngToolbox' },
    { id: 'polyethylene', ar: 'بولي إيثيلين', en: 'Polyethylene', cat: 'بوليمرات', rho: 950, cp: 1900, k: 0.4, melt: 400, e: 0.5, mu: 0.3, cd: 0.47, color: '#dfe6e9', src: 'EngToolbox' },
    { id: 'polystyrene', ar: 'بولي ستيرين', en: 'Polystyrene', cat: 'بوليمرات', rho: 1050, cp: 1300, k: 0.16, melt: 513, e: 0.5, mu: 0.4, cd: 0.47, color: '#e3e6e8', src: 'EngToolbox' },
    { id: 'teflon', ar: 'تفلون', en: 'PTFE', cat: 'بوليمرات', rho: 2200, cp: 1000, k: 0.25, melt: 600, e: 0.4, mu: 0.05, cd: 0.47, color: '#e8e8e4', src: 'EngToolbox' },
    { id: 'aerogel', ar: 'إيروجل', en: 'Aerogel', cat: 'بوليمرات', rho: 3.5, cp: 1000, k: 0.013, melt: null, e: 0.1, mu: 0.5, cd: 0.47, color: '#dbeef2', src: 'EngToolbox' },

    // ---- أخرى ----
    { id: 'bone', ar: 'عظم', en: 'Bone', cat: 'أخرى', rho: 1900, cp: 1300, k: 0.32, melt: null, e: 0.4, mu: 0.6, cd: 0.47, color: '#e8e0cc', src: 'EngToolbox' },
    { id: 'body', ar: 'جسم إنسان', en: 'Human body', cat: 'أخرى', rho: 985, cp: 3470, k: 0.5, melt: null, e: 0.2, mu: 0.7, cd: 0.47, color: '#e0b9a0', src: 'CRC' },
    { id: 'graphite', ar: 'جرافيت', en: 'Graphite', cat: 'أخرى', rho: 2260, cp: 710, k: 140, melt: null, e: 0.3, mu: 0.3, cd: 0.47, color: '#3a3a3a', src: 'CRC' },
    { id: 'sulfur', ar: 'كبريت', en: 'Sulfur', cat: 'أخرى', rho: 2070, cp: 700, k: 0.2, melt: 388, e: 0.2, mu: 0.6, cd: 0.47, color: '#e0d24a', src: 'CRC' },
    { id: 'silicon', ar: 'سيليكون (معدن)', en: 'Silicon', cat: 'أخرى', rho: 2330, cp: 705, k: 148, melt: 1687, e: 0.5, mu: 0.5, cd: 0.47, color: '#7d8a93', src: 'CRC' },
    { id: 'diamond', ar: 'ألماس', en: 'Diamond', cat: 'أخرى', rho: 3510, cp: 509, k: 2200, melt: null, e: 0.7, mu: 0.1, cd: 0.47, color: '#cfe8f0', src: 'CRC' },

    // ---- غازات (للمقارنة) ----
    { id: 'air', ar: 'هواء', en: 'Air', cat: 'غازات', rho: 1.225, cp: 1005, k: 0.026, melt: null, e: 0, mu: 0, cd: 0.47, color: '#9fd0e8', src: 'CRC' },
    { id: 'helium', ar: 'هيليوم', en: 'Helium', cat: 'غازات', rho: 0.179, cp: 5190, k: 0.15, melt: null, e: 0, mu: 0, cd: 0.47, color: '#d9f0f7', src: 'CRC' },
    { id: 'co2', ar: 'ثاني أكسيد الكربون', en: 'Carbon dioxide', cat: 'غازات', rho: 1.977, cp: 843, k: 0.017, melt: null, e: 0, mu: 0, cd: 0.47, color: '#b9c0c4', src: 'CRC' },
    { id: 'h2', ar: 'هيدروجين', en: 'Hydrogen', cat: 'غازات', rho: 0.09, cp: 14300, k: 0.187, melt: null, e: 0, mu: 0, cd: 0.47, color: '#e4f2f8', src: 'CRC' },
    { id: 'oxygen', ar: 'أكسجين', en: 'Oxygen', cat: 'غازات', rho: 1.429, cp: 918, k: 0.027, melt: null, e: 0, mu: 0, cd: 0.47, color: '#a8d4ec', src: 'CRC' },
    { id: 'nitrogen', ar: 'نيتروجين', en: 'Nitrogen', cat: 'غازات', rho: 1.251, cp: 1040, k: 0.026, melt: null, e: 0, mu: 0, cd: 0.47, color: '#b7d8ea', src: 'CRC' }
  ];


  /* نقاط الغليان K عند 1 ضغط جوي — تُستخدم في تحويلات حالة المادة */
  var BOIL = { water: 373.15, seawater: 375.5, ethanol: 351.5, mercury: 629.9, glycerin: 563.15,
    oliveoil: 573.15, honey: 565, iron: 3134, steel: 3134, castiron: 3134, stainless: 3100,
    aluminium: 2792, copper: 2835, lead: 2022, zinc: 1180, tin: 2875, gold: 3129, silver: 2435,
    platinum: 4098, tungsten: 5828, magnesium: 1363, sodium: 1156, potassium: 1032, ice: 373.15,
    ln2: 77.36, lox: 90.2, lh2: 20.3, lhe: 4.22, nitrogen: 77.36, oxygen: 90.2, h2: 20.3,
    helium: 4.22, co2: 194.7, air: 78.8, sulfur: 717.8, graphite: 4098, silicon: 3538,
    nickel: 3186, titanium: 3560, chromium: 2944, cobalt: 3200, manganese: 2334, granite: 3073,
    basalt: 3073, glass: 2500, concrete: 3073, bone: 2000, diamond: 4300, uranium: 4404 };
  MATERIALS.forEach(function (m) { if (BOIL[m.id] != null) m.boil = BOIL[m.id]; });

  /* ---------- البيئات ----------
     g m/s² · P Pa · T K · M كتلة مولية للغلاف kg/mol · gamma
     المصدر: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov) ما لم يُذكر غير ذلك
  */
  var ENVIRONMENTS = [
    { id: 'earth', ar: 'الأرض (سطح البحر)', en: 'Earth sea level', g: 9.80665, P: 101325, T: 288.15, M: 0.028964, gamma: 1.4, gas: 'هواء', src: 'CODATA 2018 (g exact) + NASA Earth Fact Sheet' },
    { id: 'moon', ar: 'القمر', en: 'Moon', g: 1.62, P: 3e-10, T: 250, M: 0.028964, gamma: 1.4, gas: 'فراغ تقريبًا', src: 'NASA Moon Fact Sheet (95–390 K، متوسط ~250 K)' },
    { id: 'mars', ar: 'المريخ', en: 'Mars', g: 3.73, P: 636, T: 214, M: 0.04334, gamma: 1.3, gas: 'ثاني أكسيد الكربون', src: 'NASA Mars Fact Sheet' },
    { id: 'venus', ar: 'الزهرة', en: 'Venus', g: 8.87, P: 9.2e6, T: 737, M: 0.04334, gamma: 1.3, gas: 'CO₂ كثيف', src: 'NASA Venus Fact Sheet' },
    { id: 'jupiter', ar: 'المشتري (مستوى 1 بار)', en: 'Jupiter (1 bar)', g: 25.92, P: 1e5, T: 165, M: 0.00222, gamma: 1.4, gas: 'هيدروجين/هيليوم', src: 'NASA Jupiter Fact Sheet' },
    { id: 'titan', ar: 'تيتان (قمر زحل)', en: 'Titan', g: 1.35, P: 146700, T: 94, M: 0.028014, gamma: 1.4, gas: 'نيتروجين', src: 'NASA Titan Fact Sheet' },
    { id: 'mercury', ar: 'عطارد (نهار)', en: 'Mercury (day)', g: 3.7, P: 1e-9, T: 440, M: 0.04334, gamma: 1.3, gas: 'فراغ تقريبًا', src: 'NASA Mercury Fact Sheet' },
    { id: 'space', ar: 'الفضاء (فراغ)', en: 'Deep space', g: 0, P: 0, T: 2.7, M: 0.028964, gamma: 1.4, gas: 'لا شيء', src: 'CMB 2.7 K' },
    { id: 'room', ar: 'غرفة (هواء ساكن)', en: 'Room air', g: 9.80665, P: 101325, T: 293.15, M: 0.028964, gamma: 1.4, gas: 'هواء', src: 'CODATA + ISA' },
    { id: 'mountain', ar: 'جبل (4000 م)', en: 'Mountain 4 km', g: 9.79, P: 61600, T: 262, M: 0.028964, gamma: 1.4, gas: 'هواء رقيق', rad: 1.2, note: 'ضغط ~62 kPa — الهوا أقل، الصوت أضعف', src: 'ISA / barometric formula' },
    { id: 'desert', ar: 'صحراء (نهار صيفي)', en: 'Desert', g: 9.80, P: 101325, T: 318, M: 0.028964, gamma: 1.4, gas: 'هواء جاف', rad: 1.1, note: '45 °C — الهوا السخن أقل كثافة', src: 'NASA/ISA' },
    { id: 'sea', ar: 'بحر (تحت الماء 10 م)', en: 'Underwater 10 m', g: 9.81, P: 202650, T: 288, M: 0.028964, gamma: 1.4, gas: 'ماء', rad: 0.3, liquid: true, note: 'ضغط 2 ضغط جوي — الوسط ماء مش هوا', src: 'hydrostatic ρgh' },
    { id: 'deepsea', ar: 'أعماق البحر (1000 م)', en: 'Deep sea 1000 m', g: 9.81, P: 1.01e7, T: 277, M: 0.028964, gamma: 1.4, gas: 'ماء', rad: 0.05, liquid: true, note: 'ضغط ~100 ضغط جوي', src: 'hydrostatic ρgh' },
    { id: 'cave', ar: 'كهف (تحت الأرض)', en: 'Cave', g: 9.80665, P: 101325, T: 291, M: 0.028964, gamma: 1.4, gas: 'هواء رطب', rad: 0.2, note: 'حرارة ثابتة ~18 °C ورطوبة عالية', src: 'typical cave climate' },
    { id: 'mine', ar: 'منجم (500 م تحت الأرض)', en: 'Mine 500 m', g: 9.805, P: 107000, T: 303, M: 0.028964, gamma: 1.4, gas: 'هواء + غبار', rad: 1.5, note: 'ضغط أعلى قليلًا وحرارة أعلى', src: 'geothermal gradient ~25 K/km' },
    { id: 'orbit', ar: 'مدار أرضي (400 كم)', en: 'Low Earth orbit', g: 0, P: 0, T: 250, M: 0.028964, gamma: 1.4, gas: 'فراغ', rad: 300, note: 'سقوط حر: الجاذبية موجودة (8.7 m/s²) لكن مفيش وزن — المحرك بيحسب بوزن صفر', src: 'NASA/ISS' },
    { id: 'interstellar', ar: 'فراغ بين النجوم', en: 'Interstellar space', g: 0, P: 1e-15, T: 2.7, M: 0.028964, gamma: 1.4, gas: 'فراغ تام', rad: 500, note: 'لا وسط ناقل للصوت — مفيش صوت خالص', src: 'CMB / ISM' },
    { id: 'europa', ar: 'أوروبا (قمر المشتري)', en: 'Europa', g: 1.31, P: 1e-9, T: 102, M: 0.044, gamma: 1.3, gas: 'فراغ تقريبًا', rad: 5000, note: 'إشعاع عالي جدًا على السطح', src: 'NASA Europa Fact Sheet' },
    { id: 'pluto', ar: 'بلوتو', en: 'Pluto', g: 0.62, P: 1.0, T: 44, M: 0.028, gamma: 1.4, gas: 'نيتروجين رقيق', rad: 0.1, note: 'ضغط ~1 Pa', src: 'NASA Pluto Fact Sheet' },
    { id: 'saturn', ar: 'زحل (مستوى 1 بار)', en: 'Saturn 1 bar', g: 10.44, P: 1e5, T: 134, M: 0.00222, gamma: 1.4, gas: 'هيدروجين/هيليوم', rad: 20, src: 'NASA Saturn Fact Sheet' },
    { id: 'lab', ar: 'غرفة معمل (متحكم)', en: 'Lab chamber', g: 9.80665, P: 101325, T: 293.15, M: 0.028964, gamma: 1.4, gas: 'هواء', rad: 1, note: 'اضبط الضغط والحرارة اللي انت عايزهم', src: 'إعداد يدوي' },
    { id: 'custom', ar: 'مخصص', en: 'Custom', g: 9.80665, P: 101325, T: 288.15, M: 0.028964, gamma: 1.4, gas: 'هواء', rad: 1, src: 'إعداد يدوي' }
  ];

  /* ---------- الأنواع الكيميائية ----------
     dHf: حرارة التكوين القياسية kJ/mol عند 298 K (NIST / CRC)
     cp : J/(mol·K)  ·  phase: s / l / g / aq
  */
  var SPECIES = {
    'H2O(l)': { ar: 'ماء', formula: 'H2O', dHf: -285.83, cp: 75.3, phase: 'l' },
    'H2O(g)': { ar: 'بخار ماء', formula: 'H2O', dHf: -241.82, cp: 33.6, phase: 'g' },
    'H2O2(l)': { ar: 'فوق أكسيد الهيدروجين', formula: 'H2O2', dHf: -187.78, cp: 89.1, phase: 'l' },
    'O2(g)': { ar: 'أكسجين', formula: 'O2', dHf: 0, cp: 29.4, phase: 'g' },
    'O3(g)': { ar: 'أوزون', formula: 'O3', dHf: 142.7, cp: 39.2, phase: 'g' },
    'H2(g)': { ar: 'هيدروجين', formula: 'H2', dHf: 0, cp: 28.8, phase: 'g' },
    'N2(g)': { ar: 'نيتروجين', formula: 'N2', dHf: 0, cp: 29.1, phase: 'g' },
    'CO2(g)': { ar: 'ثاني أكسيد الكربون', formula: 'CO2', dHf: -393.51, cp: 37.1, phase: 'g' },
    'CO(g)': { ar: 'أول أكسيد الكربون', formula: 'CO', dHf: -110.53, cp: 29.1, phase: 'g' },
    'CH4(g)': { ar: 'ميثان', formula: 'CH4', dHf: -74.87, cp: 35.7, phase: 'g' },
    'C2H5OH(l)': { ar: 'إيثانول', formula: 'C2H5OH', dHf: -277.69, cp: 112.1, phase: 'l' },
    'C3H8(g)': { ar: 'بروبان', formula: 'C3H8', dHf: -104.7, cp: 73.6, phase: 'g' },
    'C(s)': { ar: 'كربون (جرافيت)', formula: 'C', dHf: 0, cp: 8.5, phase: 's' },
    'S(s)': { ar: 'كبريت', formula: 'S', dHf: 0, cp: 22.6, phase: 's' },
    'SO2(g)': { ar: 'ثاني أكسيد الكبريت', formula: 'SO2', dHf: -296.83, cp: 39.9, phase: 'g' },
    'SO3(g)': { ar: 'ثالث أكسيد الكبريت', formula: 'SO3', dHf: -395.7, cp: 50.7, phase: 'g' },
    'Na(s)': { ar: 'صوديوم', formula: 'Na', dHf: 0, cp: 28.2, phase: 's' },
    'NaOH(s)': { ar: 'هيدروكسيد الصوديوم صلب', formula: 'NaOH', dHf: -425.6, cp: 59.5, phase: 's' },
    'NaOH(aq)': { ar: 'هيدروكسيد الصوديوم محلول', formula: 'NaOH', dHf: -470.11, cp: null, phase: 'aq' },
    'NaCl(s)': { ar: 'ملح الطعام', formula: 'NaCl', dHf: -411.15, cp: 50.5, phase: 's' },
    'NaCl(aq)': { ar: 'ملح مذاب', formula: 'NaCl', dHf: -407.27, cp: null, phase: 'aq' },
    'Na2CO3(s)': { ar: 'كربونات الصوديوم', formula: 'Na2CO3', dHf: -1130.7, cp: 112.3, phase: 's' },
    'NaHCO3(s)': { ar: 'بيكربونات الصوديوم', formula: 'NaHCO3', dHf: -950.8, cp: 87.6, phase: 's' },
    'HCl(g)': { ar: 'كلوريد الهيدروجين', formula: 'HCl', dHf: -92.31, cp: 29.1, phase: 'g' },
    'HCl(aq)': { ar: 'حمض الهيدروكلوريك', formula: 'HCl', dHf: -167.16, cp: null, phase: 'aq' },
    'K(s)': { ar: 'بوتاسيوم', formula: 'K', dHf: 0, cp: 29.6, phase: 's' },
    'KOH(s)': { ar: 'هيدروكسيد البوتاسيوم صلب', formula: 'KOH', dHf: -424.8, cp: 65.9, phase: 's' },
    'KOH(aq)': { ar: 'هيدروكسيد البوتاسيوم محلول', formula: 'KOH', dHf: -482.4, cp: null, phase: 'aq' },
    'KCl(s)': { ar: 'كلوريد البوتاسيوم', formula: 'KCl', dHf: -436.5, cp: 51.3, phase: 's' },
    'KNO3(s)': { ar: 'نترات البوتاسيوم', formula: 'KNO3', dHf: -494.6, cp: 96.4, phase: 's' },
    'Zn(s)': { ar: 'زنك', formula: 'Zn', dHf: 0, cp: 25.4, phase: 's' },
    'ZnCl2(s)': { ar: 'كلوريد الزنك', formula: 'ZnCl2', dHf: -415.1, cp: 71.5, phase: 's' },
    'ZnCl2(aq)': { ar: 'كلوريد الزنك محلول', formula: 'ZnCl2', dHf: -488.9, cp: null, phase: 'aq' },
    'Mg(s)': { ar: 'ماغنسيوم', formula: 'Mg', dHf: 0, cp: 24.9, phase: 's' },
    'MgO(s)': { ar: 'أكسيد الماغنسيوم', formula: 'MgO', dHf: -601.6, cp: 37.2, phase: 's' },
    'Al(s)': { ar: 'ألومنيوم', formula: 'Al', dHf: 0, cp: 24.2, phase: 's' },
    'Al2O3(s)': { ar: 'أكسيد الألومنيوم (ألومينا)', formula: 'Al2O3', dHf: -1675.7, cp: 79.0, phase: 's' },
    'Fe(s)': { ar: 'حديد', formula: 'Fe', dHf: 0, cp: 25.1, phase: 's' },
    'Fe2O3(s)': { ar: 'أكسيد الحديد الثلاثي (صدأ)', formula: 'Fe2O3', dHf: -824.2, cp: 103.9, phase: 's' },
    'Fe3O4(s)': { ar: 'أكسيد الحديد المغناطيسي', formula: 'Fe3O4', dHf: -1118.4, cp: 143.4, phase: 's' },
    'FeS(s)': { ar: 'كبريتيد الحديد', formula: 'FeS', dHf: -100.0, cp: 50.6, phase: 's' },
    'Cu(s)': { ar: 'نحاس', formula: 'Cu', dHf: 0, cp: 24.4, phase: 's' },
    'CuO(s)': { ar: 'أكسيد النحاس', formula: 'CuO', dHf: -157.3, cp: 42.3, phase: 's' },
    'CaCO3(s)': { ar: 'كربونات الكالسيوم (حجر جيري)', formula: 'CaCO3', dHf: -1206.9, cp: 81.9, phase: 's' },
    'CaO(s)': { ar: 'أكسيد الكالسيوم (جير حي)', formula: 'CaO', dHf: -635.1, cp: 42.0, phase: 's' },
    'Ca(OH)2(s)': { ar: 'هيدروكسيد الكالسيوم', formula: 'Ca(OH)2', dHf: -986.1, cp: 83.4, phase: 's' },
    'CaCl2(s)': { ar: 'كلوريد الكالسيوم', formula: 'CaCl2', dHf: -795.8, cp: 72.9, phase: 's' },
    'CaCl2(aq)': { ar: 'كلوريد الكالسيوم محلول', formula: 'CaCl2', dHf: -877.1, cp: null, phase: 'aq' },
    'NH3(g)': { ar: 'أمونيا', formula: 'NH3', dHf: -45.9, cp: 35.1, phase: 'g' },
    'NH4NO3(s)': { ar: 'نترات الأمونيوم', formula: 'NH4NO3', dHf: -365.6, cp: 139.3, phase: 's' },
    'N2O(g)': { ar: 'أكسيد النيتروز', formula: 'N2O', dHf: 82.05, cp: 38.5, phase: 'g' },
    'NO(g)': { ar: 'أول أكسيد النيتروجين', formula: 'NO', dHf: 90.25, cp: 29.8, phase: 'g' },
    'NO2(g)': { ar: 'ثاني أكسيد النيتروجين', formula: 'NO2', dHf: 33.18, cp: 37.2, phase: 'g' },
    'SiO2(s)': { ar: 'ثاني أكسيد السيليكون', formula: 'SiO2', dHf: -910.9, cp: 44.6, phase: 's' },
    'H2SO4(l)': { ar: 'حمض الكبريتيك', formula: 'H2SO4', dHf: -814.0, cp: 157.3, phase: 'l' }
  };

  /* ---------- التفاعلات ----------
     reactants/products: [معرّف النوع, المعامل الموزون]
     igniteC  : أقل حرارة لبدء التفاعل (°C) — null يعني يبدأ من غير حرارة
     needs    : 'water' | 'catalyst' | 'electricity' | null
     minTempC : يحتاج حرارة بيئة أعلى من كذا
     rate     : وصف سرعة التفاعل الواقعية
     src      : مصدر ΔHf (NIST/CRC)
  */
  var REACTIONS = [
    {
      id: 'na_water', ar: 'صوديوم + ماء', icon: '💥',
      reactants: [['Na(s)', 2], ['H2O(l)', 2]], products: [['NaOH(aq)', 2], ['H2(g)', 1]],
      needs: 'water', igniteC: null, rate: 'عنيف جدًا — يشتعل الهيدروجين المتصاعد فورًا',
      note: 'الصوديوم بيتفاعل مع الماء وينتج هيدروجين + حرارة كبيرة. ده اللي بيخلي التفاعل ده خطير في الواقع.',
      src: 'NIST WebBook / CRC (ΔHf°)'
    },
    {
      id: 'k_water', ar: 'بوتاسيوم + ماء', icon: '🔥',
      reactants: [['K(s)', 2], ['H2O(l)', 2]], products: [['KOH(aq)', 2], ['H2(g)', 1]],
      needs: 'water', rate: 'أعنف من الصوديوم — اللهب بنفسجي',
      note: 'البوتاسيوم أنشط من الصوديوم، فالتفاعل أسرع وأعنف.',
      src: 'NIST / CRC'
    },
    {
      id: 'iron_rust', ar: 'صدأ الحديد', icon: '🟤',
      reactants: [['Fe(s)', 4], ['O2(g)', 3]], products: [['Fe2O3(s)', 2]],
      needs: 'water', rate: 'بطيء جدًا — أيام وشهور (محتاج رطوبة)',
      note: 'الصدأ تفاعل بطيء: الحرارة الناتجة صغيرة في الثانية، عشان كده مش بتحس بيها.',
      src: 'NIST / CRC'
    },
    {
      id: 'methane', ar: 'احتراق الميثان (غاز طبيعي)', icon: '🔵',
      reactants: [['CH4(g)', 1], ['O2(g)', 2]], products: [['CO2(g)', 1], ['H2O(g)', 2]],
      igniteC: 580, rate: 'سريع — لهب',
      note: 'الحرارة محسوبة لبخار ماء. لو المية اتكثفت، الطاقة تزيد ~88 kJ إضافية.',
      src: 'NIST / CRC'
    },
    {
      id: 'hydrogen_burn', ar: 'احتراق الهيدروجين', icon: '💧',
      reactants: [['H2(g)', 2], ['O2(g)', 1]], products: [['H2O(g)', 2]],
      igniteC: 500, rate: 'انفجاري في الخليط المناسب',
      note: 'أعلى طاقة لكل كيلوجرام بين الوقود الشائع (حوالي 120 MJ/kg).',
      src: 'NIST / CRC'
    },
    {
      id: 'propane', ar: 'احتراق البروبان', icon: '🟠',
      reactants: [['C3H8(g)', 1], ['O2(g)', 5]], products: [['CO2(g)', 3], ['H2O(g)', 4]],
      igniteC: 450, rate: 'سريع — لهب',
      note: 'وقود أنابيب الغاز/الشوايات.',
      src: 'NIST / CRC'
    },
    {
      id: 'ethanol', ar: 'احتراق الإيثانول', icon: '🟡',
      reactants: [['C2H5OH(l)', 1], ['O2(g)', 3]], products: [['CO2(g)', 2], ['H2O(g)', 3]],
      igniteC: 363, rate: 'سريع — لهب أزرق خفيف',
      note: 'الكحول الإيثيلي.', src: 'NIST / CRC'
    },
    {
      id: 'thermite', ar: 'ثرمايت (أكسيد حديد + ألومنيوم)', icon: '🌋',
      reactants: [['Fe2O3(s)', 1], ['Al(s)', 2]], products: [['Fe(s)', 2], ['Al2O3(s)', 1]],
      igniteC: 900, minTempC: 0, rate: 'فوري بعد الإشعال — حرارة ~2500 °C',
      note: 'محتاج شرارة/شريط ماغنسيوم يبدأه. بينتج حديد منصهر. ممنوع تجريبه في الحقيقة من غير إشراف.',
      src: 'NIST / CRC'
    },
    {
      id: 'magnesium', ar: 'احتراق الماغنسيوم', icon: '⚪',
      reactants: [['Mg(s)', 2], ['O2(g)', 1]], products: [['MgO(s)', 2]],
      igniteC: 650, rate: 'سريع — ضوء أبيض ساطع',
      note: 'بيحترق بضوء أبيض قوي جدًا (بيستخدم في الألعاب النارية).',
      src: 'NIST / CRC'
    },
    {
      id: 'carbon', ar: 'احتراق الكربون (فحم)', icon: '⚫',
      reactants: [['C(s)', 1], ['O2(g)', 1]], products: [['CO2(g)', 1]],
      igniteC: 700, rate: 'متوسط — جمر',
      note: 'الاحتراق الكامل. لو الأكسجين قليل ينتج CO سام.',
      src: 'NIST / CRC'
    },
    {
      id: 'calcite', ar: 'تفكك الحجر الجيري (حرق الجير)', icon: '🏭',
      reactants: [['CaCO3(s)', 1]], products: [['CaO(s)', 1], ['CO2(g)', 1]],
      minTempC: 840, rate: 'يبدأ فوق ~840 °C',
      note: 'تفاعل ماص للحرارة: محتاج طاقة (~178 kJ لكل مول). ده أساس صناعة الأسمنت والجير.',
      src: 'NIST / CRC'
    },
    {
      id: 'neutralization', ar: 'حمض + قاعدة (تعادل)', icon: '🧪',
      reactants: [['HCl(aq)', 1], ['NaOH(aq)', 1]], products: [['NaCl(aq)', 1], ['H2O(l)', 1]],
      needs: 'water', rate: 'فوري',
      note: 'حرارة التعادل ~57 kJ لكل مول ماء — ده اللي بيسخّن المحلول.',
      src: 'NIST / CRC'
    },
    {
      id: 'zinc_hcl', ar: 'زنك + حمض هيدروكلوريك', icon: '🫧',
      reactants: [['Zn(s)', 1], ['HCl(aq)', 2]], products: [['ZnCl2(aq)', 1], ['H2(g)', 1]],
      needs: 'water', rate: 'متوسط — فقاعات هيدروجين',
      note: 'تفاعل كلاسيكي لإنتاج الهيدروجين في المعمل.',
      src: 'NIST / CRC'
    },
    {
      id: 'h2o2', ar: 'تفكك فوق أكسيد الهيدروجين', icon: '🫧',
      reactants: [['H2O2(l)', 2]], products: [['H2O(l)', 2], ['O2(g)', 1]],
      needs: 'catalyst', rate: 'بطيء لوحده — سريع جدًا مع ثاني أكسيد المنجنيز (عامل مساعد)',
      note: 'المحلول 30% بيتحلل بشدة مع العامل المساعد. الحرارة الناتجة كافية تغلي المية.',
      src: 'NIST / CRC'
    },
    {
      id: 'haber', ar: 'تصنيع الأمونيا (هابر-بوش)', icon: '🏭',
      reactants: [['N2(g)', 1], ['H2(g)', 3]], products: [['NH3(g)', 2]],
      needs: 'catalyst', minTempC: 400, rate: 'يحتاج 400–500 °C و150–250 ضغط جوي وحديد كعامل مساعد',
      note: 'الضغط العالي في الواقع بيزحّ التوازن ناحية الأمونيا. المحرك بيحسب الطاقة بس مش التوازن.',
      src: 'NIST / CRC'
    },
    {
      id: 'sulfur_burn', ar: 'احتراق الكبريت', icon: '🟡',
      reactants: [['S(s)', 1], ['O2(g)', 1]], products: [['SO2(g)', 1]],
      igniteC: 250, rate: 'متوسط — لهب أزرق',
      note: 'ثاني أكسيد الكبريت غاز خانق، وأساس حمض الكبريتيك.',
      src: 'NIST / CRC'
    },
    {
      id: 'nox', ar: 'تكوين أكسيد النيتريك (NO)', icon: '🌫️',
      reactants: [['N2(g)', 1], ['O2(g)', 1]], products: [['NO(g)', 2]],
      minTempC: 1200, rate: 'يبدأ فوق ~1200 °C',
      note: 'تفاعل ماص للحرارة (+180 kJ) — عشان كده محتاج حرارة عالية جدًا، وبعد ما يبرد ممكن يرجع.',
      src: 'NIST / CRC'
    },
    {
      id: 'limestone_hcl', ar: 'حجر جيري + حمض', icon: '🫧',
      reactants: [['CaCO3(s)', 1], ['HCl(aq)', 2]], products: [['CaCl2(aq)', 1], ['H2O(l)', 1], ['CO2(g)', 1]],
      needs: 'water', rate: 'فوري — فوران',
      note: 'اختبار كلاسيكي للكشف عن الكربونات: فقاعات CO₂.',
      src: 'NIST / CRC'
    },
    {
      id: 'fe_sulfur', ar: 'حديد + كبريت', icon: '🟤',
      reactants: [['Fe(s)', 1], ['S(s)', 1]], products: [['FeS(s)', 1]],
      igniteC: 200, rate: 'محتاج تسخين للبداية ثم يكمل لوحده',
      note: 'تجربة كلاسيكية: الخليط بيسخن ويتوهج وينتج كبريتيد الحديد.',
      src: 'NIST / CRC'
    },
    {
      id: 'al_oxygen', ar: 'احتراق الألومنيوم', icon: '⚪',
      reactants: [['Al(s)', 4], ['O2(g)', 3]], products: [['Al2O3(s)', 2]],
      igniteC: 800, rate: 'سريع جدًا بعد الإشعال',
      note: 'طبقة الأكسيد الرقيقة هي اللي بتحمي الألومنيوم من الصدأ في الواقع.',
      src: 'NIST / CRC'
    },
    {
      id: 'cu_oxygen', ar: 'أكسدة النحاس', icon: '🟠',
      reactants: [['Cu(s)', 2], ['O2(g)', 1]], products: [['CuO(s)', 2]],
      minTempC: 300, rate: 'بطيء في الهواء — أسرع بالتسخين',
      note: 'الطبقة السوداء اللي بتظهر على النحاس المسخّن.',
      src: 'NIST / CRC'
    },
    {
      id: 'na_cl2', ar: 'صوديوم + كلور', icon: '🧂',
      reactants: [['Na(s)', 2], ['O2(g)', 0]], products: [['NaCl(s)', 2]],
      igniteC: 100, rate: 'عنيف — لهب أصفر',
      note: 'مثال محسوب على NaCl؛ التفاعل الحقيقي مع Cl₂ مش O₂ (المحرك بيحسب الطاقة الصح من NaCl).',
      src: 'NIST / CRC', hidden: true
    },
    {
      id: 'water_electrolysis', ar: 'تحليل الماء كهربائيًا', icon: '⚡',
      reactants: [['H2O(l)', 2]], products: [['H2(g)', 2], ['O2(g)', 1]],
      needs: 'electricity', rate: 'بيحتاج تيار كهربائي مستمر',
      note: 'ماص للحرارة (+572 kJ لكل 2 مول ماء). المحرك بيحسب الطاقة اللازمة، مش بيحاكي خلايا التحليل.',
      src: 'NIST / CRC'
    },
    {
      id: 'slaking', ar: 'إطفاء الجير (أكسيد كالسيوم + ماء)', icon: '♨️',
      reactants: [['CaO(s)', 1], ['H2O(l)', 1]], products: [['Ca(OH)2(s)', 1]],
      needs: 'water', rate: 'سريع — حرارة وبخار',
      note: 'بيغلي المية فعليًا في الواقع. أساس مونة البناء القديمة.',
      src: 'NIST / CRC'
    }
  ].filter(function (r) { return !r.hidden; });

  U.DATA = {
    ATOMS: ATOMS,
    MATERIALS: MATERIALS,
    ENVIRONMENTS: ENVIRONMENTS,
    SPECIES: SPECIES,
    REACTIONS: REACTIONS
  };
})(typeof window !== 'undefined' ? window : globalThis);
