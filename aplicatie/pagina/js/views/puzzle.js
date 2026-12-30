// Puzzle-ul unui an: piesele câștigate la capitole se pun în ordine, ca să primești gradul și să intri în anul următor.
import { api } from '../api.js';
import { h, icon, actiune, gol, CLASE } from '../ui.js';
import { stare, verifica } from '../app.js';
import { situatiaMea, sarbatoreste, insignaRang } from '../joc.js';
import { RANGURI, asezare, amestecata, estePusaCorect, imagineAn, LATIME, INALTIME } from '../sezoane.js';
import { celula, mozaic } from '../puzzle.js';

const inapoi = (clasa) => h('a', { class: 'inapoi', href: `#/harta/${clasa}` }, icon('inapoi'), 'Harta');

export async function ecranPuzzle(clasaText) {
  const clasa = Number(clasaText);
  const eu = stare.eu;
  const a = await situatiaMea(eu);
  const an = a.ani.find((x) => x.clasa === clasa);
  if (!an) {
    location.hash = '#/';
    return h('div');
  }
  const titlu = `Puzzle-ul anului ${clasa - 8}`;
  const cap = (text) => h('header', { class: 'puzzle-cap' },
    inapoi(clasa), h('small', { class: 'agent-gradul' }, `Anul ${clasa - 8} · clasa ${CLASE[clasa]}`), h('h1', null, titlu), text && h('p', { class: 'discret' }, text));

  if (!an.deschis) {
    return h('div', { class: 'puzzle-pagina' }, cap(),
      h('div', { class: 'card' }, gol('lacat', 'Anul acesta e încă închis',
        `Pune în ordine puzzle-ul anului ${clasa - 9} ca să intri aici.`, h('a', { class: 'inapoi', href: `#/puzzle/${clasa - 1}` }, `Spre puzzle-ul anului ${clasa - 9}`))));
  }

  const castigate = new Set(an.capitole.map((c, i) => (c.gata ? i : -1)).filter((i) => i >= 0));
  const lista = h('ul', { class: 'capitole-puzzle' }, an.capitole.map((c) => h('li', { class: c.gata ? 'gata' : '' },
    h('span', { class: 'bifa', 'aria-hidden': 'true' }, icon(c.gata ? 'bifat' : 'lacat')),
    h('span', null, c.titlu),
    h('small', null, c.gata ? 'medalie și piesă primite' : `${c.ids.length} ${c.ids.length === 1 ? 'misiune' : 'misiuni'}`))));

  // Anul încheiat: imaginea întreagă și gradul primit.
  if (an.rezolvat || (an.scoala && an.piese < an.total)) {
    const gata = an.rezolvat;
    return h('div', { class: 'puzzle-pagina' }, cap(gata ? 'Puzzle-ul e în ordine și anul e încheiat.' : 'Acest an l-ai făcut la școală, înainte să intri în Unitate.'),
      h('div', { class: 'puzzle-zona' },
        h('div', { class: 'card puzzle-tabla-card' }, mozaic(clasa, an.total, gata ? new Set(an.capitole.map((_, i) => i)) : castigate, gata ? 'intreg' : '')),
        h('div', { class: 'card puzzle-panou' },
          gata && h('div', { class: 'rang-castigat' }, insignaRang(Math.min(clasa - 8, 4), 'mare'),
            h('div', null, h('small', { class: 'agent-gradul' }, 'Grad primit'), h('strong', null, RANGURI[Math.min(clasa - 8, 4)]))),
          h('h2', null, 'Capitolele anului'), lista)));
  }

  // Încă nu are toate piesele: fotografia anului, descoperită cât a câștigat.
  if (an.piese < an.total) {
    const lipsa = an.total - an.piese;
    return h('div', { class: 'puzzle-pagina' },
      cap(`Fiecare capitol încheiat îți aduce o medalie și o piesă din fotografie. Când le ai pe toate, le pui în ordine și intri în anul următor.`),
      h('div', { class: 'puzzle-zona' },
        h('div', { class: 'card puzzle-tabla-card' }, mozaic(clasa, an.total, castigate)),
        h('div', { class: 'card puzzle-panou' },
          h('h2', null, `${an.piese} din ${an.total} piese`),
          h('p', { class: 'discret' }, `Mai ai de încheiat ${lipsa} ${lipsa === 1 ? 'capitol' : 'capitole'}. Un capitol se încheie când îndeplinești toate misiunile lui.`),
          lista)));
  }

  // Are toate piesele: le așază.
  const g = asezare(an.total);
  let ordine = amestecata(`${eu.id}|${clasa}`, an.total);
  let ales = null;
  const tabla = h('div', { class: 'puzzle-tabla' });
  tabla.style.setProperty('--coloane', g.coloane);
  tabla.style.setProperty('--proportie', `${LATIME * g.randuri} / ${INALTIME * g.coloane}`);
  const numar = h('strong', { class: 'puzzle-numar' });
  const incheie = h('button', {
    type: 'button', disabled: true,
    onclick: actiune(async () => {
      await api.salveazaPuzzle(clasa);
      await verifica();
      await sarbatoreste([{ tip: 'an', clasa }], stare.agent);
      location.hash = '#/';
    }),
  }, icon('bifat'), 'Încheie anul');
  const stare_ = h('p', { class: 'discret' });

  function schimba(i, j) {
    if (i === j) return;
    [ordine[i], ordine[j]] = [ordine[j], ordine[i]];
    ales = null;
    deseneaza();
  }

  function deseneaza() {
    const bune = ordine.filter((v, i) => v === i).length;
    const gata = estePusaCorect(ordine);
    tabla.classList.toggle('rezolvat', gata);
    numar.textContent = `${bune} din ${an.total} piese la locul lor`;
    incheie.disabled = !gata;
    stare_.textContent = gata ? 'Fotografia e completă. Apasă „Încheie anul” ca să primești gradul.' : 'Schimbă între ele două piese până se formează fotografia.';
    tabla.replaceChildren(...ordine.map((piesa, loc) => h('button', {
      type: 'button', class: `piesa${ales === loc ? ' aleasa' : ''}`, disabled: gata, draggable: gata ? null : 'true',
      'aria-label': `Locul ${loc + 1}${ales === loc ? ', aleasă' : ''}`,
      onclick: () => { if (ales === null) { ales = loc; deseneaza(); } else if (ales === loc) { ales = null; deseneaza(); } else schimba(ales, loc); },
      ondragstart: (ev) => { ev.dataTransfer.setData('text/plain', String(loc)); ev.dataTransfer.effectAllowed = 'move'; },
      ondragover: (ev) => ev.preventDefault(),
      ondrop: (ev) => { ev.preventDefault(); schimba(Number(ev.dataTransfer.getData('text/plain')), loc); },
    }, celula(clasa, piesa, g))),
    // locurile rămase au imaginea pusă de la început
    ...Array.from({ length: g.fixe }, (_, i) => h('span', { class: 'piesa fixa' }, celula(clasa, an.total + i, g))));
  }
  deseneaza();

  return h('div', { class: 'puzzle-pagina' },
    cap('Ai toate piesele. Pune-le în ordine ca să se formeze fotografia, apoi primești gradul și intri în anul următor.'),
    h('div', { class: 'puzzle-zona' },
      h('div', { class: 'card puzzle-tabla-card' }, tabla),
      h('div', { class: 'card puzzle-panou' },
        numar, stare_,
        h('figure', { class: 'model' }, h('img', { src: imagineAn(clasa), alt: 'Fotografia din dosar, așa cum trebuie să arate' }),
          h('figcaption', null, 'Fotografia din dosar')),
        h('p', { class: 'discret' }, 'Atinge o piesă, apoi locul cu care vrei s-o schimbi. Pe calculator le poți și trage.'),
        h('div', { class: 'butoane' }, incheie))));
}
