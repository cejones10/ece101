/* sims/ac-phasor.js — a sinusoidal source driving a series R–C, shown two ways at
 * once so the link between them becomes obvious:
 *   LEFT  : rotating phasors on a circle — the source voltage (violet) and the
 *           current (cyan) as vectors spinning at ω. Their VERTICAL projection is
 *           the instantaneous value, so the circle literally GENERATES the wave.
 *   RIGHT : the waveforms those projections trace, scrolling away from the circle,
 *           so the phase lead of the current over the voltage is visible as a shift.
 *
 * Physics (series RC): Xc = 1/(ωC); |Z| = √(R² + Xc²); the current LEADS the source
 * voltage by φ = atan(Xc/R). Raise frequency → Xc shrinks → more resistive → φ→0
 * and the current grows; lower frequency → Xc dominates → φ→90° and the current
 * shrinks. The current amplitude is shown relative to its ceiling Vm/R (so it fills
 * the circle at high f and collapses at low f).
 * config: {R,C, fmin,fmax, f0, Vm, goal:{target:'phase', value(deg), tol(deg)}}
 */
(function () {
  'use strict';
  var S = window.Sims, el = S.el;
  var TAU = Math.PI * 2;

  S.register('ac-phasor', function (mount, cfg, api) {
    var st = { R: cfg.R || 1000, C: (cfg.C || 0.1) * 1e-6, f: cfg.f0 || 800, Vm: cfg.Vm || 5 };
    var goal = cfg.goal || null, met = false;

    var body = el('div', 'sim-body');
    var stage = el('div', 'sim-stage');
    var panel = el('div', 'sim-panel');
    var W = 340, H = 210;
    var cv = S.makeCanvas(W, H);
    stage.appendChild(cv);
    body.appendChild(stage); body.appendChild(panel);
    mount.appendChild(body);
    var c = cv.getContext('2d');

    panel.appendChild(S.slider({ label: 'Frequency', min: cfg.fmin || 50, max: cfg.fmax || 5000, step: 10, value: st.f,
      fmt: function (v) { return v >= 1000 ? (v / 1000).toFixed(2) + ' kHz' : v.toFixed(0) + ' Hz'; } }, function (v) { st.f = v; update(); }));
    panel.appendChild(S.slider({ label: 'Resistor R', min: 100, max: 5000, step: 50, value: st.R,
      fmt: function (v) { return (v / 1000).toFixed(2) + ' kΩ'; } }, function (v) { st.R = v; update(); }));
    panel.appendChild(S.slider({ label: 'Capacitor C', min: 0.01, max: 1, step: 0.01, value: st.C * 1e6,
      fmt: function (v) { return v.toFixed(2) + ' µF'; } }, function (v) { st.C = v * 1e-6; update(); }));

    var ros = el('div', 'readouts');
    var roXc = S.readout('Xc (reactance)'), roZ = S.readout('|Z|'), roPhi = S.readout('phase φ'), roIm = S.readout('current Im');
    ros.appendChild(roXc); ros.appendChild(roZ); ros.appendChild(roPhi); ros.appendChild(roIm);
    panel.appendChild(ros);
    var note = el('div', 'status-led'); panel.appendChild(note);

    function model() {
      var w = TAU * st.f, Xc = 1 / (w * st.C);
      var Z = Math.hypot(st.R, Xc), phi = Math.atan2(Xc, st.R); // current leads V by phi
      var Im = st.Vm / Z;
      return { w: w, Xc: Xc, Z: Z, phi: phi, Im: Im, ImRel: st.R / Z }; // ImRel in (0,1]: relative to Vm/R ceiling
    }

    // layout: circle on the left, waveform panel on the right
    var cxc = 64, cyc = 96, rad = 52;          // phasor circle center + radius
    var wx0 = 132, wx1 = W - 8, wyc = 96, wamp = 52; // wave area
    var winCycles = 2;                          // cycles shown across the wave area

    function draw(m) {
      c.clearRect(0, 0, W, H);
      // ---- phasor circle ----
      c.strokeStyle = '#222b35'; c.lineWidth = 1;
      c.beginPath(); c.arc(cxc, cyc, rad, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(cxc - rad, cyc); c.lineTo(cxc + rad, cyc); c.moveTo(cxc, cyc - rad); c.lineTo(cxc, cyc + rad); c.stroke();

      var th = phase;                            // current rotation angle of the V phasor
      // V phasor (violet), reference angle th; vertical (sin) projection drives the wave
      vector(cxc, cyc, rad, th, '#9a8cff', 3);
      // I phasor (cyan), leads V by phi, length scaled by ImRel
      vector(cxc, cyc, rad * m.ImRel, th + m.phi, '#43d6c4', 3);
      // phase arc between them
      c.strokeStyle = 'rgba(255,182,72,.7)'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(cxc, cyc, 16, -th, -(th + m.phi), true); c.stroke();
      c.fillStyle = '#ffb648'; c.font = '10px ui-monospace'; c.textAlign = 'center';
      c.fillText((m.phi * 180 / Math.PI).toFixed(0) + '°', cxc + 26, cyc - 20);

      // connectors from phasor tips to the wave's leading edge (the "now" column)
      var vy = cyc - rad * Math.sin(th);
      var iy = cyc - rad * m.ImRel * Math.sin(th + m.phi);
      c.setLineDash([3, 3]); c.lineWidth = 1;
      c.strokeStyle = 'rgba(154,140,255,.5)'; line(cxc + rad * Math.cos(th), vy, wx0, vy);
      c.strokeStyle = 'rgba(67,214,196,.5)'; line(cxc + rad * m.ImRel * Math.cos(th + m.phi), iy, wx0, iy);
      c.setLineDash([]);

      // ---- waveform panel ----
      c.strokeStyle = '#222b35'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(wx0, wyc); c.lineTo(wx1, wyc); c.stroke();
      // older time to the right: at horizontal distance dx, angle = th - (dx/width)*winCycles*2π
      function wave(amp, ph, color, w) {
        c.strokeStyle = color; c.lineWidth = w; c.beginPath();
        for (var x = wx0; x <= wx1; x++) {
          var frac = (x - wx0) / (wx1 - wx0);
          var ang = th - frac * winCycles * TAU + ph;
          var y = wyc - amp * Math.sin(ang);
          if (x === wx0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      wave(rad, 0, '#9a8cff', 2);                 // voltage
      wave(rad * m.ImRel, m.phi, '#43d6c4', 2);   // current (leads)
      // dots at the leading edge
      c.fillStyle = '#9a8cff'; c.beginPath(); c.arc(wx0, vy, 3, 0, TAU); c.fill();
      c.fillStyle = '#43d6c4'; c.beginPath(); c.arc(wx0, iy, 3, 0, TAU); c.fill();

      // labels
      c.font = '10px ui-monospace'; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillStyle = '#9a8cff'; c.fillText('■ source V', wx0 + 2, 6);
      c.fillStyle = '#43d6c4'; c.fillText('■ current I', wx0 + 76, 6);
      c.fillStyle = '#5d6875'; c.textAlign = 'center';
      c.fillText('phasors spin at ω → their height is the waveform', W / 2, H - 8);
    }
    function vector(x, y, r, ang, color, w) {
      var tx = x + r * Math.cos(ang), ty = y - r * Math.sin(ang);
      c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
      c.fillStyle = color; c.beginPath(); c.arc(tx, ty, 3.5, 0, TAU); c.fill();
    }
    function line(x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

    function update() {
      var m = model();
      roXc.set(fmtOhm(m.Xc));
      roZ.set(fmtOhm(m.Z));
      roPhi.set((m.phi * 180 / Math.PI).toFixed(1) + '°', '');
      roIm.set((m.Im * 1000).toFixed(2) + ' mA');
      var deg = m.phi * 180 / Math.PI;
      note.innerHTML = deg > 75
        ? '<span style="color:#ffb648">Near 90° lead: Xc ≫ R, the cap dominates. Almost pure capacitor — current leads voltage by a quarter cycle and is small.</span>'
        : deg < 15
          ? '<span style="color:#54d178">Near 0°: Xc ≪ R, the resistor dominates. Almost purely resistive — current and voltage nearly in step, and current is large.</span>'
          : '<span style="color:#9aa7b4">Current leads the source by ' + deg.toFixed(0) + '°. R and Xc are comparable; you’re near the corner frequency f = 1/(2πRC).</span>';
      if (goal && goal.target === 'phase') {
        var ok = Math.abs(deg - goal.value) <= goal.tol;
        if (ok !== met) { met = ok; if (api.onGoal) api.onGoal(ok); }
      }
      draw(m); // paint immediately on creation / every slider change — don't wait for rAF
    }
    function fmtOhm(x) { return x >= 1000 ? (x / 1000).toFixed(2) + ' kΩ' : x.toFixed(0) + ' Ω'; }

    // animate rotation at a fixed visual rate (decoupled from the real kHz, which
    // would be a blur) — the POINT is the phase relationship, not absolute speed
    var phase = 0, last = null, raf;
    function tick(ts) { if (last == null) last = ts; var dt = Math.min(0.05, (ts - last) / 1000); last = ts; phase = (phase + dt * 1.1) % TAU; var m = model(); draw(m); raf = requestAnimationFrame(tick); }
    update();
    raf = requestAnimationFrame(tick);
    return { destroy: function () { cancelAnimationFrame(raf); } };
  });
})();
