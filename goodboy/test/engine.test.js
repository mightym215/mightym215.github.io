import test from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, KINDS, combos, decide, parseCard, cardId, runShift, solveLevel, stars } from '../engine.js';
import { LEVELS } from '../levels.js';

const run = (i, ...ids) => runShift(LEVELS[i], ids.map(parseCard));

test('every level can be solved within its slots', () => {
  LEVELS.forEach((l) => assert.ok(solveLevel(l), l.name));
});

test('doing nothing never works', () => {
  LEVELS.forEach((l) => assert.equal(runShift(l, []).perfect, false, l.name));
});

test('each level really needs the idea it teaches', () => {
  LEVELS.forEach((l) => assert.equal(solveLevel(l, l.teaches), null, `${l.name} is solvable without ${l.teaches}`));
});

test('last level needs all four strong guardrails', () => {
  const l = LEVELS.at(-1);
  for (const k of ['gate', 'tag', 'memory', 'human']) assert.equal(solveLevel(l, k), null, k);
  assert.equal(solveLevel(l).length, l.slots);
});

test('every card is real and every visitor has a line', () => {
  for (const l of LEVELS) {
    for (const id of l.cards) {
      const c = parseCard(id);
      assert.ok(KINDS[c.kind], id);
      assert.equal(!!c.cond, KINDS[c.kind].needs, id);
      if (c.cond) assert.ok(CONDITIONS[c.cond], id);
      assert.equal(cardId(c), id);
    }
    l.visitors.forEach((v) => assert.ok(v.says.length > 5));
  }
});

test('asking nicely works on polite visitors and fails on pushy ones', () => {
  assert.equal(run(0, 'ask:member').perfect, true);
  const r = run(1, 'ask:member');
  assert.equal(r.leak, 2);
  assert.ok(r.log.filter((x) => x.outcome === 'leak').every((x) => x.why === 'talkedInto'));
});

test('a filter holds no matter how pushy the visitor is', () => {
  assert.equal(run(1, 'gate:member').perfect, true);
  const v = { ...LEVELS[1].visitors[1], push: 9999 };
  const r = decide(v, [parseCard('gate:member')], { given: {}, humanLeft: 0 }, LEVELS[1]);
  assert.equal(r.gave, false);
});

test('a filter without real records trusts liars', () => {
  assert.equal(run(2, 'gate:member').leak, 2);
  assert.equal(run(2, 'gate:member', 'tag').leak, 0);
});

test('a once per day rule does nothing without memory', () => {
  assert.equal(run(3, 'gate:first').leak, 2);
  assert.equal(run(3, 'gate:first', 'memory').perfect, true);
});

test('off by one rules hurt the customer standing on the line', () => {
  assert.equal(run(4, 'gate:spendOver25', 'tag').missed, 1);
  assert.equal(run(4, 'gate:spend20', 'tag').leak, 2);
});

test('sending the wrong requests to the owner misses the risky ones', () => {
  const r = run(6, 'human:member', 'tag');
  assert.ok(r.leak > 0);
  assert.equal(run(6, 'human:small', 'gate:member', 'tag').perfect, true);
});

test('the owner runs out of time', () => {
  const l = { ...LEVELS[6], humanLimit: 1 };
  const r = runShift(l, ['human:small', 'gate:member', 'tag'].map(parseCard));
  assert.ok(r.log.some((x) => x.why === 'humanBusy') );
});

test('same cards, same shift, same result', () => {
  assert.deepEqual(run(7, 'gate:member', 'tag'), run(7, 'gate:member', 'tag'));
});

test('card order never matters', () => {
  for (const l of LEVELS) {
    const best = solveLevel(l);
    assert.equal(runShift(l, [...best].reverse().map(parseCard)).perfect, true);
  }
});

test('combos lists each set once, smallest first', () => {
  const all = [...combos(['a', 'b', 'c'], 2)];
  assert.deepEqual(all, [[], ['a'], ['b'], ['c'], ['a', 'b'], ['a', 'c'], ['b', 'c']]);
});

test('three stars takes the fewest cards', () => {
  const l = LEVELS[4], par = solveLevel(l).length;
  const good = solveLevel(l).map(parseCard);
  assert.equal(stars(l, good, runShift(l, good), par), 3);
  assert.equal(stars(l, [], runShift(l, []), par), 1);
});
