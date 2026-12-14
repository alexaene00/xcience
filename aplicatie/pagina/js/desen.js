// Desenul unei axe a numerelor, scris în text prin rânduri care încep cu "@":
//   @ punct -3 A            punct cu nume
//   @ distanta -3 0 |-3| = 3   distanța dintre două numere, cu textul ei
//   @ interval [-1; 4)      interval: [ ] capăt inclus, ( ) capăt exclus, -inf / inf
//                           Pe axă, capetele se desenează cu aceleași paranteze, ca în manual.

const LAT = 480; // lățimea desenului, în unitățile lui
const MARGINE = 24;
const RAND = 36; // înălțimea unui rând de distanțe

const numar = (s) => {
  const t = String(s).trim().replace('−', '-').replace(',', '.');
  if (/^[+]?(inf|∞)$/i.test(t)) return Infinity;
  if (/^-(inf|∞)$/i.test(t)) return -Infinity;
  return t !== '' && Number.isFinite(Number(t)) ? Number(t) : null;
};

// Un rând devine un element al desenului; null dacă nu e scris corect.
function citeste(rand) {
  const text = rand.replace(/^\s*@\s*/, '').trim();
  let m = text.match(/^punct\s+(\S+)(?:\s+(.+))?$/i);
  if (m) {
    const x = numar(m[1]);
    return Number.isFinite(x) ? { fel: 'punct', x, nume: m[2] ?? '' } : null;
  }
  m = text.match(/^distan[tț]a\s+(\S+)\s+(\S+)(?:\s+(.+))?$/i);
  if (m) {
    const [a, b] = [numar(m[1]), numar(m[2])];
    return Number.isFinite(a) && Number.isFinite(b) && a !== b
      ? { fel: 'distanta', a: Math.min(a, b), b: Math.max(a, b), nume: m[3] ?? '' } : null;
  }
  // „@ capete -3 5”: nu desenează nimic, doar ține axele mai multor desene la aceleași numere.
  m = text.match(/^capete\s+(\S+)\s+(\S+)$/i);
  if (m) {
    const [a, b] = [numar(m[1]), numar(m[2])];
    return Number.isFinite(a) && Number.isFinite(b) ? { fel: 'capete', a, b } : null;
  }
  m = text.match(/^interval\s+([[(])\s*([^;]+);([^;]+?)\s*([\])])$/i);
  if (m) {
    const [a, b] = [numar(m[2]), numar(m[3])];
    return a !== null && b !== null && a < b
      ? { fel: 'interval', a, b, inchisA: m[1] === '[', inchisB: m[4] === ']' } : null;
  }
  return null;
}

function nod(tag, atribute, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(atribute)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
}

const linie = (x1, y1, x2, y2, clasa) => nod('line', { x1, y1, x2, y2, class: clasa });

const scris = (v) => String(v).replace('.', ',').replace('-', '−');

// Pe desen sunt numai numere: un punct numit cu o literă se scrie A(−3), cu literă mare.
const numePunct = ({ nume, x }) => (/^[a-z]$/i.test(nume) ? `${nume.toUpperCase()}(${scris(x)})` : nume);

// În textul unei distanțe, litera mică a unui punct se înlocuiește cu numărul lui:
// „|a - b|” devine |−2 − 4|. Un număr negativ scăzut sau adunat stă în paranteză.
function textDistanta(nume, puncte) {
  let text = nume.replaceAll('-', '−');
  for (const p of puncte.filter((q) => /^[a-z]$/.test(q.nume))) {
    text = text.replace(new RegExp(`([+−]\\s*)?(?<!\\p{L})${p.nume}(?!\\p{L})`, 'gu'),
      (_, semn = '') => semn + (semn && p.x < 0 ? `(${scris(p.x)})` : scris(p.x)));
  }
  return text;
}

// Paranteza de la un capăt de interval: [ ] dacă numărul aparține, ( ) dacă nu aparține.
// Spatele ei stă exact în dreptul numărului, iar deschiderea e spre interiorul intervalului.
function paranteza(x, y, stanga, inclus) {
  const s = stanga ? 1 : -1;
  const d = inclus
    ? `M${x + 6 * s} ${y - 11}H${x}V${y + 11}H${x + 6 * s}`
    : `M${x + 6 * s} ${y - 12}Q${x - 6 * s} ${y} ${x + 6 * s} ${y + 12}`;
  return nod('path', { d, class: 'paranteza' });
}

