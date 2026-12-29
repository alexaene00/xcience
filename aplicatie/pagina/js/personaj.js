// Personajul elevului: un agent secret desenat din piese (față, păr, ochelari, costum...), ca SVG.
// În baza de date stau doar numere (ce piesă din fiecare categorie), iar pagina desenează numai din piesele ei cunoscute.
import { api } from './api.js';
import { h } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, atribute = {}, ...copii) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atribute)) el.setAttribute(k, v);
  el.append(...copii);
  return el;
};

// Amestecă o culoare #rrggbb cu alta, în proporția p (0 = deloc, 1 = complet).
function amesteca(hex, cu, p) {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(cu.slice(1), 16);
  const c = (sh) => Math.round(((a >> sh) & 255) * (1 - p) + ((b >> sh) & 255) * p);
  return `#${[16, 8, 0].map((sh) => c(sh).toString(16).padStart(2, '0')).join('')}`;
}

// ---------------------------------------------------------------- piesele

// Ce trebuie făcut ca să deschizi o piesă: o medalie sau un nivel (din situația agentului, a).
const medalie = (id, nume) => ({ cum: `Se deschide cu medalia „${nume}”.`, ok: (a) => a.medalii.some((m) => m.id === id && m.castigata) });
const nivel = (n) => ({ cum: `Se deschide la nivelul ${n}.`, ok: (a) => a.nivel.numar >= n });

export const CATEGORII = [
  { cheie: 'piele', nume: 'Culoarea pielii', tip: 'culoare', optiuni: [
    { nume: 'Deschis', culoare: '#f6d5b8' }, { nume: 'Bej', culoare: '#eec09a' }, { nume: 'Mediu', culoare: '#d9a074' },
    { nume: 'Bronz', culoare: '#b97a50' }, { nume: 'Brun', culoare: '#8a5535' }, { nume: 'Închis', culoare: '#5e3a24' },
  ] },
  { cheie: 'par', nume: 'Părul', tip: 'stil', optiuni: [
    { nume: 'Chel' }, { nume: 'Scurt' }, { nume: 'Cu cărare' }, { nume: 'Creț' }, { nume: 'Lung' }, { nume: 'Coc' }, { nume: 'Tuns ras' },
  ] },
  { cheie: 'culoarePar', nume: 'Culoarea părului', tip: 'culoare', optiuni: [
    { nume: 'Negru', culoare: '#1c1c24' }, { nume: 'Castaniu închis', culoare: '#4a2c17' }, { nume: 'Castaniu', culoare: '#7b4a22' },
    { nume: 'Șaten', culoare: '#b8863b' }, { nume: 'Blond', culoare: '#e1c068' }, { nume: 'Roșcat', culoare: '#b5412a' },
    { nume: 'Argintiu', culoare: '#c9c9d1', cer: nivel(3) }, { nume: 'Violet', culoare: '#8a4bd1', cer: medalie('serie7', 'Șapte zile la rând') },
  ] },
  { cheie: 'expresie', nume: 'Expresia', tip: 'stil', optiuni: [
    { nume: 'Zâmbet' }, { nume: 'Zâmbet în colț' }, { nume: 'Serios' }, { nume: 'Zâmbet larg' },
  ] },
  { cheie: 'ochelari', nume: 'Ochelari', tip: 'stil', optiuni: [
    { nume: 'Fără ochelari' }, { nume: 'Rotunzi' },
    { nume: 'Aviator', cer: medalie('misiune', 'Misiune îndeplinită') },
    { nume: 'Negri, pătrați', cer: medalie('tema', 'Tema perfectă') },
  ] },
  { cheie: 'costum', nume: 'Costumul', tip: 'culoare', optiuni: [
    { nume: 'Negru', culoare: '#20242e' }, { nume: 'Bleumarin', culoare: '#2c3e63' }, { nume: 'Gri', culoare: '#4b4f58' },
    { nume: 'Vișiniu', culoare: '#5a2a2e' }, { nume: 'Verde închis', culoare: '#1f4a3a' },
    { nume: 'Crem', culoare: '#d8d2c2', cer: medalie('cinci', 'Cinci misiuni') },
  ] },
  { cheie: 'cravata', nume: 'Cravata', tip: 'stil', optiuni: [
    { nume: 'Roșie', culoare: '#b3262d' }, { nume: 'Aurie', culoare: '#c9a24b' }, { nume: 'Albastră', culoare: '#2b6fb3' },
    { nume: 'Neagră', culoare: '#2f2f36' }, { nume: 'Fără cravată' },
    { nume: 'Papion', culoare: '#8c1d2a', cer: medalie('stapan', 'Stăpân pe subiect') },
  ] },
  { cheie: 'accesoriu', nume: 'Echipament', tip: 'stil', optiuni: [
    { nume: 'Nimic' },
    { nume: 'Cască în ureche', cer: medalie('primul-pas', 'Primul pas') },
    { nume: 'Pălărie', cer: medalie('misiune', 'Misiune îndeplinită') },
    { nume: 'Beretă', cer: medalie('singur', 'Singur pe teren') },
    { nume: 'Cască cu microfon', cer: nivel(4) },
  ] },
  { cheie: 'fundal', nume: 'Fundalul', tip: 'culoare', optiuni: [
    { nume: 'Noapte', culoare: '#1a2236' }, { nume: 'Verde adânc', culoare: '#103a34' }, { nume: 'Vișiniu', culoare: '#3a1824' },
    { nume: 'Violet', culoare: '#2a2145' }, { nume: 'Auriu închis', culoare: '#4a3a14', cer: nivel(5) },
  ] },
];

