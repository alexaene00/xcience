// Programa: subiectele pe clase și domenii, cu ce intră la bac evidențiat.
// Elevul vede sus lecțiile care i s-au deschis; restul subiectelor au lacăt.
import { api } from '../api.js';
import { h, icon, baraProgres, gol, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor } from '../app.js';
import { CAIETE, peSubiect, aduna, goala, mers, fileScrise, fileGoale } from '../statistici.js';
import { agent, figuraAgent, stele, steleMisiune, medalieEl, insignaRang, puzzleleMele, MEDALII } from '../joc.js';
import { capitole, RANGURI } from '../sezoane.js';
import { mozaic } from '../puzzle.js';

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
  const prof = esteProfesor();
  const [subiecte, pasi, progres, acces, teme, aplicatii, intrebari, puzzle, misiuni] = await Promise.all([
    api.subiecte(),
    api.toatePasii(),
    prof ? [] : api.progres(stare.eu.id),
    prof ? [] : api.acces(stare.eu.id),
    api.teme(),
    prof ? api.toateAplicatiile() : [],
    prof ? [] : api.intrebari(),
    prof ? [] : puzzleleMele(stare.eu.id),
    prof ? api.toateMisiunile() : [],
  ]);
  // Jocul elevului: anii, capitolele și piesele se calculează după profilul lui, nu după filtrul ales pe pagină.
  const profilulMeu = stare.eu.profil || 'm1';
  const joc = prof ? null : agent({
    pasi: pasi.filter((p) => p.publicat), progres, teme, intrebari, puzzle, clasa: stare.eu.clasa || 9,
    subiecte: subiecte.filter((s) => s.profiluri.includes(profilulMeu)),
  });
  const deschise = new Set(acces.map((a) => a.subiect_id));
  const situatii = peSubiect(pasi, progres, teme);
  const file = fileScrise(pasi, aplicatii, misiuni);
  const lectia = (s) => {
    const situatie = situatii.get(s.id) || goala();
    const { facut, total } = mers(situatie);
    return { situatie, total, gata: facut };
  };

  // Elevul: misiunea e închisă, în pregătire, nouă, în desfășurare sau îndeplinită.
  const misiune = (s) => {
    const l = lectia(s);
    let fel = 'noua';
    if (!deschise.has(s.id)) fel = 'inchisa';
    else if (!joc.ani.find((x) => x.clasa === s.clasa)?.deschis) fel = 'sezon';
    else if (!l.total) fel = 'pregatire';
    else if (l.gata === l.total) fel = 'gata';
    else if (l.gata) fel = 'curs';
    return { l, fel };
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

    // Elevul vede capitolele (domeniile, cele lungi împărțite în părți); profesorul, domeniile.
    const capitoleAfisate = prof ? null : capitole(subiecte.filter((s) => s.profiluri.includes(filtre.profil)));
    const dupaId = new Map(alese.map((s) => [s.id, s]));
    const grupe = new Map();
    for (const s of alese) {
      const cheie = `${s.clasa}|${s.domeniu}`;
      if (!grupe.has(cheie)) grupe.set(cheie, []);
      grupe.get(cheie).push(s);
    }
    const capitolDe = (s) => capitoleAfisate.get(s.clasa)?.find((c) => c.ids.includes(s.id));
    if (!prof) {
      grupe.clear();
      for (const s of alese) {
        const c = capitolDe(s);
        const cheie = c ? c.cheie : `${s.clasa}|${s.domeniu}`;
        if (!grupe.has(cheie)) grupe.set(cheie, []);
        grupe.get(cheie).push(s);
      }
    }

    const noduri = [];
    let clasa = null;
    let domenii = null; // domeniile clasei curente: elevul le vede pe coloane, profesorul unul sub altul
    for (const ale of grupe.values()) {
      if (ale[0].clasa !== clasa) {
        clasa = ale[0].clasa;
        domenii = h('div', { class: prof ? 'domenii unu' : 'domenii' });
        const an = !prof && filtre.profil === profilulMeu ? joc.ani.find((x) => x.clasa === clasa) : null;
        noduri.push(
          h('h2', null, prof ? `Clasa ${CLASE[clasa]}` : `Anul ${clasa - 8} · clasa ${CLASE[clasa]}`),
          an && antetSezon(an), domenii);
      }
      const prima = numere.get(ale[0].id);
      const ultima = numere.get(ale.at(-1).id);
      if (!prof) {
        const c = capitolDe(ale[0]);
        const an = filtre.profil === profilulMeu ? joc.ani.find((x) => x.clasa === clasa) : null;
        const castigat = c && an?.capitole.find((x) => x.cheie === c.cheie)?.gata;
        domenii.append(sectorElev(ale, numere, misiune, { titlu: c?.titlu ?? ale[0].domeniu, castigat, piesa: c ? c.nr + 1 : null, total: an?.total }));
        continue;
      }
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
    prof ? antetProfesor(subiecte, pasi, teme, [...aplicatii, ...misiuni])
      : antetElev(subiecte, deschise, lectia, joc),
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
    h('p', { class: 'discret' }, prof ? 'Numerele arată ordinea în care se fac lecțiile, în fiecare clasă.'
      : 'Numerele arată ordinea în care se fac misiunile, în fiecare clasă. Stelele arată cât din exercițiile și temele unei misiuni ai rezolvat singur: 3 stele pentru cel puțin 80%, 2 pentru cel puțin 50%, altfel 1.'),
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

// Cardul agentului: gradul, insigna, XP-ul și șirul de zile, ca elevul să vadă că a avansat.
function cardAgent(a, despre) {
  const n = a.nivel;
  const indemn = a.azi ? 'Ai lucrat azi. Bravo!'
    : a.zile ? 'Lucrează și azi ca să nu rupi șirul.' : 'Fă un pas azi și începi un șir nou.';
  const castigate = a.medalii.filter((m) => m.castigata).length;
  const p = stare.personaj;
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
      h('small', null, indemn)),
    h('div', { class: 'cifre' },
      cifra(a.zile, a.zile === 1 ? 'zi la rând' : 'zile la rând'),
      cifra(a.misiuniGata.size, a.misiuniGata.size === 1 ? 'misiune îndeplinită' : 'misiuni îndeplinite'),
      cifra(`${castigate}/${MEDALII.length}`, 'medalii')));
}

