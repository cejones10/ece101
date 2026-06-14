/* blocks.js — renders one typed block to DOM. The block TYPES are where the
 * pedagogy is enforced, not the prose:
 *   hook     -> problem-first opener
 *   prose    -> short theory-on-demand
 *   predict  -> struggle-then-reveal (answer blurred behind an "I've tried" gate)
 *   derive   -> externalized working memory (named intermediates, step by step)
 *   sim      -> make-the-invisible-visible interactive canvas
 *   recall   -> active recall (size / debug / predict), wired to spacing tracker
 *   summary  -> "what you can now do" + completes the unit
 *
 * renderBlock(block, ctx) returns a DOM node. ctx carries {unit, onComplete}.
 */
(function (global) {
  'use strict';

  var Sims = global.Sims, Store = global.Store;
  function el(t, c, h) { var n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; }
  function tag(label, color) {
    var t = el('div', 'block-tag');
    t.appendChild(el('span', 'dot')).style.background = color;
    t.appendChild(document.createTextNode(label));
    return t;
  }

  var Blocks = {};

  Blocks.hook = function (b) {
    var n = el('div', 'block hook');
    n.appendChild(tag('The problem', 'var(--amber)'));
    if (b.title) n.appendChild(el('h2', null, b.title));
    n.appendChild(el('div', 'prose', b.html));
    return n;
  };

  Blocks.prose = function (b) {
    var n = el('div', 'block prose');
    if (b.tagline) n.appendChild(tag(b.tagline, 'var(--ink3)'));
    n.insertAdjacentHTML('beforeend', b.html);
    return n;
  };

  /* struggle-then-reveal: the reveal stays blurred + inert until the learner
   * commits an attempt. We don't grade the attempt — the point is the bounded
   * struggle before seeing the answer. */
  Blocks.predict = function (b, ctx) {
    var n = el('div', 'block predict');
    n.appendChild(tag('Predict first', 'var(--amber)'));
    n.appendChild(el('div', 'prompt', b.prompt));
    var ta = el('textarea');
    ta.placeholder = b.placeholder || 'Commit to an answer before you reveal — even a wrong guess primes the learning.';
    n.appendChild(ta);

    var reveal = el('div', 'reveal locked');
    reveal.appendChild(el('div', 'reveal-tag', '✓ the reveal'));
    reveal.insertAdjacentHTML('beforeend', b.reveal);

    var row = el('div', 'gate-row');
    var btn = el('button', 'btn btn-ghost btn-sm', "I've tried — reveal");
    var hint = el('span', 'gate-hint', 'Write something first.');
    btn.disabled = true;
    ta.addEventListener('input', function () {
      btn.disabled = ta.value.trim().length < 3;
      if (!btn.disabled) hint.textContent = '';
    });
    btn.addEventListener('click', function () {
      reveal.classList.remove('locked');
      row.style.display = 'none';
      if (b.concept) Store.seeConcept(b.concept, b.conceptLabel);
    });
    row.appendChild(btn); row.appendChild(hint);
    n.appendChild(row); n.appendChild(reveal);
    return n;
  };

  Blocks.derive = function (b) {
    var n = el('div', 'block derive');
    n.appendChild(el('h3', null, b.title || 'Work it through'));
    var ol = el('ol', 'steps');
    (b.steps || []).forEach(function (s, i) {
      var li = el('li');
      li.appendChild(el('span', 'n', String(i + 1)));
      var lab = el('div', 'lab', s.label + (s.expr ? '<span class="expr">' + s.expr + '</span>' : ''));
      li.appendChild(lab);
      if (s.val != null) li.appendChild(el('div', 'val', s.val));
      if (s.note) { var note = el('div', 'note', s.note); li.appendChild(note); }
      ol.appendChild(li);
    });
    n.appendChild(ol);
    return n;
  };

  Blocks.sim = function (b, ctx) {
    var n = el('div', 'block');
    n.appendChild(tag('Play with it', 'var(--cyan)'));
    var box = el('div', 'sim');
    var goalEl = null;
    if (b.goal) { goalEl = el('div', 'sim-goal', '🎯 ' + b.goal); box.appendChild(goalEl); }
    var mount = el('div');
    box.appendChild(mount);
    n.appendChild(box);
    var inst = Sims.create(b.kind, mount, b.config, {
      onGoal: function (met) {
        if (!goalEl) return;
        goalEl.classList.toggle('met', met);
        goalEl.innerHTML = (met ? '✅ ' : '🎯 ') + (met && b.goalMet ? b.goalMet : b.goal);
        if (met && b.concept) Store.recordAttempt(b.concept, true, b.conceptLabel);
      }
    });
    if (ctx) ctx._sims.push(inst);
    return n;
  };

  /* active recall. modes:
   *  - 'size'/'predict': free-text answer, optional numeric check() for instant verdict
   *  - 'debug': open answer with self-grade buttons
   * Every attempt reports ok|struggled to the spacing tracker via the concept tag. */
  Blocks.recall = function (b) {
    var n = el('div', 'block recall');
    n.appendChild(tag('Your turn · ' + (b.mode || 'recall'), 'var(--cyan)'));
    n.appendChild(el('div', 'prompt', b.prompt));
    Store.seeConcept(b.concept, b.conceptLabel);

    var reveal = el('div', 'reveal locked');
    reveal.appendChild(el('div', 'reveal-tag', 'worked solution'));
    reveal.insertAdjacentHTML('beforeend', b.solution || '');

    if (b.check) {
      // numeric/text auto-check path
      var row = el('div', 'ans-input');
      var inp = el('input'); inp.type = 'text'; inp.placeholder = b.placeholder || 'your answer';
      var go = el('button', 'btn btn-ghost btn-sm', 'Check');
      row.appendChild(inp); row.appendChild(go);
      var verdict = el('div', 'verdict');
      var tries = 0;
      go.addEventListener('click', function () {
        var res = b.check(inp.value);
        tries++;
        verdict.className = 'verdict show ' + (res.ok ? 'ok' : 'no');
        verdict.innerHTML = res.msg;
        if (res.ok) {
          Store.recordAttempt(b.concept, tries === 1, b.conceptLabel); // first-try = clean success
          reveal.classList.remove('locked');
        } else if (tries >= 2) {
          // struggled: surface the solution and mark it for spacing
          Store.recordAttempt(b.concept, false, b.conceptLabel);
          reveal.classList.remove('locked');
          verdict.innerHTML = res.msg + ' <em>Solution unlocked below — this concept will come back for review.</em>';
        }
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
      n.appendChild(row); n.appendChild(verdict);
    } else {
      // open / debug path with honest self-grade
      var srow = el('div', 'self-row');
      var show = el('button', 'btn btn-ghost btn-sm', 'Reveal solution');
      show.addEventListener('click', function () { reveal.classList.remove('locked'); srow2.style.display = 'flex'; show.style.display = 'none'; });
      srow.appendChild(show);
      var srow2 = el('div', 'self-row'); srow2.style.display = 'none';
      srow2.appendChild(el('span', 'gate-hint', 'Did you get it?'));
      var yes = el('button', 'btn btn-ghost btn-sm', '✓ Nailed it');
      var no = el('button', 'btn btn-ghost btn-sm', '✗ Struggled');
      function grade(ok) {
        Store.recordAttempt(b.concept, ok, b.conceptLabel);
        srow2.innerHTML = ok
          ? '<span style="color:var(--green)">Logged. Next review pushed out.</span>'
          : '<span style="color:var(--amber)">Logged — it\'ll resurface soon as a fresh problem.</span>';
      }
      yes.addEventListener('click', function () { grade(true); });
      no.addEventListener('click', function () { grade(false); });
      srow2.appendChild(yes); srow2.appendChild(no);
      n.appendChild(srow); n.appendChild(srow2);
    }
    n.appendChild(reveal);
    return n;
  };

  Blocks.summary = function (b, ctx) {
    var n = el('div', 'block summary');
    n.appendChild(tag('Bout complete', 'var(--green)'));
    if (b.html) n.insertAdjacentHTML('beforeend', b.html);
    if (b.can && b.can.length) {
      n.insertAdjacentHTML('beforeend', '<p class="muted">You can now:</p>');
      var ul = el('ul');
      b.can.forEach(function (c) { ul.appendChild(el('li', null, c)); });
      n.appendChild(ul);
    }
    var row = el('div', 'done-row');
    var btn = el('button', 'btn btn-primary', 'Mark unit complete ✓');
    var note = el('span', 'gate-hint');
    btn.addEventListener('click', function () {
      Store.completeUnit(ctx.unit.id, ctx.unit.concepts);
      btn.textContent = 'Completed ✓'; btn.disabled = true;
      note.innerHTML = 'Saved. Tagged concepts enter the <a href="#/review">spacing schedule</a>.';
      if (ctx.onComplete) ctx.onComplete();
    });
    if (Store.isUnitDone(ctx.unit.id)) { btn.textContent = 'Completed ✓'; btn.disabled = true; }
    row.appendChild(btn); row.appendChild(note);
    n.appendChild(row);
    return n;
  };

  global.renderBlock = function (block, ctx) {
    var fn = Blocks[block.type];
    if (!fn) { var n = el('div', 'block prose'); n.textContent = '[unknown block: ' + block.type + ']'; return n; }
    return fn(block, ctx);
  };
})(window);
