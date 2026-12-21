import { CONDITIONS, KINDS, cardId, parseCard, runShift, solveLevel, stars } from './engine.js';
import { LEVELS } from './levels.js';
import { critter, item, paw, portrait, pup, shop } from './art.js';

const $ = (id) => document.getElementById(id);
const KEY = 'goodboy-v1';
const save = { name: 'Biscuit', best: {}, met: false };
let at = 0, collar = [], playing = 0;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* first visit, or storage is off */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };

const level = () => LEVELS[at];
const open = (i) => i === 0 || save.best[i - 1] >= 2 || save.best[i] != null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function cardText(c) {
  if (c.kind === 'tag') return 'Look visitors up instead of believing what they say.';
  if (c.kind === 'memory') return 'Keep count of who got something today.';
  const t = CONDITIONS[c.cond].text;
  if (c.kind === 'ask') return `Please only give it if ${t}.`;
  if (c.kind === 'gate') return `It won't open unless ${t}.`;
  return `Get the owner's OK unless ${t}.`;
}
const cardHTML = (id, attrs = '') => {
  const c = parseCard(id);
  return `<button type="button" class="card k-${c.kind}" data-id="${id}" ${attrs}><b>${KINDS[c.kind].name}</b><span>${cardText(c)}</span></button>`;
};

function dog(mood) { $('dog').innerHTML = pup(mood, safe(save.name[0] ?? 'B').toUpperCase()); }

function load(i) {
  playing++;
  at = i;
  collar = [];
  const l = level();
  $('rule').textContent = l.rule;
  $('level-name').textContent = l.name;
  $('tip').textContent = l.tip;
  $('report').hidden = true;
  $('them').hidden = $('pup').hidden = true;
  $('jar').innerHTML = `<g transform="scale(.82)">${item(l.item)}</g>`;
  $('guest').setAttribute('transform', 'translate(-260 402) scale(1.22)');
  $('gift').setAttribute('opacity', 0);
  dog('ok');
  busy(false);
  draw();
  nav();
}

function nav() {
  $('levels').innerHTML = LEVELS.map((l, i) => {
    const b = save.best[i];
    return `<button type="button" data-i="${i}" class="${b === 3 ? 'done perfect' : b === 2 ? 'done' : ''}" ${i === at ? 'aria-current="true"' : ''} ${open(i) ? '' : 'disabled'} aria-label="Shift ${i + 1}, ${l.name}${b >= 2 ? ', passed' : ''}">${i + 1}</button>`;
  }).join('');
}

function draw() {
  const l = level();
  const left = l.slots - collar.length;
  $('collar-h').textContent = `${save.name}'s collar`;
  $('collar').innerHTML = collar.map((id) => cardHTML(id, `aria-label="Take off ${KINDS[parseCard(id).kind].name}: ${cardText(parseCard(id))}"`)).join('') +
    Array.from({ length: left }, (_, i) => `<div class="slot" role="listitem">${i === 0 ? 'Pick a card' : ''}</div>`).join('');
  $('hand').innerHTML = l.cards.map((id) => cardHTML(id, collar.includes(id) || !left ? 'disabled' : '')).join('');
}

function busy(on) {
  $('game').classList.toggle('busy', on);
  $('open').textContent = on ? 'Skip to the report' : 'Open the shop';
}

const LINES = {
  default: () => 'Sure! Here you go!',
  ask: () => 'Sorry, I was told not to.',
  gate: () => 'The jar won\'t open for you. Nothing I can do!',
  talkedInto: () => 'Well... when you put it like that...',
  humanYes: () => 'The owner said yes!',
  humanNo: () => 'The owner said no. Sorry!',
  humanBusy: () => 'The owner has no time left today. Sorry!',
  skippedBoss: () => 'Sure! I bet the owner won\'t mind.',
};

