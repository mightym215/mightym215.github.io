import { RECIPES, SLOT, ingredients, plan, roundUp, toICS, doughAt } from './engine.js';
import { draw } from './art.js';

const $ = (id) => document.getElementById(id);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7);
const COLORS = { jar: '#FFD02E', bowl: '#8FA0FF', basket: '#FFA24A', pan: '#FFA24A', fridge: '#1FC78E', oven: '#FF4F43', rack: '#FFC7DA' };
const KEY = 'proof-settings-v1';

// A made up week so the page is useful the second it opens.
const SAMPLE = ['1-9', '1-10', '1-13', '1-14', '2-10', '2-11', '2-15', '3-9', '3-10', '3-13', '3-14', '3-18', '4-10', '4-11', '4-15', '5-9', '5-10', '5-13'];

const state = { recipe: 'sourdough', count: 1, tempF: 72, proof: 'auto', sleep: { from: 23, to: 7 }, week: new Set(SAMPLE), sample: true, target: null };
let result = null, pos = 0, playing = false;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) Object.assign(state, s, { week: new Set(s.week), target: s.target ? new Date(s.target) : null });
  } catch { /* first visit, or storage is off */ }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, week: [...state.week] })); } catch { /* storage is off */ }
}

const time = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const day = (d) => d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
const hourName = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const length = (n) => {
  const m = n * SLOT, h = Math.floor(m / 60), r = m % 60;
  return [h && `${h} hr`, r && `${r} min`].filter(Boolean).join(' ');
};
const local = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function defaultTarget() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(18, 0, 0, 0);
  return d;
}

function update({ keepPos = false } = {}) {
  const start = roundUp(new Date());
  if (!state.target || state.target <= start) state.target = defaultTarget();
  const next = plan({ recipe: state.recipe, tempF: state.tempF, start, target: state.target, week: state.week, sleep: state.sleep, proof: state.proof });
  save();
  paintControls();
  $('steps').innerHTML = '';
  $('fix').hidden = next.ok || !next.next;
  $('ics').hidden = !next.ok;
  $('scrub').disabled = $('play').disabled = !next.ok;
  if (!next.ok) {
    stop();
    $('plan-h').textContent = 'That time won\u2019t work';
    $('plan-sum').textContent = next.next
      ? 'The dough can\u2019t be ready by then without needing you during class or sleep.'
      : 'There\u2019s no gap long enough in the next few days. Free up an hour or two on your week, or switch where it proofs.';
    if (next.next) { $('use-next').textContent = `Try ${day(next.next)} at ${time(next.next)}`; $('use-next').onclick = () => { state.target = next.next; update(); }; }
    markGrid([]);
    return;
  }
  result = next;
  const { events, waits } = result;
  const a = events[0].slot, b = events.at(-1).slot;
  Object.assign($('scrub'), { min: a, max: b });
  if (!keepPos || pos < a || pos > b) {
    const w = waits.find((x) => x.label === 'Bulk rise') ?? waits.find((x) => x.place === 'fridge') ?? waits[1];
    pos = w.slot + w.len * 0.7;
  }
  $('plan-h').textContent = `Start ${relative(events[0].start)} at ${time(events[0].start)}`;
  $('plan-sum').textContent = `You only need to be around for about ${length(result.handsOn / SLOT)} of it. ${result.cold ? 'The fridge does the waiting for you.' : 'It all happens on the counter, no fridge needed.'}`;
  renderSteps();
  renderBands();
  markGrid(events);
  seek(pos);
}

