// Programa: subiectele pe clase și domenii, cu ce intră la bac evidențiat.
// Elevul vede sus lecțiile care i s-au deschis; restul subiectelor au lacăt.
import { api } from '../api.js';
import { h, icon, baraProgres, gol, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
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
const pasiText = (n) => (n === 1 ? '1 pas' : `${n} pași`);

export async function ecranPrograma() {
  citesteFiltre();
  const prof = esteProfesor();
  const [subiecte, pasi, progres, acces] = await Promise.all([
    api.subiecte(),
    api.toatePasii(),
    prof ? [] : api.progres(stare.eu.id),
    prof ? [] : api.acces(stare.eu.id),
  ]);
  const facute = new Set(progres.map((p) => p.pas_id));
  const deschise = new Set(acces.map((a) => a.subiect_id));
  const pasiPeSubiect = new Map();
  for (const p of pasi) {
    if (!pasiPeSubiect.has(p.subiect_id)) pasiPeSubiect.set(p.subiect_id, []);
    pasiPeSubiect.get(p.subiect_id).push(p);
  }
  const lectia = (s) => {
    const ale = pasiPeSubiect.get(s.id) || [];
    return { total: ale.length, gata: ale.filter((p) => facute.has(p.id)).length, ciorne: ale.filter((p) => !p.publicat).length };
  };

  const lista = h('div');

  const semn = (s) => {
    const l = lectia(s);
    if (prof) return h('span', { class: l.total ? 'semn-rand plin' : 'semn-rand' }, icon(l.total ? 'carte' : 'creion'));
    if (!deschise.has(s.id)) return h('span', { class: 'semn-rand', title: 'Închis' }, icon('lacat'));
    const gata = l.total && l.gata === l.total;
    return h('span', { class: gata ? 'semn-rand gata' : 'semn-rand plin' }, icon(gata ? 'bifat' : 'start'));
  };

  const stareRand = (s) => {
    const l = lectia(s);
    if (prof) {
      if (!l.total) return null;
      const publice = l.total - l.ciorne;
      return [
        publice > 0 && h('span', { class: 'eticheta gata' }, `public: ${pasiText(publice)}`),
        l.ciorne > 0 && h('span', { class: 'eticheta ciorna' }, `ciornă: ${pasiText(l.ciorne)}`),
      ];
    }
    if (!deschise.has(s.id) || !l.total) return null;
    return h('span', { class: l.gata === l.total ? 'eticheta gata' : 'eticheta accent' }, `${l.gata}/${l.total} pași`);
  };

  const deseneaza = () => {
    const cautat = faraDiacritice(filtre.cauta.trim());
    const alese = subiecte.filter((s) =>
      s.profiluri.includes(filtre.profil)
      && (!filtre.clasa || s.clasa === filtre.clasa)
      && (!filtre.doarBac || s.bac.includes(filtre.profil))
      && (!cautat || faraDiacritice(`${s.titlu} ${s.domeniu} ${s.detalii}`).includes(cautat)));

    const grupe = new Map();
    for (const s of alese) {
      const cheie = `${s.clasa}|${s.domeniu}`;
      if (!grupe.has(cheie)) grupe.set(cheie, []);
      grupe.get(cheie).push(s);
    }

    const noduri = [];
    let clasa = null;
    for (const ale of grupe.values()) {
      if (ale[0].clasa !== clasa) {
        clasa = ale[0].clasa;
        noduri.push(h('h2', null, `Clasa ${CLASE[clasa]}`));
      }
      noduri.push(h('section', { class: 'card grup' },
        h('h3', null, ale[0].domeniu, h('span', { class: 'numar' }, ale.length)),
        h('ul', { class: 'subiecte' }, ale.map((s) => {
          const laBac = s.bac.includes(filtre.profil);
          const inchis = !prof && !deschise.has(s.id);
          return h('li', null, h('a', { href: `#/subiect/${s.id}`, class: inchis ? 'inchis' : '' },
            semn(s),
            h('span', { class: 'titlu' }, s.titlu),
            h('span', { class: 'etichete' },
              stareRand(s),
              h('span', { class: laBac ? 'eticheta bac' : 'eticheta' }, laBac ? 'BAC' : 'la școală')),
            icon('inainte')));
        }))));
    }
    if (!noduri.length) noduri.push(gol('cauta', 'Nimic găsit', 'Schimbă filtrele sau caută altceva.'));
    lista.replaceChildren(...noduri);
  };

  const comutator = (cheie, optiuni, eticheta) => {
    const rand = h('div', { class: 'comutator', role: 'group', 'aria-label': eticheta });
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
    prof ? antetProfesor(subiecte, pasi, lectia) : antetElev(subiecte, deschise, lectia),
    h('div', { class: 'filtre' },
      comutator('profil', Object.keys(PROFILURI).map((p) => [p, PROFILURI_SCURT[p]]), 'Profil'),
      comutator('clasa', [[0, 'Toate'], ...Object.keys(CLASE).map((v) => [Number(v), CLASE[v].replace('a ', '').replace('-a', '')])], 'Clasa'),
      h('div', { class: 'bara' },
        h('label', { class: 'cautare' }, icon('cauta'),
          h('input', {
            type: 'search', placeholder: 'Caută un subiect…', 'aria-label': 'Caută un subiect', value: filtre.cauta,
            oninput: (ev) => { filtre.cauta = ev.target.value; deseneaza(); },
          })),
        h('label', { class: 'intrerupator' },
          h('input', { type: 'checkbox', checked: filtre.doarBac, onchange: (ev) => { filtre.doarBac = ev.target.checked; deseneaza(); } }),
          'Doar la bac'),
        prof && h('button', {
          type: 'button',
          onclick: () => editeazaSubiect({ clasa: filtre.clasa || 9, profiluri: [filtre.profil], bac: [filtre.profil] }),
        }, icon('plus'), 'Subiect nou'))),
    lista,
    h('p', { class: 'nota' },
      'Programa de bacalaureat 2027. Elevii care sunt în clasa a IX-a în 2026-2027 învață după programa nouă și dau bacul pe ea în 2030.'));
}

const cifra = (numar, text) => h('div', { class: 'cifra' }, h('strong', null, numar), h('span', null, text));

function antetProfesor(subiecte, pasi, lectia) {
  const cuLectie = new Set(pasi.map((p) => p.subiect_id)).size;
  const ciorne = pasi.filter((p) => !p.publicat).length;
  const deAprobat = subiecte.filter((s) => lectia(s).ciorne);
  return [
    h('header', { class: 'erou' },
      h('div', null,
        h('h1', null, 'Programa de matematică'),
        h('p', null, 'Alege un subiect ca să scrii lecția.')),
      h('div', { class: 'cifre' },
        cifra(subiecte.length, 'subiecte'), cifra(cuLectie, 'cu lecție'), cifra(ciorne, 'pași ciornă'))),
    deAprobat.length > 0 && h('section', null,
      h('h2', null, 'Ciorne de aprobat'),
      h('div', { class: 'grila' }, deAprobat.map((s) => {
        const l = lectia(s);
        return h('a', { class: 'card lectie ciorna', href: `#/subiect/${s.id}` },
          h('small', null, `${s.domeniu} · clasa ${CLASE[s.clasa]}`),
          h('strong', null, s.titlu),
          h('span', { class: 'lectie-jos' },
            h('span', { class: 'stare ciorna' }, `CIORNĂ: ${l.ciorne} din ${l.total}`),
            h('span', { class: 'mergi' }, 'Vezi și aprobă', icon('inainte'))));
      }))),
    deAprobat.length > 0 && h('h2', { class: 'titlu-programa' }, 'Programa'),
  ];
}

function antetElev(subiecte, deschise, lectia) {
  const ale = subiecte.filter((s) => deschise.has(s.id));
  const sume = ale.map(lectia);
  const total = sume.reduce((n, l) => n + l.total, 0);
  const gata = sume.reduce((n, l) => n + l.gata, 0);
  const despre = [stare.eu.clasa && `clasa ${CLASE[stare.eu.clasa]}`, PROFILURI[stare.eu.profil]].filter(Boolean).join(' · ');

  // Întâi lecțiile începute, apoi cele neîncepute, la urmă cele terminate.
  const rang = (l) => (!l.total ? 3 : l.gata === l.total ? 2 : l.gata ? 0 : 1);
  const ordonate = [...ale].sort((a, b) => rang(lectia(a)) - rang(lectia(b)));

  return [
    h('header', { class: 'erou' },
      h('div', null,
        h('h1', null, `Salut, ${stare.eu.nume.split(' ').at(-1)}!`),
        h('p', null, despre || 'Matematică de liceu, pas cu pas.')),
      h('div', { class: 'cifre' }, cifra(ale.length, 'deschise'), cifra(`${gata}/${total}`, 'pași făcuți'))),
    h('section', null,
      h('h2', null, 'Lecțiile tale'),
      ordonate.length
        ? h('div', { class: 'grila' }, ordonate.map((s) => {
          const l = lectia(s);
          const buton = !l.total ? 'În pregătire' : l.gata === l.total ? 'Recitește' : l.gata ? 'Continuă' : 'Începe';
          return h('a', { class: 'card lectie', href: `#/subiect/${s.id}` },
            h('small', null, `${s.domeniu} · clasa ${CLASE[s.clasa]}`),
            h('strong', null, s.titlu),
            baraProgres(l.gata, l.total),
            h('span', { class: 'lectie-jos' }, h('span', null, l.total ? `${l.gata} din ${l.total} pași` : 'fără pași încă'), h('span', { class: 'mergi' }, buton, icon('inainte'))));
        }))
        : h('div', { class: 'card' }, gol('lacat', 'Încă nu ai lecții deschise', 'Profesorul ți le deschide pe rând. Mai jos vezi toată programa.'))),
    h('h2', { class: 'titlu-programa' }, 'Programa'),
  ];
}