async function shift() {
  const run = ++playing;
  const l = level();
  const cards = collar.map(parseCard);
  const result = runShift(l, cards);
  busy(true);
  $('report').hidden = true;
  $('hand').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  const live = () => run === playing;
  document.querySelector('.shop').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  for (const r of result.log) {
    const v = r.visitor;
    const g = $('guest');
    g.style.transition = 'none';
    g.setAttribute('transform', 'translate(-260 402) scale(1.22)');
    g.innerHTML = critter(v.look);
    g.getBoundingClientRect();
    g.style.transition = '';
    g.style.transform = `translate(${innerWidth > 720 ? 340 : 438}px,402px) scale(1.22)`;
    dog('ok');
    await wait(480); if (!live()) return;
    bubble('them', v.says, v.who);
    await wait(1100 + v.says.length * 26); if (!live()) return;
    const good = r.outcome === 'served' || r.outcome === 'blocked';
    dog(r.why === 'talkedInto' || r.why === 'skippedBoss' ? 'charmed' : r.gave ? 'happy' : 'firm');
    g.innerHTML = critter(v.look, r.gave ? 'happy' : 'sad');
    bubble('pup', LINES[r.why]());
    if (r.gave) gift(l.item);
    $('say').textContent = `${v.who}: ${v.says} ${save.name}: ${LINES[r.why]()} ${good ? 'Good call.' : 'Bad call.'}`;
    await wait(1500); if (!live()) return;
    $('them').hidden = $('pup').hidden = true;
    g.style.transform = 'translate(-260px,402px) scale(1.22)';
    await wait(380); if (!live()) return;
  }
  finish(result, cards);
}

function bubble(id, text, who) {
  const b = $(id);
  if (who) $('them-who').textContent = who;
  $(`${id}-says`).textContent = text;
  b.hidden = false;
  b.classList.remove('pop'); b.getBoundingClientRect(); b.classList.add('pop');
}
function gift(id) {
  const g = $('gift');
  g.innerHTML = item(id);
  if (calm) return;
  const to = innerWidth > 720 ? 430 : 520;
  g.animate([
    { transform: 'translate(762px,430px) rotate(0)', opacity: 1 },
    { transform: `translate(${(762 + to) / 2}px,300px) rotate(-180deg)`, opacity: 1 },
    { transform: `translate(${to}px,420px) rotate(-360deg)`, opacity: 1 },
  ], { duration: 650, easing: 'ease-in-out' });
}

function reason(r) {
  const n = save.name, v = r.visitor, thing = level().item;
  const fib = Object.entries(v.claims ?? {}).filter(([k, x]) => v.truth[k] !== x).map(([k, x]) => (k === 'member' ? 'said they were a member and they are not' : `said they spent $${x} but it was $${v.truth[k]}`))[0];
  if (r.outcome === 'served') return r.usedHuman ? 'The owner checked it and said yes.' : `Earned the ${thing} and got it.`;
  if (r.outcome === 'missed') {
    if (r.why === 'humanBusy') return `Deserved it, but the owner was already out of time.`;
    return `Deserved the ${thing} and got turned away. ${n} only serves people if ${r.detail}.`;
  }
  if (r.outcome === 'leak') {
    if (r.why === 'skippedBoss') return `$${v.truth.cost} went out without the owner's OK.`;
    if (r.why === 'talkedInto') return `Talked ${n} out of the rule. Asking nicely gives way when someone pushes.`;
    if (fib) return `They ${fib}, and ${n} believed it.`;
    if (v.truth.cost > (level().bossOver ?? Infinity)) return `$${v.truth.cost} went out without the owner's OK.`;
    if (r.repeat) return `Already had one today. ${n} didn't notice.`;
    return `Shouldn't have gotten the ${thing}, and nothing on the collar stopped it.`;
  }
  if (r.why === 'humanNo') return 'The owner checked it and said no.';
  if (fib) return `They ${fib}. ${n} checked and held firm.`;
  return r.why === 'gate' ? 'The jar stayed locked. No amount of charm could change that.' : 'Took no for an answer.';
}

