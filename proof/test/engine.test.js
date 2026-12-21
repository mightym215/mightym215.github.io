import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOT, RECIPES, fermentRate, ingredients, solve, stretchCost, busySlots, roundUp, plan, toICS, doughAt } from '../engine.js';

const start = new Date(2027, 0, 11, 8, 0); // a Monday
const hours = (h) => new Date(start.getTime() + h * 3600e3);
const sleep = { from: 23, to: 7 };
const base = { recipe: 'sourdough', tempF: 72, start, week: new Set(), sleep };

test('75F is the baseline and warmer is faster', () => {
  assert.equal(fermentRate(75), 1);
  assert.ok(fermentRate(85) > fermentRate(75));
  assert.ok(fermentRate(65) < fermentRate(75));
  assert.ok(Math.abs(fermentRate(75 + 18) - 2.4) < 1e-9, '18F is 10C, so speed changes by exactly Q10');
});

test('silly temperatures are clamped', () => {
  assert.equal(fermentRate(500), fermentRate(95));
  assert.equal(fermentRate(-40), fermentRate(55));
});

test('ingredients scale with the count', () => {
  const one = ingredients('sourdough', 1), three = ingredients('sourdough', 3);
  assert.equal(one[0].grams, 450);
  assert.equal(three[0].grams, 1350);
  assert.equal(one[3].grams, 9);
});

test('stretch cost is zero in the comfy range and 1 at the limits', () => {
  const w = { min: 4, lo: 8, hi: 12, max: 20 };
  assert.equal(stretchCost(8, w), 0);
  assert.equal(stretchCost(12, w), 0);
  assert.equal(stretchCost(4, w), 1);
  assert.equal(stretchCost(20, w), 1);
  assert.equal(stretchCost(16, w), 0.25);
});

test('every recipe has sane limits at every temperature', () => {
  for (const id of Object.keys(RECIPES)) for (let f = 55; f <= 95; f++) for (const cold of [true, false]) {
    for (const s of RECIPES[id].steps(fermentRate(f), cold)) {
      if (!s.gap) continue;
      const { min, lo, hi, max } = s.gap;
      assert.ok(min >= 1 && min <= lo && lo <= hi && hi <= max, `${id} ${s.id} at ${f}F`);
    }
  }
});

function check(result, opts) {
  const { events, waits } = result;
  assert.equal(events.at(-1).start.getTime(), opts.target.getTime(), 'ends when you asked');
  assert.ok(events[0].start >= opts.start, 'never starts in the past');
  const count = events.at(-1).slot + 1;
  const busy = busySlots(opts.start, count, opts.week, opts.sleep);
  for (const e of events) for (let i = 0; i < e.len; i++) assert.equal(busy[e.slot + i], false, `${e.name} lands in busy time`);
  const steps = RECIPES[opts.recipe].steps(fermentRate(opts.tempF), result.cold);
  waits.forEach((w, i) => {
    const g = steps[i + 1].gap;
    assert.ok(w.len >= g.min && w.len <= g.max, `${w.label} is out of range`);
    assert.equal(w.slot, events[i].slot + events[i].len, 'no holes in the timeline');
  });
}

test('an open week gives an easy plan', () => {
  const opts = { ...base, target: hours(58) };
  const r = plan(opts);
  assert.ok(r.ok);
  check(r, opts);
  assert.ok(r.cost < 0.1);
});

test('plans respect classes for both breads across many weeks', () => {
  let solved = 0;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 120; k++) {
    const week = new Set();
    for (let d = 0; d < 7; d++) for (let h = 8; h < 21; h++) if (rnd() < 0.35) week.add(`${d}-${h}`);
    const opts = { ...base, week, recipe: k % 2 ? 'sourdough' : 'focaccia', tempF: 64 + (k % 20), target: hours(30 + (k % 40)) };
    const r = plan(opts);
    if (r.ok) { solved++; check(r, opts); }
  }
  assert.ok(solved > 40, `only solved ${solved}`);
});

