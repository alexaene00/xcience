// Baza elevului: harta anului, ca într-un joc. Fiecare lecție e un nod pe drum și aduce o medalie când misiunea e îndeplinită;
// la sfârșitul fiecărui capitol e o stație (piesa de puzzle), iar la capătul drumului e seiful anului, unde piesele se pun în
// ordine ca să primești gradul anului și să se deschidă anul următor. Deasupra: agentul și butonul care duce la misiunea de acum.
import { api } from '../api.js';
import { h, icon, gol, baraProgres, CLASE, PROFILURI, PICTOGRAME } from '../ui.js';
import { stare } from '../app.js';
import { agent, figuraAgent, steleMisiune, puzzleleMele } from '../joc.js';
import { peSubiect, mers, goala } from '../statistici.js';
import { ANI, RANGURI, imagineAn } from '../sezoane.js';
import { portret } from '../personaj.js';

const NS = 'http://www.w3.org/2000/svg';
const nod = (tag, atribute = {}, ...copii) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atribute)) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
  el.append(...copii.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
};

// Heptagonul mărcii, cu centrul în (cx, cy) și raza r.
const hepta = (cx, cy, r) => Array.from({ length: 7 }, (_, i) => {
  const unghi = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
  return `${(cx + r * Math.cos(unghi)).toFixed(1)},${(cy + r * Math.sin(unghi) + r * 0.04).toFixed(1)}`;
}).join(' ');

// O pictogramă din setul aplicației, desenată în interiorul hărții.
const pictograma = (nume, cx, cy, marime) => nod('g', {
  class: 'h-pic', transform: `translate(${(cx - marime / 2).toFixed(1)} ${(cy - marime / 2).toFixed(1)}) scale(${(marime / 24).toFixed(3)})`,
  fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
}, nod('path', { d: PICTOGRAME[nume] }));

// Titlul împărțit pe cel mult n rânduri de câte max litere; ce nu încape se înlocuiește cu „…”.
function peRanduri(text, max, n = 2) {
  const randuri = [];
  let curent = '';
  for (const cuvant of text.split(/\s+/)) {
    if (curent && `${curent} ${cuvant}`.length > max) { randuri.push(curent); curent = cuvant; } else curent = curent ? `${curent} ${cuvant}` : cuvant;
  }
  if (curent) randuri.push(curent);
  if (randuri.length > n) {
    const ultim = randuri[n - 1];
    randuri.length = n;
    randuri[n - 1] = `${(ultim.length > max - 1 ? ultim.slice(0, max - 1) : ultim).replace(/[\s,.;:]+$/, '')}…`;
  } else if (randuri.length && randuri.at(-1).length > max) {
    randuri[randuri.length - 1] = `${randuri.at(-1).slice(0, max - 1)}…`;
  }
  return randuri;
}

// Poziția și mărimea unei imagini de 900 × 600 care acoperă un dreptunghi, tăiată egal pe margini.
function acopera(latime, inaltime) {
  const w = Math.max(latime, inaltime * 1.5);
  const h_ = w / 1.5;
  return { x: ((latime - w) / 2).toFixed(1), y: ((inaltime - h_) / 2).toFixed(1), width: w.toFixed(1), height: h_.toFixed(1) };
}

// Pune nodurile pe rânduri, în serpentină: un rând de la stânga la dreapta, următorul invers.
function aseaza(noduri, latime) {
  const mic = latime < 520;
  const perRand = mic ? 3 : latime < 820 ? 4 : 5;
  const marg = mic ? 50 : 84;
  const pas = (latime - 2 * marg) / (perRand - 1);
  const inaltimeRand = mic ? 172 : 166;
  const sus = 104;
  noduri.forEach((n, i) => {
    n.rand = Math.floor(i / perRand);
    const col = i % perRand;
    n.x = marg + (n.rand % 2 ? perRand - 1 - col : col) * pas;
    n.y = sus + n.rand * inaltimeRand + Math.sin(i * 1.9) * 12;
  });
  const randuri = Math.floor((noduri.length - 1) / perRand) + 1;
  return { marg, perRand, inaltime: sus + (randuri - 1) * inaltimeRand + 118, mic };
}

