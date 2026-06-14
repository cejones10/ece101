/* curriculum.js — the full ECE 101 skeleton (your syllabus, verbatim structure).
 * Each week is a STUB until a unit file registers real content for it via
 * LAB.registerUnit({...}). Drop a new unit file in js/units/, add a <script> line
 * in index.html, and it lights up automatically. */
(function (global) {
  'use strict';

  var LAB = global.LAB = { units: {}, registerUnit: null };

  // unit id convention: u<unit>w<week>, zero-padded
  function id(u, w) { return 'u' + String(u).padStart(2, '0') + 'w' + String(w).padStart(2, '0'); }

  // [unitNumber, unitTitle, [ [week, weekTitle, [topics...] ], ... ] ]
  var SYLLABUS = [
    [1, 'What Is Electronics?', [
      [1, 'Electricity & Electronic Systems', ['What electronics is', 'History', 'Voltage, current, resistance, power', 'Measurement tools']],
    ]],
    [2, 'Basic Circuit Theory', [
      [2, "Circuits & Ohm's Law", ['Circuit fundamentals', 'Series & parallel', "Ohm's Law", 'Power in circuits']],
      [3, "Kirchhoff's Laws", ['Current & voltage laws', 'Analysis techniques', 'Multi-loop circuits']],
    ]],
    [3, 'Time-Dependent Circuits', [
      [4, 'Capacitors', ['Electric fields', 'Charge storage', 'RC circuits', 'Energy storage']],
      [5, 'Inductors', ['Magnetic fields', 'Induction', 'RL circuits', 'Energy storage']],
      [6, 'AC Circuits', ['Alternating current', 'Frequency & phase', 'Impedance', 'Oscilloscopes']],
    ]],
    [4, 'Semiconductor Physics', [
      [7, 'Inside Silicon', ['Atomic structure', 'Energy bands', 'Conductors/insulators/semis', 'Doping']],
      [8, 'The PN Junction', ['Diodes', 'LEDs', 'Solar cells', 'I–V characteristics']],
    ]],
    [5, 'The Transistor Revolution', [
      [9, 'Bipolar Junction Transistors', ['BJT operation', 'Current amplification', 'Switching']],
      [10, 'MOSFETs', ['Field-effect transistors', 'CMOS foundations', 'Digital switching']],
    ]],
    [6, 'Analog Electronics', [
      [11, 'Amplifiers', ['Signal amplification', 'Gain', 'Transistor amplifiers']],
      [12, 'Operational Amplifiers', ['Op-amp fundamentals', 'Feedback', 'Common circuits']],
    ]],
    [7, 'Digital Electronics', [
      [13, 'Logic Gates', ['Binary numbers', 'Boolean algebra', 'Combinational logic']],
      [14, 'Memory & Computation', ['Flip-flops', 'Registers', 'Counters', 'State machines']],
    ]],
    [8, 'Signals & Communication', [
      [15, 'Signals', ['Analog & digital', 'Noise', 'Bandwidth', 'Signal analysis']],
      [16, 'Communication Systems', ['Modulation', 'Demodulation', 'Radio', 'Wireless']],
    ]],
    [9, 'Sensors & Embedded Systems', [
      [17, 'Electronic Sensors', ['Light', 'Temperature', 'Accelerometers', 'Microphones']],
      [18, 'Embedded Systems', ['Microcontrollers', 'ADCs & DACs', 'HW–SW interaction']],
    ]],
    [10, 'Integrated Circuits & Modern Electronics', [
      [19, 'How Chips Are Made', ['Photolithography', 'CMOS manufacturing', 'ICs']],
      [20, 'The Future of Electronics', ['Quantum devices', 'Photonics', 'Neuromorphic', 'Emerging tech']],
    ]],
  ];

  // Flatten into an ordered list of week entries the app can render.
  var weeks = [];
  SYLLABUS.forEach(function (unit) {
    unit[2].forEach(function (w) {
      weeks.push({
        id: id(unit[0], w[0]),
        unitNum: unit[0], unitTitle: unit[1],
        week: w[0], title: w[1], topics: w[2],
        ready: false // flipped true when a unit file registers
      });
    });
  });

  LAB.syllabus = SYLLABUS;
  LAB.weeks = weeks;
  LAB.weekById = function (wid) { return weeks.find(function (w) { return w.id === wid; }); };

  // unit files call this to attach real content to a week slot
  LAB.registerUnit = function (data) {
    LAB.units[data.id] = data;
    var wk = LAB.weekById(data.id);
    if (wk) { wk.ready = true; if (data.title) wk.builtTitle = data.title; }
  };
})(window);
