// Programa: subiectele pe clase și domenii, cu ce intră la bac evidențiat.
// Elevul vede sus lecțiile care i s-au deschis; restul subiectelor au lacăt.
import { api } from '../api.js';
import { h, icon, baraProgres, gol, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor } from '../app.js';
import { CAIETE, peSubiect, aduna, goala, mers, calificativ, puncte, nivel, zileLaRand, fileScrise, fileGoale } from '../statistici.js';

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
// Cele patru file ale unei lecții, pentru profesor: bec aprins și verde = publicat,
// aprins și portocaliu = în ciornă, bec stins = gol.
const NUME_FILE = { ...CAIETE, folos: 'Curiozități' };
const UNITATI = { teorie: ['pas', 'pași'], clasa: ['exercițiu', 'exerciții'], tema: ['temă', 'teme'] };
const TITLURI = {
  gata: 'Publicat: elevii cărora le-ai deschis lecția o văd.',
  ciorna: 'În ciornă: elevii nu o văd încă.',
  mixt: 'O parte e publicată, restul e în ciornă. Elevii o văd doar pe cea publicată.',
  goala: 'Gol: nimic scris încă.',
};

function stareFila(cheie, f) {
  if (cheie === 'folos') {
    if (f.folos === 'public') return { fel: 'gata', text: 'publicat' };
    return f.folos === 'ciorna' ? { fel: 'ciorna', text: 'ciornă' } : { fel: 'goala', text: 'gol' };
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
    const numar = cheie !== 'folos' && fel !== 'goala' ? `${NUME_FILE[cheie]}: ${text}\n` : '';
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
  const prof = esteProfesor();
  const [subiecte, pasi, progres, acces, teme, aplicatii] = await Promise.all([
    api.subiecte(),
    api.toatePasii(),
    prof ? [] : api.progres(stare.eu.id),
    prof ? [] : api.acces(stare.eu.id),
    api.teme(),
    prof ? api.toateAplicatiile() : [],
  ]);
  const deschise = new Set(acces.map((a) => a.subiect_id));
  const situatii = peSubiect(pasi, progres, teme);
  const file = fileScrise(pasi, aplicatii);
  const lectia = (s) => {
    const situatie = situatii.get(s.id) || goala();
    const { facut, total } = mers(situatie);
    return { situatie, total, gata: facut };
  };

  const lista = h('div');

  // Numărul lecției din clasa ei; culoarea spune unde s-a ajuns cu ea.
  const semn = (s, nr) => {
    const l = lectia(s);
    let fel = '';
    if (prof) fel = l.total ? 'plin' : '';
    else if (deschise.has(s.id)) fel = l.total && l.gata === l.total ? 'gata' : 'plin';
    return h('span', { class: `semn-rand ordine ${fel}` }, nr);
  };

  // Profesorul vede starea lecției pe file, sub titlu; elevul, câți pași a făcut.
  const stareRand = (s) => {
    if (prof) return null;
    const l = lectia(s);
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
    let domenii = null; // domeniile clasei curente: elevul le vede pe coloane, profesorul unul sub altul
    for (const ale of grupe.values()) {
      if (ale[0].clasa !== clasa) {
        clasa = ale[0].clasa;
        domenii = h('div', { class: prof ? 'domenii unu' : 'domenii' });
        noduri.push(h('h2', null, `Clasa ${CLASE[clasa]}`), domenii);
      }
      const prima = numere.get(ale[0].id);
      const ultima = numere.get(ale.at(-1).id);
      domenii.append(h('section', { class: 'card grup' },
        h('h3', null, ale[0].domeniu,
          h('span', { class: 'numar' }, prima === ultima ? `lecția ${prima}` : `lecțiile ${prima}–${ultima}`)),
        h('ul', { class: 'subiecte' }, prof && antetFile(), ale.map((s) => {
          const laBac = s.bac.includes(filtre.profil);
          const inchis = !prof && !deschise.has(s.id);
          return h('li', null, h('a', { href: `#/subiect/${s.id}`, class: inchis ? 'inchis' : '' },
            semn(s, numere.get(s.id)),
            h('span', { class: 'titlu' }, s.titlu),
            h('span', { class: 'etichete' },
              stareRand(s),
              inchis && h('span', { class: 'incuiat', title: 'Închis' }, icon('lacat')),
              h('span', { class: laBac ? 'eticheta bac' : 'eticheta' }, laBac ? 'BAC' : 'la școală')),
            prof && fileLectie(file.get(s.id) || fileGoale()),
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
    prof ? antetProfesor(subiecte, pasi, teme, aplicatii) : antetElev(subiecte, deschise, lectia, progres, teme),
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

// Nivelul și șirul de zile, ca elevul să vadă că a avansat.
function cardNivel(suma, progres, teme) {
  const n = nivel(puncte(suma));
  const { zile, azi } = zileLaRand(progres, teme);
  const indemn = azi ? 'Ai lucrat azi. Bravo!'
    : zile ? 'Lucrează și azi ca să nu rupi șirul.' : 'Fă un pas azi și începi un șir nou.';
  return h('div', { class: 'card nivel' },
    h('span', { class: 'nivel-numar', 'aria-hidden': 'true' }, n.numar),
    h('div', null,
      h('strong', null, `Nivelul ${n.numar}`),
      h('small', null, `${n.puncte} puncte${n.ramase ? ` · încă ${n.ramase} până la nivelul ${n.numar + 1}` : ''}`),
      baraProgres(n.facut, n.total),
      h('small', null, indemn)),
    h('div', { class: 'cifre' },
      cifra(zile, zile === 1 ? 'zi la rând' : 'zile la rând'),
      cifra(`${suma.tema.corecte}/${suma.tema.total}`, 'teme corecte')));
}

// Cele trei caiete ale unei lecții, pe scurt.
const caieteMic = (situatie) => h('span', { class: 'caiete-mic' },
  Object.entries(CAIETE).map(([cheie, nume]) => {
    const c = situatie[cheie];
    const facut = cheie === 'tema' ? c.corecte + c.asteapta : c.facut;
    return c.total > 0 && h('span', { class: cheie }, `${nume} ${facut}/${c.total}`);
  }));

function antetElev(subiecte, deschise, lectia, progres, teme) {
  const ale = subiecte.filter((s) => deschise.has(s.id));
  const suma = aduna(ale.map((s) => lectia(s).situatie));
  const deFacut = suma.tema.total - suma.tema.corecte - suma.tema.asteapta;
  const despre = [stare.eu.clasa && `clasa ${CLASE[stare.eu.clasa]}`, PROFILURI[stare.eu.profil]].filter(Boolean).join(' · ');

  // Întâi lecțiile începute, apoi cele neîncepute, la urmă cele terminate.
  const rang = (l) => (!l.total ? 3 : l.gata === l.total ? 2 : l.gata ? 0 : 1);
  const ordonate = [...ale].sort((a, b) => rang(lectia(a)) - rang(lectia(b)));

  return [
    h('header', { class: 'erou' },
      h('div', null,
        h('h1', null, `Salut, ${stare.eu.nume.split(' ').at(-1)}!`),
        h('p', null, despre || 'Matematică de liceu, pas cu pas.'))),
    cardNivel(suma, progres, teme),
    deFacut > 0 && chemare(deFacut === 1 ? 'Ai o temă de făcut' : `Ai ${deFacut} teme de făcut`, 'Deschide'),
    h('section', null,
      h('h2', null, 'Lecțiile tale'),
      ordonate.length
        ? h('div', { class: 'grila' }, ordonate.map((s) => {
          const l = lectia(s);
          const c = calificativ(l.situatie);
          const buton = !l.total ? 'În pregătire' : l.gata === l.total ? 'Recitește' : l.gata ? 'Continuă' : 'Începe';
          return h('a', { class: 'card lectie', href: `#/subiect/${s.id}` },
            h('small', null, `${s.domeniu} · clasa ${CLASE[s.clasa]}`),
            h('strong', null, s.titlu),
            l.total ? caieteMic(l.situatie) : h('span', { class: 'discret' }, 'fără pași încă'),
            baraProgres(l.gata, l.total),
            h('span', { class: 'lectie-jos' },
              c ? h('span', { class: `eticheta ${c.fel}` }, c.alTau) : h('span'),
              h('span', { class: 'mergi' }, buton, icon('inainte'))));
        }))
        : h('div', { class: 'card' }, gol('lacat', 'Încă nu ai lecții deschise', 'Profesorul ți le deschide pe rând. Mai jos vezi toată programa.'))),
    h('h2', { class: 'titlu-programa' }, 'Programa'),
  ];
}