// Antetul unui an (sezon): fotografia anului, descoperită bucată cu bucată pe măsură ce se încheie capitolele,
// și ce urmează: strâns piese, așezat puzzle-ul sau intrat în anul următor.
function antetSezon(an) {
  const castigate = new Set(an.capitole.map((c, i) => (c.gata ? i : -1)).filter((i) => i >= 0));
  let titlu;
  let text;
  let leg = null;
  if (!an.deschis) {
    titlu = 'An închis';
    text = `Ca să intri aici, pune în ordine puzzle-ul anului ${an.clasa - 9}.`;
  } else if (an.rezolvat) {
    titlu = `An încheiat · grad ${RANGURI[an.clasa - 8]}`;
    text = 'Puzzle-ul e în ordine. Fotografia anului e completă.';
    leg = ['Vezi fotografia', `#/puzzle/${an.clasa}`];
  } else if (an.deAsamblat) {
    titlu = 'Ai toate piesele!';
    text = 'Pune-le în ordine ca să primești gradul și să intri în anul următor.';
    leg = ['Asamblează puzzle-ul', `#/puzzle/${an.clasa}`, true];
  } else if (an.scoala) {
    titlu = 'An făcut la școală';
    text = 'Îl ai deja în urmă. Poți totuși să încheii capitolele, pentru medalii.';
  } else {
    titlu = 'Fotografia anului';
    text = 'Fiecare capitol încheiat îți aduce o medalie și o piesă din fotografie.';
    if (an.piese) leg = ['Vezi piesele', `#/puzzle/${an.clasa}`];
  }
  return h('section', { class: `card sezon${an.deschis ? '' : ' inchis'}${an.rezolvat ? ' rezolvat' : ''}` },
    mozaic(an.clasa, an.total, castigate, 'mic'),
    h('div', { class: 'sezon-text' },
      h('small', { class: 'agent-gradul' }, `Anul ${an.clasa - 8} · ${an.piese} din ${an.total} capitole încheiate`),
      h('strong', null, titlu),
      h('p', { class: 'discret' }, text),
      baraProgres(an.piese, an.total),
      an.deschis && h('a', { class: 'cta-harta', href: `#/harta/${an.clasa}` }, icon('start'), 'Harta anului'),
      leg && h('a', { class: leg[2] ? 'cta-puzzle' : 'schimba-agent', href: leg[1] }, leg[0], icon('inainte'))),
    an.rezolvat && insignaRang(an.clasa - 8, 'mare'));
}

// Un sector (un capitol): misiunile lui, una sub alta, pe o potecă cu noduri heptagonale.
// capitol: titlul capitolului, dacă e încheiat (are medalia și piesa de puzzle) și a câta piesă dă.
function sectorElev(ale, numere, misiune, capitol) {
  const prima = numere.get(ale[0].id);
  const ultima = numere.get(ale.at(-1).id);
  const gata = ale.filter((s) => misiune(s).fel === 'gata').length;
  return h('section', { class: `card sector${capitol.castigat ? ' capitol-gata' : ''}` },
    h('h3', null, capitol.titlu,
      h('span', { class: 'numar' }, prima === ultima ? `misiunea ${prima}` : `misiunile ${prima}–${ultima}`),
      capitol.castigat && h('span', { class: 'premiu', title: 'Capitol încheiat: ai medalia și piesa de puzzle' }, icon('stea'), 'medalie + piesă'),
      h('span', { class: gata === ale.length ? 'scor gata' : 'scor', title: 'Misiuni îndeplinite din acest capitol' }, `${gata}/${ale.length}`)),
    h('ul', { class: 'misiuni' }, ale.map((s) => {
      const { l, fel } = misiune(s);
      const nr = numere.get(s.id);
      const laBac = s.bac.includes(filtre.profil);
      const nod = fel === 'gata' ? icon('bifat') : fel === 'inchisa' || fel === 'sezon' ? icon('lacat') : nr;
      const stare_ = {
        gata: 'Îndeplinită', curs: `În desfășurare · ${l.gata}/${l.total}`, noua: 'Disponibilă',
        pregatire: 'În pregătire', inchisa: 'Închisă', sezon: 'Anul e încă închis',
      }[fel];
      const stelute = fel === 'gata' ? steleMisiune(l.situatie) : null;
      return h('li', { class: `misiune ${fel}` },
        h('a', { href: fel === 'sezon' ? null : `#/subiect/${s.id}`, 'aria-disabled': fel === 'sezon' ? 'true' : null },
          h('span', { class: 'nod', 'aria-hidden': 'true' }, nod),
          h('span', { class: 'misiune-corp' },
            h('span', { class: 'titlu' }, s.titlu),
            h('span', { class: 'misiune-sub' }, stare_, stelute && stele(stelute)),
            fel === 'curs' && baraProgres(l.gata, l.total)),
          h('span', { class: 'etichete' }, h('span', { class: laBac ? 'eticheta bac' : 'eticheta' }, laBac ? 'BAC' : 'la școală')),
          icon('inainte')));
    })));
}