export const IMPLICIT = { piele: 1, par: 1, culoarePar: 1, expresie: 0, ochelari: 0, costum: 0, cravata: 0, accesoriu: 0, fundal: 0 };

// Aspectul primit din baza de date, curățat: orice valoare necunoscută devine cea implicită.
export function curata(aspect) {
  const rezultat = { ...IMPLICIT };
  for (const c of CATEGORII) {
    const v = aspect?.[c.cheie];
    if (Number.isInteger(v) && v >= 0 && v < c.optiuni.length) rezultat[c.cheie] = v;
  }
  return rezultat;
}

export const esteDeschisa = (opt, a) => !opt.cer || Boolean(a && opt.cer.ok(a));

// Un aspect aleator, din piesele deschise.
export function aleator(a) {
  const aspect = {};
  for (const c of CATEGORII) {
    const deschise = c.optiuni.map((o, i) => (esteDeschisa(o, a) ? i : -1)).filter((i) => i >= 0);
    aspect[c.cheie] = deschise[Math.floor(Math.random() * deschise.length)];
  }
  return aspect;
}

// Cât timp elevul nu și-a ales personajul, are unul „din oficiu”, același de fiecare dată pentru el.
export function dinOficiu(seminta = '') {
  let x = 7;
  for (const ch of String(seminta)) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
  const alege = (n) => { x = (x * 1103515245 + 12345) >>> 0; return (x >>> 8) % n; };
  return curata({
    piele: alege(6), par: 1 + alege(6), culoarePar: alege(6), expresie: alege(4),
    ochelari: alege(2), costum: alege(5), cravata: alege(5), accesoriu: 0, fundal: alege(4),
  });
}

// ---------------------------------------------------------------- desenul

const hepta = (cx, cy, r) => Array.from({ length: 7 }, (_, i) => {
  const u = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
  return `${(cx + r * Math.cos(u)).toFixed(1)},${(cy + r * Math.sin(u)).toFixed(1)}`;
}).join(' ');

const OCHI_S = [51, 53];
const OCHI_D = [69, 53];

function parSpate(stil, c) {
  if (stil === 3) return s('ellipse', { cx: 60, cy: 40, rx: 31, ry: 29, fill: c });
  if (stil === 4) return s('path', { d: 'M35 52 C28 24 46 14 60 14 C74 14 92 24 85 52 L88 94 C82 98 74 96 71 90 L49 90 C46 96 38 98 32 94 Z', fill: c });
  if (stil === 5) return s('circle', { cx: 60, cy: 17, r: 9.5, fill: c });
  return null;
}

function parFata(stil, c) {
  const forma = {
    1: 'M37 52 C34 30 45 21 60 21 C75 21 86 30 83 52 C81 44 78 40 74 38 C68 41 52 41 46 38 C42 40 39 44 37 52 Z',
    2: 'M37 53 C32 28 46 19 62 20 C78 21 87 31 83 53 C81 46 79 41 74 38 C66 41 52 39 44 44 C41 46 39 49 37 53 Z',
    3: 'M40 48 C40 38 48 33 60 33 C72 33 80 38 80 48 C76 42 70 40 60 40 C50 40 44 42 40 48 Z',
    4: 'M37 52 C34 30 45 21 60 21 C75 21 86 30 83 52 C82 44 80 40 76 37 C70 39 56 43 44 45 C41 46 38 48 37 52 Z',
    5: 'M37 52 C34 30 45 21 60 21 C75 21 86 30 83 52 C81 44 78 40 74 38 C68 41 52 41 46 38 C42 40 39 44 37 52 Z',
    6: 'M38 48 C37 33 47 27 60 27 C73 27 83 33 82 48 C79 40 72 36 60 36 C48 36 41 40 38 48 Z',
  }[stil];
  return forma ? s('path', { d: forma, fill: c, opacity: stil === 6 ? 0.9 : 1 }) : null;
}

