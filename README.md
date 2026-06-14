# ⚡ Spark — ECE 101 Lab

A single-page, fully client-side electronics course built around one rule:
**every concept ends in you generating something, not nodding along.**

## Run it

Either open `index.html` directly in a browser, or (recommended, so `localStorage`
progress always works) serve the folder:

```powershell
cd C:\Users\User\Engineering\electronics-lab
python -m http.server 8777
# then visit http://127.0.0.1:8777/
```

No build step, no dependencies, no network. Progress lives in your browser.

## How the pedagogy is enforced

The design principles aren't a style guide — they're the **block types** the
renderer understands. You can't write a passive unit, because the types interleave
struggle and generation by construction:

| Block | Principle it enforces |
|-------|-----------------------|
| `hook` | Problem-first — open with something broken or unexplained |
| `predict` | Struggle-then-reveal — answer blurred behind an "I've tried" gate |
| `derive` | Externalized working memory — named intermediates, step by step |
| `sim` | Make the invisible visible — live canvas with sliders |
| `recall` | Active recall — size / debug / predict, wired to spacing |
| `prose` | Theory **on demand only** — short, between the above |
| `summary` | "What you can now do" + marks the unit complete |

Concept tags on `predict`/`recall`/`sim` blocks feed a spaced-repetition engine
(`store.js`). Struggles resurface as **fresh problems** on the Review page, timed
to hit as memory fades — spaced problems, not flashcards.

## Add a unit (your curriculum drops straight in)

1. Copy `js/units/unit-01-week-01.js` — it's the worked template.
2. Give it the right `id` (`u<unit>w<week>`, zero-padded, e.g. `u03w04`), fill in
   `blocks`, and tag `concepts`.
3. Add one line to `index.html`:
   `<script src="js/units/unit-03-week-04.js"></script>`

The week's card in the curriculum map flips from "Coming soon" to "Ready"
automatically. The 20-week skeleton already exists in `js/curriculum.js`.

## Add a new simulation kind

Simulations are hand-written canvas physics (no charting lib — the point is to
think in circuits). Register a new kind in `js/sims.js`:

```js
Sims.register('rc-transient', function (mount, cfg, api) {
  // draw to a canvas, wire up sliders, call api.onGoal(true) when a
  // challenge is satisfied. Return { destroy(){...} } to clean up.
});
```

`Sims.plot()` is a ready-made x/y grapher for waveforms/scope traces.
`ohms-law-led` is the reference implementation.

## Files

```
index.html              shell + <script> manifest
css/style.css           all styling (dark, single-column, low-friction)
js/store.js             progress + spaced-repetition state (localStorage)
js/sims.js              simulation engine + shared helpers + ohms-law-led + plot()
js/sims/*.js            one file per extra sim kind (resistor-network, node-kcl, rc-transient)
js/blocks.js            block renderer (the pedagogy lives here)
js/curriculum.js        full 20-week skeleton
js/units/*.js           one file per built unit
js/app.js               router + home / unit reader / review views + spaced-problem bank
```

## Built so far

| Week | Unit | Sim |
|------|------|-----|
| 1 | Why did the LED explode? | `ohms-law-led` |
| 2 | Don't fry the pin: scaling a voltage | `resistor-network` (series/parallel toggle) |
| 3 | The junction Ohm's law can't solve | `node-kcl` (live KCL balance) |
| 4 | Why the flash needs a second to recharge | `rc-transient` (scope + τ marker) |
| 5 | The spark that shouldn't be there | `rl-transient` (coil current ramp) |
| 6 | How a capacitor passes AC but blocks DC | `ac-phasor` (rotating phasors → waveforms) |

That's **Units 1–3 complete** (6 of 20 weeks). Weeks 7–20 are scaffolded slots.

**Sim authoring note:** always render in your sim's `update()` (called on creation
and every slider change), not only in the rAF loop — rAF is paused in backgrounded
tabs, so a sim that paints only in `requestAnimationFrame` shows blank on first load.
Use rAF for *animation on top of* a correct static render.
