// Everything you see on the stage, drawn as SVG from two numbers: the time of day and how far the dough has risen.
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(' ')})`; };

// hour, top of sky, bottom of sky, far ridge, near ridge
const SKY = [
  [0, '#17154F', '#3E3A9C', '#2A2778', '#1E1B5E'],
  [5, '#2B2A86', '#8E62C9', '#4A3B9E', '#33297C'],
  [6.5, '#FF8A73', '#FFD57A', '#B05CA8', '#6F3F96'],
  [8.5, '#4FC3FF', '#CDF1FF', '#3FBF97', '#1F9C78'],
  [16, '#3DB4FF', '#C4EEFF', '#3FBF97', '#1F9C78'],
  [18.5, '#FF6F61', '#FFC24F', '#B8508F', '#7A3385'],
  [20.5, '#3A2F96', '#C667B4', '#4C348F', '#33246F'],
  [24, '#17154F', '#3E3A9C', '#2A2778', '#1E1B5E'],
];
export function skyAt(h) {
  const i = Math.max(0, SKY.findIndex((k) => k[0] > h) - 1);
  const a = SKY[i], b = SKY[i + 1];
  const t = (h - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t), far: mix(a[3], b[3], t), near: mix(a[4], b[4], t), dark: h < 6 || h > 19.4 };
}

const BASE = 498; // the counter top
const INK = '#1D1A4B', DOUGH = '#FFE6AE', SHADE = '#F6C978', CRUST = '#D9853B', DARK = '#A9571F';

function blob(cx, base, w, h) {
  const r = w / 2;
  return `M${cx - r} ${base}C${cx - r * 1.12} ${base - h * 0.62} ${cx - r * 0.62} ${base - h} ${cx} ${base - h}S${cx + r * 1.12} ${base - h * 0.62} ${cx + r} ${base}Q${cx} ${base + 10} ${cx - r} ${base}Z`;
}
function face(cx, y, s, mood) {
  const eye = (x) => mood === 'sleep'
    ? `<path d="M${x - 9 * s} ${y}q${9 * s} ${9 * s} ${18 * s} 0" fill="none" stroke="${INK}" stroke-width="${5 * s}" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="${y}" rx="${7.5 * s}" ry="${10 * s}" fill="${INK}"/><circle cx="${x + 2.5 * s}" cy="${y - 4 * s}" r="${2.8 * s}" fill="#fff"/>`;
  const mouth = mood === 'wow'
    ? `<path d="M${cx - 13 * s} ${y + 12 * s}h${26 * s}a${13 * s} ${15 * s} 0 0 1 ${-26 * s} 0z" fill="${INK}"/><path d="M${cx - 6 * s} ${y + 23 * s}a${7 * s} ${6 * s} 0 0 1 ${12 * s} 0q${-6 * s} ${5 * s} ${-12 * s} 0z" fill="#FF6F7D"/>`
    : `<path d="M${cx - 9 * s} ${y + 12 * s}q${9 * s} ${(mood === 'sleep' ? 5 : 11) * s} ${18 * s} 0" fill="none" stroke="${INK}" stroke-width="${5 * s}" stroke-linecap="round"/>`;
  return `<g>${eye(cx - 27 * s)}${eye(cx + 27 * s)}${mouth}<ellipse cx="${cx - 46 * s}" cy="${y + 13 * s}" rx="${11 * s}" ry="${7 * s}" fill="#FF7E7E" opacity=".65"/><ellipse cx="${cx + 46 * s}" cy="${y + 13 * s}" rx="${11 * s}" ry="${7 * s}" fill="#FF7E7E" opacity=".65"/></g>`;
}
function bubbles(cx, base, w, h, n) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 2.399) % 6.283, d = 0.32 + ((i * 0.37) % 0.42);
    const x = cx + Math.cos(a) * w * 0.5 * d, y = base - h * 0.45 + Math.sin(a) * h * 0.36 * (0.7 + d);
    out += `<circle cx="${x}" cy="${y}" r="${5 + (i * 7) % 9}" fill="${SHADE}" opacity=".7"/>`;
  }
  return out;
}
const dough = (cx, base, w, h, mood, n = 0, s = 1, up = 0.5) =>
  `<g class="breathe"><path d="${blob(cx, base, w, h)}" fill="${DOUGH}"/><path d="M${cx - w * 0.36} ${base - h * 0.56}q${w * 0.04} ${-h * 0.24} ${w * 0.2} ${-h * 0.31}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/>${bubbles(cx, base, w, h, n)}${face(cx, base - h * up, s, mood)}</g>`;

