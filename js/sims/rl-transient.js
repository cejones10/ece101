/* sims/rl-transient.js — a resistor in series with an inductor, driven by a square
 * wave. The DUAL of the RC sim: where a capacitor's VOLTAGE can't jump, an
 * inductor's CURRENT can't jump. The inductor fights any change in current, so the
 * current ramps exponentially toward Imax = Vs/R with time constant τ = L/R.
 *
 * Exact steady-state square-wave solution (no drift), with a = e^(-h/τ) over a
 * half-period h and Imax = Vs/R:
 *   I_high = Imax/(1+a),  I_low = a·Imax/(1+a)
 * ramp-up:   I(u)   = Imax + (I_low − Imax)·e^(−u/τ)
 * ramp-down: I(u−h) = I_high·e^(−(u−h)/τ)
 * config: {Vs,R,L(mH), Rmin,Rmax, Lmin,Lmax, periodMs, goal:{target:'tau', value, tol}}
 */
(function () {
  'use strict';
  var S = window.Sims, el = S.el, fmt = S.fmt, mix = S.mix;

  S.register('rl-transient', function (mount, cfg, api) {
    var st = { Vs: cfg.Vs || 5, R: cfg.R || 20, L: (cfg.L || 20) * 1e-3, P: (cfg.periodMs || 8) / 1000 };
    var goal = cfg.goal || null, met = false;

    var body = el('div', 'sim-body');
    var stage = el('div', 'sim-stage');
    var panel = el('div', 'sim-panel');
    var W = 320, scopeH = 180, coilH = 64;
    var scope = S.makeCanvas(W, scopeH);
    var coilv = S.makeCanvas(W, coilH);
    stage.appendChild(scope); stage.appendChild(coilv);
    body.appendChild(stage); body.appendChild(panel);
    mount.appendChild(body);
    var sc = scope.getContext('2d'), cc = coilv.getContext('2d');

    panel.appendChild(S.slider({ label: 'Resistor R', min: cfg.Rmin || 5, max: cfg.Rmax || 500, step: 5, value: st.R,
      fmt: function (v) { return fmt(v, 'Ω'); } }, function (v) { st.R = v; update(); }));
    panel.appendChild(S.slider({ label: 'Inductor L', min: cfg.Lmin || 1, max: cfg.Lmax || 200, step: 1, value: st.L * 1e3,
      fmt: function (v) { return v.toFixed(0) + ' mH'; } }, function (v) { st.L = v * 1e-3; update(); }));
    panel.appendChild(S.slider({ label: 'Drive period', min: 1, max: 40, step: 0.5, value: st.P * 1000,
      fmt: function (v) { return v.toFixed(1) + ' ms'; } }, function (v) { st.P = v / 1000; update(); }));

    var ros = el('div', 'readouts');
    var roTau = S.readout('τ = L/R'), roImax = S.readout('Imax = Vs/R'), roFit = S.readout('half-period'), roShape = S.readout('behaviour');
    ros.appendChild(roTau); ros.appendChild(roImax); ros.appendChild(roFit); ros.appendChild(roShape);
    panel.appendChild(ros);
    var note = el('div', 'status-led'); panel.appendChild(note);

    function tau() { return st.L / st.R; }
    function imax() { return st.Vs / st.R; }

    function icur(t) {
      var T = tau(), h = st.P / 2, u = ((t % st.P) + st.P) % st.P, Im = imax();
      var a = Math.exp(-h / T);
      var Ihi = Im / (1 + a), Ilo = a * Im / (1 + a);
      if (u < h) return Im + (Ilo - Im) * Math.exp(-u / T);
      return Ihi * Math.exp(-(u - h) / T);
    }
    function vdrive(t) { var u = ((t % st.P) + st.P) % st.P; return u < st.P / 2 ? st.Vs : 0; }

    var pad = { l: 38, r: 8, t: 10, b: 20 };
    function px(t, win) { return pad.l + (t / win) * (W - pad.l - pad.r); }
    function pyI(i) { var imx = imax() * 1.1; return scopeH - pad.b - (i / imx) * (scopeH - pad.t - pad.b); }

    function drawScope() {
      var win = st.P * 2, Im = imax(), T = tau(), h = st.P / 2;
      sc.clearRect(0, 0, W, scopeH);
      sc.strokeStyle = '#222b35'; sc.lineWidth = 1; sc.fillStyle = '#5d6875'; sc.font = '10px ui-monospace';
      var i;
      for (i = 0; i <= 4; i++) { var X = pad.l + (W - pad.l - pad.r) * i / 4; sc.beginPath(); sc.moveTo(X, pad.t); sc.lineTo(X, scopeH - pad.b); sc.stroke();
        sc.textAlign = 'center'; sc.textBaseline = 'top'; sc.fillText((win * 1000 * i / 4).toFixed(0), X, scopeH - pad.b + 3); }
      for (i = 0; i <= 4; i++) { var Y = pad.t + (scopeH - pad.t - pad.b) * i / 4; sc.beginPath(); sc.moveTo(pad.l, Y); sc.lineTo(W - pad.r, Y); sc.stroke();
        sc.textAlign = 'right'; sc.textBaseline = 'middle'; sc.fillText(fmt(Im * 1.1 * (1 - i / 4), 'A'), pad.l - 4, Y); }
      sc.fillStyle = '#7a8694'; sc.textAlign = 'right'; sc.textBaseline = 'bottom'; sc.fillText('ms', W - pad.r, scopeH - 2);

      // τ → 63% of Imax marker on the first ramp
      var a = Math.exp(-h / T), Ilo = a * Im / (1 + a), i63 = Ilo + 0.632 * (Im - Ilo);
      if (T < win) {
        sc.strokeStyle = 'rgba(255,182,72,.45)'; sc.setLineDash([4, 3]); sc.lineWidth = 1;
        sc.beginPath(); sc.moveTo(px(Math.min(T, win), win), pad.t); sc.lineTo(px(Math.min(T, win), win), scopeH - pad.b); sc.stroke();
        sc.beginPath(); sc.moveTo(pad.l, pyI(i63)); sc.lineTo(px(Math.min(T, win), win), pyI(i63)); sc.stroke();
        sc.setLineDash([]); sc.fillStyle = '#ffb648'; sc.textAlign = 'left'; sc.textBaseline = 'bottom';
        sc.fillText('τ → 63%', px(Math.min(T, win), win) + 3, pyI(i63) - 2);
      }

      // drive (normalised to its own full height for reference) + inductor current
      sc.strokeStyle = '#9a8cff'; sc.lineWidth = 2; sc.beginPath();
      for (var k = 0; k <= 240; k++) { var t = win * k / 240, Y = pyI(vdrive(t) / st.Vs * Im); if (k === 0) sc.moveTo(px(t, win), Y); else sc.lineTo(px(t, win), Y); } sc.stroke();
      sc.strokeStyle = '#43d6c4'; sc.lineWidth = 2; sc.beginPath();
      for (k = 0; k <= 240; k++) { var t2 = win * k / 240, Y2 = pyI(icur(t2)); if (k === 0) sc.moveTo(px(t2, win), Y2); else sc.lineTo(px(t2, win), Y2); } sc.stroke();

      var tp = (playT % win);
      sc.strokeStyle = 'rgba(231,237,243,.25)'; sc.lineWidth = 1;
      sc.beginPath(); sc.moveTo(px(tp, win), pad.t); sc.lineTo(px(tp, win), scopeH - pad.b); sc.stroke();
      sc.fillStyle = '#43d6c4'; sc.beginPath(); sc.arc(px(tp, win), pyI(icur(tp)), 4, 0, 7); sc.fill();

      sc.font = '10px ui-monospace'; sc.textAlign = 'left'; sc.textBaseline = 'top';
      sc.fillStyle = '#9a8cff'; sc.fillText('■ drive', pad.l + 2, pad.t + 1);
      sc.fillStyle = '#43d6c4'; sc.fillText('■ coil current', pad.l + 56, pad.t + 1);
    }

    function drawCoil() {
      cc.clearRect(0, 0, W, coilH);
      var tp = (playT % (st.P * 2)), I = icur(tp), frac = I / (imax() || 1);
      cc.strokeStyle = '#52606e'; cc.lineWidth = 3;
      cc.beginPath(); cc.moveTo(18, 32); cc.lineTo(58, 32); cc.stroke();
      // resistor
      cc.strokeStyle = '#8a93a0'; cc.beginPath(); cc.moveTo(58, 32);
      for (var i = 0; i < 6; i++) cc.lineTo(58 + 8 * (i + 0.5), 32 + (i % 2 ? 6 : -6));
      cc.lineTo(106, 32); cc.stroke();
      cc.strokeStyle = '#52606e'; cc.beginPath(); cc.moveTo(106, 32); cc.lineTo(120, 32); cc.stroke();
      // inductor coil (4 humps), brightening with current (magnetic field)
      cc.strokeStyle = mix('#8a93a0', '#ffce85', Math.max(0, Math.min(1, frac))); cc.lineWidth = 3;
      for (var j = 0; j < 4; j++) { cc.beginPath(); cc.arc(132 + j * 16, 32, 8, Math.PI, 0, false); cc.stroke(); }
      cc.strokeStyle = '#52606e'; cc.beginPath(); cc.moveTo(196, 32); cc.lineTo(210, 32); cc.lineTo(210, 50); cc.stroke();
      if (frac > 0.05) { // field glow
        var g = cc.createRadialGradient(164, 32, 2, 164, 32, 26 * frac + 6);
        g.addColorStop(0, 'rgba(255,206,133,' + (0.35 * frac).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,206,133,0)');
        cc.fillStyle = g; cc.beginPath(); cc.arc(164, 32, 26 * frac + 6, 0, 7); cc.fill();
      }
      // current gauge
      cc.fillStyle = '#1c232d'; cc.fillRect(232, 10, 70, 44); cc.strokeStyle = '#2a323d'; cc.strokeRect(232, 10, 70, 44);
      cc.fillStyle = mix('#1c232d', '#ffce85', Math.max(0, Math.min(1, frac)));
      cc.fillRect(233, 11 + 42 * (1 - Math.max(0, Math.min(1, frac))), 68, 42 * Math.max(0, Math.min(1, frac)));
      cc.fillStyle = '#e7edf3'; cc.font = 'bold 11px ui-monospace'; cc.textAlign = 'center'; cc.textBaseline = 'middle';
      cc.fillText(fmt(I, 'A'), 267, 32);
      cc.fillStyle = '#7a8694'; cc.font = '10px ui-monospace'; cc.textBaseline = 'alphabetic';
      cc.fillText('Vs', 12, 28); cc.fillText('coil current', 267, 8);
    }

    function update() {
      var T = tau(), h = st.P / 2;
      roTau.set(fmt(T, 's'));
      roImax.set(fmt(imax(), 'A'));
      roFit.set(fmt(h, 's'));
      var ratio = h / T, shape = ratio >= 5 ? 'full ramp' : ratio >= 1.2 ? 'partial' : 'barely rises';
      roShape.set(shape, ratio >= 5 ? 'good' : ratio < 1.2 ? 'warn' : '');
      note.innerHTML = ratio >= 5
        ? '<span style="color:#54d178">5τ fits in each half-period — the coil current fully ramps up and decays every cycle.</span>'
        : ratio >= 1.2
          ? '<span style="color:#9aa7b4">The drive flips before the current finishes ramping — only a partial swing.</span>'
          : '<span style="color:#ffb648">τ ≫ half-period: the inductor holds the current nearly steady, smoothing the drive. A coil resists change in current the way a cap resists change in voltage.</span>';
      if (goal && goal.target === 'tau') { var ok = Math.abs(T - goal.value) <= goal.tol; if (ok !== met) { met = ok; if (api.onGoal) api.onGoal(ok); } }
      drawScope(); drawCoil();
    }

    var playT = 0, last = null, raf;
    function tick(ts) { if (last == null) last = ts; var dt = Math.min(0.05, (ts - last) / 1000); last = ts; var win = st.P * 2; playT = (playT + dt * (win / 4)) % win; drawScope(); drawCoil(); raf = requestAnimationFrame(tick); }
    update();
    raf = requestAnimationFrame(tick);
    return { destroy: function () { cancelAnimationFrame(raf); } };
  });
})();
