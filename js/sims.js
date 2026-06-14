/* sims.js — interactive circuit simulations rendered to <canvas>.
 *
 * A sim "kind" is registered with Sims.register(kind, factory). The factory gets
 * (mount, config, api) where api.onGoal(met) lets the sim tell the unit reader
 * whether the embedded challenge is satisfied. Each sim owns its own drawing and
 * its own slider->physics->redraw loop. No charting/lib dependency: every plot is
 * hand-drawn so the physics stays first-principles and fully legible.
 *
 * Shared helpers below: el(), slider(), readout(), and plot() (a tiny x/y grapher).
 */
(function (global) {
  'use strict';

  var registry = {};
  var Sims = {
    register: function (kind, factory) { registry[kind] = factory; },
    create: function (kind, mount, config, api) {
      var f = registry[kind];
      if (!f) { mount.textContent = 'Unknown sim: ' + kind; return null; }
      return f(mount, config || {}, api || {});
    }
  };

  /* ---------- DOM helpers ---------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function fmt(x, unit) {
    var a = Math.abs(x), s;
    if (a === 0) s = '0';
    else if (a < 1e-3) s = (x * 1e6).toFixed(a < 1e-4 ? 1 : 0) + ' µ';
    else if (a < 1) s = (x * 1e3).toFixed(a < 0.1 ? 1 : 0) + ' m';
    else if (a < 1000) s = x.toFixed(a < 10 ? 2 : a < 100 ? 1 : 0) + ' ';
    else s = (x / 1000).toFixed(2) + ' k';
    return s + (unit || '');
  }

  // a labelled slider control. opts: {label, min, max, step, value, unit, fmt}
  function slider(opts, onInput) {
    var wrap = el('div', 'ctrl');
    var lab = el('label');
    var name = el('span', null, opts.label);
    var val = el('b');
    lab.appendChild(name); lab.appendChild(val);
    var input = el('input');
    input.type = 'range';
    input.min = opts.min; input.max = opts.max; input.step = opts.step;
    input.value = opts.value;
    function show(v) { val.textContent = opts.fmt ? opts.fmt(v) : (v + (opts.unit || '')); }
    input.addEventListener('input', function () {
      var v = parseFloat(input.value); show(v); onInput(v);
    });
    show(parseFloat(input.value));
    wrap.appendChild(lab); wrap.appendChild(input);
    wrap.set = function (v) { input.value = v; show(v); onInput(v); };
    return wrap;
  }

  function readout(key) {
    var box = el('div', 'ro');
    box.appendChild(el('div', 'k', key));
    var v = el('div', 'v', '—');
    box.appendChild(v);
    box.set = function (text, mood) {
      v.textContent = text;
      box.className = 'ro' + (mood ? ' ' + mood : '');
    };
    return box;
  }

  /* ---------- tiny grapher ----------
   * plot(ctx, {x:[domain], series:[{fn,color}], point:{x,y}, ...labels}) */
  function plot(ctx, W, H, opt) {
    var pad = { l: 38, r: 10, t: 10, b: 26 };
    var x0 = opt.xmin, x1 = opt.xmax, y0 = opt.ymin, y1 = opt.ymax;
    function px(x) { return pad.l + (x - x0) / (x1 - x0) * (W - pad.l - pad.r); }
    function py(y) { return H - pad.b - (y - y0) / (y1 - y0) * (H - pad.t - pad.b); }
    ctx.clearRect(0, 0, W, H);
    // grid
    ctx.strokeStyle = '#222b35'; ctx.lineWidth = 1; ctx.fillStyle = '#5d6875';
    ctx.font = '10px ui-monospace, Consolas, monospace';
    var gx = opt.xticks || 4, gy = opt.yticks || 4, i;
    for (i = 0; i <= gx; i++) {
      var xv = x0 + (x1 - x0) * i / gx, X = px(xv);
      ctx.beginPath(); ctx.moveTo(X, pad.t); ctx.lineTo(X, H - pad.b); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText((opt.xfmt ? opt.xfmt(xv) : xv.toFixed(0)), X, H - pad.b + 4);
    }
    for (i = 0; i <= gy; i++) {
      var yv = y0 + (y1 - y0) * i / gy, Y = py(yv);
      ctx.beginPath(); ctx.moveTo(pad.l, Y); ctx.lineTo(W - pad.r, Y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText((opt.yfmt ? opt.yfmt(yv) : yv.toFixed(0)), pad.l - 5, Y);
    }
    // axis labels
    if (opt.xlabel) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = '#7a8694'; ctx.fillText(opt.xlabel, W - pad.r, H - 2); }
    if (opt.ylabel) { ctx.save(); ctx.translate(10, pad.t + 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText(opt.ylabel, 0, 0); ctx.restore(); }
    // series
    (opt.series || []).forEach(function (s) {
      ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.beginPath();
      var first = true;
      for (var k = 0; k <= 120; k++) {
        var xx = x0 + (x1 - x0) * k / 120, yy = s.fn(xx);
        if (yy == null || !isFinite(yy)) { first = true; continue; }
        var Y = Math.max(pad.t, Math.min(H - pad.b, py(yy)));
        if (first) { ctx.moveTo(px(xx), Y); first = false; } else ctx.lineTo(px(xx), Y);
      }
      ctx.stroke();
    });
    // operating point
    if (opt.point) {
      var PX = px(opt.point.x), PY = py(Math.max(y0, Math.min(y1, opt.point.y)));
      ctx.fillStyle = opt.point.color || '#ffb648';
      ctx.beginPath(); ctx.arc(PX, PY, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,182,72,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PX, H - pad.b); ctx.lineTo(PX, PY); ctx.moveTo(pad.l, PY); ctx.lineTo(PX, PY); ctx.stroke();
    }
  }

  // linear blend between two #rrggbb colors, t in [0,1]
  function mix(a, b, t) {
    function h(x) { return [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)]; }
    var A = h(a), B = h(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }

  // hi-dpi canvas
  function makeCanvas(w, h) {
    var c = el('canvas');
    var dpr = global.devicePixelRatio || 1;
    c.width = w * dpr; c.height = h * dpr;
    c.style.width = w + 'px'; c.style.height = h + 'px';
    var ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    c._w = w; c._h = h;
    return c;
  }

  /* =====================================================================
   * SIM: ohms-law-led
   * A supply → current-limiting resistor → LED. Sliders for supply V and R.
   * Models the LED as a ~constant 2.0 V drop once conducting; everything else
   * falls across the resistor. Live: current, drops, power, LED brightness,
   * and a BURN state past the LED's max current. Side panel shows the I–V line
   * (current vs supply) with the operating point — making "more volts = more
   * current through a fixed R" visible.
   * config: {Vf, Imax, Vmin,Vmax, Rmin,Rmax, V0, R0, goalCurrent, goalTol}
   * ===================================================================== */
  Sims.register('ohms-law-led', function (mount, cfg, api) {
    var Vf = cfg.Vf || 2.0;            // LED forward drop (volts)
    var Imax = cfg.Imax || 0.025;      // LED dies above this (amps)
    var goal = cfg.goalCurrent || null;
    var tol = cfg.goalTol || 0.0015;
    var state = { V: cfg.V0 || 9, R: cfg.R0 || 470 };
    var met = false;

    var body = el('div', 'sim-body');
    var stage = el('div', 'sim-stage');
    var panel = el('div', 'sim-panel');
    var W = 320, H = 240;
    var scene = makeCanvas(W, H);
    var graph = makeCanvas(W, 150);
    stage.appendChild(scene); stage.appendChild(graph);
    body.appendChild(stage); body.appendChild(panel);
    mount.appendChild(body);

    var sScene = scene.getContext('2d'), sGraph = graph.getContext('2d');

    // controls
    panel.appendChild(slider({
      label: 'Supply voltage', min: 0, max: cfg.Vmax || 12, step: 0.1,
      value: state.V, fmt: function (v) { return v.toFixed(1) + ' V'; }
    }, function (v) { state.V = v; update(); }));

    panel.appendChild(slider({
      label: 'Resistor R', min: cfg.Rmin || 10, max: cfg.Rmax || 2000, step: 10,
      value: state.R, fmt: function (v) { return Math.round(v) + ' Ω'; }
    }, function (v) { state.R = v; update(); }));

    var ros = el('div', 'readouts');
    var roI = readout('Current'), roVr = readout('V across R'),
        roP = readout('R power'), roVl = readout('V across LED');
    ros.appendChild(roI); ros.appendChild(roVr); ros.appendChild(roP); ros.appendChild(roVl);
    panel.appendChild(ros);
    var statusLine = el('div', 'status-led');
    panel.appendChild(statusLine);

    function physics(V) {
      // LED conducts only once supply exceeds its forward drop.
      if (V <= Vf) return { I: 0, Vr: V, Vl: V, conducting: false };
      var I = (V - Vf) / state.R;            // Ohm's law on the resistor
      return { I: I, Vr: V - Vf, Vl: Vf, conducting: true };
    }

    function drawScene(p) {
      var c = sScene; c.clearRect(0, 0, W, H);
      // wires
      c.strokeStyle = '#52606e'; c.lineWidth = 3; c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(60, 60); c.lineTo(170, 60);            // top: batt -> R
      c.lineTo(170, 60);                              // (R sits here)
      c.moveTo(230, 60); c.lineTo(260, 60); c.lineTo(260, 180); // R -> LED top
      c.lineTo(60, 180); c.lineTo(60, 60);            // bottom return
      c.stroke();

      // battery (left)
      c.strokeStyle = '#9aa7b4'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(60, 60); c.lineTo(60, 100); c.stroke(); // down to symbol
      // we draw battery vertically on left wire
      drawBattery(c, 60, 120, state.V);

      // resistor (top middle)
      drawResistor(c, 170, 60, 60, p);

      // LED (right side, mid)
      drawLED(c, 260, 130, p);

      // current dots animating along the loop (speed ~ current)
      drawFlow(c, p);

      // labels
      c.fillStyle = '#7a8694'; c.font = '11px ui-monospace,Consolas,monospace';
      c.textAlign = 'center';
      c.fillText(state.V.toFixed(1) + ' V', 30, 124);
      c.fillText(Math.round(state.R) + ' Ω', 200, 50);
    }

    function drawBattery(c, x, y, V) {
      c.strokeStyle = '#cdd6df'; c.lineWidth = 2;
      // long line (+) and short line (-)
      c.beginPath(); c.moveTo(x - 14, y - 8); c.lineTo(x + 14, y - 8); c.stroke();
      c.beginPath(); c.moveTo(x - 7, y + 4); c.lineTo(x + 7, y + 4); c.stroke();
      // connect to wire
      c.strokeStyle = '#52606e';
      c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x, y - 8); c.moveTo(x, y + 4); c.lineTo(x, y + 22); c.stroke();
    }

    function drawResistor(c, x, y, w, p) {
      var heat = Math.min(1, p.I * p.I * state.R / 0.5); // P relative to ~0.5W
      c.strokeStyle = heat > 0.05 ? mix('#8a93a0', '#ff5c5c', heat) : '#8a93a0';
      c.lineWidth = 3; c.beginPath();
      c.moveTo(x, y);
      var zig = 6, seg = w / (zig);
      for (var i = 0; i < zig; i++) {
        c.lineTo(x + seg * (i + 0.5), y + (i % 2 ? 9 : -9));
      }
      c.lineTo(x + w, y); c.stroke();
      if (heat > 0.4) { // warmth glow
        c.fillStyle = 'rgba(255,92,92,' + (0.18 * heat).toFixed(2) + ')';
        c.beginPath(); c.arc(x + w / 2, y, 24, 0, 7); c.fill();
      }
    }

    function drawLED(c, x, y, p) {
      var burnt = p.I > Imax;
      var bright = burnt ? 0 : Math.max(0, Math.min(1, p.I / (Imax * 0.8)));
      // triangle + bar (diode symbol), pointing down
      c.strokeStyle = '#9aa7b4'; c.lineWidth = 2; c.fillStyle = burnt ? '#3a2020' : mix('#222', '#ff5252', bright);
      c.beginPath(); c.moveTo(x - 12, y - 12); c.lineTo(x + 12, y - 12); c.lineTo(x, y + 8); c.closePath();
      c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 12, y + 8); c.lineTo(x + 12, y + 8); c.stroke();
      // glow
      if (bright > 0.02) {
        var g = c.createRadialGradient(x, y - 2, 1, x, y - 2, 8 + bright * 34);
        g.addColorStop(0, 'rgba(255,120,90,' + (0.5 * bright + 0.1).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(255,120,90,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y - 2, 8 + bright * 34, 0, 7); c.fill();
      }
      if (burnt) { // little smoke + X
        c.strokeStyle = '#ff5c5c'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x - 16, y - 16); c.lineTo(x + 16, y + 12);
        c.moveTo(x + 16, y - 16); c.lineTo(x - 16, y + 12); c.stroke();
        c.fillStyle = '#6b7785'; c.font = '18px serif'; c.textAlign = 'left';
        c.fillText('💨', x + 12, y - 14);
      }
    }

    var flowPhase = 0;
    function drawFlow(c, p) {
      if (p.I <= 0) return;
      // path waypoints (closed loop)
      var pts = [[60, 60], [170, 60], [230, 60], [260, 60], [260, 180], [60, 180], [60, 60]];
      var total = 0, segs = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
        var L = Math.hypot(dx, dy); segs.push({ a: pts[i], dx: dx, dy: dy, L: L, s: total }); total += L;
      }
      var n = 7, mA = p.I * 1000;
      c.fillStyle = mix('#43d6c4', '#ffb648', Math.min(1, mA / 25));
      for (var k = 0; k < n; k++) {
        var d = ((flowPhase + k / n) % 1) * total;
        for (var j = 0; j < segs.length; j++) {
          if (d >= segs[j].s && d <= segs[j].s + segs[j].L) {
            var t = (d - segs[j].s) / segs[j].L;
            var X = segs[j].a[0] + segs[j].dx * t, Y = segs[j].a[1] + segs[j].dy * t;
            c.beginPath(); c.arc(X, Y, 2.6, 0, 7); c.fill(); break;
          }
        }
      }
    }

    function drawGraph(p) {
      // I vs supply voltage for the *current* R
      var imaxA = Math.max(Imax * 1.4, (state.V > Vf ? (state.V - Vf) / state.R : Imax));
      plot(sGraph, W, 150, {
        xmin: 0, xmax: cfg.Vmax || 12, ymin: 0, ymax: imaxA,
        xlabel: 'supply (V)', ylabel: 'I (mA)',
        xfmt: function (v) { return v.toFixed(0); },
        yfmt: function (v) { return (v * 1000).toFixed(0); },
        series: [{ color: '#43d6c4', fn: function (V) { return V <= Vf ? 0 : (V - Vf) / state.R; } }],
        point: { x: state.V, y: p.I, color: p.I > Imax ? '#ff5c5c' : '#ffb648' }
      });
      // mark the LED max-current ceiling
      var yC = 150 - 26 - (Imax / imaxA) * (150 - 10 - 26);
      sGraph.strokeStyle = 'rgba(255,92,92,.5)'; sGraph.setLineDash([4, 4]); sGraph.lineWidth = 1;
      sGraph.beginPath(); sGraph.moveTo(38, yC); sGraph.lineTo(W - 10, yC); sGraph.stroke();
      sGraph.setLineDash([]); sGraph.fillStyle = '#ff5c5c'; sGraph.font = '10px ui-monospace';
      sGraph.textAlign = 'left'; sGraph.fillText('LED max', 42, yC - 8);
    }

    function update() {
      var p = physics(state.V);
      roI.set(fmt(p.I, 'A'), p.I > Imax ? 'warn' : (goal && Math.abs(p.I - goal) <= tol ? 'good' : ''));
      roVr.set(fmt(p.Vr, 'V'));
      roP.set(fmt(p.I * p.Vr, 'W'), p.I * p.Vr > 0.25 ? 'warn' : '');
      roVl.set(p.conducting ? Vf.toFixed(1) + ' V' : fmt(p.Vl, 'V'));

      if (!p.conducting) statusLine.innerHTML = '<span style="color:#6b7785">LED off — supply below its ~' + Vf.toFixed(1) + ' V turn-on.</span>';
      else if (p.I > Imax) statusLine.innerHTML = '<span style="color:#ff5c5c">💥 LED destroyed — ' + (p.I * 1000).toFixed(0) + ' mA exceeds its ' + (Imax * 1000).toFixed(0) + ' mA limit.</span>';
      else {
        var lvl = p.I < 0.003 ? 'barely glowing' : p.I < 0.01 ? 'dim' : p.I < 0.02 ? 'bright' : 'very bright';
        statusLine.innerHTML = '<span style="color:#54d178">LED ' + lvl + ' at ' + (p.I * 1000).toFixed(1) + ' mA.</span>';
      }

      // goal check
      if (goal != null) {
        var ok = p.conducting && p.I <= Imax && Math.abs(p.I - goal) <= tol;
        if (ok !== met) { met = ok; if (api.onGoal) api.onGoal(ok); }
      }
      drawScene(p); drawGraph(p);
    }

    // animation loop just for the flowing-current dots
    var raf;
    function tick() {
      var p = physics(state.V);
      flowPhase = (flowPhase + Math.min(0.03, p.I * 0.8 + 0.002)) % 1;
      drawScene(p);
      raf = global.requestAnimationFrame(tick);
    }

    function mix(a, b, t) {
      function h(x) { return [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)]; }
      var A = h(a), B = h(b);
      return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
    }

    update();
    raf = global.requestAnimationFrame(tick);
    return { destroy: function () { global.cancelAnimationFrame(raf); } };
  });

  // expose shared helpers so each sim can live in its own drop-in file
  Sims.el = el; Sims.fmt = fmt; Sims.plot = plot; Sims.makeCanvas = makeCanvas;
  Sims.slider = slider; Sims.readout = readout; Sims.mix = mix;
  global.Sims = Sims;
})(window);
