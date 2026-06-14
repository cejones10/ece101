/* unit-01-week-01.js — THE TEMPLATE UNIT, built end-to-end.
 *
 * Curriculum slot: Unit 1 / Week 1 — "Electricity & Electronic Systems"
 * (voltage, current, resistance, power, measurement tools).
 *
 * This file is the pattern every other unit copies. Notice the SHAPE:
 *   hook (a real problem) -> predict (struggle) -> short theory -> derive
 *   (named intermediates) -> SIM (the payoff) -> recall x N (generate, don't
 *   recognize) -> summary (mark complete). Theory only appears once the problem
 *   has created a reason to want it. Nothing is read passively for long before
 *   the learner has to produce something.
 */
LAB.registerUnit({
  id: 'u01w01',
  unit: 1, week: 1,
  title: 'Why did the LED explode?',
  subtitle: 'Electricity & electronic systems · voltage, current, resistance, power',
  estMinutes: 25,
  // concept tags drive the spacing engine
  concepts: ['voltage', 'current', 'resistance', 'ohms-law', 'power', 'resistor-sizing'],

  blocks: [
    /* 1 — PROBLEM FIRST -------------------------------------------------- */
    {
      type: 'hook',
      title: 'You connect an LED straight to a 9 V battery. It dies in under a second.',
      html:
        '<p>No smoke alarm, no warning — a tiny <em>pop</em> and the light-emitting diode you just ' +
        'bought is a dead piece of glass. Meanwhile the <strong>exact same LED</strong>, wired through ' +
        'one cheap resistor, glows happily for years.</p>' +
        '<p><strong>Your goal for the next ~25 minutes:</strong> understand what actually killed it, and ' +
        'walk away able to <em>size the resistor that saves any LED</em> — and predict how bright it’ll be ' +
        '<em>before</em> you connect anything.</p>'
    },

    /* 2 — PREDICT (struggle-then-reveal) -------------------------------- */
    {
      type: 'predict',
      concept: 'current', conceptLabel: 'current vs voltage',
      prompt: 'Before any theory — commit to a guess. What did the killing: too much <b>voltage</b> pushing on the LED, or too much <b>current</b> flowing through it? And why couldn’t the LED just "take what it needs"?',
      placeholder: 'e.g. "voltage, because 9 V is more than the LED wants" — or argue for current...',
      reveal:
        '<p><strong>It’s the current.</strong> An LED is a <em>current</em> device pretending to be a voltage ' +
        'victim. Once it turns on, the voltage across it barely moves — it pins itself near a fixed value ' +
        '(~2 V for a red LED) almost regardless of what you do. It physically cannot "take what it needs," ' +
        'because <em>nothing in the bare circuit limits how much current flows</em>.</p>' +
        '<p>So the leftover <code>9 − 2 = 7 V</code> has to push current through… essentially nothing. ' +
        'Huge current, the LED overheats, and it’s gone. The fix isn’t lowering voltage — it’s ' +
        '<strong>inserting something that limits current</strong>. That something is a resistor.</p>'
    },

    /* 3 — THEORY ON DEMAND (short, now that we want it) ----------------- */
    {
      type: 'prose',
      tagline: 'The three quantities — on demand',
      html:
        '<p>Three numbers describe every point in a circuit. The water analogy is rough but it builds the ' +
        'right reflex:</p>' +
        '<p>• <strong>Voltage (V)</strong> — electrical <em>pressure</em>, the push. Measured <em>across</em> ' +
        'two points (like pressure difference across a pipe). Volts.<br>' +
        '• <strong>Current (I)</strong> — the <em>flow</em>, how much charge passes per second. Measured ' +
        '<em>through</em> a wire (you break the circuit and insert the meter <em>in line</em>). Amps.<br>' +
        '• <strong>Resistance (R)</strong> — how much the path <em>restricts</em> flow. Ohms (Ω).</p>' +
        '<p>They’re locked together by one relationship you’ll use more than any other: <strong>V = I · R</strong>. ' +
        'Pressure equals flow times restriction. Rearranged: more restriction → less flow for the same push; ' +
        'remove all restriction → flow explodes. That’s the LED.</p>'
    },

    /* 4 — DERIVE (externalized working memory) -------------------------- */
    {
      type: 'derive',
      title: 'Sizing the rescue resistor (red LED, 9 V supply, aim for 15 mA)',
      steps: [
        { label: 'Voltage the LED holds onto (fixed by physics)', expr: 'V_led ≈ 2.0 V', val: '2.0 V',
          note: 'A red LED self-pins here once it conducts. Treat it as a constant for now.' },
        { label: 'Voltage left over for the resistor to absorb', expr: 'V_R = V_supply − V_led = 9 − 2', val: '7.0 V',
          note: 'Kirchhoff’s voltage law in miniature: the drops around the loop must add up to the supply.' },
        { label: 'Current we WANT through the LED (a safe, bright level)', expr: 'I = 15 mA = 0.015 A', val: '15 mA',
          note: 'Comfortably under the ~20–25 mA where most small LEDs die.' },
        { label: 'Solve Ohm’s law for the resistor that produces exactly that flow', expr: 'R = V_R / I = 7.0 / 0.015', val: '≈ 467 Ω',
          note: 'So you reach for the nearest standard value — a 470 Ω resistor. That single part is the whole fix.' },
      ]
    },

    /* 5 — THE SIM (the payoff; make the invisible visible) -------------- */
    {
      type: 'sim',
      kind: 'ohms-law-led',
      concept: 'resistor-sizing', conceptLabel: 'sizing a current-limiting resistor',
      goal: 'Drag the sliders to put ~15 mA through the LED at 9 V (without frying it).',
      goalMet: 'Nailed it — that’s the safe operating point. Notice the resistor you landed on.',
      config: { Vf: 2.0, Imax: 0.025, Vmax: 12, Rmin: 10, Rmax: 2000, V0: 9, R0: 1500, goalCurrent: 0.015, goalTol: 0.0015 },
    },
    {
      type: 'prose',
      html:
        '<p class="muted">Things to <em>feel</em> in that sim, not just read: slide R toward its minimum and watch ' +
        'the current (and the LED’s doom) skyrocket — that’s the bare-wire death in slow motion. Then hold R ' +
        'fixed and raise the supply: the operating point climbs the same straight I–V line. Current is what you ' +
        'actually control, and R is the knob that controls it.</p>'
    },

    /* 6 — RECALL: size it yourself (auto-checked) ----------------------- */
    {
      type: 'recall',
      mode: 'size',
      concept: 'resistor-sizing', conceptLabel: 'sizing a current-limiting resistor',
      prompt: 'New circuit: a <b>5 V</b> supply, the same red LED (≈2 V), and you want <b>10 mA</b> through it. ' +
        'What resistor do you need? (Enter a number in ohms — within ~10% is fine.)',
      placeholder: 'R in ohms',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter a number of ohms.' };
        var target = (5 - 2) / 0.010; // 300 Ω
        if (Math.abs(v - target) / target <= 0.12) return { ok: true, msg: '✓ ' + Math.round(v) + ' Ω — yes. V_R = 3 V, I = 10 mA, R = 3/0.01 = 300 Ω.' };
        if (Math.abs(v - 500) / 500 < 0.12) return { ok: false, msg: 'Close trap — that uses 5 V across R. But the LED eats 2 V first, so R only sees 3 V.' };
        return { ok: false, msg: 'Not quite. Hint: how many volts are left for the resistor after the LED takes ~2 V?' };
      },
      solution: '<p><strong>300 Ω.</strong> V across resistor = 5 − 2 = 3 V. Target current = 0.010 A. ' +
        'R = V/I = 3 / 0.010 = 300 Ω. (Nearest standard value: 330 Ω → a hair under 10 mA, perfectly safe.)</p>'
    },

    /* 7 — POWER (new topic, motivated by "the resistor gets warm") ------ */
    {
      type: 'prose',
      tagline: 'One more quantity: power',
      html:
        '<p>That resistor is absorbing 7 volts of push at 15 mA of flow. Where does that energy go? Heat. The rate ' +
        'is <strong>power: P = V · I</strong> (watts). For our rescue resistor: P = 7 V × 0.015 A ≈ <strong>0.1 W</strong>. ' +
        'A standard ¼-watt resistor shrugs that off. But undersize the resistor — or oversize the voltage — and the ' +
        'power climbs fast (it scales with current, which scales with voltage), until the resistor itself starts ' +
        'to cook. The sim tints the resistor red as its power rises; go back and provoke it.</p>'
    },

    /* 8 — RECALL: debug a broken circuit (self-graded) ------------------ */
    {
      type: 'recall',
      mode: 'debug',
      concept: 'ohms-law', conceptLabel: "Ohm's law reasoning",
      prompt: 'Debugging time. A friend’s LED circuit is <b>barely glowing</b>. They measure: 9 V supply, ' +
        'and <b>8.8 V across the resistor</b>. They used a 4.7 kΩ resistor "to be safe." ' +
        'Diagnose it: roughly what current is flowing, and what’s the one change that fixes the dimness?',
      solution:
        '<p><strong>Current ≈ 8.8 V / 4700 Ω ≈ 1.9 mA</strong> — way below a bright ~15 mA, hence the feeble glow. ' +
        'The resistor is simply too big: it’s restricting flow far more than needed. </p>' +
        '<p><strong>Fix:</strong> drop to roughly R = 7 V / 0.015 A ≈ 470 Ω. (Note the 8.8 V across R confirms the LED ' +
        'is holding its ~2 V drop and the supply minus LED ≈ what the resistor sees — the loop adds up.) ' +
        '“To be safe” over-restricted it; safety against burnout comes from staying under ~20 mA, not from piling on ohms.</p>'
    },

    /* 9 — MEASUREMENT TOOLS (tie back to what the sim showed) ----------- */
    {
      type: 'prose',
      tagline: 'How you’d see this on a real bench',
      html:
        '<p>Everything you read off the sim, a <strong>multimeter</strong> reads off real copper:</p>' +
        '<p>• <strong>Voltage</strong> — set to V, touch the two probes <em>across</em> the part (in parallel). ' +
        'You don’t break anything; you’re comparing pressure at two points.<br>' +
        '• <strong>Current</strong> — set to A, and you must <em>break the loop</em> and put the meter <em>in series</em>, ' +
        'so all the flow passes through it. (Forget and probe across a battery on the amps setting → you become the ' +
        'low-resistance path. Pop, like the LED.)<br>' +
        '• <strong>Resistance</strong> — set to Ω, measure a part <em>out</em> of the circuit, unpowered.</p>' +
        '<p>The reflex to build: <em>voltage is across, current is through.</em> It explains where the probes go every time.</p>'
    },

    /* 10 — SUMMARY + COMPLETE ------------------------------------------- */
    {
      type: 'summary',
      html: '<p>You opened with a dead LED and a mystery. You now have the core toolkit of <em>all</em> of electronics — ' +
        'voltage, current, resistance, power, and the one equation binding them — and you earned each piece by needing it.</p>',
      can: [
        'Explain why a bare LED on a battery destroys itself (unlimited current, not excess voltage)',
        'Use V = I · R fluently in any of its three rearrangements',
        'Size a current-limiting resistor for any LED + supply (V_R = V_supply − V_led, then R = V_R / I)',
        'Estimate the power a resistor dissipates and judge whether it’ll survive',
        'Decide where a multimeter’s probes go — across for voltage, in-line for current'
      ]
    },
  ]
});
