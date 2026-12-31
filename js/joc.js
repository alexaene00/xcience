// Jocul din Heptagon Unit: gradele, medaliile, XP-ul și sărbătorile la avansare.
// Totul se calculează în pagină, din ce vede elevul (pași, bife, teme, întrebări), la fel ca punctele din statistici.js.
import { api } from './api.js';
import { h, icon, baraProgres, textBogat } from './ui.js';
import { peSubiect, aduna, puncte, nivel, mers, calificativ, zileLaRand } from './statistici.js';
import { portret } from './personaj.js';
import { capitole, ANI, RANGURI, LATIME, INALTIME } from './sezoane.js';
import { celula } from './puzzle.js';
import { asezare } from './sezoane.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, atribute = {}, ...copii) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atribute)) el.setAttribute(k, v);
  el.append(...copii);
  return el;
};

// ---------------------------------------------------------------- situația agentului

const ZI = 86_400_000;

// Cel mai lung șir de zile la rând în care a lucrat, din toată istoria lui.
function celMaiLungSir(progres, teme) {
  const zile = new Set([...progres.map((p) => p.facut_la), ...teme.map((t) => t.trimis_la)]
    .filter(Boolean).map((t) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / ZI; }));
  let cel = 0;
  for (const z of zile) {
    if (zile.has(z - 1)) continue; // începe un șir doar din prima lui zi
    let n = 0;
    while (zile.has(z + n)) n += 1;
    cel = Math.max(cel, n);
  }
  return cel;
}

export const MEDALII = [
  { id: 'primul-pas', nume: 'Primul pas', cum: 'Parcurge primul pas dintr-o misiune.', ico: 'start', ok: (a) => a.pasiFacuti >= 1 },
  { id: 'misiune', nume: 'Misiune îndeplinită', cum: 'Termină toate fazele unei misiuni.', ico: 'bifat', ok: (a) => a.misiuniGata.size >= 1 },
  { id: 'cinci', nume: 'Cinci misiuni', cum: 'Îndeplinește 5 misiuni.', ico: 'carte', ok: (a) => a.misiuniGata.size >= 5 },
  { id: 'singur', nume: 'Singur pe teren', cum: 'Rezolvă 5 exerciții la clasă fără ajutor.', ico: 'stea', ok: (a) => a.singur >= 5 },
  { id: 'tema', nume: 'Tema perfectă', cum: 'Primește prima temă corectă.', ico: 'teme', ok: (a) => a.temeCorecte >= 1 },
  { id: 'stapan', nume: 'Stăpân pe subiect', cum: 'Îndeplinește o misiune și rezolvă singur cel puțin 80% din exercițiile și temele ei.', ico: 'fulger', ok: (a) => a.stapanite >= 1 },
  { id: 'serie3', nume: 'Trei zile la rând', cum: 'Lucrează 3 zile la rând.', ico: 'foc', ok: (a) => a.maxSir >= 3 },
  { id: 'serie7', nume: 'Șapte zile la rând', cum: 'Lucrează 7 zile la rând.', ico: 'foc', ok: (a) => a.maxSir >= 7 },
  { id: 'curios', nume: 'Curios', cum: 'Pune prima întrebare profesorului.', ico: 'chat', ok: (a) => a.intrebari >= 1 },
  { id: 'a-saptea', nume: 'A șaptea piesă', cum: 'Ajungi la nivelul 7.', ico: 'baza', ok: (a) => a.nivel.numar >= 7 },
];