function gura(expresie) {
  const linie = { fill: 'none', stroke: '#5a2a2a', 'stroke-width': 1.8, 'stroke-linecap': 'round' };
  if (expresie === 1) return [s('path', { d: 'M54 68 Q60 70 67 65.5', ...linie }), s('path', { d: 'M67.4 65.2 L68.4 66.4', ...linie, 'stroke-width': 1.2 })];
  if (expresie === 2) return [s('path', { d: 'M54.5 68.5 L65.5 68.5', ...linie })];
  if (expresie === 3) {
    return [s('path', { d: 'M52.5 65.5 Q60 77 67.5 65.5 Z', fill: '#5a2323' }), s('path', { d: 'M54.5 66.3 Q60 69.2 65.5 66.3 Z', fill: '#fff' })];
  }
  return [s('path', { d: 'M53.5 67 Q60 72.5 66.5 67', ...linie })];
}

function sprancene(expresie, culoare) {
  const stil = { fill: 'none', stroke: culoare, 'stroke-width': 2.2, 'stroke-linecap': 'round' };
  if (expresie === 2) return [s('path', { d: 'M44.5 45 Q50 45 56.5 47.5', ...stil }), s('path', { d: 'M63.5 47.5 Q70 45 75.5 45', ...stil })];
  if (expresie === 1) return [s('path', { d: 'M44.5 46.5 Q50 43.5 56.5 46', ...stil }), s('path', { d: 'M63.5 47 Q70 43 75.5 44.5', ...stil })];
  return [s('path', { d: 'M44.5 46.5 Q50 43.5 56.5 46', ...stil }), s('path', { d: 'M63.5 46 Q70 43.5 75.5 46.5', ...stil })];
}

