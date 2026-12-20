/* ============================================================
   مِعمل الكون — محرك الصوت
   كل الأصوات مولّدة رياضيًا داخل المتصفح (Web Audio) — مفيش ملفات،
   مفيش حقوق، تشتغل أوفلاين وحجمها صفر.
   ============================================================ */
(function (g) {
  'use strict';
  var ctx = null, master = null, on = true;

  function init() {
    if (ctx) return ctx;
    var AC = g.AudioContext || g.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }
  function setEnabled(v) { on = v; if (master) master.gain.value = v ? 0.5 : 0; }

  function noiseBuffer(sec) {
    var n = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function noise(sec, type, freq, q, gain, decay) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(sec);
    var f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    var gn = ctx.createGain();
    var t = ctx.currentTime;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + 0.008);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + (decay || sec));
    src.connect(f); f.connect(gn); gn.connect(master);
    src.start(t); src.stop(t + sec);
    return { src: src, gn: gn };
  }
  function tone(freq, dur, type, gain, slideTo) {
    var o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type || 'sine';
    var t = ctx.currentTime;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master);
    o.start(t); o.stop(t + dur);
  }

  var A = {
    init: init, resume: resume, setEnabled: setEnabled,
    isEnabled: function () { return on; },

    /* ارتطام معدن */
    metal: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, Math.max(0.12, power));
      noise(0.25, 'bandpass', 2600 + 1500 * p, 6, 0.5 * p, 0.22);
      tone(320 + 260 * p, 0.35, 'triangle', 0.25 * p, 140);
      tone(1450, 0.18, 'sine', 0.12 * p, 900);
    },
    /* ارتطام زجاج/تكسّر */
    glass: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, Math.max(0.12, power));
      noise(0.35, 'highpass', 4200, 1.2, 0.45 * p, 0.3);
      for (var i = 0; i < 5; i++) tone(2200 + Math.random() * 2600, 0.12 + Math.random() * 0.2, 'sine', 0.06 * p);
    },
    /* ارتطام خرسانة/صخر */
    thud: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, Math.max(0.12, power));
      tone(110, 0.22, 'sine', 0.5 * p, 55);
      noise(0.22, 'lowpass', 900, 1, 0.35 * p, 0.2);
    },
    /* خشب */
    knock: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, Math.max(0.12, power));
      tone(220, 0.16, 'triangle', 0.4 * p, 150);
      noise(0.12, 'bandpass', 1200, 3, 0.25 * p, 0.1);
    },
    /* مطاط/بلاستيك */
    muffled: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, Math.max(0.12, power));
      tone(150, 0.14, 'sine', 0.3 * p, 90);
      noise(0.1, 'lowpass', 600, 1, 0.18 * p, 0.09);
    },
    /* احتكاك/انزلاق */
    friction: function (power) {
      if (!on || !init()) return; resume();
      noise(0.3, 'bandpass', 1800, 1.5, 0.12 * Math.min(1, power), 0.28);
    },
    /* فقاعات (تفاعل ينتج غاز) */
    bubbles: function (count, power) {
      if (!on || !init()) return; resume();
      var n = Math.min(14, Math.max(3, count || 6));
      for (var i = 0; i < n; i++) {
        setTimeout(function () {
          var f = 180 + Math.random() * 420;
          tone(f, 0.09, 'sine', 0.10 * Math.min(1, power || 0.6), f * 2.2);
        }, i * 90 + Math.random() * 60);
      }
    },
    /* هسهسة (حمض/ماء) */
    hiss: function (power) {
      if (!on || !init()) return; resume();
      noise(1.2, 'highpass', 3000, 0.8, 0.16 * Math.min(1, power || 0.6), 1.1);
    },
    /* فرقعة/تكسير */
    crackle: function (count, power) {
      if (!on || !init()) return; resume();
      var n = Math.min(24, Math.max(4, count || 10));
      for (var i = 0; i < n; i++) {
        setTimeout(function () {
          noise(0.05, 'bandpass', 1500 + Math.random() * 4000, 2, 0.10 * Math.min(1, power || 0.7), 0.04);
        }, i * 45 + Math.random() * 40);
      }
    },
    /* اشتعال */
    ignite: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, power || 0.7);
      noise(0.6, 'bandpass', 800, 0.9, 0.3 * p, 0.5);
      tone(90, 0.5, 'sine', 0.25 * p, 60);
    },
    /* انفجار */
    explosion: function (power) {
      if (!on || !init()) return; resume();
      var p = Math.min(1, power || 0.8);
      tone(70, 0.9, 'sine', 0.6 * p, 32);
      noise(1.0, 'lowpass', 1400, 0.7, 0.6 * p, 0.9);
      noise(0.3, 'highpass', 2500, 0.7, 0.25 * p, 0.25);
    },
    /* تنبيه صغير */
    blip: function () {
      if (!on || !init()) return; resume();
      tone(880, 0.08, 'sine', 0.12, 1320);
    }
  };
  g.LabAudio = A;
})(window);
