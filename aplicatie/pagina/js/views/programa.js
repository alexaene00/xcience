// Programa: subiectele pe clase și domenii, cu ce intră la bac evidențiat.
import { api } from '../api.js';
import { h, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor } from '../app.js';
import { editeazaSubiect } from './subiect.js';

const filtre = {};

function citesteFiltre() {
  if (filtre.gata === stare.eu.id) return;
  Object.assign(filtre, {
    gata: stare.eu.id,
    profil: stare.eu.profil || 'm1',
    clasa: stare.eu.clasa || 0,
    doarBac: false,
    cauta: '',
  });
}

const faraDiacritice = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function ecranPrograma() {
  citesteFiltre();
  const [subiecte, pasi, progres] = await Promise.all([
    api.subiecte(),
    api.toatePasii(),
    esteProfesor() ? [] : api.progres(stare.eu.id),
  ]);
  const facute = new Set(progres.map((p) => p.pas_id));
  const pasiPeSubiect = new Map();
  for (const p of pasi) {
    if (!pasiPeSubiect.has(p.subiect_id)) pasiPeSubiect.set(p.subiect_id, []);
    pasiPeSubiect.get(p.subiect_id).push(p);
  }

  const lista = h('div');

  const lectie = (s) => {
    const ale = pasiPeSubiect.get(s.id) || [];
    if (!ale.length) return null;
    if (esteProfesor()) {
      const ciorne = ale.filter((p) => !p.publicat).length;
      return h('span', { class: 'eticheta' }, ciorne ? `lecție: ${ale.length} pași, ${ciorne} ciornă` : `lecție: ${ale.length} pași`);
    }
    const gata = ale.filter((p) => facute.has(p.id)).length;
    return h('span', { class: gata === ale.length ? 'eticheta gata' : 'eticheta' },
      gata === ale.length ? '✓ lecție terminată' : `lecție: ${gata}/${ale.length} pași`);
  };

  const deseneaza = () => {
    const cautat = faraDiacritice(filtre.cauta.trim());
    const alese = subiecte.filter((s) =>
      s.profiluri.includes(filtre.profil)
      && (!filtre.clasa || s.clasa === filtre.clasa)
      && (!filtre.doarBac || s.bac.includes(filtre.profil))
      && (!cautat || faraDiacritice(`${s.titlu} ${s.domeniu} ${s.detalii}`).includes(cautat)));

    const noduri = [];
    let clasa = null;
    let domeniu = null;
    let grup = null;
    for (const s of alese) {
      if (s.clasa !== clasa) {
        clasa = s.clasa;
        domeniu = null;
        noduri.push(h('h2', null, `Clasa ${CLASE[clasa]}`));
      }
      if (s.domeniu !== domeniu) {
        domeniu = s.domeniu;
        grup = h('ul', { class: 'subiecte' });
        noduri.push(h('h3', null, domeniu), grup);
      }
      const laBac = s.bac.includes(filtre.profil);
      grup.append(h('li', { class: laBac ? 'la-bac' : 'fara-bac' },
        h('a', { href: `#/subiect/${s.id}` }, s.titlu),
        h('span', { class: 'etichete' },
          lectie(s),
          h('span', { class: laBac ? 'eticheta bac' : 'eticheta' }, laBac ? 'BAC' : 'doar la școală'))));
    }
    if (!noduri.length) noduri.push(h('p', { class: 'discret' }, 'Nimic găsit cu filtrele alese.'));
    lista.replaceChildren(...noduri);
  };

  const comutator = (cheie, optiuni) => {
    const rand = h('div', { class: 'comutator' });
    rand.append(...optiuni.map(([valoare, text]) => h('button', {
      type: 'button',
      class: filtre[cheie] === valoare ? 'ales' : '',
      onclick: (ev) => {
        filtre[cheie] = valoare;
        for (const b of rand.children) b.classList.toggle('ales', b === ev.currentTarget);
        deseneaza();
      },
    }, text)));
    return rand;
  };

  deseneaza();
  return h('div', null,
    h('h1', null, 'Programa de matematică'),
    h('p', { class: 'nota' },
      'Programa de bacalaureat 2027. Ce intră la bac e marcat cu galben. ',
      'Elevii care sunt în clasa a IX-a în 2026-2027 învață după programa nouă și dau bacul pe ea în 2030.'),
    comutator('profil', Object.keys(PROFILURI).map((p) => [p, PROFILURI_SCURT[p]])),
    comutator('clasa', [[0, 'Toate clasele'], ...Object.entries(CLASE).map(([v, t]) => [Number(v), t])]),
    h('div', { class: 'bara' },
      h('input', {
        type: 'search', placeholder: 'Caută un subiect…', 'aria-label': 'Caută un subiect', value: filtre.cauta,
        oninput: (ev) => { filtre.cauta = ev.target.value; deseneaza(); },
      }),
      h('label', { class: 'bifa' },
        h('input', { type: 'checkbox', checked: filtre.doarBac, onchange: (ev) => { filtre.doarBac = ev.target.checked; deseneaza(); } }),
        'Doar ce intră la bac'),
      esteProfesor() && h('button', {
        type: 'button',
        onclick: () => editeazaSubiect({ clasa: filtre.clasa || 9, profiluri: [filtre.profil], bac: [filtre.profil] }),
      }, '+ Subiect nou')),
    lista);
}
