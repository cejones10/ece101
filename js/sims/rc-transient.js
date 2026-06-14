/* sims/rc-transient.js — a resistor charging a capacitor, driven by a square wave.
 * THE time-constant sim. Sliders for R and C set τ = R·C; a slider sets the drive
 * period. The scope shows the drive (violet) and the capacitor voltage (cyan) — the
 * exponential approach you can never see on a static page — plus the 63%/τ marker.
 *
 * The cap response is drawn from the exact steady-state square-wave solution
 * (no numerical drift): with a = e^(-h/τ) over a half-period h,
 *   V_high = Vs/(1+a),  V_low = a·Vs/(1+a),
 * charging:    Vc(u)   = Vs + (V_low − Vs)·e^(−u/τ)
 * discharging: Vc(u−h) = V_high·e^(−(u−h)/τ)
 * As τ shrinks below h the cap fully charges/discharges (square-ish); as τ grows
 * past h it barely moves around Vs/2 (the integrator/low-pass behaviour) — visible
 * by dragging, not asserted in prose.
 * config: {Vs,R,C, Rmin,Rmax, Cmin,Cmax, periodMs, goal:{target:'tau', value, tol}}
 */
(function () {
  'use strict';
  var S = window.Sims, el = S.el, fmt = S.fmt, mix = S.mix;

  S.register('rc-transient', function (mount, cfg, api) {
    var st = { Vs: cfg.Vs || 5, R: cfg.R || 2000, C: (cfg.C || 0.5) * 1e-6, P: (cfg.periodMs || 8) / 1000 };
    var goal = cfg.goal || null, met = false;

    var body = el('div', 'sim-body');
    var stage = el('div', 'sim-stage');
    var panel = el('div', 'sim-panel');
    var W = 320, scopeH = 180, capH = 64;
    var scope = S.makeCanvas(W, scopeH);
    var capv = S.makeCanvas(W, capH);
    stage.appendChild(scope); stage.appendChild(capv);
    body.appendChild(stage); body.appendChild(panel);
    mount.appendChild(body);
    var sc = scope.getContext('2d'), cc = capv.getContext('2d');

    panel.appendChild(S.slider({ label: 'Resistor R', min: cfg.Rmin || 100, max: cfg.Rmax || 20000, step: 100, value: st.R,
      fmt: function (v) { return fmt(v, 'Ω'); } }, function (v) { st.R = v; update(); }));
    panel.appendChild(S.slider({ label: 'Capacitor C', min: (cfg.Cmin || 0.01), max: (cfg.Cmax || 5), step: 0.01,
      value: st.C * 1e6, fmt: function (v) { return v.toFixed(2) + ' µF'; } }, function (v) { st.C = v * 1e-6; update(); }));
    panel.appendChild(S.slider({ label: 'Drive period', min: 1, max: 40, step: 0.5, value: st.P * 1000,
      fmt: function (v) { return v.toFixed(1) + ' ms'; } }, function (v) { st.P = v / 1000; update(); }));

    var ros = el('div', 'readouts');
    var roTau = S.readout('τ = R·C'), roSettle = S.readout('5τ (settle)'), roFit = S.readout('half-period'), roShape = S.readout('behaviour');
    ros.appendChild(roTau); ros.appendChild(roSettle); ros.appendChild(roFit); ros.appendChild(roShape);
    panel.appendChild(ros);
    var note = el('div', 'status-led'); panel.appendChild(note);

    function tau() { return st.R * st.C; }

    // steady-state cap voltage at sim-time t (seconds), periodic
    function vcap(t) {
      var T = tau(), h = st.P / 2, u = ((t % st.P) + st.P) % st.P;
      var a = Math.exp(-h / T);
      var Vhi = st.Vs / (1 + a), Vlo = a * st.Vs / (1 + a);
      if (u < h) return st.Vs + (Vlo - st.Vs) * Math.exp(-u / T);
      return Vhi * Math.exp(-(u - h) / T);
    }
    function vdrive(t) { var u = ((t % st.P) + st.P) % st.P; return u < st.P / 2 ? st.Vs : 0; }

    var pad = { l: 34, r: 8, t: 10, b: 20 };
    function px(t, win) { return pad.l + (t / win) * (W - pad.l - pad.r); }
    function py(v) { var ymax = st.Vs * 1.1; return scopeH - pad.b - (v / ymax) * (scopeH - pad.t - pad.b); }

    function drawScope() {
      var win = st.P * 2; // show two cycles
      sc.clearRect(0, 0, W, scopeH);
      // grid + axes
      sc.strokeStyle = '#222b35'; sc.lineWidth = 1; sc.fillStyle = '#5d6875'; sc.font = '10px ui-monospace';
      var i;
      for (i = 0; i <= 4; i++) { var X = pad.l + (W - pad.l - pad.r) * i / 4; sc.beginPath(); sc.moveTo(X, pad.t); sc.lineTo(X, scopeH - pad.b); sc.stroke();
        sc.textAlign = 'center'; sc.textBaseline = 'top'; sc.fillText((win * 1000 * i / 4).toFixed(0), X, scopeH - pad.b + 3); }
      for (i = 0; i <= 4; i++) { var Y = pad.t + (scopeH - pad.t - pad.b) * i / 4; sc.beginPath(); sc.moveTo(pad.l, Y); sc.lineTo(W - pad.r, Y); sc.stroke();
        sc.textAlign = 'right'; sc.textBaseline = 'middle'; sc.fillText((st.Vs * 1.1 * (1 - i / 4)).toFixed(1), pad.l - 4, Y); }
      sc.fillStyle = '#7a8694'; sc.textAlign = 'right'; sc.textBaseline = 'bottom'; sc.fillText('ms', W - pad.r, scopeH - 2);

      // 63% / tau marker on the first charging edge (cap starts near Vlo at t=0... actually
      // t=0 is a rising edge; mark where it climbs 63% of its swing)
      var T = tau(), h = st.P / 2, a = Math.exp(-h / T);
      var Vlo = a * st.Vs / (1 + a), Vhi = st.Vs / (1 + a);
      var v63 = Vlo + 0.632 * (st.Vs - Vlo);
      if (T < win) {
        sc.strokeStyle = 'rgba(255,182,72,.45)'; sc.setLineDash([4, 3]); sc.lineWidth = 1;
        sc.beginPath(); sc.moveTo(px(Math.min(T, win), win), pad.t); sc.lineTo(px(Math.min(T, win), win), scopeH - pad.b); sc.stroke();
        sc.beginPath(); sc.moveTo(pad.l, py(v63)); sc.lineTo(px(Math.min(T, win), win), py(v63)); sc.stroke();
        sc.setLineDash([]); sc.fillStyle = '#ffb648'; sc.textAlign = 'left'; sc.textBaseline = 'bottom';
        sc.fillText('τ → 63%', px(Math.min(T, win), win) + 3, py(v63) - 2);
      }

      // drive (violet, stepped) and cap (cyan, smooth)
      function trace(fn, color) { sc.strokeStyle = color; sc.lineWidth = 2; sc.beginPath();
        for (var k = 0; k <= 240; k++) { var t = win * k / 240, Y = py(fn(t)); if (k === 0) sc.moveTo(px(t, win), Y); else sc.lineTo(px(t, win), Y); } sc.stroke(); }
      trace(vdrive, '#9a8cff');
      trace(vcap, '#43d6c4');

      // playhead
      var tp = (playT % win);
      sc.strokeStyle = 'rgba(231,237,243,.25)'; sc.lineWidth = 1;
      sc.beginPath(); sc.moveTo(px(tp, win), pad.t); sc.lineTo(px(tp, win), scopeH - pad.b); sc.stroke();
      sc.fillStyle = '#43d6c4'; sc.beginPath(); sc.arc(px(tp, win), py(vcap(tp)), 4, 0, 7); sc.fill();

      // legend
      sc.font = '10px ui-monospace'; sc.textAlign = 'left'; sc.textBaseline = 'top';
      sc.fillStyle = '#9a8cff'; sc.fillText('■ drive', pad.l + 2, pad.t + 1);
      sc.fillStyle = '#43d6c4'; sc.fillText('■ cap', pad.l + 56, pad.t + 1);
    }

    function drawCap() {
      cc.clearRect(0, 0, W, capH);
      var tp = (playT % (st.P * 2)), v = vcap(tp), frac = v / st.Vs;
      // R then C schematic with a fill gauge on the cap
      cc.strokeStyle = '#52606e'; cc.lineWidth = 3;
      cc.beginPath(); cc.moveTo(20, 32); cc.lineTo(70, 32); cc.stroke();
      // resistor
      cc.strokeStyle = '#8a93a0'; cc.beginPath(); cc.moveTo(70, 32);
      for (var i = 0; i < 6; i++) cc.lineTo(70 + 10 * (i + 0.5), 32 + (i % 2 ? 7 : -7));
      cc.lineTo(130, 32); cc.stroke();
      cc.strokeStyle = '#52606e'; cc.beginPath(); cc.moveTo(130, 32); cc.lineTo(170, 32); cc.stroke();
      // capacitor plates
      cc.strokeStyle = '#cdd6df'; cc.lineWidth = 3;
      cc.beginPath(); cc.moveTo(170, 14); cc.lineTo(170, 50); cc.moveTo(182, 14); cc.lineTo(182, 50); cc.stroke();
      cc.strokeStyle = '#52606e'; cc.beginPath(); cc.moveTo(182, 32); cc.lineTo(210, 32); cc.lineTo(210, 50); cc.stroke();
      // charge gauge
      cc.fillStyle = '#1c232d'; cc.fillRect(232, 10, 70, 44); cc.strokeStyle = '#2a323d'; cc.strokeRect(232, 10, 70, 44);
      cc.fillStyle = mix('#1c232d', '#43d6c4', Math.max(0, Math.min(1, frac)));
      cc.fillRect(233, 11 + 42 * (1 - Math.max(0, Math.min(1, frac))), 68, 42 * Math.max(0, Math.min(1, frac)));
      cc.fillStyle = '#e7edf3'; cc.font = 'bold 12px ui-monospace'; cc.textAlign = 'center'; cc.textBaseline = 'middle';
      cc.fillText(v.toFixed(2) + ' V', 267, 32);
      cc.fillStyle = '#7a8694'; cc.font = '10px ui-monospace'; cc.textBaseline = 'alphabetic';
      cc.fillText('Vs', 14, 28); cc.fillText('cap charge', 267, 8);
    }

    function update() {
      var T = tau(), h = st.P / 2;
      roTau.set(fmt(T, 's'));
      roSettle.set(fmt(5 * T, 's'));
      roFit.set(fmt(h, 's'));
      var ratio = h / T;
      var shape = ratio >= 5 ? 'full swing' : ratio >= 1.2 ? 'partial' : 'barely moves';
      roShape.set(shape, ratio >= 5 ? 'good' : ratio < 1.2 ? 'warn' : '');
      note.innerHTML = ratio >= 5
        ? '<span style="color:#54d178">5τ fits inside each half-period — the cap fully charges and discharges every cycle.</span>'
        : ratio >= 1.2
          ? '<span style="color:#9aa7b4">The cap is cut off mid-charge when the drive flips — only a partial swing.</span>'
          : '<span style="color:#ffb648">τ ≫ half-period: the cap can barely respond, riding a small ripple near Vs/2. That’s a low-pass filter / integrator.</span>';
      if (goal && goal.target === 'tau') {
        var ok = Math.abs(T - goal.value) <= goal.tol;
        if (ok !== met) { met = ok; if (api.onGoal) api.onGoal(ok); }
      }
      drawScope(); drawCap();
    }

    // playhead sweeps two cycles every ~4 real seconds
    var playT = 0, last = null, raf;
    function tick(ts) {
      if (last == null) last = ts;
      var dt = Math.min(0.05, (ts - last) / 1000); last = ts;
      var win = st.P * 2;
      playT = (playT + dt * (win / 4)) % win;
      drawScope(); drawCap();
      raf = requestAnimationFrame(tick);
    }
    update();
    raf = requestAnimationFrame(tick);
    return { destroy: function () { cancelAnimationFrame(raf); } };
  });
})();