const PLACES = {
  jar({ rise, busy }) {
    const h = 58 + rise * 150;
    return `<clipPath id="jar"><path d="M510 252h180v220a26 26 0 0 1-26 26H536a26 26 0 0 1-26-26z"/></clipPath>
      <g clip-path="url(#jar)"><rect x="510" y="${BASE - h}" width="180" height="${h + 4}" fill="${DOUGH}"/><path d="M510 ${BASE - h + 6}q45 ${-22 - rise * 14} 90 0t90 0v30H510z" fill="${DOUGH}"/>${bubbles(600, BASE, 160, h, Math.round(rise * 11))}</g>
      <rect x="510" y="${BASE - 70}" width="180" height="10" fill="#FF4F43"/>
      ${face(600, BASE - (h < 110 ? 38 : h * 0.72), 0.9, busy ? 'wow' : 'ok')}
      <path d="M510 252h180v220a26 26 0 0 1-26 26H536a26 26 0 0 1-26-26z" fill="#fff" fill-opacity=".2" stroke="#fff" stroke-width="8"/>
      <rect x="498" y="232" width="204" height="30" rx="10" fill="#2F3FE0"/>
      <path d="M528 290v96" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>`;
  },
  bowl({ rise, busy }) {
    const h = 128 + rise * 176, w = 300 + rise * 34;
    return `<clipPath id="bowl"><path d="M300 -40h600v412h-114c0 82-60 126-120 126H534c-60 0-120-44-120-126H300z"/></clipPath>
      <g clip-path="url(#bowl)">${dough(600, BASE - 2, w, h, busy ? 'wow' : 'ok', Math.round(rise * 10), 1.15, h < 215 ? 0.5 : 0.7)}</g>
      <path d="M414 372h372c0 82-60 126-120 126H534c-60 0-120-44-120-126z" fill="#2F3FE0" fill-opacity=".5" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
      <path d="M446 402c8 34 28 54 52 64" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".85"/>
      ${busy ? hand(rise) : ''}`;
  },
  basket({ rise, busy }) { return basket(600, BASE, rise, busy ? 'wow' : 'ok', 1); },
  fridge({ rise, busy }) {
    return `<rect x="410" y="112" width="380" height="390" rx="34" fill="#1FC78E"/>
      <rect x="438" y="140" width="324" height="334" rx="18" fill="#E6FAFF"/>
      <rect x="438" y="214" width="324" height="10" fill="#9ADFF2"/>
      <rect x="462" y="160" width="34" height="54" rx="8" fill="#FF4F43"/><rect x="504" y="174" width="50" height="40" rx="8" fill="#FFD02E"/><path d="M700 214v-34l12-16h16l12 16v34z" fill="#fff" stroke="#9ADFF2" stroke-width="5"/>
      ${basket(600, 466, rise, busy ? 'wow' : 'sleep', 0.72)}
      <path d="M790 118l112 36v330l-112 18z" fill="#17A877"/><path d="M812 160l70 22v88l-70-6z" fill="#fff" opacity=".45"/>
      ${busy ? '' : `<g fill="#2F3FE0" font-family="Bagel Fat One,sans-serif"><text x="694" y="290" font-size="34">z</text><text x="718" y="264" font-size="24">z</text></g>`}`;
  },
  pan({ rise, busy }) {
    const h = 74 + rise * 96;
    return `${dough(600, BASE - 18, 414, h, busy ? 'wow' : 'ok', 3 + Math.round(rise * 9), 1)}
      <path d="M372 ${BASE - 58}h456l-22 58H394z" fill="#3A3785"/><path d="M356 ${BASE - 66}h488v16H356z" rx="8" fill="#5753B8"/>`;
  },
  oven({ progress, recipe }) {
    const b = progress;
    const c = mix(DOUGH, CRUST, Math.min(1, b * 1.1));
    const loaf = recipe === 'focaccia'
      ? `<path d="${blob(600, 408, 250, 62)}" fill="${c}"/><rect x="462" y="398" width="276" height="16" rx="6" fill="#3A3785"/>`
      : `<path d="${blob(600, 412, 210, 86 + b * 34)}" fill="${c}"/><path d="M552 ${360 - b * 26}q50 ${-26 - b * 10} 98 0" fill="none" stroke="${mix(DOUGH, '#FFE6AE', 1)}" stroke-width="${6 + b * 10}" stroke-linecap="round"/>${face(600, 386 - b * 12, 0.7, 'wow')}`;
    return `<rect x="396" y="128" width="408" height="372" rx="28" fill="#FF4F43"/>
      <rect x="396" y="128" width="408" height="74" rx="28" fill="#D9322B"/><rect x="396" y="176" width="408" height="26" fill="#D9322B"/>
      ${[456, 516, 684, 744].map((x, i) => `<circle cx="${x}" cy="165" r="18" fill="#fff"/><path d="M${x} 165l${i % 2 ? 8 : -8} -11" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`).join('')}
      <rect x="566" y="149" width="68" height="32" rx="8" fill="${INK}"/><text x="600" y="172" text-anchor="middle" font-family="Bagel Fat One,sans-serif" font-size="20" fill="#FFD02E">${recipe === 'focaccia' ? 450 : 475}</text>
      <rect x="436" y="222" width="328" height="14" rx="7" fill="#fff"/>
      <rect x="436" y="252" width="328" height="214" rx="20" fill="#7A1510"/><rect x="450" y="266" width="300" height="186" rx="12" fill="#FFB02E"/><rect x="450" y="414" width="300" height="38" fill="#FF7A1F"/>
      ${loaf}`;
  },
  rack({ done, progress, recipe }) {
    const steam = done ? '' : [540, 600, 660].map((x) => `<path d="M${x} ${278}q-16 -24 0 -46t0 -46" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="${0.75 - progress * 0.5}"/>`).join('');
    const bars = `<path d="M390 ${BASE - 22}h420" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>${[410, 470, 530, 590, 650, 710, 790].map((x) => `<path d="M${x} ${BASE - 22}v20" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`).join('')}`;
    const mood = done ? 'wow' : 'ok';
    if (recipe === 'focaccia') {
      const dots = [[470, 0], [530, -16], [600, -8], [672, -18], [730, 0], [500, 26], [566, 20], [640, 24], [700, 26]].map(([x, y], i) =>
        `<ellipse cx="${x}" cy="${400 + y}" rx="13" ry="7" fill="${i % 3 ? DARK : '#FF4F43'}"/>${i % 2 ? `<path d="M${x + 14} ${392 + y}l14 -7M${x + 18} ${398 + y}l13 1" stroke="#0E8E63" stroke-width="5" stroke-linecap="round"/>` : ''}`).join('');
      return `<path d="M400 ${BASE - 26}q-10 -76 40 -104q160 -34 320 0q50 28 40 104z" fill="${CRUST}"/><path d="M416 ${BASE - 80}q8 -36 40 -46q146 -28 288 0q32 10 40 46q-184 34 -368 0z" fill="#F0B356"/>${dots}${face(600, BASE - 50, 0.85, mood)}${bars}${steam}`;
    }
    return `<path d="${blob(600, BASE - 26, 370, 212)}" fill="${CRUST}"/><path d="${blob(600, BASE - 26, 370, 90)}" fill="${DARK}" opacity=".35"/>
      <path d="M492 334q104 -70 224 -6q-104 66 -224 6z" fill="${DOUGH}"/><path d="M492 334q104 -70 224 -6" fill="none" stroke="${DARK}" stroke-width="8" stroke-linecap="round"/>
      ${[[470, 392], [494, 376], [728, 388], [704, 372]].map(([x, y]) => `<path d="M${x} ${y}l16 -14" stroke="#FFF3D6" stroke-width="6" stroke-linecap="round" opacity=".8"/>`).join('')}
      ${face(600, 410, 1.1, mood)}${bars}${steam}`;
  },
};
function basket(cx, base, rise, mood, s) {
  const h = (120 + rise * 130) * s;
  const top = base - 92 * s;
  const w = 168 * s;
  const rings = [0, 1, 2, 3].map((i) => `<path d="M${cx - w + i * 8 * s} ${top + (14 + i * 22) * s}h${2 * (w - i * 8 * s)}" stroke="#C97A2B" stroke-width="${7 * s}"/>`).join('');
  return `${dough(cx, base - 24 * s, 288 * s, h, mood, Math.round(rise * 5), 1.05 * s)}
    <path d="M${cx - w} ${top}h${2 * w}q0 ${92 * s} ${-64 * s} ${92 * s}h${-2 * (w - 64 * s)}q${-64 * s} 0 ${-64 * s} ${-92 * s}z" fill="#F2A24A"/>${rings}`;
}
function hand() {
  return `<g transform="translate(752 150) rotate(18)"><rect x="-4" y="-130" width="74" height="150" rx="30" fill="#2F3FE0"/><path d="M0 14h66v40q0 34 -32 34t-34 -34z" fill="#8B4F2B"/><path d="M4 70q-18 26 -10 44q10 12 20 -4l8 -26" fill="#8B4F2B"/></g>`;
}

