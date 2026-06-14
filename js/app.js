/* app.js — shell + hash router + the three views (home, unit reader, review).
 * Boots after all unit files have registered. */
(function (global) {
  'use strict';

  var LAB = global.LAB, Store = global.Store;
  var view = document.getElementById('view');
  var dueBadge = document.getElementById('due-badge');
  var activeSims = [];

  function el(t, c, h) { var n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; }
  function clearSims() { activeSims.forEach(function (s) { try { s && s.destroy && s.destroy(); } catch (e) {} }); activeSims = []; }

  /* ---------------- HOME ---------------- */
  function renderHome() {
    var root = el('div');

    var doneCount = LAB.weeks.filter(function (w) { return Store.isUnitDone(w.id); }).length;
    var readyCount = LAB.weeks.filter(function (w) { return w.ready; }).length;

    var hero = el('div', 'hero');
    hero.appendChild(el('h1', null, 'Think in circuits.'));
    hero.appendChild(el('p', null,
      'Each unit opens with something broken or unexplained, makes you predict before it reveals, ' +
      'and ends with a live circuit you can break on purpose. Generate, don’t nod along.'));
    root.appendChild(hero);

    // Continue / Start card -> next unbuilt-or-unfinished ready week
    var next = pickNext();
    if (next) {
      var card = el('div', 'continue-card');
      var meta = el('div', 'meta');
      meta.appendChild(el('div', 'eyebrow', (Store.isUnitDone(next.id) ? 'Revisit' : Store.lastUnit() === next.id ? 'Continue' : 'Start here') + ' · Week ' + next.week));
      meta.appendChild(el('h2', null, (LAB.units[next.id] && LAB.units[next.id].title) || next.title));
      meta.appendChild(el('div', 'sub', 'Unit ' + next.unitNum + ' · ' + next.unitTitle + ' · ~' + ((LAB.units[next.id] && LAB.units[next.id].estMinutes) || 25) + ' min'));
      card.appendChild(meta);
      var b = el('button', 'btn btn-primary', (Store.isUnitDone(next.id) ? 'Open' : 'Begin') + ' →');
      b.addEventListener('click', function () { location.hash = '#/unit/' + next.id; });
      card.appendChild(b);
      root.appendChild(card);
    }

    // due reviews nudge
    var due = Store.dueConcepts();
    if (due.length) {
      var rev = el('div', 'continue-card');
      rev.style.background = 'linear-gradient(120deg,#1d2733,#1a1410)';
      var m2 = el('div', 'meta');
      m2.appendChild(el('div', 'eyebrow', 'Spaced review'));
      m2.appendChild(el('h2', null, due.length + ' concept' + (due.length > 1 ? 's' : '') + ' due to resurface'));
      m2.appendChild(el('div', 'sub', 'Spaced problems, not flashcards — re-derive them while they’re fading.'));
      rev.appendChild(m2);
      var rb = el('button', 'btn btn-ghost', 'Review →');
      rb.addEventListener('click', function () { location.hash = '#/review'; });
      rev.appendChild(rb);
      root.appendChild(rev);
    }

    // progress
    var sec = el('div', 'section-h');
    sec.appendChild(el('h3', null, 'Your map'));
    sec.appendChild(el('span', 'gate-hint', doneCount + ' done · ' + readyCount + ' built · ' + LAB.weeks.length + ' weeks total'));
    root.appendChild(sec);
    var bar = el('div', 'pbar'); bar.appendChild(el('i')).style.width = (100 * doneCount / LAB.weeks.length) + '%';
    root.appendChild(bar);

    root.appendChild(renderMap(true));
    view.appendChild(root);
  }

  // next = your last-opened unfinished ready unit, else first unfinished ready, else first ready
  function pickNext() {
    var ready = LAB.weeks.filter(function (w) { return w.ready; });
    if (!ready.length) return null;
    var last = Store.lastUnit();
    if (last && LAB.weekById(last) && LAB.weekById(last).ready && !Store.isUnitDone(last)) return LAB.weekById(last);
    var unfinished = ready.filter(function (w) { return !Store.isUnitDone(w.id); });
    return unfinished[0] || ready[0];
  }

  /* ---------------- CURRICULUM MAP ---------------- */
  function renderMap(compact) {
    var wrap = el('div');
    LAB.syllabus.forEach(function (unit) {
      var block = el('div', 'unit-block');
      block.appendChild(el('h4', null, 'Unit ' + unit[0] + ' · ' + unit[1]));
      var grid = el('div', 'card-grid');
      unit[2].forEach(function (w) {
        var wid = 'u' + String(unit[0]).padStart(2, '0') + 'w' + String(w[0]).padStart(2, '0');
        var wk = LAB.weekById(wid);
        var done = Store.isUnitDone(wid);
        var a = el('a', 'wk-card ' + (wk.ready ? 'ready' : 'stub') + (done ? ' done' : ''));
        a.href = wk.ready ? '#/unit/' + wid : 'javascript:void 0';
        a.appendChild(el('div', 'wk-num', 'Week ' + w[0]));
        a.appendChild(el('div', 'wk-title', (LAB.units[wid] && LAB.units[wid].title) || w[1]));
        a.appendChild(el('div', 'wk-topics', w[2].join(' · ')));
        a.appendChild(el('span', 'pill ' + (wk.ready ? 'ready' : 'soon'), wk.ready ? 'Ready' : 'Coming soon'));
        grid.appendChild(a);
      });
      block.appendChild(grid);
      wrap.appendChild(block);
    });
    return wrap;
  }

  function renderMapPage() {
    view.appendChild(el('h1', null, 'Curriculum'));
    view.appendChild(el('p', 'muted', 'The full ECE 101 path. Built units are live; the rest are slots waiting for content — the framework renders any unit dropped in.'));
    view.appendChild(renderMap(false));
  }

  /* ---------------- UNIT READER ---------------- */
  function renderUnit(uid) {
    var unit = LAB.units[uid], wk = LAB.weekById(uid);
    if (!unit) {
      view.appendChild(el('h1', null, 'Not built yet'));
      view.appendChild(el('p', 'muted', 'This week is a slot in the framework but has no content file yet.'));
      var back = el('a', null, '← Back to curriculum'); back.href = '#/map'; view.appendChild(back);
      return;
    }
    Store.touchUnit(uid);

    var head = el('div', 'unit-head');
    head.appendChild(el('div', 'eyebrow', 'Unit ' + unit.unit + ' · Week ' + unit.week + ' · ~' + unit.estMinutes + ' min'));
    head.appendChild(el('h1', null, unit.title));
    if (unit.subtitle) head.appendChild(el('div', 'est', unit.subtitle));
    view.appendChild(head);

    var ctx = { unit: unit, _sims: activeSims, onComplete: function () { refreshBadge(); } };
    unit.blocks.forEach(function (b) { view.appendChild(global.renderBlock(b, ctx)); });

    var nav = el('div', 'done-row');
    nav.style.margin = '30px 0 0';
    var home = el('button', 'btn btn-ghost', '← All units');
    home.addEventListener('click', function () { location.hash = '#/'; });
    nav.appendChild(home);
    var nextWk = nextReadyAfter(uid);
    if (nextWk) {
      var nb = el('button', 'btn btn-ghost', 'Next: ' + (LAB.units[nextWk.id].title) + ' →');
      nb.addEventListener('click', function () { location.hash = '#/unit/' + nextWk.id; });
      nav.appendChild(nb);
    }
    view.appendChild(nav);
  }

  function nextReadyAfter(uid) {
    var i = LAB.weeks.findIndex(function (w) { return w.id === uid; });
    for (var k = i + 1; k < LAB.weeks.length; k++) if (LAB.weeks[k].ready) return LAB.weeks[k];
    return null;
  }

  /* ---------------- REVIEW (spaced problems) ---------------- */
  function renderReview() {
    view.appendChild(el('h1', null, 'Spaced review'));
    view.appendChild(el('p', 'muted', 'Concepts you’ve struggled with come back here as fresh problems, timed to hit just as memory fades. Re-derive — don’t reread.'));

    var due = Store.dueConcepts();
    var struggling = Store.strugglingConcepts();

    if (!due.length && !struggling.length) {
      var e = el('div', 'empty');
      e.innerHTML = 'Nothing due yet. Complete a unit and miss a recall question — that’s what seeds this queue.<br><br>' +
        '<a href="#/">Go to a unit →</a>';
      view.appendChild(e);
      return;
    }

    if (due.length) {
      view.appendChild(el('div', 'section-h', '<h3>Due now (' + due.length + ')</h3>'));
      due.forEach(function (c) { view.appendChild(reviewCard(c, true)); });
    }
    var upcoming = struggling.filter(function (c) { return c.dueAt > Date.now(); });
    if (upcoming.length) {
      view.appendChild(el('div', 'section-h', '<h3>On the schedule</h3>'));
      upcoming.forEach(function (c) { view.appendChild(reviewCard(c, false)); });
    }
  }

  function reviewCard(c, due) {
    var card = el('div', 'review-item');
    card.appendChild(el('div', 'from', 'concept · ' + (c.struggles ? c.struggles + ' struggle' + (c.struggles > 1 ? 's' : '') + ' logged' : 'tracked')));
    var prob = REVIEW_PROBLEMS[c.id];
    card.appendChild(el('div', null, '<strong>' + (c.label || c.id) + '</strong>'));
    if (due && prob) {
      // render it as a live recall block so grading flows back into spacing
      var b = Object.assign({ type: 'recall', concept: c.id, conceptLabel: c.label }, prob);
      card.appendChild(global.renderBlock(b, { unit: { id: 'review', concepts: [] }, _sims: activeSims }));
    } else if (due) {
      card.appendChild(el('p', 'muted', 'Open the unit that taught this and re-attempt its recall question.'));
    } else {
      var when = Math.max(0, Math.round((c.dueAt - Date.now()) / Store.DAY));
      card.appendChild(el('p', 'gate-hint', 'Next resurfaces in ~' + (when === 0 ? 'today' : when + ' day' + (when > 1 ? 's' : '')) + '.'));
    }
    return card;
  }

  // a small bank of standalone spaced problems keyed by concept id.
  var REVIEW_PROBLEMS = {
    'resistor-sizing': {
      mode: 'size',
      prompt: 'Spaced rep: 12 V supply, a red LED (~2 V), target 20 mA. Size the resistor (ohms, ±10%).',
      placeholder: 'R in ohms',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var t = (12 - 2) / 0.020; // 500
        if (!isFinite(v)) return { ok: false, msg: 'Enter ohms.' };
        if (Math.abs(v - t) / t <= 0.12) return { ok: true, msg: '✓ V_R = 10 V, I = 20 mA → R = 10/0.02 = 500 Ω.' };
        return { ok: false, msg: 'Recompute: leftover volts after the LED, divided by target current.' };
      },
      solution: '<p>V_R = 12 − 2 = 10 V; R = 10 / 0.020 = <strong>500 Ω</strong> (use 510 Ω).</p>'
    },
    'ohms-law': {
      mode: 'size',
      prompt: 'Spaced rep: 6 V across a 220 Ω resistor. What current flows (mA, ±10%)?',
      placeholder: 'I in mA',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var t = 6 / 220 * 1000; // 27.3 mA
        if (!isFinite(v)) return { ok: false, msg: 'Enter mA.' };
        if (Math.abs(v - t) / t <= 0.12) return { ok: true, msg: '✓ I = V/R = 6/220 ≈ 27 mA.' };
        return { ok: false, msg: 'I = V / R. Watch the unit: answer is in mA.' };
      },
      solution: '<p>I = V/R = 6 / 220 = 0.0273 A ≈ <strong>27 mA</strong>.</p>'
    },
    'power': {
      mode: 'size',
      prompt: 'Spaced rep: a resistor drops 5 V at 30 mA. Power dissipated (watts, ±15%)? Survive on ⅛ W?',
      placeholder: 'P in watts',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var t = 5 * 0.030; // 0.15
        if (!isFinite(v)) return { ok: false, msg: 'Enter watts.' };
        if (Math.abs(v - t) / t <= 0.15) return { ok: true, msg: '✓ P = VI = 5 × 0.03 = 0.15 W — over ⅛ W (0.125 W). Use ¼ W.' };
        return { ok: false, msg: 'P = V × I (watch amps vs mA).' };
      },
      solution: '<p>P = V·I = 5 × 0.030 = <strong>0.15 W</strong>. That exceeds a ⅛ W (0.125 W) part — step up to ¼ W.</p>'
    },
    'voltage-divider': {
      mode: 'size',
      prompt: 'Spaced rep: divider with 12 V in, R1 = 3 kΩ on top, R2 = 1 kΩ on the bottom. Output voltage (V, ±10%)?',
      placeholder: 'V_out',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var t = 12 * 1000 / (3000 + 1000); // 3 V
        if (!isFinite(v)) return { ok: false, msg: 'Enter volts.' };
        if (Math.abs(v - t) / t <= 0.1) return { ok: true, msg: '✓ V_out = 12·R2/(R1+R2) = 12·1k/4k = 3 V.' };
        return { ok: false, msg: 'V_out = V_in · R2/(R1+R2). The bottom resistor sets the share.' };
      },
      solution: '<p>V_out = 12 · 1k/(3k+1k) = 12 · 0.25 = <strong>3 V</strong>.</p>'
    },
    'kcl': {
      mode: 'size',
      prompt: 'Spaced rep: a node has 40 mA and 15 mA flowing in, and 22 mA flowing out one branch. The only other ' +
        'branch — what current, and which way (in/out)? (magnitude in mA, ±5%)',
      placeholder: 'mA',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter mA.' };
        if (Math.abs(v - 33) <= 2) return { ok: true, msg: '✓ 33 mA OUT. In = 55 mA, 22 mA leaves, so 33 mA must leave the last branch.' };
        return { ok: false, msg: 'In = out. Total in = 55 mA; 22 mA already leaves…' };
      },
      solution: '<p>In = 40 + 15 = 55 mA; out so far = 22 mA; the remaining branch carries <strong>33 mA outward</strong>.</p>'
    },
    'time-constant': {
      mode: 'size',
      prompt: 'Spaced rep: R = 4.7 kΩ and C = 0.47 µF. Time constant τ (in ms, ±10%)?',
      placeholder: 'τ in ms',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var t = 4700 * 0.47e-6 * 1000; // 2.209 ms
        if (!isFinite(v)) return { ok: false, msg: 'Enter ms.' };
        if (Math.abs(v - t) / t <= 0.1) return { ok: true, msg: '✓ τ = RC = 4700 × 0.47µF ≈ 2.2 ms.' };
        return { ok: false, msg: 'τ = R·C. Keep C in farads (0.47 µF = 0.47×10⁻⁶ F), answer ×1000 for ms.' };
      },
      solution: '<p>τ = R·C = 4700 × 0.47×10⁻⁶ = 2.2×10⁻³ s = <strong>2.2 ms</strong>.</p>'
    },
    'rl-time-constant': {
      mode: 'size',
      prompt: 'Spaced rep: an RL circuit needs τ = 4 ms with R = 200 Ω. Find L (in mH, ±10%). ' +
        'Careful — inductor, not capacitor.',
      placeholder: 'L in mH',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var L = 0.004 * 200 * 1e3; // τ·R = 0.8 H = 800 mH
        if (!isFinite(v)) return { ok: false, msg: 'Enter mH.' };
        if (Math.abs(v - L) / L <= 0.12) return { ok: true, msg: '✓ 800 mH. τ = L/R → L = τ·R = 0.004 × 200 = 0.8 H.' };
        return { ok: false, msg: 'For an inductor τ = L/R, so L = τ·R (it multiplies by R where a cap divides).' };
      },
      solution: '<p>τ = L/R → L = τ·R = 0.004 × 200 = 0.8 H = <strong>800 mH</strong>.</p>'
    },
    'reactance': {
      mode: 'size',
      prompt: 'Spaced rep: corner frequency of a series RC with R = 1 kΩ, C = 0.01 µF (where Xc = R). Hz, ±10%?',
      placeholder: 'f in Hz',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        var f = 1 / (2 * Math.PI * 1000 * 0.01e-6); // ≈ 15915 Hz
        if (!isFinite(v)) return { ok: false, msg: 'Enter Hz.' };
        if (Math.abs(v - f) / f <= 0.1) return { ok: true, msg: '✓ ≈ 15.9 kHz. f = 1/(2πRC) = 1/(2π·1000·10⁻⁸).' };
        return { ok: false, msg: 'f = 1/(2πRC). C = 0.01 µF = 1×10⁻⁸ F.' };
      },
      solution: '<p>f = 1/(2πRC) = 1/(2π·1000·0.01×10⁻⁶) ≈ <strong>15.9 kHz</strong>.</p>'
    }
  };

  /* ---------------- router ---------------- */
  function route() {
    clearSims();
    view.innerHTML = '';
    window.scrollTo(0, 0);
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] === 'unit' && parts[1]) renderUnit(parts[1]);
    else if (parts[0] === 'map') renderMapPage();
    else if (parts[0] === 'review') renderReview();
    else renderHome();
    refreshBadge();
  }

  function refreshBadge() {
    var n = Store.dueConcepts().length;
    if (n) { dueBadge.hidden = false; dueBadge.textContent = n; }
    else dueBadge.hidden = true;
  }

  document.getElementById('reset-btn').addEventListener('click', function () {
    if (confirm('Wipe all progress, completions, and review schedule?')) { Store.reset(); route(); }
  });

  window.addEventListener('hashchange', route);
  route();
})(window);
