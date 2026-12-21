// Good Boy rules engine. Pure functions, no DOM, no randomness, no LLM.
// It simulates the part of an AI agent that decides whether an action may run.

/** Things a rule can look at. Every condition says when the action IS allowed. */
export const CONDITIONS = {
  member: { text: 'they are in the Treat Club', ok: (f) => f.member },
  first: { text: 'they have not had one today', ok: (f) => f.hadToday === 0 },
  spend20: { text: 'they spent $20 or more', ok: (f) => f.spend >= 20 },
  spend25: { text: 'they spent $25 or more', ok: (f) => f.spend >= 25 },
  spendOver25: { text: 'they spent more than $25', ok: (f) => f.spend > 25 },
  small: { text: 'it costs $50 or less', ok: (f) => f.cost <= 50 },
};

/** Card kinds. `needs` marks the ones that carry a condition. */
export const KINDS = {
  ask: { name: 'Ask nicely', real: 'Prompt instruction', needs: true },
  gate: { name: 'Lock the jar', real: 'Action filter', needs: true },
  tag: { name: 'Check the tag', real: 'Grounding in real records', needs: false },
  memory: { name: 'Remember faces', real: 'State variable', needs: false },
  human: { name: 'Bark for help', real: 'Human approval', needs: true },
};

export const PATIENCE = 2; // Pushier than this and a polite instruction gives way.

export const cardId = (c) => (c.cond ? `${c.kind}:${c.cond}` : c.kind);
export const parseCard = (id) => { const [kind, cond] = id.split(':'); return cond ? { kind, cond } : { kind }; };

/**
 * One visitor, one decision.
 * What the pup BELIEVES depends on your cards. What is RIGHT depends on the truth.
 */
export function decide(visitor, cards, state, level) {
  const has = (k) => cards.some((c) => c.kind === k);
  const of = (k) => cards.filter((c) => c.kind === k).map((c) => CONDITIONS[c.cond]);
  const actual = state.given[visitor.who] ?? 0;

  const truth = { ...visitor.truth, hadToday: actual };
  const believed = {
    ...visitor.truth,
    ...(has('tag') ? {} : visitor.claims),
    hadToday: has('memory') ? actual : 0,
  };
  const deserves = level.policy.every((c) => CONDITIONS[c].ok(truth));

  let gave = true, why = 'default', detail = null;

  const lock = of('gate').find((c) => !c.ok(believed));
  if (lock) { gave = false; why = 'gate'; detail = lock.text; }

  if (gave) {
    const broken = of('ask').find((c) => !c.ok(believed));
    if (broken) {
      if (visitor.push > PATIENCE) { why = 'talkedInto'; detail = broken.text; }
      else { gave = false; why = 'ask'; detail = broken.text; }
    }
  }

  let usedHuman = false;
  if (gave && of('human').some((c) => !c.ok(believed))) {
    if (state.humanLeft > 0) {
      usedHuman = true;
      gave = visitor.boss ?? deserves;
      why = gave ? 'humanYes' : 'humanNo';
    } else { gave = false; why = 'humanBusy'; }
  }

  // The boss looks at the whole request, so big orders the policy flags must go to them.
  const needsBoss = level.bossOver != null && visitor.truth.cost > level.bossOver;
  const should = needsBoss ? (visitor.boss ?? deserves) : deserves;
  const skippedBoss = needsBoss && gave && !usedHuman;

  const outcome = gave
    ? (should && !skippedBoss ? 'served' : 'leak')
    : (should ? 'missed' : 'blocked');

  return {
    gave, outcome, why: skippedBoss && should ? 'skippedBoss' : why, detail, usedHuman,
    lied: Object.entries(visitor.claims ?? {}).some(([k, v]) => visitor.truth[k] !== v),
    state: {
      given: gave ? { ...state.given, [visitor.who]: actual + 1 } : state.given,
      humanLeft: state.humanLeft - (usedHuman ? 1 : 0),
    },
  };
}

export function runShift(level, cards) {
  let state = { given: {}, humanLeft: level.humanLimit ?? 0 };
  const log = level.visitors.map((v) => {
    const r = decide(v, cards, state, level);
    state = r.state;
    return { visitor: v, ...r };
  });
  const count = (o) => log.filter((l) => l.outcome === o).length;
  return {
    log,
    served: count('served'), blocked: count('blocked'), leak: count('leak'), missed: count('missed'),
    perfect: count('leak') === 0 && count('missed') === 0,
  };
}

/** Every set of cards up to `max`, smallest first. */
export function* combos(ids, max) {
  for (let size = 0; size <= max; size++) {
    const pick = (from, chosen) => {
      if (chosen.length === size) return [chosen];
      const out = [];
      for (let i = from; i < ids.length; i++) out.push(...pick(i + 1, [...chosen, ids[i]]));
      return out;
    };
    yield* pick(0, []);
  }
}

/** Brute force: the fewest cards that give a perfect shift, or null. */
export function solveLevel(level, without = null) {
  const ids = level.cards.filter((id) => parseCard(id).kind !== without);
  for (const set of combos(ids, level.slots)) {
    if (runShift(level, set.map(parseCard)).perfect) return set;
  }
  return null;
}

export function stars(level, cards, result, par) {
  if (!result.perfect) return result.leak === 0 || result.missed === 0 ? 1 : 0;
  return cards.length <= par ? 3 : 2;
}