// pasi: cei pe care îi vede elevul; progres, teme, intrebari: ale lui.
export function agent({ pasi, progres, teme, intrebari = [], subiecte = [], puzzle = [], clasa = 9 }) {
  const situatii = peSubiect(pasi, progres, teme);
  const suma = aduna([...situatii.values()]);
  const xp = puncte(suma);
  const misiuniGata = new Set();
  let stapanite = 0;
  for (const [id, s] of situatii) {
    const m = mers(s);
    if (!m.total || m.facut < m.total) continue;
    misiuniGata.add(id);
    if (calificativ(s)?.fel === 'gata') stapanite += 1;
  }
  const { zile, azi } = zileLaRand(progres, teme);
  const a = {
    situatii, suma, xp, nivel: nivel(xp), misiuniGata, stapanite, zile, azi,
    maxSir: celMaiLungSir(progres, teme),
    pasiFacuti: suma.teorie.facut + suma.clasa.facut + suma.tema.corecte + suma.tema.asteapta + suma.tema.refacut,
    singur: suma.clasa.singur,
    temeCorecte: suma.tema.corecte,
    intrebari: intrebari.length,
  };
  a.medalii = MEDALII.map((m) => ({ ...m, castigata: m.ok(a) }));

  // Anii jocului: capitolele fiecărei clase, câte sunt încheiate (fiecare dă o medalie și o piesă de puzzle),
  // puzzle-ul anului și dacă anul e deschis. Anii dinaintea clasei elevului se socotesc făcuți la școală.
  const deRezolvat = new Set(puzzle.map((p) => p.clasa));
  const dupaClasa = capitole(subiecte);
  a.ani = ANI.map((an) => {
    const cap = (dupaClasa.get(an) ?? []).map((c) => ({ ...c, gata: c.ids.every((id) => misiuniGata.has(id)) }));
    const piese = cap.filter((c) => c.gata).length;
    const rezolvat = deRezolvat.has(an);
    const scoala = an < clasa;
    return { clasa: an, capitole: cap, piese, total: cap.length, rezolvat, scoala, incheiat: rezolvat || scoala,
      deAsamblat: cap.length > 0 && piese === cap.length && !rezolvat && an >= clasa };
  });
  a.ani.forEach((an, i) => { an.deschis = an.clasa <= clasa || a.ani[i - 1].incheiat; });
  a.rang = a.ani.filter((an) => an.incheiat).length;
  a.grad = RANGURI[a.rang];
  a.capitoleGata = a.ani.flatMap((an) => an.capitole.filter((c) => c.gata).map((c) => c.cheie));
  return a;
}

// ---------------------------------------------------------------- datele jocului din baza de date

let cacheSubiecte = { t: 0, randuri: [] };

// Programa elevului (după profilul lui), păstrată câteva minute ca să nu o cerem la fiecare verificare.
export async function subiectelePentru(eu) {
  if (Date.now() - cacheSubiecte.t > 300_000) cacheSubiecte = { t: Date.now(), randuri: await api.subiecte() };
  return cacheSubiecte.randuri.filter((s) => s.profiluri.includes(eu.profil || 'm1'));
}

// Anii la care elevul a pus puzzle-ul în ordine. Dacă baza nu are încă tabelul, jocul merge fără (nimeni nu a încheiat vreun an).
export async function puzzleleMele(elevId) {
  try { return await api.puzzle(elevId); } catch (e) { console.warn('Puzzle-urile nu au putut fi citite:', e.message); return []; }
}

// Situația elevului autentificat, citită acum din baza de date.
export async function situatiaMea(eu) {
  const [pasi, progres, teme, intrebari, subiecte, puzzle] = await Promise.all([
    api.toatePasii(), api.progres(eu.id), api.teme(), api.intrebari(), subiectelePentru(eu), puzzleleMele(eu.id)]);
  return agent({ pasi: pasi.filter((p) => p.publicat), progres, teme, intrebari, subiecte, puzzle, clasa: eu.clasa || 9 });
}

// Câte stele (1–3) primește o misiune îndeplinită, după cât a rezolvat singur; null dacă încă nu se poate judeca.
export function steleMisiune(situatie) {
  const c = calificativ(situatie);
  return c ? { gata: 3, accent: 2, asteapta: 1 }[c.fel] : null;
}

// ---------------------------------------------------------------- desene: insignă, stele, medalii

const colt = (r, i, c = 50) => {
  const unghi = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
  // heptagonul are mai puțin sub centru decât deasupra; îl coborâm puțin ca să stea la mijloc
  return [c + r * Math.cos(unghi), c + r * Math.sin(unghi) + r * 0.05];
};
const punct = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