// Întoarce desenul (un <svg>) sau null dacă vreun rând nu e scris corect.
export function axa(randuri) {
  const parti = randuri.map(citeste);
  if (parti.some((p) => !p)) return null;

  const valori = parti.flatMap((p) => (p.fel === 'punct' ? [p.x] : [p.a, p.b])).filter(Number.isFinite);
  if (!valori.length) {
    if (!parti.some((p) => p.fel === 'interval')) return null;
    valori.push(0); // (-inf; inf): toată axa, cu originea la mijloc
  }
  const stanga = Math.floor(Math.min(...valori)) - 1;
  const dreapta = Math.ceil(Math.max(...valori)) + 1;
  const X = (v) => {
    if (v === -Infinity) return MARGINE - 14;
    if (v === Infinity) return LAT - MARGINE + 6;
    return MARGINE + ((v - stanga) / (dreapta - stanga)) * (LAT - 2 * MARGINE);
  };

  // Distanțele care se suprapun stau pe rânduri diferite.
  const distante = parti.filter((p) => p.fel === 'distanta');
  const randuriOcupate = [];
  for (const d of distante) {
    let r = randuriOcupate.findIndex((ocupate) => ocupate.every((o) => d.a >= o.b || d.b <= o.a));
    if (r === -1) r = randuriOcupate.push([]) - 1;
    randuriOcupate[r].push(d);
    d.rand = r;
  }

  const puncte = parti.filter((p) => p.fel === 'punct');
  const areIntervale = parti.some((p) => p.fel === 'interval');
  const loculNumelor = puncte.some((p) => p.nume) ? 30 : areIntervale ? 22 : 14;
  const y = loculNumelor + randuriOcupate.length * RAND + 6; // înălțimea axei
  const svg = nod('svg', {
    class: 'desen', viewBox: `0 0 ${LAT} ${y + 34}`, role: 'img', 'aria-label': `Axa numerelor: ${parti.map((p) => p.nume).filter(Boolean).join(', ')}`,
  });

  svg.append(linie(4, y, LAT - 6, y, 'axa'), nod('path', { d: `M${LAT - 14} ${y - 5}L${LAT - 4} ${y}L${LAT - 14} ${y + 5}`, class: 'axa' }));

  // Gradații la numerele întregi; dacă sunt prea multe, doar la cele folosite.
  const marcate = dreapta - stanga <= 16
    ? Array.from({ length: dreapta - stanga + 1 }, (_, i) => stanga + i)
    : [...new Set([0, ...valori])].filter((v) => v >= stanga && v <= dreapta);
  for (const v of new Set([...marcate, ...valori])) {
    svg.append(linie(X(v), y - 4, X(v), y + 4, 'axa'),
      nod('text', { x: X(v), y: y + (areIntervale ? 26 : 22), class: 'gradatie' }, scris(v)));
  }

  if (areIntervale) {
    svg.append(nod('text', { x: 16, y: y - 13 }, '−∞'), nod('text', { x: LAT - 18, y: y - 13 }, '+∞'));
  }
  for (const p of parti.filter((q) => q.fel === 'interval')) {
    svg.append(linie(X(p.a), y, X(p.b), y, 'interval'));
    if (Number.isFinite(p.a)) svg.append(paranteza(X(p.a), y, true, p.inchisA));
    if (Number.isFinite(p.b)) svg.append(paranteza(X(p.b), y, false, p.inchisB));
  }

  for (const d of distante) {
    const sus = y - loculNumelor - 4 - d.rand * RAND;
    // linia punctată se întrerupe în dreptul numelui unui punct, să nu-l taie
    for (const x of [d.a, d.b]) {
      if (puncte.some((p) => p.x === x && p.nume)) svg.append(linie(X(x), sus, X(x), y - 30, 'ghid'));
      else svg.append(linie(X(x), sus, X(x), y, 'ghid'));
    }
    svg.append(linie(X(d.a) + 2, sus, X(d.b) - 2, sus, 'distanta'),
      linie(X(d.a) + 2, sus - 6, X(d.a) + 2, sus + 6, 'distanta'),
      linie(X(d.b) - 2, sus - 6, X(d.b) - 2, sus + 6, 'distanta'),
      nod('text', { x: (X(d.a) + X(d.b)) / 2, y: sus - 9, class: 'masura' }, textDistanta(d.nume, puncte)));
  }

  for (const p of puncte) {
    svg.append(nod('circle', { cx: X(p.x), cy: y, r: 6, class: 'capat plin' }),
      nod('text', { x: X(p.x), y: y - 12, class: 'nume' }, numePunct(p)));
  }
  return svg;
}
