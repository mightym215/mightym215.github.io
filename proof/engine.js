// Proof planning engine. Pure functions, no DOM, so everything here is unit tested.
// Time is measured in 15 minute slots counted from a "start" Date.

export const SLOT = 15;
const slots = (min) => Math.max(1, Math.round(min / SLOT));

/**
 * How fast dough ferments compared with a 75F kitchen.
 * Q10 model: speed multiplies by Q10 for every 10C of warmth. It is a kitchen
 * estimate, not lab data, so the app always tells you to watch the dough too.
 */
export const Q10 = 2.4;
export function fermentRate(tempF) {
  const c = ((Math.min(95, Math.max(55, tempF)) - 32) * 5) / 9;
  const ref = ((75 - 32) * 5) / 9;
  return Math.pow(Q10, (c - ref) / 10);
}

// gap = the wait before a step, measured from the end of the step before it.
// lo..hi is the range with no penalty. min and max are the hard limits.
const gap = (label, place, min, lo, hi, max) => ({
  label, place,
  min: slots(min), lo: slots(lo), hi: slots(hi), max: slots(max),
});
const exact = (label, place, min) => gap(label, place, min, min, min, min);
const step = (id, name, mins, note, g = null) => ({ id, name, len: mins === 0 ? 0 : slots(mins), note, gap: g });

export const RECIPES = {
  sourdough: {
    name: 'Sourdough',
    unit: ['loaf', 'loaves'],
    base: 450,
    parts: [
      ['Bread flour', 1], ['Water', 0.72], ['Ripe starter', 0.2], ['Salt', 0.02],
    ],
    steps(rate, cold) {
      const bulk = 300 / rate;
      const afterFolds = (m) => Math.max(15, bulk * m - 135);
      return [
        step('feed', 'Feed the starter', 15, 'Mix 1 part starter with 2 parts flour and 2 parts water.'),
        step('mix', 'Mix the dough', 15, 'Combine everything until no dry flour is left.',
          gap('Starter wakes up', 'jar', 240 / rate, 285 / rate, 345 / rate, 450 / rate)),
        ...[1, 2, 3].map((n) => step(`fold${n}`, `Stretch and fold ${n} of 3`, 15,
          'Wet your hand, pull each side up and over. Takes about 5 minutes.',
          gap('Dough rests', 'bowl', 30, 30, 30, 45))),
        step('shape', 'Shape it', 30, 'Tighten it into a ball and set it in a floured basket.',
          gap('Bulk rise', 'bowl', afterFolds(0.85), afterFolds(0.95), afterFolds(1.05), afterFolds(1.25))),
        step('preheat', 'Preheat the oven', 15, 'Set it to 475\u00B0F with the Dutch oven inside.',
          cold ? gap('Slow proof in the fridge', 'fridge', 480, 600, 1440, 2880)
               : gap('Final proof', 'basket', 85 / rate, 105 / rate, 135 / rate, 180 / rate)),
        step('bake', 'Bake', 45, 'Score the top. 20 minutes with the lid on, 25 with it off.',
          exact('Oven heats up', cold ? 'fridge' : 'basket', 30)),
        step('ready', 'Slice it', 0, 'Let it cool first or the middle turns gummy.',
          gap('Cooling', 'rack', 60, 60, 300, 720)),
      ];
    },
  },
  focaccia: {
    name: 'Focaccia',
    unit: ['pan', 'pans'],
    base: 500,
    parts: [
      ['Bread flour', 1], ['Water', 0.8], ['Olive oil', 0.11], ['Salt', 0.02], ['Instant yeast', 0.004],
    ],
    steps(rate, cold) {
      return [
        step('mix', 'Mix the dough', 15, 'Stir until shaggy. It is supposed to be sticky.'),
        ...[1, 2].map((n) => step(`fold${n}`, `Stretch and fold ${n} of 2`, 15,
          'Oil your hand, pull each side up and over.',
          gap('Dough rests', 'bowl', 30, 30, 30, 45))),
        step('pan', 'Move it to the pan', 15, 'Oil the pan well and let the dough relax into it.',
          cold ? gap('Slow rise in the fridge', 'fridge', 720, 960, 2880, 4320)
               : gap('First rise', 'bowl', 125 / rate, 150 / rate, 195 / rate, 270 / rate)),
        step('dimple', 'Dimple and top it', 15, 'Preheat to 450\u00B0F, add oil, then press your fingers all the way down.',
          cold ? gap('Pan proof', 'pan', 130 / rate, 160 / rate, 210 / rate, 280 / rate)
               : gap('Pan proof', 'pan', 85 / rate, 105 / rate, 140 / rate, 200 / rate)),
        step('bake', 'Bake', 30, 'Pull it when the edges are deep gold.', exact('Oven heats up', 'pan', 15)),
        step('ready', 'Eat it', 0, 'Best while it is still a little warm.',
          gap('Cooling', 'rack', 15, 15, 120, 480)),
      ];
    },
  },
};