const STARS = Array.from({ length: 34 }, (_, i) => [((i * 383) % 1190) + 5, ((i * 157) % 300) + 14, 1.8 + (i % 3)]);

export function draw(svg, { hour, look, recipe, wide }) {
  const s = skyAt(hour);
  const day = (hour - 6) / 13.5, night = ((hour + 24 - 19.5) % 24) / 10.5;
  const isDay = day >= 0 && day <= 1;
  const t = isDay ? day : Math.min(1, night);
  const ox = wide ? lerp(590, 1090, t) : lerp(650, 740, t), oy = 330 - Math.sin(t * Math.PI) * 250;
  const orb = isDay
    ? `<circle cx="${ox}" cy="${oy}" r="56" fill="#FFE04A"/>`
    : `<path d="M${ox + 12} ${oy - 44}a46 46 0 1 0 34 66a38 38 0 0 1 -34 -66z" fill="#FFF3C4"/>`;
  svg.innerHTML = `<title id="scene-title">${look.label}</title>
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.top}"/><stop offset=".8" stop-color="${s.low}"/></linearGradient></defs>
    <rect width="1200" height="620" fill="url(#sky)"/>
    ${s.dark ? `<g fill="#fff">${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>` : ''}
    ${orb}
    <path d="M0 420C120 402 190 330 330 322S560 372 700 366 900 268 1040 288s120 60 160 66v150H0z" fill="${s.far}"/>
    <path d="M0 462c160 -52 330 -26 480 -8s330 -40 470 -38 190 24 250 30v80H0z" fill="${s.near}"/>
    <rect y="${BASE}" width="1200" height="130" fill="#FF4F43"/><rect y="${BASE}" width="1200" height="14" fill="#FFF"/>
    <g transform="translate(${wide ? 120 : 0})">${PLACES[look.place]({ ...look, recipe })}</g>`;
  return s;
}
