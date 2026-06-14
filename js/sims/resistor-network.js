/* sims/resistor-network.js — two resistors + a supply, switchable between SERIES
 * and PARALLEL. Makes the two combination rules and their consequences visible:
 *   series   -> R adds, same current through both, voltage DIVIDES
 *   parallel -> conductance adds (R drops below the smaller), same voltage across
 *               both, current DIVIDES
 * A live bar shows how V splits (series) or how I splits (parallel).
 * config: {V0,R1,R2, Rmin,Rmax, Vmax, mode, goal:{mode, target:'V2'|'Rtot'|'Itot', value, tol}}
 */
(function () {
  'use strict';
  var S = window.Sims, el = S.el, fmt = S.fmt, mix = S.mix;

  S.register('resistor-network', function (mount, cfg, api) {
    var st = { V: cfg.V0 || 9, R1: cfg.R1 || 1000, R2: cfg.R2 || 1000, mode: cfg.mode || 'series' };
    var goal = cfg.goal || null, met = false;

    var body = el('div', 'sim-body');
    var stage = el('div', 'sim-stage');
    var panel = el('div', 'sim-panel');
    var W = 320, H = 240;
    var scene = S.makeCanvas(W, H);
    var bar = S.makeCanvas(W, 56);
    stage.appendChild(scene); stage.appendChild(bar);
    body.appendChild(stage); body.appendChild(panel);
    mount.appendChild(body);
    var cx = scene.getContext('2d'), cb = bar.getContext('2d');

    // mode toggle
    var toggle = el('div', 'ctrl');
    var tl = el('label'); tl.appendChild(el('span', null, 'Wiring')); toggle.appendChild(tl);
    var seg = el('div'); seg.style.cssText = 'display:flex;gap:6px;margin-top:4px';
    var bSer = el('button', 'btn btn-ghost btn-sm', 'Series');
    var bPar = el('button', 'btn btn-ghost btn-sm', 'Parallel');
    function setMode(m) {
      st.mode = m;
      bSer.style.outline = m === 'series' ? '2px solid var(--amber)' : 'none';
      bPar.style.outline = m === 'parallel' ? '2px solid var(--amber)' : 'none';
      update();
    }
    bSer.addEventListener('click', function () { setMode('series'); });
    bPar.addEventListener('click', function () { setMode('parallel'); });
    seg.appendChild(bSer); seg.appendChild(bPar);
    toggle.appendChild(seg); panel.appendChild(toggle);

    panel.appendChild(S.slider({ label: 'Supply V', min: 0, max: cfg.Vmax || 12, step: 0.1, value: st.V,
      fmt: function (v) { return v.toFixed(1) + ' V'; } }, function (v) { st.V = v; update(); }));
    panel.appendChild(S.slider({ label: 'R1', min: cfg.Rmin || 100, max: cfg.Rmax || 4700, step: 10, value: st.R1,
      fmt: function (v) { return Math.round(v) + ' Ω'; } }, function (v) { st.R1 = v; update(); }));
    panel.appendChild(S.slider({ label: 'R2', min: cfg.Rmin || 100, max: cfg.Rmax || 4700, step: 10, value: st.R2,
      fmt: function (v) { return Math.round(v) + ' Ω'; } }, function (v) { st.R2 = v; update(); }));

    var ros = el('div', 'readouts');
    var roRt = S.readout('Total R'), roIt = S.readout('Total I'), roA = S.readout('—'), roB = S.readout('—');
    ros.appendChild(roRt); ros.appendChild(roIt); ros.appendChild(roA); ros.appendChild(roB);
    panel.appendChild(ros);
    var note = el('div', 'status-led'); panel.appendChild(note);

    function solve() {
      if (st.mode === 'series') {
        var Rt = st.R1 + st.R2, I = st.V / Rt;
        return { Rt: Rt, It: I, V1: I * st.R1, V2: I * st.R2, I1: I, I2: I };
      }
      var Rt2 = (st.R1 * st.R2) / (st.R1 + st.R2);
      var i1 = st.V / st.R1, i2 = st.V / st.R2;
      return { Rt: Rt2, It: i1 + i2, V1: st.V, V2: st.V, I1: i1, I2: i2 };
    }

    function drawScene(r) {
      cx.clearRect(0, 0, W, H);
      cx.lineJoin = 'round';
      // battery on left
      cx.strokeStyle = '#cdd6df'; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(34, 110); cx.lineTo(34, 122); cx.stroke();
      cx.beginPath(); cx.moveTo(22, 110); cx.lineTo(46, 110); cx.stroke();
      cx.beginPath(); cx.moveTo(28, 122); cx.lineTo(40, 122); cx.stroke();
      cx.fillStyle = '#7a8694'; cx.font = '11px ui-monospace,Consolas,monospace'; cx.textAlign = 'center';
      cx.fillText(st.V.toFixed(1) + ' V', 34, 140);

      cx.strokeStyle = '#52606e'; cx.lineWidth = 3;
      if (st.mode === 'series') {
        // loop: batt+ up, across top through R1 then R2, down right, back along bottom
        cx.beginPath();
        cx.moveTo(34, 110); cx.lineTo(34, 50); cx.lineTo(90, 50);   // to R1
        cx.moveTo(150, 50); cx.lineTo(170, 50);                     // between R1,R2
        cx.moveTo(230, 50); cx.lineTo(286, 50); cx.lineTo(286, 190);// after R2 down
        cx.lineTo(34, 190); cx.lineTo(34, 122);                     // bottom back
        cx.stroke();
        resistor(90, 50, 60, 'R1', st.R1, r.V1, r.I1);
        resistor(170, 50, 60, 'R2', st.R2, r.V2, r.I2);
        flow(seriesPath(), r.It);
      } else {
        // two branches between a top rail and bottom rail
        cx.beginPath();
        cx.moveTo(34, 110); cx.lineTo(34, 50); cx.lineTo(120, 50);  // top rail start
        cx.lineTo(250, 50);                                         // top rail
        cx.moveTo(34, 190); cx.lineTo(250, 190);                    // bottom rail
        cx.moveTo(34, 190); cx.lineTo(34, 122);
        // verticals down from rails to each branch handled by resistor draw
        cx.moveTo(140, 50); cx.lineTo(140, 70); cx.moveTo(140, 150); cx.lineTo(140, 190);
        cx.moveTo(220, 50); cx.lineTo(220, 70); cx.moveTo(220, 150); cx.lineTo(220, 190);
        cx.stroke();
        resistorV(140, 70, 80, 'R1', st.R1, r.V1, r.I1);
        resistorV(220, 70, 80, 'R2', st.R2, r.V2, r.I2);
        flow(parallelPaths(), r.It);
      }
    }

    function heatColor(P) { var t = Math.min(1, P / 0.25); return t > 0.05 ? mix('#8a93a0', '#ff5c5c', t) : '#8a93a0'; }

    function resistor(x, y, w, name, R, V, I) { // horizontal
      cx.strokeStyle = heatColor(V * I); cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x, y);
      var z = 6, seg = w / z;
      for (var i = 0; i < z; i++) cx.lineTo(x + seg * (i + 0.5), y + (i % 2 ? 8 : -8));
      cx.lineTo(x + w, y); cx.stroke();
      cx.fillStyle = '#cdd6df'; cx.font = '11px ui-monospace'; cx.textAlign = 'center';
      cx.fillText(name + ' ' + Math.round(R) + 'Ω', x + w / 2, y - 14);
      cx.fillStyle = '#43d6c4'; cx.fillText(fmt(V, 'V'), x + w / 2, y + 20);
    }
    function resistorV(x, y, h, name, R, V, I) { // vertical
      cx.strokeStyle = heatColor(V * I); cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x, y);
      var z = 6, seg = h / z;
      for (var i = 0; i < z; i++) cx.lineTo(x + (i % 2 ? 8 : -8), y + seg * (i + 0.5));
      cx.lineTo(x, y + h); cx.stroke();
      cx.fillStyle = '#cdd6df'; cx.font = '11px ui-monospace'; cx.textAlign = 'left';
      cx.fillText(name + ' ' + Math.round(R) + 'Ω', x + 14, y + h / 2 - 4);
      cx.fillStyle = '#43d6c4'; cx.fillText(fmt(I, 'A'), x + 14, y + h / 2 + 12);
    }

    function seriesPath() { return [[34, 110], [34, 50], [286, 50], [286, 190], [34, 190], [34, 110]]; }
    function parallelPaths() { return [[34, 110], [34, 50], [250, 50], [250, 190], [34, 190], [34, 110]]; }

    var phase = 0;
    function flow(pts, I) {
      if (I <= 0) return;
      var segs = [], total = 0;
      for (var i = 0; i < pts.length - 1; i++) {
        var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dy);
        segs.push({ a: pts[i], dx: dx, dy: dy, L: L, s: total }); total += L;
      }
      cx.fillStyle = mix('#43d6c4', '#ffb648', Math.min(1, I / 0.02));
      for (var k = 0; k < 7; k++) {
        var d = ((phase + k / 7) % 1) * total;
        for (var j = 0; j < segs.length; j++) if (d >= segs[j].s && d <= segs[j].s + segs[j].L) {
          var t = (d - segs[j].s) / segs[j].L;
          cx.beginPath(); cx.arc(segs[j].a[0] + segs[j].dx * t, segs[j].a[1] + segs[j].dy * t, 2.5, 0, 7); cx.fill(); break;
        }
      }
    }

    function drawBar(r) {
      cb.clearRect(0, 0, W, 56);
      var pad = 12, w = W - pad * 2;
      cb.fillStyle = '#5d6875'; cb.font = '10px ui-monospace'; cb.textAlign = 'left';
      if (st.mode === 'series') {
        cb.fillText('how the supply voltage splits', pad, 12);
        var f1 = r.V1 / (r.V1 + r.V2 || 1);
        cb.fillStyle = '#43d6c4'; cb.fillRect(pad, 22, w * f1, 20);
        cb.fillStyle = '#9a8cff'; cb.fillRect(pad + w * f1, 22, w * (1 - f1), 20);
        cb.fillStyle = '#0b0e13'; cb.textAlign = 'center';
        if (f1 > 0.12) cb.fillText(fmt(r.V1, 'V'), pad + w * f1 / 2, 36);
        if (1 - f1 > 0.12) cb.fillText(fmt(r.V2, 'V'), pad + w * f1 + w * (1 - f1) / 2, 36);
      } else {
        cb.fillText('how the current splits', pad, 12);
        var g1 = r.I1 / (r.I1 + r.I2 || 1);
        cb.fillStyle = '#43d6c4'; cb.fillRect(pad, 22, w * g1, 20);
        cb.fillStyle = '#9a8cff'; cb.fillRect(pad + w * g1, 22, w * (1 - g1), 20);
        cb.fillStyle = '#0b0e13'; cb.textAlign = 'center';
        if (g1 > 0.12) cb.fillText(fmt(r.I1, 'A'), pad + w * g1 / 2, 36);
        if (1 - g1 > 0.12) cb.fillText(fmt(r.I2, 'A'), pad + w * g1 + w * (1 - g1) / 2, 36);
      }
    }

    function update() {
      var r = solve();
      roRt.set(fmt(r.Rt, 'Ω'));
      roIt.set(fmt(r.It, 'A'));
      if (st.mode === 'series') {
        roA.set(fmt(r.V1, 'V')); roA.querySelector('.k').textContent = 'V across R1';
        roB.set(fmt(r.V2, 'V')); roB.querySelector('.k').textContent = 'V across R2';
        note.innerHTML = '<span style="color:#9aa7b4">Series: R adds to ' + fmt(r.Rt, 'Ω') + '. Same current everywhere; the bigger resistor grabs the bigger share of the voltage.</span>';
      } else {
        roA.set(fmt(r.I1, 'A')); roA.querySelector('.k').textContent = 'I through R1';
        roB.set(fmt(r.I2, 'A')); roB.querySelector('.k').textContent = 'I through R2';
        note.innerHTML = '<span style="color:#9aa7b4">Parallel: total R = ' + fmt(r.Rt, 'Ω') + ', below either resistor. Same voltage across both; the smaller resistor hogs the current.</span>';
      }
      if (goal) {
        var ok = goal.mode === st.mode;
        if (ok) {
          var val = goal.target === 'V2' ? r.V2 : goal.target === 'Rtot' ? r.Rt : goal.target === 'Itot' ? r.It : r.V1;
          ok = Math.abs(val - goal.value) <= goal.tol;
        }
        if (ok !== met) { met = ok; if (api.onGoal) api.onGoal(ok); }
      }
      drawScene(r); drawBar(r);
    }

    var raf;
    function tick() { var r = solve(); phase = (phase + Math.min(0.03, r.It * 1.2 + 0.003)) % 1; drawScene(r); raf = requestAnimationFrame(tick); }
    setMode(st.mode);
    raf = requestAnimationFrame(tick);
    return { destroy: function () { cancelAnimationFrame(raf); } };
  });
})();