// Cele trei caiete ale unei lecții, pe scurt.
const caieteMic = (situatie) => h('span', { class: 'caiete-mic' },
  Object.entries(CAIETE).map(([cheie, nume]) => {
    const c = situatie[cheie];
    const facut = cheie === 'tema' ? c.corecte + c.asteapta : c.facut;
    return c.total > 0 && h('span', { class: cheie }, `${nume} ${facut}/${c.total}`);
  }));

function antetElev(subiecte, deschise, lectia, a) {
  const ale = subiecte.filter((s) => deschise.has(s.id) && a.ani.find((x) => x.clasa === s.clasa)?.deschis);
  const suma = aduna(ale.map((s) => lectia(s).situatie));
  const deFacut = suma.tema.total - suma.tema.corecte - suma.tema.asteapta;
  const despre = [stare.eu.clasa && `clasa ${CLASE[stare.eu.clasa]}`, PROFILURI[stare.eu.profil]].filter(Boolean).join(' · ');

  // Misiunea de azi: prima începută, altfel prima neîncepută. Cele îndeplinite nu mai apar aici.
  const rang = (l) => (l.gata ? 0 : 1);
  const deAzi = ale.map((s) => ({ s, l: lectia(s) }))
    .filter(({ l }) => l.total && l.gata < l.total)
    .sort((x, y) => rang(x.l) - rang(y.l))[0];

  return [
    cardAgent(a, despre),
    deFacut > 0 && chemare(deFacut === 1 ? 'Ai o temă de făcut' : `Ai ${deFacut} teme de făcut`, 'Deschide'),
    h('section', null,
      h('div', { class: 'rand-titlu' },
        h('h2', null, 'Misiunea de azi'),
        h('a', { class: 'cta-harta', href: `#/harta/${(deAzi?.s.clasa) ?? (a.ani.find((x) => x.deschis && !x.incheiat) ?? a.ani[0]).clasa}` }, icon('start'), 'Harta anului')),
      deAzi
        ? h('a', { class: 'card misiune-azi', href: `#/subiect/${deAzi.s.id}` },
          h('span', { class: 'nod mare', 'aria-hidden': 'true' }, icon('start')),
          h('div', null,
            h('small', null, `${deAzi.s.domeniu} · clasa ${CLASE[deAzi.s.clasa]}`),
            h('strong', null, deAzi.s.titlu),
            caieteMic(deAzi.l.situatie),
            baraProgres(deAzi.l.gata, deAzi.l.total)),
          h('span', { class: 'mergi' }, deAzi.l.gata ? 'Continuă misiunea' : 'Începe misiunea', icon('inainte')))
        : h('div', { class: 'card' }, ale.length
          ? (a.ani.find((x) => x.deAsamblat)
            ? gol('bifat', 'Anul e încheiat, ai toate piesele!', 'Pune puzzle-ul în ordine ca să primești gradul și să intri în anul următor.',
              h('a', { class: 'cta-puzzle', href: `#/puzzle/${a.ani.find((x) => x.deAsamblat).clasa}` }, 'Asamblează puzzle-ul', icon('inainte')))
            : gol('bifat', 'Toate misiunile deschise sunt îndeplinite', 'Bravo! Profesorul îți deschide următoarele misiuni pe rând.'))
          : gol('lacat', 'Încă nu ai misiuni deschise', 'Profesorul ți le deschide pe rând. Mai jos vezi toată harta.'))),
    h('section', { class: 'card medalii-rand' },
      h('div', { class: 'medalii-cap' },
        h('h2', null, 'Medalii'),
        h('a', { class: 'mergi', href: '#/cont' }, 'Dosarul meu', icon('inainte'))),
      h('div', { class: 'medalii' }, a.medalii.map((m) => medalieEl(m)))),
    h('h2', { class: 'titlu-programa' }, 'Harta misiunilor'),
  ];
}