// Insigna gradului: heptagonul mărcii, cu atâtea laturi aprinse câte niveluri are (cele 7 piese);
// de la nivelul 8 apare al doilea heptagon, la 9 inelul, la 10 cele patru semne ale vizorului.
export function insigna(n, clasa = '') {
  const R = 33;
  const laturi = Array.from({ length: 7 }, (_, i) =>
    svg('path', { class: `latura${i < Math.min(n, 7) ? ' aprinsa' : ''}`, d: `M${punct(colt(R, i))}L${punct(colt(R, (i + 1) % 7))}` }));
  const el = svg('svg', { viewBox: '0 0 100 100', class: `insigna-grad ${clasa}`, role: 'img', 'aria-label': `Nivelul ${n}` },
    svg('path', { class: 'baza-ins', d: `M${Array.from({ length: 7 }, (_, i) => punct(colt(R, i))).join('L')}Z` }),
    ...laturi);
  if (n >= 8) el.append(svg('path', { class: 'extern', d: `M${Array.from({ length: 7 }, (_, i) => punct(colt(44, i))).join('L')}Z` }));
  if (n >= 9) el.append(svg('circle', { class: 'inel', cx: 50, cy: 51, r: 24 }));
  if (n >= 10) {
    for (const [x1, y1, x2, y2] of [[50, 1, 50, 7], [50, 95, 50, 99], [1, 52, 7, 52], [93, 52, 99, 52]]) {
      el.append(svg('line', { class: 'semn', x1, y1, x2, y2 }));
    }
  }
  const text = svg('text', { class: 'nr', x: 50, y: 51, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  text.textContent = String(n);
  if (n >= 10) text.setAttribute('font-size', '24');
  el.append(text);
  return el;
}

// Insigna gradului de la sfârșit de an: heptagonul mărcii cu atâtea „V”-uri câți ani a încheiat (la Comandant, și o stea).
export function insignaRang(r, clasa = '') {
  const R = 40;
  const contur = `M${Array.from({ length: 7 }, (_, i) => punct(colt(R, i))).join('L')}Z`;
  const el = svg('svg', { viewBox: '0 0 100 100', class: `insigna-rang ${clasa}`, role: 'img', 'aria-label': RANGURI[r] },
    svg('path', { class: 'baza-ins', d: contur }), svg('path', { class: 'contur', d: contur }));
  const v = r === 4 ? 2 : Math.min(r, 3);
  const y0 = 53 - 6 - ((v - 1) * 11) / 2 + (r === 4 ? 8 : 0);
  for (let i = 0; i < v; i += 1) {
    const y = y0 + i * 11;
    el.append(svg('path', { class: 'v', d: `M33 ${y} L50 ${y + 12} L67 ${y}` }));
  }
  if (r === 0) el.append(svg('circle', { class: 'v', cx: 50, cy: 51, r: 7 }));
  if (r === 4) {
    const stea = Array.from({ length: 10 }, (_, i) => {
      const u = -Math.PI / 2 + (i * Math.PI) / 5;
      const ra = i % 2 ? 5 : 12;
      return `${(50 + ra * Math.cos(u)).toFixed(1)} ${(32 + ra * Math.sin(u)).toFixed(1)}`;
    }).join('L');
    el.append(svg('path', { class: 'stea-rang', d: `M${stea}Z` }));
  }
  return el;
}

export function stele(n, total = 3) {
  return h('span', { class: 'stele', role: 'img', 'aria-label': `${n} din ${total} stele` },
    Array.from({ length: total }, (_, i) => {
      const s = icon('stea');
      if (i < n) s.classList.add('plina');
      return s;
    }));
}

export function medalieEl(m, { mare = false } = {}) {
  return h('div', {
    class: `medalie ${m.castigata ? 'castigata' : 'blocata'}${mare ? ' mare' : ''}`,
    title: `${m.nume}: ${m.cum}${m.castigata ? '' : ' (încă nu o ai)'}`,
  },
  h('span', { class: 'medalie-forma' }, h('span', { class: 'medalie-miez' }, icon(m.castigata ? m.ico : 'lacat'))),
  mare && h('span', { class: 'medalie-text' }, h('strong', null, m.nume), h('small', null, m.cum)));
}

// Portretul mare al agentului, cu insigna nivelului lipită în colț (pe cardul agentului și în dosar).
export function figuraAgent(a, personaj) {
  return h('span', { class: 'agent-figura' }, portret(personaj?.aspect, 'mare'), insigna(a.nivel.numar, 'colt'));
}

// Agentul, gradul și XP-ul, în meniu.
export function hud(a, personaj) {
  const n = a.nivel;
  return h('a', { class: 'hud', href: '#/cont', title: `${personaj?.nume_cod ? `${personaj.nume_cod}, ` : ''}${a.grad}, nivelul ${n.numar}, ${n.puncte} XP. Deschide dosarul tău.` },
    h('span', { class: 'hud-figura' },
      portret(personaj?.aspect, 'in-hud'),
      h('span', { class: 'nivel-chip', 'aria-hidden': 'true' }, n.numar)),
    h('span', { class: 'hud-text' },
      personaj?.nume_cod && h('small', { class: 'hud-cod' }, personaj.nume_cod),
      h('strong', null, a.grad),
      h('small', { class: 'hud-linie' },
        h('span', null, `Niv. ${n.numar} · ${n.puncte} XP`),
        a.zile > 0 && h('span', { class: 'hud-sir', title: `${a.zile} ${a.zile === 1 ? 'zi' : 'zile'} la rând` }, icon('foc'), a.zile)),
      baraProgres(n.facut, n.total)));
}

// ---------------------------------------------------------------- ce s-a schimbat de data trecută

const cheie = (id) => `hu:v1:${id}`;

function citeste(id) {
  try { return JSON.parse(localStorage.getItem(cheie(id))); } catch { return null; }
}

function scrie(id, valoare) {
  try { localStorage.setItem(cheie(id), JSON.stringify(valoare)); } catch { /* browser fără memorie locală: fără sărbători, dar totul merge */ }
}

// Compară situația de acum cu cea văzută data trecută și întoarce ce e nou: misiuni îndeplinite, medalii, nivel.
// La prima vizită doar notează unde a ajuns elevul, ca să nu primească sărbători pentru tot ce a făcut deja.
export function noutati(elevId, a) {
  const acum = {
    nivel: a.nivel.numar,
    gata: [...a.misiuniGata],
    medalii: a.medalii.filter((m) => m.castigata).map((m) => m.id),
    capitole: a.capitoleGata,
  };
  const vechi = citeste(elevId);
  scrie(elevId, vechi ? {
    nivel: Math.max(vechi.nivel, acum.nivel),
    gata: [...new Set([...vechi.gata, ...acum.gata])],
    medalii: [...new Set([...vechi.medalii, ...acum.medalii])],
    capitole: [...new Set([...(vechi.capitole ?? []), ...acum.capitole])],
  } : acum);
  if (!vechi) return [];
  // Capitolele nu erau urmărite în versiunile vechi: la prima citire doar le notăm, fără sărbători pentru tot ce era deja făcut.
  const capitoleNoi = vechi.capitole ? acum.capitole.filter((c) => !vechi.capitole.includes(c)) : [];
  return [
    ...acum.gata.filter((id) => !vechi.gata.includes(id)).map((id) => ({ tip: 'misiune', id })),
    ...capitoleNoi.map((cheie) => ({ tip: 'capitol', cheie })),
    ...a.medalii.filter((m) => m.castigata && !vechi.medalii.includes(m.id)).map((medalie) => ({ tip: 'medalie', medalie })),
    ...(acum.nivel > vechi.nivel ? [{ tip: 'nivel' }] : []),
  ];
}

// ---------------------------------------------------------------- sărbători

function particule() {
  return h('div', { class: 'particule', 'aria-hidden': 'true' }, Array.from({ length: 30 }, (_, i) => {
    const el = h('span');
    const unghi = (i / 30) * 2 * Math.PI + Math.random() * 0.4;
    const distanta = 120 + Math.random() * 190;
    el.style.setProperty('--x', `${Math.cos(unghi) * distanta}px`);
    el.style.setProperty('--y', `${Math.sin(unghi) * distanta - 60}px`);
    el.style.setProperty('--rot', `${Math.round(Math.random() * 540 - 270)}deg`);
    el.style.setProperty('--mar', `${8 + Math.round(Math.random() * 10)}px`);
    el.style.setProperty('--intarziere', `${Math.round(Math.random() * 180)}ms`);
    el.className = i % 5 === 0 ? 'p portocaliu' : 'p';
    return el;
  }));
}

function fereastraSarbatoare({ eticheta, titlu, text, vizual, buton = 'Mai departe', spre, poveste }) {
  return new Promise((gata) => {
    // spre: o adresă (#/...) la care duce butonul principal; atunci apare și „Mai târziu”.
    const d = h('dialog', { class: 'sarbatoare' },
      particule(),
      h('div', { class: 'sarbatoare-corp' },
        h('small', { class: 'sarbatoare-eticheta' }, eticheta),
        h('div', { class: 'sarbatoare-vizual' }, vizual),
        h('h2', null, titlu),
        poveste && h('div', { class: 'sarbatoare-poveste' }, textBogat(poveste)),
        text && h('p', null, text),
        h('div', { class: 'butoane centru' },
          h('button', { type: 'button', autofocus: true, onclick: () => { if (spre) location.hash = spre; d.close(); } }, buton),
          spre && h('button', { type: 'button', class: 'secundar', onclick: () => d.close() }, 'Mai târziu'))));
    d.addEventListener('close', () => { d.remove(); gata(); });
    document.body.append(d);
    d.showModal();
  });
}

// evenimente: ce întoarce noutati(); infoMisiune: id misiune -> { titlu, epilog } (se caută doar la nevoie).
export async function sarbatoreste(evenimente, a, infoMisiune) {
  for (const ev of evenimente) {
    if (ev.tip === 'misiune') {
      const s = a.situatii.get(ev.id);
      const stelute = s ? steleMisiune(s) : null;
      const { titlu, epilog } = await infoMisiune(ev.id);
      // Povestea se încheie cu primul paragraf din partea a doua; restul se citește în dosarul misiunii.
      const finalPoveste = epilog.split(/\n\s*\n/).map((b) => b.trim()).find((b) => b && !/^\*\*[^*\n]+\*\*$/.test(b)) ?? '';
      // Fiecare misiune îndeplinită aduce o medalie; stelele ei arată cât a rezolvat elevul singur.
      await fereastraSarbatoare({
        eticheta: 'Medalie nouă · misiune îndeplinită',
        titlu,
        poveste: finalPoveste || null,
        text: stelute ? 'Stelele arată cât din exercițiile și temele misiunii ai rezolvat singur: 3 stele pentru cel puțin 80%, 2 pentru cel puțin 50%, altfel 1.' : 'Temele predate sunt în corectare; stelele apar după ce profesorul le corectează.',
        vizual: h('div', { class: 'medalie-lectie' }, medalieEl({ castigata: true, ico: 'medalie', nume: titlu, cum: 'Misiune îndeplinită' }), stelute ? stele(stelute) : null),
      });
    } else if (ev.tip === 'capitol') {
      const an = a.ani.find((x) => x.capitole.some((c) => c.cheie === ev.cheie));
      const c = an.capitole.find((x) => x.cheie === ev.cheie);
      const g = asezare(an.total);
      const piesa = h('div', { class: 'piesa-castigata' }, h('div', { class: 'loc' }, celula(an.clasa, c.nr, g)));
      piesa.style.setProperty('--proportie', `${LATIME * g.randuri} / ${INALTIME * g.coloane}`);
      await fereastraSarbatoare({
        eticheta: `Capitol încheiat · Anul ${an.clasa - 8}`,
        titlu: c.titlu,
        text: an.deAsamblat
          ? `Ai încheiat capitolul și ai primit ultima piesă de puzzle (${an.piese} din ${an.total}). Ai toate piesele: pune-le în ordine ca să primești gradul ${RANGURI[an.clasa - 8]}${an.clasa < ANI.at(-1) ? ' și să intri în anul următor' : ''}.`
          : `Ai încheiat capitolul și ai primit piesa ${an.piese} din ${an.total} a puzzle-ului din Anul ${an.clasa - 8}. Când le ai pe toate, le pui în ordine și primești gradul ${RANGURI[an.clasa - 8]}.`,
        vizual: h('div', { class: 'vizual-capitol' }, piesa),
        buton: an.deAsamblat ? 'Asamblează puzzle-ul' : 'Mai departe',
        spre: an.deAsamblat ? `#/puzzle/${an.clasa}` : undefined,
      });
    } else if (ev.tip === 'an') {
      const an = a.ani.find((x) => x.clasa === ev.clasa);
      const ultimul = an.clasa === ANI.at(-1);
      await fereastraSarbatoare({
        eticheta: `Anul ${an.clasa - 8} încheiat`,
        titlu: `Grad nou: ${a.grad}`,
        text: ultimul
          ? `Ai încheiat toți cei patru ani. Misiunile Unității sunt îndeplinite, ${a.grad}.`
          : `Puzzle-ul e în ordine. Ai intrat în Anul ${an.clasa - 7}: misiunile lui te așteaptă pe hartă.`,
        vizual: insignaRang(a.rang, 'mare'),
        buton: 'Spre hartă',
        spre: '#/',
      });
    } else if (ev.tip === 'medalie') {
      await fereastraSarbatoare({
        eticheta: 'Distincție nouă',
        titlu: ev.medalie.nume,
        text: ev.medalie.cum,
        vizual: medalieEl(ev.medalie, { mare: false }),
      });
    } else {
      const n = a.nivel;
      await fereastraSarbatoare({
        eticheta: 'Nivel nou',
        titlu: `Nivelul ${n.numar}`,
        text: n.ramase ? `Mai ai ${n.ramase} XP până la nivelul ${n.numar + 1}.` : 'Ai ajuns la cel mai înalt nivel.',
        vizual: insigna(n.numar, 'mare'),
        buton: 'Continuă',
      });
    }
  }
}

// „+10 XP”, care plutește o clipă deasupra paginii.
export function xpPlutitor(n) {
  const el = h('div', { class: 'xp-plutitor', role: 'status' }, icon('fulger'), `+${n} XP`);
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}
