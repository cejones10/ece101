/* unit-02-week-02.js — Unit 2 / Week 2 — Circuits & Ohm's Law
 * (circuit fundamentals, series & parallel, Ohm's law on networks, power).
 * Hook: scale a 9 V sensor down to a 3.3 V pin without frying it — the voltage
 * divider, which forces series reasoning and the divider rule. */
LAB.registerUnit({
  id: 'u02w02',
  unit: 2, week: 2,
  title: 'Don’t fry the pin: scaling a voltage',
  subtitle: 'Series & parallel · Ohm’s Law on networks · power',
  estMinutes: 25,
  concepts: ['series', 'parallel', 'voltage-divider', 'power'],

  blocks: [
    {
      type: 'hook',
      title: 'Your sensor swings 0–9 V. Your microcontroller pin maxes out at 3.3 V. Wire them together and the pin dies.',
      html:
        '<p>You can’t change the sensor and you can’t change the chip. You need a little circuit that takes 9 V in ' +
        'and hands back a faithful 3.3 V — using nothing but two resistors. By the end of this bout you’ll size that ' +
        'divider on sight, and know exactly how its two resistors share the voltage.</p>'
    },
    {
      type: 'predict',
      concept: 'voltage-divider', conceptLabel: 'voltage divider intuition',
      prompt: 'Put <b>two equal resistors in series</b> across a 9 V battery and probe the junction between them. ' +
        'What voltage do you read there — and why that value?',
      placeholder: 'a number, and your reasoning about why it splits that way…',
      reveal:
        '<p><strong>4.5 V — exactly half.</strong> In series, the <em>same current</em> flows through both resistors ' +
        '(there’s only one path). Each resistor’s voltage is I·R, so equal resistors drop equal voltage, and the ' +
        'junction sits halfway. Swap in unequal resistors and the split follows the ratio: the bigger resistor ' +
        'takes the bigger share. That’s the whole secret of the divider.</p>'
    },
    {
      type: 'prose',
      tagline: 'Series, in one breath',
      html:
        '<p>Components in <strong>series</strong> share a single current path. Two consequences fall out:</p>' +
        '<p>• <strong>Resistances add:</strong> R_total = R1 + R2. More stuff in the way → more total restriction.<br>' +
        '• <strong>Voltage divides</strong> in proportion to resistance. The junction between R1 (top) and R2 (bottom) ' +
        'sits at:</p>' +
        '<p style="text-align:center"><code>V_out = V_in · R2 / (R1 + R2)</code></p>' +
        '<p>That single formula is the voltage divider — one of the three or four things you’ll reach for constantly.</p>'
    },
    {
      type: 'derive',
      title: 'Scaling 9 V down to 3.3 V',
      steps: [
        { label: 'The ratio we need (output over input)', expr: 'V_out / V_in = 3.3 / 9', val: '0.367',
          note: 'So R2 must be 36.7% of the total resistance R1 + R2.' },
        { label: 'Pick a convenient total current to keep it simple', expr: 'choose R1 + R2 ≈ 27 kΩ', val: '27 kΩ',
          note: 'Big enough to barely load the sensor (microamps), small enough to ignore the pin’s leakage.' },
        { label: 'Bottom resistor sets the output', expr: 'R2 = 0.367 × 27 kΩ', val: '≈ 10 kΩ',
          note: 'Reach for a standard 10 kΩ.' },
        { label: 'Top resistor is the rest', expr: 'R1 = 27 kΩ − 10 kΩ', val: '≈ 17 kΩ',
          note: 'Nearest standard value 18 kΩ → V_out = 9·10/(18+10) = 3.21 V. Close enough; the pin lives.' },
      ]
    },
    {
      type: 'sim',
      kind: 'resistor-network',
      concept: 'voltage-divider', conceptLabel: 'voltage divider intuition',
      goal: 'In SERIES mode, tune R1 and R2 so R2 drops 3.3 V from the 9 V supply.',
      goalMet: 'That’s your divider. Note the ratio R2/(R1+R2) ≈ 0.37 — that’s what set the output.',
      config: { V0: 9, R1: 1000, R2: 1000, Rmin: 100, Rmax: 4700, Vmax: 12, mode: 'series',
        goal: { mode: 'series', target: 'V2', value: 3.3, tol: 0.2 } },
    },
    {
      type: 'prose',
      html: '<p class="muted">Now flip the sim to <b>Parallel</b> and watch what changes: both resistors see the ' +
        '<em>full</em> supply voltage, the total resistance drops <em>below</em> either one, and the current ' +
        'splits instead of the voltage. Series divides voltage; parallel divides current. Keep that mirror image ' +
        'in your head.</p>'
    },
    {
      type: 'recall',
      mode: 'size',
      concept: 'voltage-divider', conceptLabel: 'voltage divider intuition',
      prompt: 'A divider with <b>9 V in</b> and a fixed <b>R1 = 2 kΩ</b> on top. You want <b>5 V out</b> at the junction. ' +
        'What value of R2 gets you there? (ohms, ±10%)',
      placeholder: 'R2 in ohms',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter ohms.' };
        var target = 2000 * 5 / (9 - 5); // 5 = 9·R2/(2000+R2) -> R2 = 2500
        if (Math.abs(v - target) / target <= 0.12) return { ok: true, msg: '✓ 2.5 kΩ. 5 = 9·R2/(2000+R2) → 5(2000+R2)=9R2 → R2=2500 Ω.' };
        return { ok: false, msg: 'Set up 5 = 9·R2/(2000+R2) and solve for R2. (The output is the bottom resistor’s share.)' };
      },
      solution: '<p><strong>2.5 kΩ.</strong> V_out = V_in·R2/(R1+R2) → 5 = 9·R2/(2000+R2) → 5·(2000+R2) = 9·R2 → ' +
        '10000 = 4·R2 → R2 = 2500 Ω.</p>'
    },
    {
      type: 'prose',
      tagline: 'Parallel & power',
      html:
        '<p>Components in <strong>parallel</strong> share the same two nodes, so they all see the same voltage. ' +
        'Their <em>conductances</em> (1/R) add, so the combined resistance is <em>smaller</em> than the smallest ' +
        'branch: R_total = R1·R2/(R1+R2). Two equal resistors in parallel → half the resistance. (It’s why every ' +
        'outlet in your house is wired in parallel: each appliance gets the full 120 V, independent of the others.)</p>' +
        '<p>And the energy bill on all of this is <strong>power</strong>: P = V·I, equivalently P = I²·R = V²/R. ' +
        'In series the bigger resistor (bigger V) burns more; in parallel the smaller resistor (bigger I) burns more.</p>'
    },
    {
      type: 'recall',
      mode: 'predict',
      concept: 'parallel', conceptLabel: 'parallel resistance & power',
      prompt: 'Two resistors in parallel: <b>100 Ω</b> and <b>100 Ω</b>, across <b>5 V</b>. Give the combined ' +
        'resistance, and the total power the pair dissipates. (Enter the power in watts, ±10%.)',
      placeholder: 'total power in W',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter watts.' };
        var Rt = 50, P = 5 * 5 / Rt; // 0.5 W
        if (Math.abs(v - P) / P <= 0.12) return { ok: true, msg: '✓ R_total = 50 Ω; P = V²/R = 25/50 = 0.5 W (0.25 W each).' };
        if (Math.abs(v - 0.25) / 0.25 < 0.12) return { ok: false, msg: 'That’s one resistor’s share. The pair dissipates the total — double it.' };
        return { ok: false, msg: 'Combined R = 100·100/200 = 50 Ω, then P = V²/R.' };
      },
      solution: '<p>Combined R = 100·100/(100+100) = <strong>50 Ω</strong>. P = V²/R = 5²/50 = <strong>0.5 W</strong> ' +
        '(each resistor takes 0.25 W). Note parallel <em>lowered</em> the resistance, so the pair draws more current ' +
        'and burns more power than a single 100 Ω would.</p>'
    },
    {
      type: 'summary',
      html: '<p>You started with a pin about to die and built the circuit that saves it. Series and parallel are the ' +
        'two ways anything connects, and the divider rule is the workhorse that falls out of series + Ohm’s law.</p>',
      can: [
        'Compute total resistance for any series (add) or parallel (product-over-sum) pair',
        'Apply the voltage divider V_out = V_in·R2/(R1+R2) to scale a voltage on sight',
        'Explain why series divides voltage while parallel divides current — and which resistor runs hottest',
        'Find the power dissipated anywhere with P = VI = I²R = V²/R'
      ]
    },
  ]
});
