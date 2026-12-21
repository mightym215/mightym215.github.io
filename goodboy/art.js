// The whole cast, drawn from simple shapes so every character shares the same hand.
const INK = '#2A0E57';
const eyes = (y, gap, mood, r = 6) => [-gap, gap].map((x) =>
  mood === 'happy' ? `<path d="M${x - 8} ${y + 3}q8 -12 16 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    : mood === 'sad' ? `<ellipse cx="${x}" cy="${y + 2}" rx="${r}" ry="${r + 1}" fill="${INK}"/><path d="M${x - 11} ${y - 12 + (x < 0 ? 5 : 0)}l22 ${x < 0 ? -5 : 5}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 2}" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 3}" r="2.4" fill="#fff"/>`).join('');
const smile = (y, w, mood, c = INK) => mood === 'sad'
  ? `<path d="M${-w} ${y + 6}q${w} -10 ${2 * w} 0" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`
  : `<path d="M${-w} ${y}q${w} ${mood === 'happy' ? 15 : 9} ${2 * w} 0" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`;
const body = (c, belly) => `<path d="M-52 100C-60 40 -40 6 0 6S60 40 52 100z" fill="${c}"/>${belly ? `<path d="M-28 100C-34 58 -22 36 0 36S34 58 28 100z" fill="${belly}"/>` : ''}`;
const head = (c, rx = 58, ry = 52) => `<ellipse cy="-34" rx="${rx}" ry="${ry}" fill="${c}"/>`;

