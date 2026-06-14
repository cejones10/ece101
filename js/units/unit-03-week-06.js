/* unit-03-week-06.js — Unit 3 / Week 6 — AC Circuits
 * (alternating current, frequency & phase, impedance, oscilloscopes). Hook: the
 * same capacitor "blocks DC but passes AC," and its current peaks before its
 * voltage — forcing reactance, impedance, and phase. Closes Unit 3. */
LAB.registerUnit({
  id: 'u03w06',
  unit: 3, week: 6,
  title: 'How a capacitor passes AC but blocks DC',
  subtitle: 'Alternating current · frequency & phase · reactance & impedance · scopes',
  estMinutes: 25,
  concepts: ['ac-basics', 'reactance', 'impedance', 'phase'],

  blocks: [
    {
      type: 'hook',
      title: 'A capacitor is a gap — no charge crosses it. Yet wire one in series with a speaker and music plays. Connect it to a battery and… nothing.',
      html:
        '<p>Same component, opposite behaviour depending on whether the signal is steady (DC) or wiggling (AC). And ' +
        'there’s a stranger twist: drive a cap with AC and the <em>current peaks a quarter-cycle before the voltage ' +
        'does</em> — effect before cause, almost. By the end of this bout you’ll explain both, with a single idea: ' +
        'a capacitor’s opposition to current depends on <strong>frequency</strong>, and it shifts the <strong>phase</strong>.</p>'
    },
    {
      type: 'predict',
      concept: 'phase', conceptLabel: 'current/voltage phase in a capacitor',
      prompt: 'Push a sine-wave voltage onto a capacitor. The current that flows — is it <b>in step</b> with the ' +
        'voltage, <b>ahead</b> of it, or <b>behind</b> it? (Hint: current is how fast charge is moving, ' +
        'I = C·dV/dt. When is a sine changing fastest?)',
      placeholder: 'ahead / behind / in step — and your reasoning from the rate of change…',
      reveal:
        '<p><strong>The current runs ahead — it leads the voltage by a quarter cycle (90°).</strong> Current is ' +
        '<code>I = C·dV/dt</code>, so it tracks the <em>slope</em> of the voltage, not its value. A sine’s slope is ' +
        'steepest as it crosses zero and flat at its peaks. So current is maximum when voltage is zero, and zero when ' +
        'voltage is at its peak — current’s waveform is the voltage’s shifted earlier by 90°. For DC, dV/dt = 0 once ' +
        'charged, so current stops entirely — that’s “blocks DC.” The faster the wiggle, the bigger dV/dt, the more ' +
        'current gets through — that’s “passes AC.”</p>'
    },
    {
      type: 'prose',
      tagline: 'Reactance & impedance, on demand',
      html:
        '<p>An <strong>AC</strong> signal is described by its amplitude, its <strong>frequency</strong> f (cycles per ' +
        'second, with angular frequency ω = 2πf), and its <strong>phase</strong> (where in the cycle it is). A ' +
        'capacitor’s opposition to AC current is its <strong>reactance</strong>:</p>' +
        '<p style="text-align:center"><code>Xc = 1 / (ωC)</code></p>' +
        '<p>High frequency → small Xc (passes easily); toward DC (f→0) → Xc→∞ (blocks). Reactance has units of ohms ' +
        'but, unlike a resistor, it stores energy instead of burning it, and it comes with that 90° phase shift.</p>' +
        '<p>Put a resistor and capacitor in series and you combine the in-phase R with the 90°-shifted Xc as ' +
        'perpendicular components — their total is the <strong>impedance</strong>:</p>' +
        '<p style="text-align:center"><code>|Z| = √(R² + Xc²)</code>,  phase  <code>φ = atan(Xc / R)</code></p>' +
        '<p>The current leads the source voltage by φ — somewhere between 0° (all resistor) and 90° (all capacitor).</p>'
    },
    {
      type: 'derive',
      title: 'A series RC at one frequency: R = 1 kΩ, C = 0.1 µF, f = 1.59 kHz',
      steps: [
        { label: 'Angular frequency', expr: 'ω = 2πf = 2π·1590', val: '≈ 10000 rad/s' },
        { label: 'Capacitive reactance', expr: 'Xc = 1/(ωC) = 1/(10⁴·10⁻⁷)', val: '≈ 1000 Ω',
          note: 'At this frequency Xc happens to equal R — that’s the special “corner” point.' },
        { label: 'Impedance magnitude', expr: '|Z| = √(R² + Xc²) = √(1000² + 1000²)', val: '≈ 1414 Ω',
          note: '√2 × R when Xc = R.' },
        { label: 'Phase: how far current leads voltage', expr: 'φ = atan(Xc/R) = atan(1)', val: '45°',
          note: 'The corner frequency f = 1/(2πRC) is exactly where Xc = R and φ = 45°. Below it the cap dominates; above it the resistor does.' },
      ]
    },
    {
      type: 'sim',
      kind: 'ac-phasor',
      concept: 'phase', conceptLabel: 'current/voltage phase in a capacitor',
      goal: 'Set the frequency so the current leads the source voltage by 45° (±3°) — the corner frequency, where Xc = R.',
      goalMet: 'That’s f = 1/(2πRC). Watch the phasors: the cyan current vector sits 45° ahead of the violet voltage.',
      config: { R: 1000, C: 0.1, fmin: 50, fmax: 5000, f0: 800, Vm: 5,
        goal: { target: 'phase', value: 45, tol: 3 } },
    },
    {
      type: 'prose',
      html: '<p class="muted">Drive the frequency slider to the extremes and watch the cyan current phasor: at high ' +
        'frequency it swings into step with the voltage and grows long (the cap is nearly a wire — resistive); at low ' +
        'frequency it shrinks and races 90° ahead (the cap is nearly an open — purely reactive). Phase and amplitude ' +
        'both fall straight out of how Xc compares to R.</p>'
    },
    {
      type: 'recall',
      mode: 'size',
      concept: 'reactance', conceptLabel: 'reactance & corner frequency',
      prompt: 'For a series RC with <b>R = 2 kΩ</b> and <b>C = 0.05 µF</b>, at what frequency does the capacitor’s ' +
        'reactance equal the resistance (the corner frequency, Xc = R)? (Enter in Hz, ±10%.)',
      placeholder: 'f in Hz',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter hertz.' };
        var f = 1 / (2 * Math.PI * 2000 * 0.05e-6); // ≈ 1592 Hz
        if (Math.abs(v - f) / f <= 0.12) return { ok: true, msg: '✓ ≈ 1.59 kHz. Set Xc = R: 1/(2πfC) = R → f = 1/(2πRC) = 1/(2π·2000·5×10⁻⁸).' };
        return { ok: false, msg: 'Set Xc = R and solve: 1/(2πfC) = R → f = 1/(2πRC). Watch C = 0.05 µF = 5×10⁻⁸ F.' };
      },
      solution: '<p>Xc = R means 1/(2πfC) = R, so f = 1/(2πRC) = 1/(2π·2000·0.05×10⁻⁶) ≈ <strong>1.59 kHz</strong>. ' +
        'This is the corner frequency — the hinge between “capacitor dominates” and “resistor dominates.”</p>'
    },
    {
      type: 'recall',
      mode: 'predict',
      concept: 'impedance', conceptLabel: 'impedance vs frequency (filtering)',
      prompt: 'In the series RC above, you take the OUTPUT across the resistor. A very <b>high-frequency</b> signal ' +
        'and a very <b>low-frequency</b> signal both come in at the same amplitude. Which one shows up bigger at the ' +
        'output, and what kind of filter does that make this?',
      solution:
        '<p>At <strong>high frequency</strong> Xc is tiny, so almost all the source voltage appears across R → the ' +
        'output is large. At <strong>low frequency</strong> Xc is huge, so most of the voltage is dropped across the ' +
        'capacitor and little reaches R → the output is small. Taking the output across the resistor therefore favours ' +
        'high frequencies: it’s a <strong>high-pass filter</strong>. (Swap the output to across the capacitor and you ' +
        'get the opposite — a low-pass filter, the same smoothing you saw in the RC unit.)</p>'
    },
    {
      type: 'prose',
      tagline: 'Seeing AC: the oscilloscope',
      html:
        '<p>An <strong>oscilloscope</strong> plots voltage versus time — exactly the moving traces in the sim. Put the ' +
        'source on one channel and the resistor voltage (a stand-in for current, since they’re in phase) on another, ' +
        'and the phase lead shows up directly as a horizontal shift between the two sines. Read the period off the ' +
        'time axis to get frequency (f = 1/T); measure the shift Δt between the same point on each wave to get phase ' +
        '(φ = 360°·Δt/T). The phasor picture and the scope picture are the same truth, drawn two ways.</p>'
    },
    {
      type: 'summary',
      html: '<p>AC turns a resistor’s single number into <em>impedance</em> — a magnitude <em>and</em> a phase that ' +
        'depend on frequency. One frequency-dependent reactance, Xc = 1/(ωC), explains blocking DC, passing AC, the ' +
        '90° lead, and why an RC circuit filters. That closes the time-dependent trilogy: capacitors, inductors, and ' +
        'the AC world they live in.</p>',
      can: [
        'Describe an AC signal by amplitude, frequency (ω = 2πf), and phase',
        'Compute capacitive reactance Xc = 1/(ωC) and explain “blocks DC, passes AC”',
        'Combine R and Xc into impedance |Z| = √(R²+Xc²) and phase φ = atan(Xc/R)',
        'Find the corner frequency f = 1/(2πRC) and reason about high-pass vs low-pass behaviour',
        'Read frequency and phase off a two-channel oscilloscope trace'
      ]
    },
  ]
});
