/* sims/node-kcl.js — one unknown node Vx fed by three branches: to source V1 via
 * R1, to source V2 via R2, and to ground via R3. This is Kirchhoff made literal:
 *   KCL: the three branch currents INTO the node must sum to zero, always.
 *   Node-voltage method: Vx = (V1/R1 + V2/R2) / (1/R1 + 1/R2 + 1/R3).
 * The sim solves it live, animates each branch current (dots flow toward or away
 * from the node by sign), and shows a running "Σ I at node" that stays pinned at 0
 * no matter how you drag — that pinning IS the law. V2 can go negative so you can
 * BALANCE the node to 0 V and watch the R3 branch current vanish.
 * config: {V1,V2,R1,R2,R3, goal:{target:'Vx'|'I3', value, tol}}
 */
(function () {
  'use strict';
  var S = window.Sims, el = S.el, fmt = S.fmt, mix = S.mix;

  S.register('node-kcl', function (mount, cfg, api) {
    var st = { V1: cfg.V1 != null ? cfg.V1 : 9, V2: cfg.V2 != null ? cfg.V2 : 0,
               R1: cfg.R1 || 1000, R2: cfg.R2 || 1000, R3: cfg.R3 || 1000 };
    var goal = cfg.goal || null, met = false;

    var body = el('div', 'sim-body');
    var stage = el('div', 'sim-stage');
    var panel = el('div', 'sim-panel');
    var W = 320, H = 250;
    var scene = S.makeCanvas(W, H);
    stage.appendChild(scene);
    body.appendChild(stage); body.appendChild(panel);
    mount.appendChild(body);
    var cx = scene.getContext('2d');

    panel.appendChild(S.slider({ label: 'Source V1', min: 0, max: 12, step: 0.1, value: st.V1,
      fmt: function (v) { return v.toFixed(1) + ' V'; } }, function (v) { st.V1 = v; update(); }));
    panel.appendChild(S.slider({ label: 'Source V2 (can go negative)', min: -12, max: 12, step: 0.1, value: st.V2,
      fmt: function (v) { return v.toFixed(1) + ' V'; } }, function (v) { st.V2 = v; update(); }));
    panel.appendChild(S.slider({ label: 'R1', min: 200, max: 5000, step: 10, value: st.R1,
      fmt: function (v) { return Math.round(v) + ' Ω'; } }, function (v) { st.R1 = v; update(); }));
    panel.appendChild(S.slider({ label: 'R2', min: 200, max: 5000, step: 10, value: st.R2,
      fmt: function (v) { return Math.round(v) + ' Ω'; } }, function (v) { st.R2 = v; update(); }));
    panel.appendChild(S.slider({ label: 'R3 (to ground)', min: 200, max: 5000, step: 10, value: st.R3,
      fmt: function (v) { return Math.round(v) + ' Ω'; } }, function (v) { st.R3 = v; update(); }));

    var ros = el('div', 'readouts');
    var roVx = S.readout('Node Vx'), roSum = S.readout('Σ I at node');
    ros.appendChild(roVx); ros.appendChild(roSum);
    panel.appendChild(ros);
    var note = el('div', 'status-led'); panel.appendChild(note);

    // geometry: node center, three branch endpoints
    var NODE = [196, 125];
    var P1 = [44, 48], P2 = [44, 202], P3 = [300, 125];

    function solve() {
      var g1 = 1 / st.R1, g2 = 1 / st.R2, g3 = 1 / st.R3;
      var Vx = (st.V1 * g1 + st.V2 * g2) / (g1 + g2 + g3);
      // currents defined positive when flowing INTO the node
      var I1 = (st.V1 - Vx) * g1, I2 = (st.V2 - Vx) * g2, I3 = (0 - Vx) * g3;
      return { Vx: Vx, I1: I1, I2: I2, I3: I3, sum: I1 + I2 + I3 };
    }

    function branch(end, label, src, I, R) {
      // wire from node to endpoint, with a resistor mid-way and a source/ground cap at the end
      var mx = (NODE[0] + end[0]) / 2, my = (NODE[1] + end[1]) / 2;
      cx.strokeStyle = '#52606e'; cx.lineWidth = 3;
      cx.beginPath(); cx.moveTo(NODE[0], NODE[1]); cx.lineTo(end[0], end[1]); cx.stroke();
      // resistor box on the branch
      var ang = Math.atan2(end[1] - NODE[1], end[0] - NODE[0]);
      cx.save(); cx.translate(mx, my); cx.rotate(ang);
      cx.fillStyle = '#0b0e13'; cx.strokeStyle = mix('#8a93a0', '#ff5c5c', Math.min(1, Math.abs(I) * Math.abs(I) * R / 0.05));
      cx.lineWidth = 2; cx.fillRect(-15, -7, 30, 14); cx.strokeRect(-15, -7, 30, 14);
      cx.restore();
      cx.fillStyle = '#cdd6df'; cx.font = '11px ui-monospace'; cx.textAlign = 'center';
      cx.fillText(label + ' ' + Math.round(R) + 'Ω', mx, my - 12);
      // endpoint symbol + label
      cx.fillStyle = '#7a8694';
      if (src === 'gnd') {
        cx.strokeStyle = '#9aa7b4'; cx.lineWidth = 2;
        cx.beginPath(); cx.moveTo(end[0] - 10, end[1]); cx.lineTo(end[0] + 10, end[1]);
        cx.moveTo(end[0] - 6, end[1] + 5); cx.lineTo(end[0] + 6, end[1] + 5);
        cx.moveTo(end[0] - 2, end[1] + 10); cx.lineTo(end[0] + 2, end[1] + 10); cx.stroke();
        cx.fillText('0 V', end[0], end[1] + 24);
      } else {
        cx.fillText(src, end[0], end[1] - 10);
      }
    }

    var phase = 0;
    function flowBranch(end, I) {
      if (Math.abs(I) < 1e-6) return;
      // dots travel node->end when current flows OUT of node (I into node negative)
      var into = I > 0; // into node => travels end->node
      var a = into ? end : NODE, b = into ? NODE : end;
      var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      var n = 5; cx.fillStyle = mix('#43d6c4', '#ffb648', Math.min(1, Math.abs(I) / 0.01));
      for (var k = 0; k < n; k++) {
        var t = (phase + k / n) % 1;
        cx.beginPath(); cx.arc(a[0] + dx * t, a[1] + dy * t, 2.4, 0, 7); cx.fill();
      }
    }

    function draw(r) {
      cx.clearRect(0, 0, W, H);
      branch(P1, 'R1', st.V1.toFixed(1) + ' V', r.I1, st.R1);
      branch(P2, 'R2', st.V2.toFixed(1) + ' V', r.I2, st.R2);
      branch(P3, 'R3', 'gnd', r.I3, st.R3);
      flowBranch(P1, r.I1); flowBranch(P2, r.I2); flowBranch(P3, r.I3);
      // the node itself
      cx.fillStyle = mix('#1c232d', '#43d6c4', Math.max(0, Math.min(1, (r.Vx + 12) / 24)));
      cx.strokeStyle = '#43d6c4'; cx.lineWidth = 2;
      cx.beginPath(); cx.arc(NODE[0], NODE[1], 16, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#e7edf3'; cx.font = 'bold 12px ui-monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(r.Vx.toFixed(1), NODE[0], NODE[1]);
      cx.textBaseline = 'alphabetic';
    }

    function update() {
      var r = solve();
      roVx.set(r.Vx.toFixed(2) + ' V');
      roSum.set(fmt(r.sum, 'A'), 'good'); // always ~0 — that's the point
      note.innerHTML = '<span style="color:#9aa7b4">Currents into the node: I1=' + fmt(r.I1, 'A') +
        ', I2=' + fmt(r.I2, 'A') + ', I3=' + fmt(r.I3, 'A') +
        '. They sum to <b style="color:#54d178">0</b> — Kirchhoff’s current law, holding automatically.</span>';
      if (goal) {
        var val = goal.target === 'I3' ? Math.abs(r.I3) : r.Vx;
        var ok = Math.abs(val - goal.value) <= goal.tol;
        if (ok !== met) { met = ok; if (api.onGoal) api.onGoal(ok); }
      }
      draw(r);
    }

    var raf;
    function tick() { var r = solve(); var mag = (Math.abs(r.I1) + Math.abs(r.I2) + Math.abs(r.I3)); phase = (phase + Math.min(0.025, mag * 1.5 + 0.003)) % 1; draw(r); raf = requestAnimationFrame(tick); }
    update();
    raf = requestAnimationFrame(tick);
    return { destroy: function () { cancelAnimationFrame(raf); } };
  });
})();
