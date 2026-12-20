/* ============================================================
   مِعمل الكون — محرك الفيزياء
   2D rigid-body physics, SI units: metres, kilograms, seconds.
   • جاذبية حقيقية لكل بيئة (NASA)
   • مقاومة هواء تربيعية بكثافة غاز محسوبة من P و T (غاز مثالي)
   • طفو (هواء + سائل اختياري)
   • تصادم بنبضات (impulse) مع ارتداد واحتكاك كولوم
   • دوران حقيقي للكرة (عزم قصور ذاتي 2/5 m r²) → تدحرج على المنحدرات
   • وسط رملي: نموذج مرن-مخمّد (مش محاكاة حبيبات كاملة — مكتوب في الحدود)
   ============================================================ */
(function (g) {
  'use strict';
  var U = (g.UL = g.UL || {});
  var R_GAS = 8.314462618;

  function gasDensity(env) {
    if (!env || !(env.P > 0)) return 0;
    return (env.P * env.M) / (R_GAS * env.T);
  }
  function speedOfSound(env) {
    if (!env || !(env.P > 0)) return 0;
    return Math.sqrt(((env.gamma || 1.4) * R_GAS * env.T) / env.M);
  }
  function envFrom(id) {
    var D = U.DATA.ENVIRONMENTS, i;
    for (i = 0; i < D.length; i++) if (D[i].id === id) return Object.assign({}, D[i]);
    return Object.assign({}, D[0]);
  }

  var SUB = 1 / 240; // ثابت الزمن الداخلي (s)

  function Body(o) {
    this.id = o.id || ('b' + Math.random().toString(36).slice(2, 8));
    this.mat = o.mat;
    this.name = o.name || o.mat.ar;
    this.r = o.r;
    this.x = o.x; this.y = o.y;
    this.vx = o.vx || 0; this.vy = o.vy || 0;
    this.omega = o.omega || 0;
    this.angle = 0;
    this.fixed = !!o.fixed;
    var vol = (4 / 3) * Math.PI * Math.pow(this.r, 3);
    this.volume = vol;
    this.mass = o.mass != null ? o.mass : this.mat.rho * vol;
    this.invMass = this.fixed ? 0 : 1 / this.mass;
    this.I = (2 / 5) * this.mass * this.r * this.r;
    this.invI = this.fixed ? 0 : 1 / this.I;
    this.e = o.e != null ? o.e : this.mat.e;
    this.mu = o.mu != null ? o.mu : this.mat.mu;
    this.cd = o.cd != null ? o.cd : this.mat.cd;
    this.awake = true; this.sleepT = 0; this.contactT = 0;
    this.trail = [];
    this.stats = { maxY: this.y, maxSpeed: 0, impactSpeed: 0, bounces: 0, apexes: [], depth: 0, hits: 0, lastDir: 0 };
    this.tempC = o.tempC != null ? o.tempC : 20;
    this.color = this.mat.color;
  }

  function World(opts) {
    opts = opts || {};
    this.W = opts.W || 24;
    this.H = opts.H || 14;
    this.groundY = 0;
    this.env = envFrom(opts.env || 'earth');
    this.gravityOn = true;
    this.dragOn = true;
    this.bodies = [];
    this.segments = []; // {ax,ay,bx,by,label}
    this.liquid = { on: false, level: 4, rho: 997 };
    this.sand = { on: false, top: 1.2, k: 2.0e5, zeta: 0.55, mu: 0.7 };
    this.time = 0;
    this.rho = gasDensity(this.env);
    this.c = speedOfSound(this.env);
    this.events = [];
  }

  World.prototype.setEnv = function (env) {
    this.env = Object.assign({}, env);
    this.rho = gasDensity(this.env);
    this.c = speedOfSound(this.env);
    this.bodies.forEach(function (b) { b.awake = true; b.sleepT = 0; });
  };

  World.prototype.add = function (o) {
    var b = new Body(o);
    this.bodies.push(b);
    return b;
  };
  World.prototype.clear = function () {
    this.bodies = []; this.segments = []; this.time = 0; this.events = [];
  };

  World.prototype.bodyAccel = function (b) {
    var ax = 0, ay = 0;
    var env = this.env;
    if (this.gravityOn) ay -= env.g;

    // مقاومة الوسط (هواء/غاز) — تربيعية
    var rhoF = this.dragOn ? this.rho : 0;
    var inLiquid = this.liquid.on && b.y < this.liquid.level;
    if (inLiquid) rhoF = this.liquid.rho;

    if (rhoF > 0) {
      var v = Math.hypot(b.vx, b.vy);
      if (v > 1e-6) {
        var A = Math.PI * b.r * b.r;
        var Fd = 0.5 * rhoF * b.cd * A * v * v;
        ax -= (Fd / b.mass) * (b.vx / v);
        ay -= (Fd / b.mass) * (b.vy / v);
      }
    }
    // الطفو
    if (inLiquid) {
      var depthIn = Math.min(this.liquid.level - b.y + b.r, 2 * b.r);
      var h = Math.max(0, Math.min(2 * b.r, depthIn));
      var Vsub = (Math.PI * h * h * (3 * b.r - h)) / 3;
      var Fb = this.liquid.rho * Vsub * env.g;
      ay += Fb / b.mass;
    }
    // مقاومة الرمل
    if (this.sand.on) {
      var pen = this.sand.top - (b.y - b.r);
      if (pen > 0) {
        var A2 = Math.PI * b.r * b.r;
        var Fn = this.sand.k * A2 * pen;
        var kA = this.sand.k * A2;
        var cDamp = 2 * this.sand.zeta * Math.sqrt(kA * b.mass);
        var Fy = Fn - cDamp * b.vy; // زنبرك + مخمد في الاتجاهين
        ay += Fy / b.mass;
        // احتكاك الرمل الأفقي
        var fric = this.sand.mu * Fn;
        var vt = Math.hypot(b.vx, b.vy);
        if (vt > 1e-6) {
          ax -= (fric / b.mass) * (b.vx / vt);
        }
        if (pen > b.stats.depth) b.stats.depth = pen;
      }
    }
    return [ax, ay];
  };

  // نبضة تصادم: n من السطح ناحية مركز الجسم
  function applyContact(b, nx, ny, pen, world, otherVel) {
    if (b.fixed) return;
    var rx = -nx * b.r, ry = -ny * b.r;
    var vcx = b.vx - b.omega * ry - (otherVel ? otherVel.x : 0);
    var vcy = b.vy + b.omega * rx - (otherVel ? otherVel.y : 0);
    var vn = vcx * nx + vcy * ny;
    var e = b.e;
    if (vn < 0) {
      var rn = rx * ny - ry * nx;
      var denom = b.invMass + b.invI * rn * rn;
      var jn = -(1 + e) * vn / denom;
      b.vx += jn * nx * b.invMass;
      b.vy += jn * ny * b.invMass;
      b.omega += b.invI * (rx * (jn * ny) - ry * (jn * nx));
      // احتكاك
      var tx = -ny, ty = nx;
      var vtx = b.vx - b.omega * ry - (otherVel ? otherVel.x : 0);
      var vty = b.vy + b.omega * rx - (otherVel ? otherVel.y : 0);
      var vt = vtx * tx + vty * ty;
      var rt = rx * ty - ry * tx;
      var denomT = b.invMass + b.invI * rt * rt;
      var jt = -vt / denomT;
      var maxJt = b.mu * Math.abs(jn);
      if (Math.abs(jt) > maxJt) jt = (jt > 0 ? 1 : -1) * maxJt;
      b.vx += jt * tx * b.invMass;
      b.vy += jt * ty * b.invMass;
      b.omega += b.invI * (rx * (jt * ty) - ry * (jt * tx));
      if (b.stats.impactSpeed < Math.abs(vn)) b.stats.impactSpeed = Math.abs(vn);
      b.stats.hits++;
      if (world.onImpact && vn < -0.25) world.onImpact(b, vn, jn, null, nx, ny);
    }
    // تصحيح الموضع
    var slop = 0.002;
    if (pen > slop) {
      b.x += nx * (pen - slop) * 0.8;
      b.y += ny * (pen - slop) * 0.8;
    }
    b.contactT = 0.05;
    b.cnx = nx; b.cny = ny;
  }

  World.prototype.collide = function (b) {
    // الأرض
    if (b.y - b.r < this.groundY) {
      applyContact(b, 0, 1, this.groundY - (b.y - b.r), this, null);
    }
    // الحوائط
    if (b.x - b.r < 0) applyContact(b, 1, 0, b.r - b.x, this, null);
    if (b.x + b.r > this.W) applyContact(b, -1, 0, b.x + b.r - this.W, this, null);
    if (b.y + b.r > this.H) applyContact(b, 0, -1, b.y + b.r - this.H, this, null);

    // المقاطع (منحدرات/حواجز)
    for (var i = 0; i < this.segments.length; i++) {
      var s = this.segments[i];
      var dx = s.bx - s.ax, dy = s.by - s.ay;
      var len2 = dx * dx + dy * dy;
      var t = len2 > 0 ? ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      var px = s.ax + t * dx, py = s.ay + t * dy;
      var nx2 = b.x - px, ny2 = b.y - py;
      var d = Math.hypot(nx2, ny2);
      if (d < b.r && d > 1e-9) {
        applyContact(b, nx2 / d, ny2 / d, b.r - d, this, null);
      }
    }
  };

  World.prototype.step = function (dtFrame) {
    // تقسيم تكيفي: الأجسام السريعة جدًا بتاخد خطوات أصغر عشان ما تعدّيش من بعض
    var maxV = 0, minR = Infinity;
    for (var q = 0; q < this.bodies.length; q++) {
      var bb = this.bodies[q];
      var vv = Math.hypot(bb.vx, bb.vy);
      if (vv > maxV) maxV = vv;
      if (bb.r < minR) minR = bb.r;
    }
    var k = 1;
    if (isFinite(minR) && minR > 0 && maxV * SUB > 0.2 * minR) {
      k = Math.min(40, Math.ceil((maxV * SUB) / (0.2 * minR)));
    }
    var dt = SUB / k;
    var steps = Math.min(12, Math.max(1, Math.round(dtFrame / SUB))) * k;
    for (var s = 0; s < steps; s++) {
      var i, b;
      for (i = 0; i < this.bodies.length; i++) {
        b = this.bodies[i];
        if (b.fixed || !b.awake) continue;
        b.px = b.x; b.py = b.y;
        var acc = this.bodyAccel(b);
        b.vx += acc[0] * dt;
        b.vy += acc[1] * dt;
        // تخميد زاوي بسيط (مقاومة دوران) — يمنع الدوران الأبدي
        b.omega *= (1 - 0.02 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.omega * dt;
        var sp = Math.hypot(b.vx, b.vy);
        if (sp > b.stats.maxSpeed) b.stats.maxSpeed = sp;
        if (b.y > b.stats.maxY) b.stats.maxY = b.y;
      }
      // تصادم الجسم مع السطح
      for (i = 0; i < this.bodies.length; i++) {
        if (!this.bodies[i].fixed) this.collide(this.bodies[i]);
      }
      // تصادم جسم-جسم
      for (i = 0; i < this.bodies.length; i++) {
        for (var j = i + 1; j < this.bodies.length; j++) {
          var a = this.bodies[i], c = this.bodies[j];
          var dx2 = c.x - a.x, dy2 = c.y - a.y;
          var dist = Math.hypot(dx2, dy2);
          var sum = a.r + c.r;
          if (dist < sum && dist > 0) {
            var nx = dx2 / dist, ny = dy2 / dist;
            var pen = sum - dist;
            // حل النبضة بين جسمين
            var rx1 = nx * a.r, ry1 = ny * a.r;
            var rx2 = -nx * c.r, ry2 = -ny * c.r;
            var v1x = a.vx - a.omega * ry1, v1y = a.vy + a.omega * rx1;
            var v2x = c.vx - c.omega * ry2, v2y = c.vy + c.omega * rx2;
            var rvx = v2x - v1x, rvy = v2y - v1y;
            var vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              var rn1 = rx1 * ny - ry1 * nx, rn2 = rx2 * ny - ry2 * nx;
              var denom = a.invMass + c.invMass + a.invI * rn1 * rn1 + c.invI * rn2 * rn2;
              var e = Math.min(a.e, c.e);
              var jn = -(1 + e) * vn / denom;
              a.vx -= jn * nx * a.invMass; a.vy -= jn * ny * a.invMass;
              c.vx += jn * nx * c.invMass; c.vy += jn * ny * c.invMass;
              a.omega -= a.invI * (rx1 * (jn * ny) - ry1 * (jn * nx));
              c.omega += c.invI * (rx2 * (jn * ny) - ry2 * (jn * nx));
              // احتكاك
              var tx = -ny, ty = nx;
              var v1tx = a.vx - a.omega * ry1, v1ty = a.vy + a.omega * rx1;
              var v2tx = c.vx - c.omega * ry2, v2ty = c.vy + c.omega * rx2;
              var vt = (v2tx - v1tx) * tx + (v2ty - v1ty) * ty;
              var rt1 = rx1 * ty - ry1 * tx, rt2 = rx2 * ty - ry2 * tx;
              var denomT = a.invMass + c.invMass + a.invI * rt1 * rt1 + c.invI * rt2 * rt2;
              var jt = -vt / denomT;
              var mu = Math.sqrt(a.mu * c.mu);
              var maxJt = mu * Math.abs(jn);
              if (Math.abs(jt) > maxJt) jt = (jt > 0 ? 1 : -1) * maxJt;
              a.vx -= jt * tx * a.invMass; a.vy -= jt * ty * a.invMass;
              c.vx += jt * tx * c.invMass; c.vy += jt * ty * c.invMass;
              a.omega -= a.invI * (rx1 * (jt * ty) - ry1 * (jt * tx));
              c.omega += c.invI * (rx2 * (jt * ty) - ry2 * (jt * tx));
              a.stats.hits++; c.stats.hits++;
              if (Math.abs(vn) > a.stats.impactSpeed) a.stats.impactSpeed = Math.abs(vn);
              if (Math.abs(vn) > c.stats.impactSpeed) c.stats.impactSpeed = Math.abs(vn);
              if (this.onImpact && vn < -0.25) this.onImpact(a, vn, jn, c, nx, ny);
            }
            var corr = Math.max(0, pen - 0.002) * 0.8 / (a.invMass + c.invMass);
            a.x -= nx * corr * a.invMass; a.y -= ny * corr * a.invMass;
            c.x += nx * corr * c.invMass; c.y += ny * corr * c.invMass;
            a.awake = true; c.awake = true;
          }
        }
      }
      // نوم الأجسام المستقرة (أداء على الموبايل)
      for (i = 0; i < this.bodies.length; i++) {
        b = this.bodies[i];
        if (b.fixed) continue;
        var still = Math.hypot(b.vx, b.vy) < 0.02 && Math.abs(b.omega) < 0.05;
        var tanG = Math.abs(this.env.g * (b.cnx || 0));
        if (still && b.contactT > 0 && tanG < 0.2) {
          b.sleepT += dt;
          if (b.sleepT > 0.4) { b.awake = false; b.vx = 0; b.vy = 0; b.omega = 0; }
        } else { b.sleepT = 0; }
        b.contactT = Math.max(0, b.contactT - dt);
      }
      this.time += dt;
    }
  };

  World.prototype.energy = function () {
    var ke = 0, pe = 0, i, b;
    for (i = 0; i < this.bodies.length; i++) {
      b = this.bodies[i];
      ke += 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy) + 0.5 * b.I * b.omega * b.omega;
      pe += b.mass * this.env.g * Math.max(0, b.y - this.groundY);
    }
    return { ke: ke, pe: pe, total: ke + pe };
  };

  World.prototype.momentum = function () {
    var p = { x: 0, y: 0 };
    this.bodies.forEach(function (b) { p.x += b.mass * b.vx; p.y += b.mass * b.vy; });
    return p;
  };

  U.Physics = {
    World: World, Body: Body, gasDensity: gasDensity, speedOfSound: speedOfSound,
    envFrom: envFrom, SUB: SUB, R_GAS: R_GAS
  };
})(typeof window !== 'undefined' ? window : globalThis);