const CAST = {
  duck: (m) => `${body('#FFD43B', '#FFE98A')}${head('#FFD43B', 50, 48)}<path d="M-6 -80q-14 -22 6 -28q-2 12 10 14q10 -6 14 4q-8 14 -20 12z" fill="#FFD43B"/>${eyes(-42, 21, m)}<path d="M-27 -26q27 -13 54 0q-5 20 -27 20t-27 -20z" fill="#FF8A1F"/><path d="M-20 -20q20 7 40 0" fill="none" stroke="#C85A00" stroke-width="3.5" stroke-linecap="round"/><path d="M-52 40q-26 14 -18 40q20 0 30 -14z" fill="#F5BE12"/>`,
  frog: (m) => `${body('#5FCB46', '#C8F2A6')}<circle cx="-30" cy="-76" r="22" fill="#5FCB46"/><circle cx="30" cy="-76" r="22" fill="#5FCB46"/>${head('#5FCB46', 62, 46)}<circle cx="-30" cy="-78" r="14" fill="#fff"/><circle cx="30" cy="-78" r="14" fill="#fff"/>${eyes(-77, 30, m, 5.5)}${smile(-28, 34, m)}<circle cx="-45" cy="-28" r="8" fill="#FF8DB9"/><circle cx="45" cy="-28" r="8" fill="#FF8DB9"/>`,
  cat: (m) => `${body('#FF9A4D', '#FFE2C2')}<path d="M-56 -46L-50 -104L-12 -80zM56 -46L50 -104L12 -80z" fill="#FF9A4D"/><path d="M-46 -62L-43 -90L-24 -76zM46 -62L43 -90L24 -76z" fill="#FFB9CF"/>${head('#FF9A4D')}<path d="M-9 -84v16M0 -86v20M9 -84v16" stroke="#D9661C" stroke-width="5" stroke-linecap="round"/>${eyes(-38, 24, m)}<path d="M-6 -24h12l-6 7z" fill="#FF5FA8"/>${smile(-14, 9, m)}<path d="M-40 -22l-26 -4M-40 -15l-26 5M40 -22l26 -4M40 -15l26 5" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`,
  bunny: (m) => `${body('#FFF', '#FFD9E9')}<ellipse cx="-24" cy="-112" rx="15" ry="42" fill="#fff" transform="rotate(-8 -24 -112)"/><ellipse cx="26" cy="-112" rx="15" ry="42" fill="#fff" transform="rotate(12 26 -112)"/><ellipse cx="-24" cy="-110" rx="7" ry="29" fill="#FFB9D6" transform="rotate(-8 -24 -110)"/><ellipse cx="26" cy="-110" rx="7" ry="29" fill="#FFB9D6" transform="rotate(12 26 -110)"/>${head('#fff', 54, 48)}${eyes(-38, 22, m)}<path d="M-6 -24h12l-6 7z" fill="#FF5FA8"/><rect x="-8" y="-13" width="7" height="11" rx="2" fill="#E9E1F6"/><rect x="1" y="-13" width="7" height="11" rx="2" fill="#E9E1F6"/><circle cx="-37" cy="-21" r="8" fill="#FFC3DB"/><circle cx="37" cy="-21" r="8" fill="#FFC3DB"/>`,
  bear: (m) => `${body('#9A5A33', '#D9A679')}<circle cx="-42" cy="-76" r="19" fill="#9A5A33"/><circle cx="42" cy="-76" r="19" fill="#9A5A33"/><circle cx="-42" cy="-76" r="9" fill="#D9A679"/><circle cx="42" cy="-76" r="9" fill="#D9A679"/>${head('#9A5A33', 62, 54)}<ellipse cy="-19" rx="26" ry="19" fill="#E8C29C"/>${eyes(-44, 24, m)}<ellipse cy="-27" rx="9" ry="6" fill="${INK}"/>${smile(-17, 9, m)}`,
  raccoon: (m) => `<path d="M-60 100C-66 40 -44 4 0 4S66 40 60 100z" fill="#D8A24A"/><path d="M0 14v86M-26 10L0 44L26 10" fill="none" stroke="#9C6B1E" stroke-width="6" stroke-linejoin="round"/><circle cx="-13" cy="62" r="4.5" fill="#6E4709"/><circle cx="13" cy="62" r="4.5" fill="#6E4709"/><circle cx="-42" cy="-76" r="18" fill="#8D93AB"/><circle cx="42" cy="-76" r="18" fill="#8D93AB"/><circle cx="-42" cy="-76" r="9" fill="#4A4E66"/><circle cx="42" cy="-76" r="9" fill="#4A4E66"/>${head('#A9AEC4', 62, 50)}<path d="M-62 -36q22 -26 54 -8q8 5 16 0q32 -18 54 8q-12 26 -40 20q-14 -4 -22 -12q-8 8 -22 12q-28 6 -40 -20z" fill="#42465E"/><ellipse cy="-12" rx="21" ry="14" fill="#fff"/><circle cx="-26" cy="-36" r="12" fill="#fff"/><circle cx="26" cy="-36" r="12" fill="#fff"/>${eyes(-36, 26, m, 5.5)}<ellipse cy="-20" rx="8" ry="5.5" fill="${INK}"/>${smile(-9, 11, m)}`,
  fox: (m) => `${body('#F2622E', '#FFF')}<path d="M-60 -50L-58 -112L-14 -82zM60 -50L58 -112L14 -82z" fill="#F2622E"/><path d="M-49 -66L-48 -96L-28 -80zM49 -66L48 -96L28 -80z" fill="#54229F"/><path d="M-60 -48q60 -58 120 0q-10 30 -60 56q-50 -26 -60 -56z" fill="#F2622E"/><path d="M-58 -40q22 -6 40 10q12 12 18 12q6 0 18 -12q18 -16 40 -10q-12 26 -58 48q-46 -22 -58 -48z" fill="#fff"/>${m === 'sad' ? eyes(-46, 24, m) : `<path d="M-46 -54h38v8q0 14 -19 14t-19 -14zM8 -54h38v8q0 14 -19 14T8 -46zM-8 -50h16" fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-38 -49l9 9M16 -49l9 9" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`}<ellipse cy="0" rx="9" ry="7" fill="${INK}"/>`,
};

export const critter = (look, mood = 'ok') => `<g>${CAST[look](mood)}</g>`;
export const portrait = (look, mood) => `<svg viewBox="-74 -158 148 262" aria-hidden="true">${critter(look, mood)}</svg>`;

