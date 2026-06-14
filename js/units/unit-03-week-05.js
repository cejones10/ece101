/* unit-03-week-05.js — Unit 3 / Week 5 — Inductors
 * (magnetic fields, electromagnetic induction, RL circuits, energy storage).
 * Hook: the spark that jumps when you break an inductive circuit — an inductor
 * refusing to let its current stop, the exact dual of the capacitor. */
LAB.registerUnit({
  id: 'u03w05',
  unit: 3, week: 5,
  title: 'The spark that shouldn’t be there',
  subtitle: 'Magnetic fields · induction · RL circuits · τ = L/R · energy',
  estMinutes: 25,
  concepts: ['magnetic-field', 'inductor-current', 'rl-time-constant', 'inductor-energy'],

  blocks: [
    {
      type: 'hook',
      title: 'Flip the switch off on a motor or relay and a blue spark jumps across the opening contacts — sometimes hot enough to pit the metal.',
      html:
        '<p>The supply is only a few volts. Where does a spark-jumping <em>hundreds</em> of volts come from, at the ' +
        'instant you try to <strong>stop</strong> the current? That spike is an inductor defending the one thing it ' +
        'refuses to give up: its current. By the end of this bout you’ll know why coils kick, how fast their current ' +
        'builds and fades, and why nearly every relay has a little diode bolted across it.</p>'
    },
    {
      type: 'predict',
      concept: 'inductor-current', conceptLabel: 'inductors resist current change',
      prompt: 'A coil is carrying a steady current. You yank the switch open, demanding the current stop ' +
        '<b>instantly</b>. What does the inductor do in response — and why a spark?',
      placeholder: 'what happens to the current, and where does the high voltage come from?…',
      reveal:
        '<p><strong>It fights the change with whatever voltage it takes.</strong> An inductor’s voltage is ' +
        '<code>V_L = L·(dI/dt)</code> — proportional to how fast its current changes. Forcing the current to zero ' +
        '“instantly” means dI/dt is enormous, so V_L spikes to a huge value, enough to <em>ionise the air gap</em> and ' +
        'keep current flowing as a spark. The coil is dumping the energy stored in its magnetic field, and it will ' +
        'find a path. This is the exact mirror of a capacitor: a cap resists sudden <em>voltage</em> change, an ' +
        'inductor resists sudden <em>current</em> change.</p>'
    },
    {
      type: 'prose',
      tagline: 'The coil, on demand',
      html:
        '<p>Run current through a coil of wire and it stores energy in a <strong>magnetic field</strong> threading the ' +
        'loops. Try to change that current and the field changes, and a changing magnetic field <em>induces</em> a ' +
        'voltage that opposes the change (Faraday + Lenz). That opposition is inductance L (henries):</p>' +
        '<p style="text-align:center"><code>V_L = L · dI/dt</code></p>' +
        '<p>It’s the dual of the capacitor at every turn:</p>' +
        '<p>• Capacitor: <code>I = C·dV/dt</code> — voltage can’t jump.<br>' +
        '• Inductor: <code>V = L·dI/dt</code> — current can’t jump.</p>' +
        '<p>Drive a coil through a resistor R and the current rises exponentially toward Imax = V_s/R, with time ' +
        'constant <strong>τ = L/R</strong>. (Note: divide by R, where the capacitor multiplied — duals again.)</p>'
    },
    {
      type: 'derive',
      title: 'Current build-up: 5 V supply, R = 50 Ω, L = 100 mH',
      steps: [
        { label: 'Final (steady-state) current — the coil is just wire to DC', expr: 'Imax = V_s/R = 5/50', val: '100 mA',
          note: 'Once current stops changing, dI/dt = 0, so the inductor drops no voltage — it’s a plain wire.' },
        { label: 'Time constant', expr: 'τ = L/R = 0.1/50', val: '2.0 ms',
          note: 'Henries: 100 mH = 0.1 H.' },
        { label: 'Current after one τ (63% of the way up)', expr: '0.63 × 100 mA', val: '≈ 63 mA' },
        { label: 'Energy stored in the field at full current', expr: 'E = ½·L·I² = ½·0.1·0.1²', val: '0.5 mJ',
          note: 'That parked energy is exactly what has to go *somewhere* when you open the switch — hence the spike.' },
      ]
    },
    {
      type: 'sim',
      kind: 'rl-transient',
      concept: 'rl-time-constant', conceptLabel: 'RL time constant τ = L/R',
      goal: 'Tune R and L until the time constant τ = L/R reads 2.0 ms (±0.2 ms). Watch the current ramp, not snap.',
      goalMet: 'τ = 2 ms. See how the current eases up to Imax instead of jumping — the coil won’t allow a jump.',
      config: { Vs: 5, R: 20, L: 20, Rmin: 5, Rmax: 500, Lmin: 1, Lmax: 200, periodMs: 12,
        goal: { target: 'tau', value: 0.002, tol: 0.0002 } },
    },
    {
      type: 'prose',
      html: '<p class="muted">Compare this directly to Week 4’s capacitor: there the <em>voltage</em> eased up an ' +
        'exponential; here it’s the <em>current</em>. Shrink τ and the current snaps to full each half-cycle; grow τ ' +
        'past the half-period and the current barely ripples — the coil is now <em>smoothing</em> the current, which ' +
        'is exactly why inductors sit in power supplies to hold current steady.</p>'
    },
    {
      type: 'recall',
      mode: 'size',
      concept: 'rl-time-constant', conceptLabel: 'RL time constant τ = L/R',
      prompt: 'You need an RL circuit with a time constant of <b>5 ms</b>, and the resistance in the loop is ' +
        '<b>100 Ω</b>. What inductance do you need? (Enter in mH, ±10%.)',
      placeholder: 'L in mH',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter millihenries.' };
        var L = 0.005 * 100 * 1e3; // τ·R = 0.5 H = 500 mH
        if (Math.abs(v - L) / L <= 0.12) return { ok: true, msg: '✓ 500 mH. τ = L/R → L = τ·R = 0.005 × 100 = 0.5 H = 500 mH.' };
        if (Math.abs(v - 0.05) / 0.05 < 0.3) return { ok: false, msg: 'You divided where the inductor multiplies. τ = L/R, so L = τ·R (not τ/R).' };
        return { ok: false, msg: 'For an inductor τ = L/R, so L = τ·R. Keep τ in seconds, R in ohms; convert H→mH at the end.' };
      },
      solution: '<p>τ = L/R → L = τ·R = 0.005 × 100 = 0.5 H = <strong>500 mH</strong>. (Contrast the capacitor, where ' +
        'τ = R·C and C = τ/R — the inductor multiplies by R where the capacitor divides.)</p>'
    },
    {
      type: 'recall',
      mode: 'predict',
      concept: 'inductor-current', conceptLabel: 'inductors resist current change',
      prompt: 'A relay coil is switched by a transistor. Engineers always wire a diode “backwards” across the coil ' +
        '(a flyback diode). Using what you now know, explain what would happen <i>without</i> it the moment the ' +
        'transistor turns off — and what the diode does instead.',
      solution:
        '<p>Without the diode: at turn-off the coil’s current is forced toward zero almost instantly, so ' +
        'V_L = L·dI/dt spikes to hundreds of volts with a polarity that piles on top of the supply — and that spike ' +
        'lands across the transistor, punching through and destroying it (the same spike that sparks bare contacts).</p>' +
        '<p>The flyback diode gives that current a gentle path: the moment the coil’s voltage reverses, the diode ' +
        'becomes forward-biased and lets the current keep circulating through the coil, decaying away as the field ' +
        'energy bleeds into the coil’s own resistance. The current ramps down (τ = L/R) instead of being violently ' +
        'stopped — no spike, no dead transistor.</p>'
    },
    {
      type: 'summary',
      html: '<p>Inductors are capacitors viewed in a mirror: they store energy in a magnetic field and refuse to let ' +
        'current change abruptly. One product, τ = L/R, sets how fast current builds and fades — and the energy ' +
        '½LI² parked in the field is what makes coils kick when you interrupt them.</p>',
      can: [
        'Explain V_L = L·dI/dt and why an inductor’s current can’t change instantly',
        'State the capacitor↔inductor duality (voltage↔current, C·dV/dt ↔ L·dI/dt, τ=RC ↔ τ=L/R)',
        'Compute τ = L/R and Imax = Vs/R, and size L or R to hit a target τ',
        'Explain inductive spikes and why a flyback diode protects switching circuits',
        'Find stored energy with E = ½L·I²'
      ]
    },
  ]
});
