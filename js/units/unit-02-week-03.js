/* unit-02-week-03.js — Unit 2 / Week 3 — Kirchhoff's Laws
 * (current law, voltage law, analysis techniques, multi-loop). Hook: a junction
 * fed by two different sources, where a single Ohm's law can't give the answer —
 * forcing KCL + the node-voltage method. */
LAB.registerUnit({
  id: 'u02w03',
  unit: 2, week: 3,
  title: 'The junction Ohm’s law can’t solve',
  subtitle: 'Kirchhoff’s current & voltage laws · node-voltage analysis',
  estMinutes: 25,
  concepts: ['kcl', 'kvl', 'node-voltage'],

  blocks: [
    {
      type: 'hook',
      title: 'Three resistors meet at one junction, pulled toward two different supply voltages. What voltage does the junction settle at?',
      html:
        '<p>There’s no single resistor you can point V = IR at — the junction’s voltage depends on a tug-of-war ' +
        'between every branch at once. Ohm’s law alone stalls here. You need the two laws that let you crack ' +
        '<em>any</em> circuit, no matter how tangled: Kirchhoff’s. By the end you’ll solve this node cold and ' +
        'watch its currents balance in real time.</p>'
    },
    {
      type: 'predict',
      concept: 'kcl', conceptLabel: "Kirchhoff's current law",
      prompt: 'Current flows <i>into</i> the junction through R1 and R2, and <i>out</i> through R3. Charge doesn’t ' +
        'pile up at a point in a wire. So what must be true about the three branch currents at that junction?',
      placeholder: 'state the relationship between the in and out currents…',
      reveal:
        '<p><strong>They sum to zero.</strong> Whatever flows in must flow out — current in = current out, or equivalently ' +
        'the signed sum of all currents at a node is exactly 0. That’s <strong>Kirchhoff’s Current Law (KCL)</strong>, ' +
        'and it’s just conservation of charge: a node can’t store charge, so the rates in and out must match every instant.</p>' +
        '<p>Its partner, <strong>Kirchhoff’s Voltage Law (KVL)</strong>, says the voltage drops around any closed loop ' +
        'sum to zero — you always return to the same potential you started from. Together they pin down every unknown.</p>'
    },
    {
      type: 'prose',
      tagline: 'The node-voltage move',
      html:
        '<p>Here’s the technique that turns KCL into an answer. Call the unknown junction voltage <code>Vx</code> ' +
        '(measured from ground). The current <em>into</em> the node through any resistor is just Ohm’s law across ' +
        'that resistor: <code>(V_source − Vx)/R</code>. Write that for every branch, set the sum to zero (KCL), and ' +
        'solve the one equation for Vx. One unknown, one equation — that’s the whole method for a single node.</p>'
    },
    {
      type: 'derive',
      title: 'Solving the junction: V1=9 V via R1, V2=0 V via R2, ground via R3 (all 1 kΩ)',
      steps: [
        { label: 'Current into node from branch 1 (Ohm’s law)', expr: 'I1 = (V1 − Vx)/R1 = (9 − Vx)/1000', val: 'A',
          note: 'Positive means it flows toward the node.' },
        { label: 'Current into node from branch 2', expr: 'I2 = (V2 − Vx)/R2 = (0 − Vx)/1000', val: 'A' },
        { label: 'Current into node from branch 3 (to ground)', expr: 'I3 = (0 − Vx)/R3 = (0 − Vx)/1000', val: 'A' },
        { label: 'KCL: all currents into the node sum to zero', expr: '(9 − Vx) + (−Vx) + (−Vx) = 0', val: '0',
          note: 'The 1/1000 factors out since every R is equal here.' },
        { label: 'Solve for the junction voltage', expr: '9 − 3·Vx = 0  →  Vx = 9/3', val: '3.0 V',
          note: 'And then I1 = 6 mA in, I2 = I3 = 3 mA out — sums to zero, as KCL promised.' },
      ]
    },
    {
      type: 'sim',
      kind: 'node-kcl',
      concept: 'node-voltage', conceptLabel: 'node-voltage method',
      goal: 'BALANCE the node: drive V2 negative until the junction sits at 0.0 V (so no current flows through R3).',
      goalMet: 'Balanced. With Vx = 0, the R3 branch carries nothing — the two sources exactly cancel at the node.',
      config: { V1: 9, V2: 0, R1: 1000, R2: 1000, R3: 1000,
        goal: { target: 'Vx', value: 0, tol: 0.12 } },
    },
    {
      type: 'prose',
      html: '<p class="muted">Watch the “Σ I at node” readout as you drag anything — it stays pinned at 0. You’re not ' +
        'forcing it; KCL forces it. The node voltage slides around to whatever value makes the currents balance. ' +
        'That’s the law doing the work for you.</p>'
    },
    {
      type: 'recall',
      mode: 'size',
      concept: 'kcl', conceptLabel: "Kirchhoff's current law",
      prompt: 'A node has four wires. Two carry current <i>in</i>: 30 mA and 10 mA. One carries <b>25 mA out</b>. ' +
        'What is the current in the fourth wire, and which way does it point? (Enter the magnitude in mA, ±5%.)',
      placeholder: 'mA',
      check: function (raw) {
        var v = parseFloat(String(raw).replace(/[^\d.]/g, ''));
        if (!isFinite(v)) return { ok: false, msg: 'Enter mA.' };
        if (Math.abs(v - 15) <= 1) return { ok: true, msg: '✓ 15 mA, flowing OUT. In = 40 mA, one branch takes 25 mA out, so the last carries the remaining 15 mA out to balance.' };
        return { ok: false, msg: 'Total in must equal total out. In = 30+10 = 40 mA; 25 mA already leaves…' };
      },
      solution: '<p>In = 30 + 10 = 40 mA. Out so far = 25 mA. To satisfy KCL (in = out), the fourth wire must carry ' +
        'the missing <strong>15 mA, outward</strong>.</p>'
    },
    {
      type: 'recall',
      mode: 'debug',
      concept: 'kvl', conceptLabel: "Kirchhoff's voltage law",
      prompt: 'KVL check. A single loop: a 12 V battery, then three resistors in series whose measured drops are ' +
        '5 V, 4 V, and an unreadable third. Without touching the circuit, what must the third drop be — and what ' +
        'goes wrong with your reasoning if the three measured drops added up to 13 V instead?',
      solution:
        '<p><strong>Third drop = 3 V.</strong> KVL: going around the loop, the rises must equal the drops — the 12 V ' +
        'the battery supplies is spent across the resistors: 12 = 5 + 4 + V₃ → V₃ = 3 V.</p>' +
        '<p>If your three drops summed to 13 V, KVL is violated — you can’t “gain” a volt going around a loop and ' +
        'return to the same point. So the reasoning isn’t wrong, the <em>measurement</em> is: a mis-set meter, a ' +
        'reversed probe (sign error), or an extra source in the loop you didn’t account for.</p>'
    },
    {
      type: 'summary',
      html: '<p>You met the two laws that, together, are enough to solve every linear circuit ever drawn. KCL is ' +
        'conservation of charge at a node; KVL is conservation of energy around a loop. The node-voltage method ' +
        'turns KCL into a single solvable equation.</p>',
      can: [
        'State KCL (currents at a node sum to zero) and KVL (drops around a loop sum to zero) and why each is true',
        'Set up and solve a one-node circuit with the node-voltage method',
        'Find a missing branch current from KCL or a missing voltage drop from KVL',
        'Recognise when a measurement violates Kirchhoff and must be the error, not the circuit'
      ]
    },
  ]
});