const curl = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export function pup(mood = 'ok', tag = '') {
  const A = '#E9AE63', B = '#D8944A', L = '#F9D9A4';
  const ear = (s) => [[-78, -74, 24], [-90, -50, 25], [-92, -22, 24], [-84, 2, 20]].map(([x, y, r]) => curl(x * s, y, r, B)).join('');
  const top = [[-52, -98, 25], [-24, -114, 27], [8, -118, 27], [38, -106, 26], [60, -86, 22], [-68, -76, 20]].map(([x, y, r]) => curl(x, y, r, A)).join('');
  const m = mood === 'happy'
    ? `<path d="M-22 -16q22 10 44 0q0 36 -22 36t-22 -36z" fill="#7A1B3B"/><path d="M-13 4q13 -10 26 0q0 26 -13 26t-13 -26z" fill="#FF7FA6"/>`
    : mood === 'charmed' ? `<path d="M-15 -14q15 18 30 0" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/><path d="M-3 -4q0 22 9 22t9 -24z" fill="#FF7FA6"/>`
      : `<path d="M-18 -13q9 9 18 0q9 9 18 0" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`;
  const heart = (x) => `<path d="M${x} -34c-20 -13 -15 -29 -6 -29q5 0 6 6q1 -6 6 -6c9 0 14 16 -6 29z" fill="#FF3D8B"/>`;
  const eye = mood === 'charmed' ? heart(-31) + heart(31)
    : mood === 'firm' ? [-31, 31].map((x) => `<ellipse cx="${x}" cy="-46" rx="9" ry="10" fill="${INK}"/><circle cx="${x + 3}" cy="-49" r="3" fill="#fff"/><path d="M${x - 14} ${x < 0 ? -66 : -60}l28 ${x < 0 ? 6 : -6}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`).join('')
      : mood === 'happy' ? [-31, 31].map((x) => `<path d="M${x - 11} -42q11 -17 22 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`).join('')
        : [-31, 31].map((x) => `<ellipse cx="${x}" cy="-47" rx="10" ry="12" fill="${INK}"/><circle cx="${x + 3.5}" cy="-51" r="3.6" fill="#fff"/>`).join('');
  return `<g class="tail"><path d="M66 118q54 -14 50 -64" fill="none" stroke="${A}" stroke-width="30" stroke-linecap="round"/>${curl(116, 48, 22, L)}</g>
  <g class="bob"><path d="M-84 190C-96 90 -66 26 0 26S96 90 84 190z" fill="${A}"/>
  ${[[-74, 84], [-80, 116], [74, 84], [82, 116]].map(([x, y]) => curl(x, y, 21, A)).join('')}
  <path d="M-56 190V92q56 26 112 0v98z" fill="#fff"/><path d="M-56 92L-40 40M56 92L40 40" stroke="#fff" stroke-width="12"/><path d="M0 128l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="#FF5FA8"/>
  ${ear(1)}${ear(-1)}<ellipse cy="-46" rx="80" ry="72" fill="${A}"/>${top}
  ${[[-24, -10, 21], [24, -10, 21], [0, -22, 24], [0, 6, 20]].map(([x, y, r]) => curl(x, y, r, L)).join('')}
  ${eye}<path d="M-14 -36q14 -8 28 0q0 16 -14 16t-14 -16z" fill="${INK}"/><ellipse cx="-4" cy="-34" rx="5" ry="2.6" fill="#fff" opacity=".7"/>${m}
  <circle cx="-56" cy="-22" r="11" fill="#FF8DB9" opacity=".7"/><circle cx="56" cy="-22" r="11" fill="#FF8DB9" opacity=".7"/>
  <path d="M-58 34q58 34 116 0" fill="none" stroke="#FF4B4B" stroke-width="17" stroke-linecap="round"/><circle cx="0" cy="65" r="17" fill="#FFD43B" stroke="${INK}" stroke-width="4"/><text y="71" text-anchor="middle" font-family="Grandstander,sans-serif" font-weight="800" font-size="19" fill="${INK}">${tag}</text></g>`;
}

