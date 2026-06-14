/* store.js — progress + spaced-repetition state, persisted to localStorage.
 * Spacing is concept-level: every recall/predict reports ok|struggled against a
 * concept tag. Struggles drop the concept to a short interval; successes push it
 * out (SM-2-ish). The home/review screens resurface concepts whose dueAt has passed
 * as fresh problems — spaced problems, not flashcards. */
(function (global) {
  'use strict';

  var KEY = 'spark.ece101.v1';
  var DAY = 86400000;
  // interval ladder in days; index = mastery level
  var LADDER = [0, 1, 3, 7, 16, 35, 75];

  function now() { return Date.now(); }

  function blank() {
    return { units: {}, concepts: {}, lastUnit: null };
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (raw) return Object.assign(blank(), JSON.parse(raw));
    } catch (e) { /* file:// or private mode — fall through to memory */ }
    return blank();
  }

  var state = load();
  var mem = null; // in-memory fallback flag

  function persist() {
    try { global.localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { mem = state; }
  }

  function concept(id, label) {
    var c = state.concepts[id];
    if (!c) {
      c = state.concepts[id] = {
        id: id, label: label || id, level: 0,
        seenAt: now(), dueAt: now(), attempts: 0, struggles: 0, lastResult: null
      };
    }
    if (label) c.label = label;
    return c;
  }

  var Store = {
    DAY: DAY,
    state: function () { return state; },

    /* ---- units ---- */
    unit: function (id) { return state.units[id] || null; },
    isUnitDone: function (id) { return !!(state.units[id] && state.units[id].done); },
    touchUnit: function (id) { // mark "in progress / last opened"
      state.lastUnit = id;
      var u = state.units[id] || (state.units[id] = {});
      if (!u.openedAt) u.openedAt = now();
      persist();
    },
    completeUnit: function (id, conceptIds) {
      var u = state.units[id] || (state.units[id] = {});
      u.done = true; u.doneAt = now();
      (conceptIds || []).forEach(function (cid) { concept(cid); }); // register for spacing
      persist();
    },
    lastUnit: function () { return state.lastUnit; },

    /* ---- concepts / spacing ---- */
    seeConcept: function (id, label) { var c = concept(id, label); persist(); return c; },

    /* record an active-recall attempt. ok=true -> level up & schedule far out.
     * ok=false -> count a struggle, drop a level, schedule soon. */
    recordAttempt: function (id, ok, label) {
      var c = concept(id, label);
      c.attempts++;
      c.lastResult = ok ? 'ok' : 'struggled';
      if (ok) {
        c.level = Math.min(c.level + 1, LADDER.length - 1);
      } else {
        c.struggles++;
        c.level = Math.max(c.level - 1, 0);
      }
      var days = LADDER[c.level];
      // a fresh struggle should come back same/next session, not instantly
      c.dueAt = now() + (days === 0 ? Math.round(DAY * 0.4) : days * DAY);
      persist();
      return c;
    },

    /* concepts whose review is due (and have been attempted at least once) */
    dueConcepts: function () {
      var t = now(), out = [];
      Object.keys(state.concepts).forEach(function (k) {
        var c = state.concepts[k];
        if (c.attempts > 0 && c.dueAt <= t) out.push(c);
      });
      // most overdue first
      return out.sort(function (a, b) { return a.dueAt - b.dueAt; });
    },

    strugglingConcepts: function () {
      return Object.keys(state.concepts)
        .map(function (k) { return state.concepts[k]; })
        .filter(function (c) { return c.struggles > 0; })
        .sort(function (a, b) { return b.struggles - a.struggles; });
    },

    reset: function () { state = blank(); mem = null; persist(); }
  };

  global.Store = Store;
})(window);