function ochelari(stil) {
  const rama = '#26262d';
  if (stil === 1) {
    const lentila = (cx) => s('circle', { cx, cy: 53, r: 7.6, fill: 'rgba(255,255,255,.14)', stroke: rama, 'stroke-width': 1.7 });
    return [lentila(51), lentila(69), s('path', { d: 'M58.6 52 Q60 50.6 61.4 52', fill: 'none', stroke: rama, 'stroke-width': 1.5 }),
      s('path', { d: 'M43.4 52 L38.5 51 M76.6 52 L81.5 51', fill: 'none', stroke: rama, 'stroke-width': 1.5, 'stroke-linecap': 'round' })];
  }
  if (stil === 2) {
    const lentila = (x) => s('path', { d: `M${x} 47 H${x + 16} Q${x + 16} 61 ${x + 8} 61 Q${x} 61 ${x} 47 Z`, fill: '#14141a', stroke: '#c9a24b', 'stroke-width': 1.4, 'stroke-linejoin': 'round' });
    return [lentila(43), lentila(61), s('path', { d: 'M59 49.5 Q60 48 61 49.5', fill: 'none', stroke: '#c9a24b', 'stroke-width': 1.5 }),
      s('path', { d: 'M43 48 L38.5 50 M77 48 L81.5 50', fill: 'none', stroke: '#c9a24b', 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
      s('path', { d: 'M46 49.5 L50 49.5 M64 49.5 L68 49.5', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.2, 'stroke-linecap': 'round' })];
  }
  if (stil === 3) {
    return [s('rect', { x: 43, y: 46.5, width: 16, height: 11.5, rx: 2.4, fill: '#14141a', stroke: rama, 'stroke-width': 1.4 }),
      s('rect', { x: 61, y: 46.5, width: 16, height: 11.5, rx: 2.4, fill: '#14141a', stroke: rama, 'stroke-width': 1.4 }),
      s('path', { d: 'M59 49.5 L61 49.5 M43 48.5 L38.5 50 M77 48.5 L81.5 50', fill: 'none', stroke: rama, 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      s('path', { d: 'M46 49.5 L50 49.5 M64 49.5 L68 49.5', stroke: 'rgba(255,255,255,.3)', 'stroke-width': 1.2, 'stroke-linecap': 'round' })];
  }
  return [];
}

function echipament(tip, culoareBanda) {
  if (tip === 1) {
    return [s('path', { d: 'M82.6 58 C87 68 80 80 71 88 L66 93', fill: 'none', stroke: '#8a8f9e', 'stroke-width': 1.3, 'stroke-dasharray': '2 1.5', 'stroke-linecap': 'round' }),
      s('circle', { cx: 82.8, cy: 56, r: 2.3, fill: '#15151a', stroke: '#8a8f9e', 'stroke-width': 0.6 })];
  }
  if (tip === 2) {
    return [s('ellipse', { cx: 60, cy: 34, rx: 34, ry: 7.2, fill: '#2a2a31' }),
      s('path', { d: 'M41 34 C40 17 48 10 60 10 C72 10 80 17 79 34 Z', fill: '#36363f' }),
      s('path', { d: 'M41 29.2 L79 29.2 L79.3 34 L40.7 34 Z', fill: culoareBanda }),
      s('path', { d: 'M48 11.5 Q60 17 72 11.5', fill: 'none', stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1.2 })];
  }
  if (tip === 3) {
    return [s('path', { d: 'M35 38 C31 20 48 12 66 14 C84 16 90 28 84 38 C76 32 50 31 35 38 Z', fill: '#8c2b36' }),
      s('circle', { cx: 62.5, cy: 13, r: 2.3, fill: '#6f1f2a' }),
      s('path', { d: 'M36 37.2 C50 32 76 32 84 37.2', fill: 'none', stroke: 'rgba(0,0,0,.28)', 'stroke-width': 1.3 })];
  }
  if (tip === 4) {
    return [s('path', { d: 'M37 50 C36 18 84 18 83 50', fill: 'none', stroke: '#26262d', 'stroke-width': 3.2, 'stroke-linecap': 'round' }),
      s('rect', { x: 33.5, y: 47, width: 6.5, height: 12.5, rx: 3.2, fill: '#26262d', stroke: '#c9a24b', 'stroke-width': 0.9 }),
      s('rect', { x: 80, y: 47, width: 6.5, height: 12.5, rx: 3.2, fill: '#26262d', stroke: '#c9a24b', 'stroke-width': 0.9 }),
      s('path', { d: 'M36.5 58 Q38 71 50 72', fill: 'none', stroke: '#26262d', 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
      s('circle', { cx: 51, cy: 72, r: 2.4, fill: '#26262d' })];
  }
  return [];
}

function cravata(tip, culoare) {
  if (tip === 4) return [];
  if (tip === 5) {
    return [s('path', { d: 'M60 98.5 L50.5 94 L50.5 103 Z', fill: culoare }), s('path', { d: 'M60 98.5 L69.5 94 L69.5 103 Z', fill: culoare }),
      s('circle', { cx: 60, cy: 98.5, r: 2.4, fill: amesteca(culoare, '#000000', 0.25) })];
  }
  return [s('path', { d: 'M56.6 97 L63.4 97 L62.4 102.5 L57.6 102.5 Z', fill: amesteca(culoare, '#000000', 0.18) }),
    s('path', { d: 'M57.8 102.5 L62.2 102.5 L64.6 109.5 L60 113 L55.4 109.5 Z', fill: culoare })];
}

// Desenul personajului (viewBox 120×120), fără nimic din afară: poate sta de mai multe ori în aceeași pagină.
// zona: tot bustul (implicit), doar capul ('cap') sau doar pieptul ('piept'), pentru mostrele din ecranul de alegere.
const ZONE = { cap: '20 4 80 80', piept: '30 60 60 60' };

export function desen(aspect, zona) {
  const a = curata(aspect);
  const piele = CATEGORII[0].optiuni[a.piele].culoare;
  const umbra = amesteca(piele, '#000000', 0.15);
  const par = CATEGORII[2].optiuni[a.culoarePar].culoare;
  const parInchis = amesteca(par, '#000000', 0.3);
  const costum = CATEGORII[5].optiuni[a.costum].culoare;
  const tieOpt = CATEGORII[6].optiuni[a.cravata];
  const fundal = CATEGORII[8].optiuni[a.fundal].culoare;

  const el = s('svg', { viewBox: ZONE[zona] ?? '0 0 120 120', class: 'desen-personaj', role: 'img', 'aria-label': 'Agentul' });
  el.append(
    s('rect', { width: 120, height: 120, fill: fundal }),
    s('path', { d: 'M0 0 H120 V44 L0 76 Z', fill: '#ffffff', opacity: 0.05 }),
    s('circle', { cx: 60, cy: 54, r: 46, fill: '#ffffff', opacity: 0.05 }),
    parSpate(a.par, par),
    // gâtul, cămașa, haina
    s('path', { d: 'M51 66 L51 90 Q60 99 69 90 L69 66 Z', fill: umbra }),
    s('path', { d: 'M43 88 L60 116 L77 88 L70 84 L50 84 Z', fill: '#f4f1ea' }),
    s('path', { d: 'M4 120 C4 102 22 94 44 90 L60 112 L76 90 C98 94 116 102 116 120 Z', fill: costum }),
    s('path', { d: 'M44 90 L60 112 L52 120 L30 120 L38 100 Z', fill: '#ffffff', opacity: 0.07, stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1 }),
    s('path', { d: 'M76 90 L60 112 L68 120 L90 120 L82 100 Z', fill: '#ffffff', opacity: 0.07, stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1 }),
    s('path', { d: 'M48 83.5 L60 96.5 L50 103.5 Z', fill: '#ffffff', stroke: 'rgba(0,0,0,.2)', 'stroke-width': 0.8, 'stroke-linejoin': 'round' }),
    s('path', { d: 'M72 83.5 L60 96.5 L70 103.5 Z', fill: '#ffffff', stroke: 'rgba(0,0,0,.2)', 'stroke-width': 0.8, 'stroke-linejoin': 'round' }),
    ...cravata(a.cravata, tieOpt.culoare ?? '#000'),
    // insigna heptagonală a Unității, la rever
    s('polygon', { points: hepta(37, 108, 3.6), fill: '#e2c47f', stroke: '#8a6a1f', 'stroke-width': 0.5 }),
    // urechile și capul
    s('ellipse', { cx: 38, cy: 54, rx: 3.7, ry: 5.6, fill: piele }),
    s('ellipse', { cx: 82, cy: 54, rx: 3.7, ry: 5.6, fill: piele }),
    s('ellipse', { cx: 38.4, cy: 54.4, rx: 1.7, ry: 3.2, fill: umbra }),
    s('ellipse', { cx: 81.6, cy: 54.4, rx: 1.7, ry: 3.2, fill: umbra }),
    s('path', { d: 'M38 50 C38 30 48 26 60 26 C72 26 82 30 82 50 C82 66 74 78 60 78 C46 78 38 66 38 50 Z', fill: piele }),
    // fața
    ...[OCHI_S, OCHI_D].flatMap(([x, y]) => [
      s('ellipse', { cx: x, cy: y, rx: 2.2, ry: 2.8, fill: '#1f1a17' }),
      s('circle', { cx: x + 0.8, cy: y - 1, r: 0.8, fill: '#ffffff' }),
    ]),
    ...sprancene(a.expresie, parInchis),
    s('path', { d: 'M60 54 Q57.8 60 60.5 61.2', fill: 'none', stroke: umbra, 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
    ...gura(a.expresie),
    parFata(a.par, par),
    ...ochelari(a.ochelari),
    ...echipament(a.accesoriu, tieOpt.culoare && a.cravata !== 5 ? tieOpt.culoare : '#c9a24b'));
  return el;
}

// Portretul în rama heptagonală a mărcii. clasa: mic, mediu, mare (mărimea o dă CSS-ul).
export function portret(aspect, clasa = '', zona) {
  return h('span', { class: `portret ${clasa}`.trim(), 'aria-hidden': 'true' }, desen(aspect, zona));
}

// ---------------------------------------------------------------- în baza de date

// Personajul elevului: ce și-a ales, sau unul din oficiu dacă nu și-a ales încă (sau dacă baza nu are încă tabelul).
export async function personajulMeu(eu) {
  try {
    const rand = await api.personaj(eu.id);
    if (rand) return { exista: true, nume_cod: rand.nume_cod, aspect: curata(rand.aspect) };
  } catch (e) {
    console.warn('Personajul nu a putut fi citit:', e.message);
    return { exista: false, lipsa: true, nume_cod: '', aspect: dinOficiu(eu.id) };
  }
  return { exista: false, nume_cod: '', aspect: dinOficiu(eu.id) };
}