export function ingredients(recipeId, count) {
  const r = RECIPES[recipeId];
  return r.parts.map(([name, pct]) => {
    const g = r.base * pct * count;
    return { name, pct, grams: g < 10 ? Math.round(g * 10) / 10 : Math.round(g) };
  });
}

/** 0 inside the comfy range, climbing to 1 at the hard limit. */
export function stretchCost(g, wait) {
  if (g >= wait.lo && g <= wait.hi) return 0;
  const room = g < wait.lo ? wait.lo - wait.min : wait.max - wait.hi;
  const off = g < wait.lo ? wait.lo - g : g - wait.hi;
  return room === 0 ? 0 : (off / room) ** 2;
}

/**
 * Finds the cheapest plan that ends exactly at `target` and never needs your
 * hands while you are busy. Dynamic programming over (step, start slot):
 * best[i][t] is the lowest cost of starting step i at slot t.
 * @param busy array of booleans, one per slot. true means you are not available.
 */
export function solve(steps, busy, target) {
  const n = target + 1;
  const blocked = new Int32Array(n + 1);
  for (let t = 0; t < n; t++) blocked[t + 1] = blocked[t] + (busy[t] ? 1 : 0);
  const free = (t, len) => t >= 0 && t + len <= n && blocked[t + len] - blocked[t] === 0;

  const best = steps.map(() => new Float64Array(n).fill(Infinity));
  const from = steps.map(() => new Int32Array(n).fill(-1));

  // A later start is a tiny bit better, so you never begin earlier than you need to.
  for (let t = 0; t < n; t++) if (free(t, steps[0].len)) best[0][t] = (target - t) * 1e-5;

  for (let i = 1; i < steps.length; i++) {
    const { gap: w, len } = steps[i];
    const prevLen = steps[i - 1].len;
    for (let t = 0; t < n; t++) {
      if (len > 0 && !free(t, len)) continue;
      for (let g = w.min; g <= w.max; g++) {
        const p = t - g - prevLen;
        if (p < 0) break;
        const c = best[i - 1][p] + stretchCost(g, w);
        if (c < best[i][t]) { best[i][t] = c; from[i][t] = p; }
      }
    }
  }

  const last = steps.length - 1;
  if (!Number.isFinite(best[last][target])) return null;
  const at = Array(steps.length);
  at[last] = target;
  for (let i = last; i > 0; i--) at[i - 1] = from[i][at[i]];
  return { cost: best[last][target], at };
}

/** Builds the busy array from a weekly class grid plus sleep hours. */
export function busySlots(start, count, week, sleep) {
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const d = new Date(start.getTime());
    d.setMinutes(d.getMinutes() + i * SLOT);
    const h = d.getHours();
    const asleep = sleep.from === sleep.to ? false
      : sleep.from > sleep.to ? h >= sleep.from || h < sleep.to
      : h >= sleep.from && h < sleep.to;
    out[i] = asleep || week.has(`${d.getDay()}-${h}`);
  }
  return out;
}

export function roundUp(date) {
  const d = new Date(date.getTime());
  const over = (d.getMinutes() * 60 + d.getSeconds()) % (SLOT * 60);
  if (over || d.getMilliseconds()) d.setSeconds(d.getSeconds() + SLOT * 60 - over, 0);
  return d;
}

export const slotOf = (start, date) => Math.round((date - start) / (SLOT * 60000));

/**
 * The whole job: try the counter and the fridge, keep whichever bends the dough
 * least. If nothing fits, look ahead for the first time that does.
 */