test('the solver matches brute force on small problems', () => {
  let seed = 99;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let k = 0; k < 200; k++) {
    const steps = Array.from({ length: 4 }, (_, i) => {
      const min = 1 + rnd(2), lo = min + rnd(2), hi = lo + rnd(2), max = hi + rnd(3);
      return { len: 1 + rnd(2), gap: i ? { min, lo, hi, max } : null };
    });
    const target = 18, busy = Array.from({ length: target + 3 }, () => rnd(4) === 0);
    const free = (t, l) => { for (let i = 0; i < l; i++) if (t + i > target || busy[t + i]) return false; return true; };
    let best = Infinity;
    const walk = (i, t, c) => {
      if (t < 0 || t > target || !free(t, steps[i].len)) return;
      if (i === steps.length - 1) { if (t === target) best = Math.min(best, c); return; }
      const w = steps[i + 1].gap;
      for (let g = w.min; g <= w.max; g++) walk(i + 1, t + steps[i].len + g, c + stretchCost(g, w));
    };
    for (let t = 0; t <= target; t++) walk(0, t, (target - t) * 1e-5);
    const got = solve(steps, busy, target);
    if (best === Infinity) assert.equal(got, null);
    else assert.ok(Math.abs(got.cost - best) < 1e-9, `case ${k}: ${got?.cost} vs ${best}`);
  }
});

test('an impossible time suggests one that works', () => {
  const r = plan({ ...base, target: hours(5) });
  assert.equal(r.ok, false);
  assert.ok(r.next > hours(5));
  const again = plan({ ...base, target: r.next });
  assert.ok(again.ok);
});

test('a fully booked week says so instead of guessing', () => {
  const week = new Set();
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) week.add(`${d}-${h}`);
  const r = plan({ ...base, week, target: hours(40) });
  assert.deepEqual([r.ok, r.next], [false, null]);
});

test('forcing the counter or the fridge is respected', () => {
  assert.equal(plan({ ...base, target: hours(58), proof: 'cold' }).cold, true);
  assert.equal(plan({ ...base, target: hours(34), proof: 'counter' }).cold, false);
});

test('sleep that crosses midnight blocks the right hours', () => {
  const b = busySlots(start, 96, new Set(), sleep);
  assert.equal(b[0], false);
  assert.equal(b[(22.75 - 8) * 4], false);
  assert.equal(b[(23 - 8) * 4], true);
  assert.equal(b[(24 + 6.75 - 8) * 4], true);
  assert.equal(b[(24 + 7 - 8) * 4], false);
});

test('rounding up lands on a quarter hour and never goes back', () => {
  const d = roundUp(new Date(2027, 0, 11, 8, 1, 5, 20));
  assert.equal(d.getTime(), new Date(2027, 0, 11, 8, 15).getTime());
  assert.equal(roundUp(start).getTime(), start.getTime());
});

test('calendar file has one event per step', () => {
  const r = plan({ ...base, target: hours(58) });
  const ics = toICS(r.events, 'Sourdough');
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, r.events.length);
  assert.ok(ics.includes('\r\n'));
  assert.ok(ics.split('\r\n').every((l) => !l.includes('undefined')));
});

test('the dough always has a valid look and finishes done', () => {
  for (const recipe of ['sourdough', 'focaccia']) {
    const r = plan({ ...base, recipe, target: hours(58) });
    for (let s = r.events[0].slot; s <= r.events.at(-1).slot; s++) {
      const d = doughAt(r, s);
      assert.ok(d.rise >= 0 && d.rise <= 1 && d.progress >= 0 && d.progress <= 1);
      assert.ok(['jar', 'bowl', 'basket', 'fridge', 'pan', 'oven', 'rack'].includes(d.place));
    }
    assert.equal(doughAt(r, 1e9).done, true);
  }
  assert.equal(SLOT, 15);
});
