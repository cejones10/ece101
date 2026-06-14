/* unit-03-week-04.js — Unit 3 / Week 4 — Capacitors
 * (electric fields, charge storage, RC circuits, energy storage). Hook: the
 * visible-timescale charge/discharge — a flash recycling, an LED fading instead of
 * snapping off — which is the RC time constant made physical. */
LAB.registerUnit({
  id: 'u03w04',
  unit: 3, week: 4,
  title: 'Why the flash needs a second to recharge',
  subtitle: 'Charge storage · RC circuits · the time constant τ = RC · energy',
  estMinutes: 25,
  concepts: ['capacitance', 'time-constant', 'rc-charging', 'energy-storage'],

  blocks: [
    {
      type: 'hook',
      title: 'Cut power to a big power-LED and it doesn’t snap off — it fades over a moment. A camera flash makes you wait a second between shots.',
      html:
        '<p>Both are the same phenomenon: a <strong>capacitor</strong> charging and discharging through a resistance, ' +
        'on a timescale slow enough to <em>see</em>. Resistors and Ohm’s law are timeless — change the voltage and the ' +
        'current changes instantly. Capacitors put time into the circuit. By the end of this bout you’ll predict ' +
        '<em>how long</em> any charge or discharge takes, and read it straight off a scope trace you control.</p>'
    },
    {
      type: 'predict',
      concept: 'rc-charging', conceptLabel: 'RC charge/discharge shape',
      prompt: 'You connect a fully-charged capacitor across a resistor and let it dump its charge. Does the voltage ' +
        'fall <b>linearly</b> (a straight ramp to zero), <b>instantly</b>, or in some other shape? Sketch your guess ' +
        'in words.',
      placeholder: 'describe the voltage-vs-time shape you expect…',
      reveal:
        '<p><strong>An exponential decay</strong> — fast at first, then ever slower, approaching zero but never quite ' +
        'snapping to it. Here’s why: the current that drains the cap is V/R, so a <em>high</em> voltage drives a ' +
        '<em>big</em> draining current — it dumps fast early. But as the voltage falls, the draining current falls ' +
        'with it, so the last bit leaks away in slow motion. The pace is set by one number: <strong>τ = R·C</strong>, ' +
        'the time constant. One τ to fall to 37% (or charge to 63%); about 5τ to be done.</p>'
    },
    {
      type: 'prose',
      tagline: 'What a capacitor is, on demand',
      html:
        '<p>A capacitor is two conductive plates with a gap. Push charge onto one plate and it can’t cross the gap, so ' +
        'it <em>piles up</em>, creating a voltage between the plates: <code>Q = C·V</code>. The capacitance C (farads) ' +
        'is how much charge it holds per volt. Current is the <em>rate</em> charge moves, <code>I = dQ/dt = C·dV/dt</code> ' +
        '— so a capacitor’s voltage can’t jump instantly; it takes current and time to move charge.</p>' +
        '<p>Charge it through a resistor R from a supply V_s and the voltage obeys ' +
        '<code>dVc/dt = (V_s − Vc)/(R·C)</code>: the cap chases the supply, quickly when far away, slowly when close. ' +
        'Solve it and you get the exponential, governed entirely by <strong>τ = R·C</strong>.</p>'
    },
    {
      type: 'derive',
      title: 'Putting numbers on the flash: R = 200 Ω charging C = 5000 µF',
      steps: [
        { label: 'Time constant', expr: 'τ = R·C = 200 × 0.005', val: '1.0 s',
          note: 'Farads: 5000 µF = 0.005 F. That single second is why you wait between shots.' },
        { label: 'Charge to 63% of full', expr: 'after 1·τ', val: '~1.0 s' },
        { label: 'Practically full (99%+)', expr: 'after ~5·τ', val: '~5 s',
          note: 'Real flashes trade off: smaller τ recycles faster but stores less energy for the burst.' },
        { label: 'Energy parked in the cap at 300 V', expr: 'E = ½·C·V² = ½·0.005·300²', val: '225 J',
          note: 'Dumped in ~1 ms during the flash → ~200 kW of instantaneous power. Capacitors trade slow charge for fast release.' },
      ]
    },
    {
      type: 'sim',
      kind: 'rc-transient',
      concept: 'time-constant', conceptLabel: 'time constant τ = RC',
      goal: 'Tune R and C until the time constant τ = R·C reads 2.0 ms (±0.2 ms). Watch the τ→63% marker line up.',
      goalMet: 'τ = 2 ms locked in. Notice every R·C pair that multiplies to 2 ms gives the same curve.',
      config: { Vs: 5, R: 2000, C: 0.5, Rmin: 100, Rmax: 20000, Cmin: 0.01, Cmax: 5, periodMs: 12,
        goal: { target: 'tau', value: 0.002, tol: 0.0002 } },
    },
    {
      type: 'prose',
      html: '<p class="muted">Two things to provoke in that scope: (1) shrink τ until the cyan trace snaps to near-square ' +
        '— the cap fully charges and discharges each half-cycle. (2) Grow τ far past the half-period and the trace ' +
        'collapses to a small wobble around half the supply. That second regime <em>is</em> a low-pass filter / ' +
        'integrator — the cap is too slow to follow the fast edges and smooths them away. Same circuit, opposite uses, ' +
        'set entirely by τ versus the drive speed.</p>'
    },
    {
      type: 'recall',
      mode: 'size',
      concept: 'time-constant', conceptLabel: 'time constant τ = RC',
      prompt: 'You need an RC timing circuit with a time constant of <b>10 ms</b>, and you’ve already got a ' +
        '<b>10 kΩ</b> resistor in hand. What capacitor value do you pair with it? (Enter in µF, ±10%.)',
      placeholder: 'C in µF',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter microfarads.' };
        var C = 0.010 / 10000 * 1e6; // τ/R = 1e-6 F = 1 µF
        if (Math.abs(v - C) / C <= 0.12) return { ok: true, msg: '✓ 1 µF. C = τ/R = 0.010 s / 10000 Ω = 1×10⁻⁶ F = 1 µF.' };
        if (Math.abs(v - 100) / 100 < 0.2) return { ok: false, msg: 'Unit slip — that’s off by 100×. Keep τ in seconds and R in ohms: C comes out in farads, then convert to µF.' };
        return { ok: false, msg: 'C = τ/R. Use τ = 0.010 s and R = 10000 Ω; the answer in farads, then ×10⁶ for µF.' };
      },
      solution: '<p>τ = R·C → C = τ/R = 0.010 / 10 000 = 1×10⁻⁶ F = <strong>1 µF</strong>.</p>'
    },
    {
      type: 'recall',
      mode: 'predict',
      concept: 'rc-charging', conceptLabel: 'RC charge/discharge shape',
      prompt: 'A 1 kHz square wave (period 1 ms) drives an RC circuit whose τ = 5 ms. Describe the capacitor ' +
        'voltage waveform — its rough shape and its average level — then check yourself against the sim by setting ' +
        'a period near 1 ms with a large τ.',
      solution:
        '<p>τ (5 ms) is much larger than the half-period (0.5 ms), so the cap barely moves before the drive flips. ' +
        'You get a <strong>small triangle-ish ripple hovering around Vs/2</strong>, not a full swing — the cap is ' +
        'integrating the square wave and smoothing it toward its average. Shrink τ (or slow the drive) and the swing ' +
        'grows back toward the full square. This is exactly the “barely moves / low-pass” regime the sim flags.</p>'
    },
    {
      type: 'prose',
      tagline: 'Seeing it for real',
      html:
        '<p>On a bench you’d watch this on an <strong>oscilloscope</strong> — the instrument that plots voltage ' +
        'against time, exactly like the trace above. Probe across the capacitor, drive the input with a square wave ' +
        'from a function generator, and the charging exponential appears live. The time from an edge to the 63% level ' +
        'is one τ — you can read R·C straight off the screen. (We’ll go deep on scopes and AC in Week 6.)</p>'
    },
    {
      type: 'summary',
      html: '<p>Capacitors put <em>time</em> into circuits. One product, τ = R·C, tells you how long anything takes ' +
        'to charge, discharge, settle, or smooth — from a flash recycling to a filter knocking the edges off a signal.</p>',
      can: [
        'Explain charge storage (Q = CV) and why a capacitor’s voltage can’t change instantly',
        'Compute τ = R·C and use the 63%-at-1τ, 99%-at-5τ rules of thumb',
        'Size R or C to hit a target time constant',
        'Predict whether an RC circuit fully swings or acts as a smoothing low-pass, from τ vs the drive speed',
        'Find stored energy with E = ½CV²'
      ]
    },
  ]
});