const ITEMS = {
  biscuit: `<g fill="#E8A24C"><circle cx="-24" cy="-9" r="12"/><circle cx="-24" cy="9" r="12"/><circle cx="24" cy="-9" r="12"/><circle cx="24" cy="9" r="12"/><rect x="-26" y="-10" width="52" height="20"/></g>`,
  cupcake: `<path d="M-22 2h44l-7 30h-30z" fill="#4CC9FF"/><path d="M-28 4q-4 -18 14 -20q2 -16 14 -16t14 16q18 2 14 20z" fill="#FF8DC2"/><circle cy="-34" r="7" fill="#FF4B4B"/>`,
  cake: `<rect x="-36" y="0" width="72" height="34" rx="6" fill="#FFD9E9"/><rect x="-26" y="-28" width="52" height="30" rx="6" fill="#fff"/><path d="M-36 8q9 12 18 0t18 0 18 0 18 0v-8h-72z" fill="#FF5FA8"/><circle cy="-34" r="7" fill="#FF4B4B"/>`,
};
export const item = (id) => ITEMS[id] ?? ITEMS.biscuit;

export function shop() {
  const awn = Array.from({ length: 17 }, (_, i) => `<path d="M${i * 75 - 38} 0h75v46a37.5 34 0 0 1 -75 0z" fill="${i % 2 ? '#fff' : '#FF5FA8'}"/>`).join('');
  const loaf = (x, y, c) => `<path d="M${x} ${y}q0 -34 40 -34t40 34z" fill="${c}"/><path d="M${x + 20} ${y - 20}l8 -9M${x + 38} ${y - 22}l8 -9M${x + 56} ${y - 20}l6 -8" stroke="#FFF1D0" stroke-width="5" stroke-linecap="round"/>`;
  return `<rect width="1200" height="560" fill="#4CC9FF"/>
  <g fill="#6FD6FF">${Array.from({ length: 13 }, (_, i) => `<rect x="${i * 100}" width="50" height="560"/>`).join('')}</g>
  ${awn}
  <g><rect x="50" y="222" width="250" height="14" rx="7" fill="#B66A2C"/>${loaf(66, 222, '#D9853B')}${loaf(154, 222, '#E9A24E')}<rect x="250" y="176" width="34" height="46" rx="8" fill="#FFD43B"/></g>
  <g><rect x="900" y="222" width="250" height="14" rx="7" fill="#B66A2C"/>${loaf(1052, 222, '#D9853B')}<rect x="916" y="166" width="38" height="56" rx="8" fill="#7BE05A"/><rect x="964" y="182" width="38" height="40" rx="8" fill="#FF9736"/></g>
  <g id="guest" transform="translate(-260 402) scale(1.22)"></g>
  <g id="dog" transform="translate(762 306) scale(1.02)"></g>
  <rect y="452" width="1200" height="120" fill="#FFD43B"/><rect y="452" width="1200" height="20" fill="#fff"/>
  <g fill="#FFB61F">${Array.from({ length: 12 }, (_, i) => `<circle cx="${i * 105 + 30}" cy="516" r="16"/>`).join('')}</g>
  <g transform="translate(990 360)"><rect x="-46" y="0" width="92" height="94" rx="20" fill="#fff" fill-opacity=".72" stroke="#fff" stroke-width="6"/><rect x="-52" y="-16" width="104" height="22" rx="9" fill="#54229F"/><g id="jar" transform="translate(0 52)"></g></g>
  <g id="gift" transform="translate(762 440)" opacity="0"></g>`;
}
export const paw = `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="43" rx="15" ry="12"/><ellipse cx="13" cy="29" rx="6.5" ry="9"/><ellipse cx="25" cy="17" rx="6.5" ry="9"/><ellipse cx="40" cy="17" rx="6.5" ry="9"/><ellipse cx="52" cy="29" rx="6.5" ry="9"/></svg>`;