// Drumul prin punctele date: pe un rând face mici ondulații, la capătul rândului se întoarce în afară.
function cale(puncte, latime, marg) {
  if (!puncte.length) return '';
  let d = `M${puncte[0].x.toFixed(1)} ${puncte[0].y.toFixed(1)}`;
  for (let i = 1; i < puncte.length; i += 1) {
    const p = puncte[i - 1];
    const q = puncte[i];
    if (p.rand === q.rand) {
      const dx = (q.x - p.x) / 3;
      const unda = (i % 2 ? 1 : -1) * 17;
      d += ` C${(p.x + dx).toFixed(1)} ${(p.y + unda).toFixed(1)} ${(q.x - dx).toFixed(1)} ${(q.y - unda).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    } else {
      const bula = Math.min(marg * 0.75, 58) * (p.x < latime / 2 ? -1 : 1);
      d += ` C${(p.x + bula).toFixed(1)} ${(p.y + 64).toFixed(1)} ${(q.x + bula).toFixed(1)} ${(q.y - 64).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    }
  }
  return d;
}

const STARI = {
  gata: 'Medalie primită', noua: 'Disponibilă', pregatire: 'În pregătire', inchisa: 'Închisă', sezon: 'Anul e închis',
};

const cifra = (numar, text) => h('div', { class: 'cifra' }, h('strong', null, numar), h('span', null, text));

// Cardul agentului: gradul, XP-ul și ce grad urmează, ca elevul să vadă încotro merge.
function cardAgent(a) {
  const n = a.nivel;
  const p = stare.personaj;
  const despre = [stare.eu.clasa && `clasa ${CLASE[stare.eu.clasa]}`, PROFILURI[stare.eu.profil]].filter(Boolean).join(' · ');
  const urmator = a.rang < RANGURI.length - 1 ? `Încheie anul ${a.rang + 1} și devii ${RANGURI[a.rang + 1]}.` : 'Ai gradul cel mai înalt.';
  return h('section', { class: 'card agent' },
    figuraAgent(a, p),
    h('div', { class: 'agent-text' },
      h('small', { class: 'agent-gradul' }, `${a.grad} · nivelul ${n.numar}`),
      h('h1', null, `Salut, ${stare.eu.nume.split(' ').at(-1)}!`),
      h('p', { class: 'discret' }, p?.nume_cod ? `Nume de cod: ${p.nume_cod}` : (despre || 'Matematică de liceu, pas cu pas.')),
      !p?.lipsa && h('a', { class: 'schimba-agent', href: '#/personaj' }, icon('fulger'), p?.exista ? 'Schimbă înfățișarea' : 'Alege-ți agentul'),
      baraProgres(n.facut, n.total),
      h('small', null, n.ramase
        ? `${n.puncte} XP · încă ${n.ramase} XP până la nivelul ${n.numar + 1}`
        : `${n.puncte} XP · ai ajuns la cel mai înalt nivel`),
      h('small', null, urmator)),
    h('div', { class: 'cifre' },
      cifra(a.zile, a.zile === 1 ? 'zi la rând' : 'zile la rând'),
      cifra(a.misiuniGata.size, a.misiuniGata.size === 1 ? 'medalie' : 'medalii')));
}

export async function ecranHarta(clasaText) {
  const eu = stare.eu;
  const profil = eu.profil || 'm1';
  const [subiecte, pasi, progres, acces, teme, intrebari, puzzle, misiuni] = await Promise.all([
    api.subiecte(), api.toatePasii(), api.progres(eu.id), api.acces(eu.id), api.teme(), api.intrebari(), puzzleleMele(eu.id), api.toateMisiunile(),
  ]);
  const ale = subiecte.filter((s) => s.profiluri.includes(profil));
  const a = agent({
    pasi: pasi.filter((p) => p.publicat), progres, teme, intrebari, puzzle, clasa: eu.clasa || 9, subiecte: ale,
  });
  const clasaCeruta = Number(clasaText);
  const clasa = ANI.includes(clasaCeruta) ? clasaCeruta
    : (a.ani.find((x) => x.deschis && !x.incheiat) ?? a.ani.findLast((x) => x.deschis)).clasa;
  const an = a.ani.find((x) => x.clasa === clasa);

  const deschise = new Set(acces.map((x) => x.subiect_id));
  const situatii = peSubiect(pasi, progres, teme);
  const cuPoveste = new Set(misiuni.filter((m) => m.briefing).map((m) => m.subiect_id));
  const dupaId = new Map(ale.map((s) => [s.id, s]));

  // Starea unei misiuni, ca pe Baza: închisă, în pregătire (încă fără pași), nouă, în desfășurare sau îndeplinită.
  const felul = (s) => {
    const { facut, total } = mers(situatii.get(s.id) || goala());
    let fel = 'noua';
    if (!deschise.has(s.id)) fel = 'inchisa';
    else if (!an.deschis) fel = 'sezon';
    else if (!total) fel = 'pregatire';
    else if (facut === total) fel = 'gata';
    else if (facut) fel = 'curs';
    return { fel, facut, total };
  };

  // Drumul: lecțiile fiecărui capitol, apoi stația capitolului, iar la capăt seiful anului.
  const noduri = [];
  let nr = 0;
  an.capitole.forEach((c, k) => {
    c.ids.forEach((id) => {
      const s = dupaId.get(id);
      if (!s) return;
      nr += 1;
      const f = felul(s);
      noduri.push({ tip: 'lectie', s, nr, cap: k, ...f, stele: f.fel === 'gata' ? steleMisiune(situatii.get(s.id)) : null, poveste: cuPoveste.has(s.id), href: `#/subiect/${s.id}` });
    });
    noduri.push({ tip: 'capitol', c, cap: k, nr: k + 1, gata: c.gata, href: `#/puzzle/${clasa}` });
  });
  noduri.push({
    tip: 'seif', cap: an.capitole.length, rezolvat: an.rezolvat || (an.scoala && an.piese === an.total),
    deAsamblat: an.deAsamblat, href: an.deschis ? `#/puzzle/${clasa}` : null,
  });

  // Unde e agentul: prima misiune începută sau nouă; altfel seiful, dacă are toate piesele.
  let curent = noduri.findIndex((n) => n.tip === 'lectie' && (n.fel === 'curs' || n.fel === 'noua'));
  if (curent < 0 && an.deAsamblat) curent = noduri.length - 1;
  const capitolCurent = curent >= 0 ? noduri[curent].cap : 0;
  // Ceața acoperă ce nu s-a deschis încă: capitolele de după cel curent în care nicio lecție nu e deschisă.
  const cuLectieDeschisa = (k) => noduri.some((x) => x.tip === 'lectie' && x.cap === k && ['curs', 'noua', 'gata'].includes(x.fel));
  noduri.forEach((n, i) => {
    n.curent = i === curent;
    n.ceata = !an.incheiat && (!an.deschis || (n.cap > capitolCurent && !(n.tip === 'seif' ? an.deAsamblat : cuLectieDeschisa(n.cap))));
  });

  // ---------------------------------------------------------------- antet
  const agentul = cardAgent(a);
  const antet = h('header', { class: 'harta-cap' },
    h('small', { class: 'agent-gradul' }, `Harta · anul ${clasa - 8} din 4 · clasa ${CLASE[clasa]}`),
    h('h2', null, `Misterul, partea ${clasa - 8}`),
    // fiecare an se încheie cu un grad: aici se vede care
    h('nav', { class: 'harta-ani', 'aria-label': 'Anii hărții' }, a.ani.map((x) => h('a', {
      href: `#/harta/${x.clasa}`, class: `${x.clasa === clasa ? 'ales' : ''}${x.deschis ? '' : ' inchis'}`, 'aria-current': x.clasa === clasa ? 'page' : null,
      title: x.incheiat ? `Anul ${x.clasa - 8} încheiat: grad ${RANGURI[x.clasa - 8]}` : `La sfârșitul anului ${x.clasa - 8} devii ${RANGURI[x.clasa - 8]}`,
    }, x.incheiat ? icon('bifat') : !x.deschis && icon('lacat'), `Anul ${x.clasa - 8}`, h('small', null, RANGURI[x.clasa - 8])))),
    h('div', { class: 'harta-progres' },
      baraProgres(an.piese, an.total || 1),
      h('small', null, an.rezolvat
        ? `Anul încheiat · ai gradul ${RANGURI[clasa - 8]}`
        : `${an.piese} din ${an.total} capitole încheiate · fiecare dă o piesă din fotografia anului, iar la sfârșit devii ${RANGURI[clasa - 8]}`)));

  if (!an.capitole.length) {
    return h('div', { class: 'harta-pagina' }, agentul, antet, h('div', { class: 'card' }, gol('cauta', 'Anul acesta nu are încă misiuni', 'Profesorul le adaugă pe rând.')));
  }

  // Ce urmează: misiunea la care e agentul sau seiful anului.
  const n = noduri[curent];
  let ce;
  if (!an.deschis) {
    ce = h('div', { class: 'card harta-acum' }, gol('lacat', 'Anul acesta e încă închis', `Pune în ordine puzzle-ul anului ${clasa - 9} ca să intri aici.`,
      h('a', { class: 'inapoi', href: `#/harta/${clasa - 1}` }, `Spre harta anului ${clasa - 9}`)));
  } else if (an.rezolvat) {
    ce = h('div', { class: 'card harta-acum gata' },
      h('div', null, h('small', null, 'An încheiat'), h('strong', null, `Ai primit gradul ${RANGURI[clasa - 8]}`),
        h('span', { class: 'discret' }, 'Puzzle-ul e în ordine și drumul e parcurs.')),
      h('a', { class: 'cta-puzzle', href: `#/puzzle/${clasa}` }, 'Vezi fotografia', icon('inainte')));
  } else if (n?.tip === 'seif') {
    ce = h('div', { class: 'card harta-acum' },
      h('div', null, h('small', null, 'Capătul drumului'), h('strong', null, 'Ai toate piesele!'),
        h('span', { class: 'discret' }, 'Pune-le în ordine ca să primești gradul și să intri în anul următor.')),
      h('a', { class: 'cta-puzzle', href: `#/puzzle/${clasa}` }, 'Asamblează puzzle-ul', icon('inainte')));
  } else if (n) {
    ce = h('div', { class: 'card harta-acum' },
      h('div', null,
        h('small', null, n.poveste && n.fel !== 'curs' ? 'Misiunea ta acum · începe cu paginile din carte' : 'Misiunea ta acum'),
        h('strong', null, n.s.titlu),
        n.fel === 'curs' && baraProgres(n.facut, n.total)),
      h('a', { class: 'cta-puzzle', href: n.href }, n.fel === 'curs' ? 'Continuă misiunea' : 'Începe misiunea', icon('inainte')));
  } else {
    ce = h('div', { class: 'card harta-acum' }, gol('ceas', 'Nicio misiune deschisă încă', 'Profesorul ți le deschide pe rând. Mai jos vezi drumul întreg.'));
  }

  // ---------------------------------------------------------------- harta
  const zona = h('div', { class: 'harta-zona' });
  let latimeDesenata = 0;

  function deseneaza() {
    const latime = Math.max(300, Math.min(1100, Math.round(zona.clientWidth || 900)));
    latimeDesenata = latime;
    const { marg, inaltime, mic } = aseaza(noduri, latime);
    const svg = nod('svg', { class: 'harta', viewBox: `0 0 ${latime} ${inaltime}`, width: latime, height: inaltime, role: 'group', 'aria-label': `Harta anului ${clasa - 8}` });

    // fundal: scena anului, estompată, și cerul
    svg.append(
      nod('defs', {},
        nod('radialGradient', { id: 'h-nor' },
          nod('stop', { offset: 0, style: 'stop-color: var(--fundal); stop-opacity: .82' }),
          nod('stop', { offset: 0.55, style: 'stop-color: var(--fundal); stop-opacity: .6' }),
          nod('stop', { offset: 1, style: 'stop-color: var(--fundal); stop-opacity: 0' })),
        nod('radialGradient', { id: 'h-halou' },
          nod('stop', { offset: 0.5, style: 'stop-color: var(--auriu); stop-opacity: .45' }),
          nod('stop', { offset: 1, style: 'stop-color: var(--auriu); stop-opacity: 0' }))),
      nod('rect', { class: 'h-fundal', x: 0, y: 0, width: latime, height: inaltime }),
      // scena acoperă toată harta (ca „cover”): o scalăm noi, fiindcă imaginea SVG își păstrează singură proporțiile
      nod('image', { href: imagineAn(clasa), ...acopera(latime, inaltime), preserveAspectRatio: 'none', class: 'h-scena' }));

    // drumul: întâi tot, apoi partea parcursă până la agent
    const toate = cale(noduri, latime, marg);
    const parcurs = curent > 0 ? cale(noduri.slice(0, curent + 1), latime, marg) : '';
    svg.append(
      nod('path', { class: 'h-drum-umbra', d: toate }),
      nod('path', { class: 'h-drum', d: toate }),
      nod('path', { class: 'h-drum-axa', d: toate }),
      parcurs && nod('path', { class: 'h-drum-parcurs', d: parcurs }));

    for (const nd of noduri) {
      const r = nd.tip === 'lectie' ? 24 : nd.tip === 'capitol' ? 30 : 38;
      const stare_ = nd.tip === 'lectie' ? nd.fel
        : nd.tip === 'capitol' ? (nd.gata ? 'gata' : 'inchisa')
          : nd.rezolvat ? 'gata' : nd.deAsamblat ? 'noua' : 'inchisa';
      const g = nod('g', { class: `h-nod ${nd.tip} ${stare_}${nd.curent ? ' curent' : ''}${nd.ceata ? ' ceata' : ''}` });
      if (nd.curent || (nd.tip === 'seif' && nd.deAsamblat)) g.append(nod('circle', { class: 'h-halou', cx: nd.x, cy: nd.y, r: r + 16, fill: 'url(#h-halou)' }));
      g.append(nod('polygon', { class: 'h-corp', points: hepta(nd.x, nd.y, r) }));

      // conținutul nodului
      if (nd.tip === 'lectie') {
        if (nd.fel === 'gata') g.append(pictograma('medalie', nd.x, nd.y, 24));
        else if (nd.fel === 'inchisa' || nd.fel === 'sezon') g.append(pictograma('lacat', nd.x, nd.y, 18));
        else if (nd.fel === 'pregatire') g.append(pictograma('ceas', nd.x, nd.y, 20));
        else g.append(nod('text', { class: 'h-nr', x: nd.x, y: nd.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(nd.nr)));
      } else if (nd.tip === 'capitol') {
        g.append(pictograma('stea', nd.x, nd.y, 26));
      } else {
        g.append(pictograma(nd.rezolvat ? 'stea' : nd.deAsamblat ? 'bifat' : 'lacat', nd.x, nd.y, 30));
      }

      // cartea: o lecție cu pagini noi de citit
      if (nd.tip === 'lectie' && nd.poveste && nd.fel !== 'gata' && nd.fel !== 'sezon') {
        g.append(nod('circle', { class: 'h-carte-fond', cx: nd.x + r * 0.85, cy: nd.y - r * 0.85, r: 10 }), pictograma('carte', nd.x + r * 0.85, nd.y - r * 0.85, 13));
      }

      // etichetele de sub nod; la marginea hărții stau spre interior, ca să nu cadă peste cotul drumului
      const ancora = nd.x <= marg + 1 ? 'start' : nd.x >= latime - marg - 1 ? 'end' : 'middle';
      const lx = ancora === 'start' ? nd.x - 10 : ancora === 'end' ? nd.x + 10 : nd.x;
      const text = nod('text', { class: 'h-eticheta', x: lx, 'text-anchor': ancora });
      const linie = (continut, clasa, dy) => nod('tspan', { x: lx, dy, class: clasa }, continut);
      let y0 = nd.y + r + 17;
      if (nd.tip === 'lectie') {
        const randuri = peRanduri(nd.s.titlu, mic ? 14 : 21, mic ? 3 : 2);
        text.append(...randuri.map((t, i) => linie(t, 'h-titlu', i ? 14 : 0)));
        const sub = nd.fel === 'curs' ? `${nd.facut}/${nd.total} pași` : nd.fel === 'gata' && nd.stele ? `Medalie ${'★'.repeat(nd.stele)}` : STARI[nd.fel];
        text.append(linie(sub, `h-sub ${nd.fel}`, 15));
      } else if (nd.tip === 'capitol') {
        text.append(linie(nd.gata ? 'Piesă primită' : `Piesa ${nd.nr} din ${an.total}`, `h-sub ${nd.gata ? 'gata' : ''}`, 0));
      } else {
        text.append(linie('Seiful anului', 'h-titlu', 0), linie(nd.rezolvat ? 'Deschis' : nd.deAsamblat ? 'Pune piesele în ordine' : `${an.piese} din ${an.total} piese`, `h-sub ${nd.rezolvat ? 'gata' : ''}`, 15));
      }
      text.setAttribute('y', y0);
      g.append(text);

      const eticheta = nd.tip === 'lectie' ? `${nd.s.titlu}. ${STARI[nd.fel] ?? 'În desfășurare'}`
        : nd.tip === 'capitol' ? `Stația capitolului ${nd.c.titlu}` : 'Seiful anului';
      svg.append(nd.href && !(nd.tip === 'lectie' && nd.fel === 'sezon')
        ? nod('a', { href: nd.href, 'aria-label': eticheta }, nod('title', {}, eticheta), g)
        : nod('g', { 'aria-label': eticheta }, nod('title', {}, eticheta), g));
    }

    // bannerele capitolelor, deasupra primei lecții a fiecăruia
    an.capitole.forEach((c, k) => {
      const prima = noduri.find((x) => x.tip === 'lectie' && x.cap === k);
      if (!prima) return;
      const text = `${k + 1}. ${c.titlu}`;
      const l = Math.min(latime - 16, text.length * 6.8 + 26);
      const x = Math.max(8, Math.min(latime - 8 - l, prima.x - l / 2));
      const y = prima.y - 24 - 36;
      svg.append(nod('g', { class: `h-banner${prima.ceata ? ' ceata' : ''}${c.gata ? ' gata' : ''}` },
        nod('rect', { x, y, width: l, height: 24, rx: 12 }),
        nod('text', { x: x + l / 2, y: y + 12.5, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, text)));
    });

    // ceața: câte un nor peste fiecare nod încă neînceput, deasupra lor
    for (const x of noduri.filter((z) => z.ceata)) {
      svg.append(nod('ellipse', { class: 'h-nor', cx: x.x, cy: x.y + 24, rx: 104, ry: 76, fill: 'url(#h-nor)', 'pointer-events': 'none' }));
    }

    zona.replaceChildren(svg);

    // agentul, pe nodul curent
    if (curent >= 0) {
      const c = noduri[curent];
      zona.append(h('span', { class: 'agent-pe-harta', style: `left: ${c.x}px; top: ${c.y - (c.tip === 'seif' ? 42 : 28)}px`, title: stare.personaj?.nume_cod || 'Tu' },
        portret(stare.personaj?.aspect, 'in-hud')));
    }
  }

  // Harta se redesenează când se schimbă lățimea (telefon pe orizontală, fereastră mărită).
  const urmaritor = new ResizeObserver(() => {
    const lat = Math.round(zona.clientWidth);
    if (lat && Math.abs(lat - latimeDesenata) > 24) deseneaza();
  });
  urmaritor.observe(zona);

  const legenda = h('ul', { class: 'harta-legenda', 'aria-label': 'Legenda hărții' },
    [['gata', 'Medalie primită'], ['curs', 'În desfășurare'], ['noua', 'Disponibilă'], ['pregatire', 'În pregătire'], ['inchisa', 'Închisă']]
      .map(([fel, text]) => h('li', null, h('span', { class: `semn ${fel}` }), text)),
    h('li', null, h('span', { class: 'semn carte' }, icon('carte')), 'Pagini din carte de citit'));

  return h('div', { class: 'harta-pagina' }, agentul, ce, antet, zona, legenda);
}