export function plan({ recipe, tempF, start, target, week, sleep, proof = 'auto', lookahead = 192 }) {
  const rate = fermentRate(tempF);
  const goal = slotOf(start, target);
  const modes = proof === 'auto' ? [false, true] : [proof === 'cold'];
  const options = modes.map((cold) => ({ cold, steps: RECIPES[recipe].steps(rate, cold) }));
  const busy = busySlots(start, Math.max(goal, 0) + lookahead + 2, week, sleep);

  const attempt = (g) => {
    let win = null;
    for (const o of options) {
      const s = solve(o.steps, busy, g);
      if (s && (!win || s.cost < win.cost - 1e-9)) win = { ...o, ...s };
    }
    return win;
  };

  const hit = goal > 0 ? attempt(goal) : null;
  if (hit) return { ok: true, rate, ...describe(hit, start) };

  for (let g = Math.max(goal, 0) + 1; g <= Math.max(goal, 0) + lookahead; g++) {
    // Only suggest times when you would be awake and around to eat it.
    if (busy[g]) continue;
    if (attempt(g)) return { ok: false, rate, next: at(start, g) };
  }
  return { ok: false, rate, next: null };
}

const at = (start, slot) => {
  const d = new Date(start.getTime());
  d.setMinutes(d.getMinutes() + slot * SLOT);
  return d;
};

function describe(win, start) {
  const events = win.steps.map((s, i) => ({
    id: s.id, name: s.name, note: s.note,
    start: at(start, win.at[i]), end: at(start, win.at[i] + s.len),
    slot: win.at[i], len: s.len,
  }));
  const waits = win.steps.slice(1).map((s, i) => {
    const g = win.at[i + 1] - win.at[i] - win.steps[i].len;
    return {
      label: s.gap.label, place: s.gap.place, before: s.id,
      slot: win.at[i] + win.steps[i].len, len: g,
      start: events[i].end, end: events[i + 1].start,
      stretch: stretchCost(g, s.gap),
    };
  });
  const handsOn = win.steps.reduce((m, s) => m + s.len, 0) * SLOT;
  return { cold: win.cold, cost: win.cost, events, waits, handsOn };
}

/** Calendar file so the plan lands on your phone with reminders. */
export function toICS(events, recipeName) {
  const p = (n) => String(n).padStart(2, '0');
  const f = (d) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const stamp = new Date(events[0].start).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const esc = (s) => s.replace(/([\\;,])/g, '\\$1');
  const body = events.flatMap((e) => [
    'BEGIN:VEVENT',
    `UID:${e.id}-${f(e.start)}@proof`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${f(e.start)}`,
    `DTEND:${f(e.len ? e.end : new Date(e.start.getTime() + SLOT * 60000))}`,
    `SUMMARY:${esc(`${recipeName}: ${e.name}`)}`,
    `DESCRIPTION:${esc(e.note)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', `DESCRIPTION:${esc(e.name)}`, 'END:VALARM',
    'END:VEVENT',
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Proof//Bread planner//EN', ...body, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

/** What the dough looks like at any slot. Drives the animation. */
export function doughAt(result, slot) {
  const { events, waits } = result;
  const first = events[0].slot;
  const s = Math.max(first, Math.min(slot, events.at(-1).slot));
  if (s >= events.at(-1).slot) return { place: 'rack', label: events.at(-1).name, busy: false, progress: 1, rise: 1, done: true };
  const e = events.find((x) => s >= x.slot && s < x.slot + x.len);
  if (e) {
    const i = events.indexOf(e);
    const place = e.id === 'bake' ? 'oven' : i === 0 ? (e.id === 'feed' ? 'jar' : 'bowl') : waits[i - 1].place === 'jar' ? 'bowl' : waits[i - 1].place;
    const p = (s - e.slot) / e.len;
    return { place, label: e.name, busy: true, progress: p, rise: e.id === 'bake' ? 0.75 + 0.25 * p : riseBefore(result, e.slot), done: false };
  }
  const w = waits.find((x) => s >= x.slot && s < x.slot + x.len);
  const p = (s - w.slot) / w.len;
  return { place: w.place, label: w.label, busy: false, progress: p, rise: riseBefore(result, s), done: false };
}

const RISERS = { jar: 1, bowl: 1, basket: 0.55, fridge: 0.55, pan: 0.6 };
function riseBefore({ waits }, s) {
  // Volume grows through each container's waits, then resets when it moves on.
  const now = [...waits].reverse().find((w) => w.slot <= s);
  if (!now) return 0.05;
  if (now.place === 'rack') return 1;
  const group = waits.filter((w) => w.place === now.place);
  const total = group.reduce((m, w) => m + w.len, 0);
  const done = group.reduce((m, w) => m + Math.max(0, Math.min(w.len, s - w.slot)), 0);
  const x = done / total;
  const eased = x * x * (3 - 2 * x);
  const base = now.place === 'jar' || now.place === 'bowl' ? 0.08 : 0.35;
  return base + (1 - base) * eased * (RISERS[now.place] ?? 1);
}