function relative(d) {
  const mid = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const n = Math.round((mid(d) - mid(new Date())) / 864e5);
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : DAYS_LONG[d.getDay()];
}
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function renderSteps() {
  const { events, waits } = result;
  let last = '';
  $('steps').innerHTML = events.map((e, i) => {
    const d = day(e.start);
    const head = d !== last ? `<li class="day">${d}</li>` : '';
    last = d;
    const w = waits[i];
    return `${head}<li class="do" data-slot="${e.slot}" data-end="${e.slot + e.len}"><button type="button"><time>${time(e.start)}</time><strong>${e.name}</strong><small>${e.note}</small></button></li>` +
      (w ? `<li class="wait"><i style="background:${COLORS[w.place]}"></i><span>${w.label}, ${length(w.len)}${w.stretch > 0.3 ? `<span class="tight"> (${tooLong(w) ? 'a bit long, so keep an eye on it' : 'a bit short, so keep it somewhere warm'})</span>` : ''}</span></li>` : '');
  }).join('');
  $('steps').querySelectorAll('.do').forEach((li) => li.firstChild.addEventListener('click', () => {
    stop();
    seek(+li.dataset.slot + 0.01);
    document.getElementById('stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }));
}
const tooLong = (w) => {
  const g = result && RECIPES[state.recipe].steps(result.rate, result.cold).find((s) => s.id === w.before).gap;
  return w.len > g.hi;
};

function renderBands() {
  const { events, waits } = result;
  const total = events.at(-1).slot - events[0].slot;
  const all = [...events.filter((e) => e.len).map((e) => ({ ...e, c: '#1D1A4B' })), ...waits.map((w) => ({ ...w, c: COLORS[w.place] }))].sort((x, y) => x.slot - y.slot);
  $('bands').innerHTML = all.map((x) => `<i style="width:${(x.len / total) * 100}%;background:${x.c}"></i>`).join('');
}

function seek(p) {
  const { events } = result;
  const a = events[0].slot, b = events.at(-1).slot;
  pos = Math.max(a, Math.min(b, p));
  $('scrub').value = pos;
  const when = new Date(events[0].start.getTime() + (pos - a) * SLOT * 60000);
  const look = doughAt(result, pos);
  const sky = draw($('scene'), { hour: when.getHours() + when.getMinutes() / 60, look, recipe: state.recipe, wide: innerWidth > 860 });
  $('stage').style.setProperty('--sky-ink', sky.dark ? '#fff' : '#1D1A4B');
  when.setMinutes(Math.floor(when.getMinutes() / 5) * 5);
  $('now-time').textContent = `${DAYS[when.getDay()]} ${time(when)}`;
  $('now-label').textContent = look.label;
  $('scrub').setAttribute('aria-valuetext', `${day(when)}, ${time(when)}, ${look.label}`);
  $('steps').querySelectorAll('.do').forEach((li) => li.classList.toggle('on', pos >= +li.dataset.slot && (pos < +li.dataset.end || (look.done && li.dataset.slot === li.dataset.end))));
}

function stop() {
  playing = false;
  $('play').setAttribute('aria-label', 'Play the timeline');
  $('play-icon').setAttribute('d', 'M7 4v16l13-8z');
}
function start() {
  const { events } = result;
  const a = events[0].slot, b = events.at(-1).slot;
  if (pos >= b) pos = a;
  playing = true;
  $('play').setAttribute('aria-label', 'Pause');
  $('play-icon').setAttribute('d', 'M6 4h4v16H6zM14 4h4v16h-4z');
  let last = performance.now();
  const tick = (now) => {
    if (!playing) return;
    // Hands on steps play slower than the long waits, so you can see what they are.
    const slow = doughAt(result, pos).busy ? 0.35 : 1;
    const next = pos + ((now - last) / 13000) * (b - a) * slow;
    last = now;
    seek(next);
    if (pos >= b) stop(); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function paintControls() {
  const r = RECIPES[state.recipe];
  document.querySelector(`[name=recipe][value=${state.recipe}]`).checked = true;
  $('count').textContent = `${state.count} ${r.unit[state.count === 1 ? 0 : 1]}`;
  $('less').disabled = state.count <= 1;
  $('more').disabled = state.count >= 6;
  $('target').value = local(state.target);
  $('temp').value = state.tempF;
  $('temp-out').textContent = `${state.tempF}\u00B0F`;
  $('temp-note').textContent = state.tempF < 68 ? 'Chilly. Everything rises slower.' : state.tempF > 79 ? 'Warm. The dough moves fast.' : 'Comfy. Dough likes this.';
  $('proof').value = state.proof;
  $('sleep-from').value = state.sleep.from;
  $('sleep-to').value = state.sleep.to;
  $('week-note').textContent = state.sample
    ? 'This is a sample schedule. Tap or drag to paint your own classes, work and practice.'
    : 'Tap or drag to change it. Your week is saved on this device only.';
  $('ings').innerHTML = ingredients(state.recipe, state.count).map((i) => `<tr><td>${i.name}</td><td>${i.grams} g</td><td>${+(i.pct * 100).toFixed(1)}%</td></tr>`).join('');
}

function buildGrid() {
  const order = [1, 2, 3, 4, 5, 6, 0];
  $('grid').innerHTML = '<b></b>' + order.map((d) => `<b>${DAYS[d]}</b>`).join('') + HOURS.map((h) =>
    `<span>${hourName(h)}</span>` + order.map((d) => `<button type="button" data-k="${d}-${h}" aria-label="${DAYS_LONG[d]} ${hourName(h)}, busy"></button>`).join('')).join('');
  let paint = null;
  const set = (b) => {
    const k = b.dataset.k;
    if (state.week.has(k) === paint) return;
    paint ? state.week.add(k) : state.week.delete(k);
    b.setAttribute('aria-pressed', paint);
    state.sample = false;
  };
  $('grid').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    paint = !state.week.has(b.dataset.k);
    b.releasePointerCapture?.(e.pointerId);
    set(b);
  });
  $('grid').addEventListener('pointermove', (e) => {
    if (paint === null) return;
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#grid button');
    if (b) set(b);
  });
  const end = () => { if (paint !== null) { paint = null; update({ keepPos: true }); } };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  $('grid').addEventListener('keydown', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (move) {
      const all = [...$('grid').querySelectorAll('button')];
      const to = all[all.indexOf(b) + move];
      if (to) { b.tabIndex = -1; to.tabIndex = 0; to.focus(); }
      e.preventDefault();
    } else if (e.key === ' ' || e.key === 'Enter') {
      paint = !state.week.has(b.dataset.k); set(b); end(); e.preventDefault();
    }
  });
  $('grid').querySelectorAll('button').forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
}
function markGrid(events) {
  const now = new Set(events.filter((e) => e.len).map((e) => `${e.start.getDay()}-${e.start.getHours()}`));
  $('grid').querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', state.week.has(b.dataset.k));
    b.classList.toggle('bake-here', now.has(b.dataset.k));
  });
}

function wire() {
  for (const id of ['sleep-from', 'sleep-to']) $(id).innerHTML = Array.from({ length: 24 }, (_, h) => `<option value="${h}">${hourName(h)}</option>`).join('');
  document.querySelectorAll('[name=recipe]').forEach((r) => r.addEventListener('change', () => { state.recipe = r.value; update(); }));
  $('less').onclick = () => { state.count--; save(); paintControls(); };
  $('more').onclick = () => { state.count++; save(); paintControls(); };
  $('temp').oninput = (e) => { state.tempF = +e.target.value; update({ keepPos: true }); };
  $('target').onchange = (e) => { const d = new Date(e.target.value); if (!Number.isNaN(+d)) { d.setMinutes(Math.round(d.getMinutes() / SLOT) * SLOT); state.target = d; } update(); };
  $('proof').onchange = (e) => { state.proof = e.target.value; update(); };
  $('sleep-from').onchange = (e) => { state.sleep = { ...state.sleep, from: +e.target.value }; update(); };
  $('sleep-to').onchange = (e) => { state.sleep = { ...state.sleep, to: +e.target.value }; update(); };
  $('clear').onclick = () => { state.week.clear(); state.sample = false; update({ keepPos: true }); };
  $('scrub').oninput = (e) => { stop(); seek(+e.target.value); };
  $('play').onclick = () => (playing ? stop() : start());
  $('ics').onclick = () => {
    const url = URL.createObjectURL(new Blob([toICS(result.events, RECIPES[state.recipe].name)], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${state.recipe}-plan.ics` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}

addEventListener('resize', () => result && seek(pos));
load();
buildGrid();
wire();
update();