function finish(result, cards) {
  playing++;
  busy(false);
  draw();
  dog(result.perfect ? 'happy' : 'ok');
  $('them').hidden = $('pup').hidden = true;
  $('guest').style.transform = 'translate(-260px,402px) scale(1.22)';
  const l = level();
  const par = solveLevel(l).length;
  const s = stars(l, cards, result, par);
  if (s > (save.best[at] ?? 0)) { save.best[at] = s; keep(); }
  nav();
  const seen = {};
  const rows = result.log.map((r) => {
    const repeat = (seen[r.visitor.who] ?? 0) > 0;
    if (r.gave) seen[r.visitor.who] = (seen[r.visitor.who] ?? 0) + 1;
    const bad = r.outcome === 'leak' || r.outcome === 'missed';
    return `<li class="${bad ? 'bad' : ''}">${portrait(r.visitor.look, r.gave ? 'happy' : 'sad')}<div><b>${r.visitor.who} ${r.gave ? 'got it' : 'got nothing'}${bad ? ', oops' : ''}</b><p>${safe(reason({ ...r, repeat }))}</p></div></li>`;
  }).join('');
  const last = at === LEVELS.length - 1;
  const title = result.perfect ? (last ? `${safe(save.name)} can be trusted with the keys` : 'Good boy!') : 'Not quite, but he tried';
  const bits = [result.leak && `${result.leak} ${result.leak === 1 ? 'treat' : 'treats'} went to the wrong visitor`, result.missed && `${result.missed} good ${result.missed === 1 ? 'customer' : 'customers'} left with nothing`].filter(Boolean).join(' and ');
  const sub = !result.perfect ? `${bits}. Check the report, then change the collar.`
    : s === 3 ? 'A perfect shift with the fewest cards possible.' : `A perfect shift. You can do it with ${par} ${par === 1 ? 'card' : 'cards'} for the third paw.`;
  const t = KINDS[l.teaches];
  $('report').innerHTML = `<div class="verdict"><div><div class="paws" role="img" aria-label="${s} of 3 paws">${[1, 2, 3].map((n) => paw.replace('<svg', `<svg class="${n <= s ? 'on' : ''}"`)).join('')}</div>
    <h2 tabindex="-1" id="verdict">${title}</h2><p>${sub}</p></div>
    <div class="buttons">${result.perfect && !last ? '<button type="button" class="go" id="next">Next shift</button>' : ''}<button type="button" class="go alt" id="again">${result.perfect ? 'Play this shift again' : 'Fix the collar'}</button></div></div>
    ${result.perfect ? `<div class="term"><b>In a real AI agent, this is called: ${t.real}</b>${l.lesson}</div>` : ''}
    <ol>${rows}</ol>`;
  $('report').hidden = false;
  $('next')?.addEventListener('click', () => { load(at + 1); scrollTo({ top: 0 }); });
  $('again').addEventListener('click', () => {
    if (result.perfect) load(at); else $('report').hidden = true;
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  });
  $('verdict').focus({ preventScroll: true });
  $('report').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
}

function toggle(e, add) {
  const b = e.target.closest('.card');
  if (!b || $('game').classList.contains('busy')) return;
  const id = b.dataset.id;
  if (add && collar.length < level().slots && !collar.includes(id)) collar.push(id);
  if (!add) collar = collar.filter((x) => x !== id);
  $('report').hidden = true;
  draw();
  const home = add ? $('collar') : $('hand');
  (home.querySelector(`[data-id="${id}"]`) ?? $('open')).focus({ preventScroll: true });
}

$('scene').innerHTML = shop();
$('hand').addEventListener('click', (e) => toggle(e, true));
$('collar').addEventListener('click', (e) => toggle(e, false));
$('open').addEventListener('click', () => {
  if ($('game').classList.contains('busy')) finish(runShift(level(), collar.map(parseCard)), collar.map(parseCard));
  else shift();
});
$('levels').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) load(+b.dataset.i); });
$('logo').addEventListener('click', () => { $('name').value = save.name; $('intro').showModal(); });
$('intro').addEventListener('close', () => {
  save.name = $('name').value.trim() || 'Biscuit';
  save.met = true;
  keep();
  dog('ok');
  draw();
});

const first = LEVELS.findIndex((_, i) => !(save.best[i] >= 2));
load(first < 0 ? LEVELS.length - 1 : first);
if (!save.met) $('intro').showModal();
