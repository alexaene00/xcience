// Programa, pentru profesor: subiectele pe clase și domenii, cu ce intră la bac evidențiat și starea fiecărei lecții.
// Elevul nu vine aici: Baza lui e harta anului (views/harta.js).
import { api } from '../api.js';
import { h, icon, gol, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { stare } from '../app.js';
import { CAIETE, peSubiect, goala, mers, fileScrise, fileGoale } from '../statistici.js';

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
// Cele cinci file ale unei lecții, pentru profesor: bec aprins și verde = publicat,
// aprins și portocaliu = în ciornă, bec stins = gol.
const NUME_FILE = { ...CAIETE, folos: 'Curiozități', poveste: 'Poveste' };
const UNITATI = { teorie: ['pas', 'pași'], clasa: ['exercițiu', 'exerciții'], tema: ['temă', 'teme'] };
const TITLURI = {
  gata: 'Publicat: elevii cărora le-ai deschis lecția o văd.',
  ciorna: 'În ciornă: elevii nu o văd încă.',
  mixt: 'O parte e publicată, restul e în ciornă. Elevii o văd doar pe cea publicată.',
  goala: 'Gol: nimic scris încă.',
};

function stareFila(cheie, f) {
  if (cheie === 'folos' || cheie === 'poveste') {
    if (f[cheie] === 'public') return { fel: 'gata', text: 'publicat' };
    return f[cheie] === 'ciorna' ? { fel: 'ciorna', text: 'ciornă' } : { fel: 'goala', text: 'gol' };
  }
  const { publice, ciorne } = f[cheie];
  const [unu, mai] = UNITATI[cheie];
  const cate = (n) => `${n} ${n === 1 ? unu : mai}`;
  if (!publice && !ciorne) return { fel: 'goala', text: 'gol' };
  if (!ciorne) return { fel: 'gata', text: cate(publice) };
  if (!publice) return { fel: 'ciorna', text: `${cate(ciorne)} în ciornă` };
  return { fel: 'ciorna', titlu: 'mixt', text: `${cate(publice)} + ${ciorne} în ciornă` };
}

function fileLectie(f) {
  return h('span', { class: 'file-lectie' }, Object.keys(NUME_FILE).map((cheie) => {
    const { fel, text, titlu = fel } = stareFila(cheie, f);
    // Starea o arată becul. Numărul de părți apare la trecerea mouse-ului; textul rămâne pentru cititoarele de ecran.
    const numar = cheie !== 'folos' && cheie !== 'poveste' && fel !== 'goala' ? `${NUME_FILE[cheie]}: ${text}\n` : '';
    return h('span', { class: `fila ${fel}`, title: numar + TITLURI[titlu] },
      icon('bec'), h('b', null, NUME_FILE[cheie]), h('span', { class: 'cate' }, text));
  }));
}

// Capul tabelului, vizibil doar pe ecrane late: numele celor patru file, deasupra coloanelor lor.
const antetFile = () => h('li', { class: 'antet-file', 'aria-hidden': 'true' },
  h('span', { class: 'prima' }),
  Object.values(NUME_FILE).map((nume) => h('span', null, nume)));

export async function ecranPrograma() {
  citesteFiltre();
  const [subiecte, pasi, teme, aplicatii, misiuni] = await Promise.all([
    api.subiecte(),
    api.toatePasii(),
    api.teme(),
    api.toateAplicatiile(),
    api.toateMisiunile(),
  ]);
  const situatii = peSubiect(pasi, [], teme);
  const file = fileScrise(pasi, aplicatii, misiuni);
  const lectia = (s) => {
    const situatie = situatii.get(s.id) || goala();
    const { facut, total } = mers(situatie);
    return { situatie, total, gata: facut };
  };

  const lista = h('div');

  // Numărul lecției din clasa ei; se aprinde când lecția are conținut.
  const semn = (s, nr) => h('span', { class: `semn-rand ordine ${lectia(s).total ? 'plin' : ''}` }, nr);

  const deseneaza = () => {
    const cautat = faraDiacritice(filtre.cauta.trim());
    const alese = subiecte.filter((s) =>
      s.profiluri.includes(filtre.profil)
      && (!filtre.clasa || s.clasa === filtre.clasa)
      && (!filtre.doarBac || s.bac.includes(filtre.profil))
      && (!cautat || faraDiacritice(`${s.titlu} ${s.domeniu} ${s.detalii}`).includes(cautat)));

    // Numărătoarea ține de profil, nu de filtre: la căutare numerele rămân aceleași.
    const numere = new Map();
    const cate = {};
    for (const s of subiecte.filter((x) => x.profiluri.includes(filtre.profil))) {
      cate[s.clasa] = (cate[s.clasa] || 0) + 1;
      numere.set(s.id, cate[s.clasa]);
    }

    const grupe = new Map();
    for (const s of alese) {
      const cheie = `${s.clasa}|${s.domeniu}`;
      if (!grupe.has(cheie)) grupe.set(cheie, []);
      grupe.get(cheie).push(s);
    }

    const noduri = [];
    let clasa = null;
    let domenii = null; // domeniile clasei curente, unul sub altul
    for (const ale of grupe.values()) {
      if (ale[0].clasa !== clasa) {
        clasa = ale[0].clasa;
        domenii = h('div', { class: 'domenii unu' });
        noduri.push(h('h2', null, `Clasa ${CLASE[clasa]}`), domenii);
      }
      const prima = numere.get(ale[0].id);
      const ultima = numere.get(ale.at(-1).id);
      domenii.append(h('section', { class: 'card grup' },
        h('h3', null, ale[0].domeniu,
          h('span', { class: 'numar' }, prima === ultima ? `lecția ${prima}` : `lecțiile ${prima}–${ultima}`)),
        h('ul', { class: 'subiecte' }, antetFile(), ale.map((s) => {
          const laBac = s.bac.includes(filtre.profil);
          return h('li', null, h('a', { href: `#/subiect/${s.id}` },
            semn(s, numere.get(s.id)),
            h('span', { class: 'titlu' }, s.titlu),
            h('span', { class: 'etichete' },
              h('span', { class: laBac ? 'eticheta bac' : 'eticheta' }, laBac ? 'BAC' : 'la școală')),
            fileLectie(file.get(s.id) || fileGoale()),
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
    antetProfesor(subiecte, pasi, teme, [...aplicatii, ...misiuni]),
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
          'Doar la bac'))),
    h('p', { class: 'discret' }, 'Numerele arată ordinea în care se fac lecțiile, în fiecare clasă.'),
    lista,
    h('p', { class: 'nota' },
      'Programa de bacalaureat 2027. Elevii care sunt în clasa a IX-a în 2026-2027 învață după programa nouă și dau bacul pe ea în 2030.'));
}

const cifra = (numar, text) => h('div', { class: 'cifra' }, h('strong', null, numar), h('span', null, text));

function antetProfesor(subiecte, pasi, teme, aplicatii) {
  const cuLectie = new Set(pasi.map((p) => p.subiect_id)).size;
  // Părți de lecție în ciornă: pașii, exercițiile și temele, plus textele „Curiozități”.
  const ciorne = [...pasi, ...aplicatii].filter((p) => !p.publicat).length;
  const deCorectat = teme.filter((x) => !x.verdict).length;
  return [
    h('header', { class: 'erou' },
      h('div', null,
        h('h1', null, 'Programa de matematică')),
      h('div', { class: 'cifre' },
        cifra(subiecte.length, 'subiecte'), cifra(cuLectie, 'cu lecție'), cifra(ciorne, 'părți în ciornă'))),
    deCorectat > 0 && chemare(deCorectat === 1 ? 'O temă de corectat' : `${deCorectat} teme de corectat`, 'Corectează'),
  ];
}

const chemare = (text, buton) => h('a', { class: 'card chemare', href: '#/teme' },
  icon('teme'), h('strong', null, text), h('span', { class: 'mergi' }, buton, icon('inainte')));
