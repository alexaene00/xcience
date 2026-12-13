// Pagina unui subiect: lecția pas cu pas, notițele și întrebările.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, icon, gol, baraProgres, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor, reimprospateaza, verifica } from '../app.js';
import { cartonasIntrebare } from './intrebari.js';
import { temaElev, rezolvare } from './teme.js';
import { CAIETE } from '../statistici.js';

// Filele unei lecții: „La ce folosește” și apoi cele trei caiete.
const FILE = { folos: 'La ce folosește', ...CAIETE };

export function editeazaSubiect(s) {
  const profiluri = Object.entries(PROFILURI);
  formular({
    titlu: s.id ? 'Modifică subiectul' : 'Subiect nou',
    campuri: [
      { nume: 'titlu', eticheta: 'Titlu', necesar: true, valoare: s.titlu, maxim: 200 },
      { nume: 'clasa', eticheta: 'Clasa', tip: 'select', valoare: s.clasa, optiuni: Object.entries(CLASE).map(([v, t]) => [v, `Clasa ${t}`]) },
      { nume: 'domeniu', eticheta: 'Domeniu (ex. Algebră, Analiză)', necesar: true, valoare: s.domeniu, maxim: 60 },
      { nume: 'detalii', eticheta: 'Detalii', tip: 'formule', randuri: 3, valoare: s.detalii, maxim: 4000 },
      { nume: 'profiluri', eticheta: 'Se face la profilurile', tip: 'bife', valoare: s.profiluri, optiuni: profiluri },
      { nume: 'bac', eticheta: 'Intră la bac la profilurile', tip: 'bife', valoare: s.bac, optiuni: profiluri },
    ],
    salveaza: async (v) => {
      if (!v.profiluri.length && !v.bac.length) throw new Error('Alege cel puțin un profil.');
      const salvat = await api.salveazaSubiect({
        ...(s.id ? { id: s.id } : { pozitie: 1000 }),
        ...v,
        clasa: Number(v.clasa),
        profiluri: [...new Set([...v.profiluri, ...v.bac])], // ce intră la bac se și face
      });
      mesaj('Subiect salvat.');
      if (s.id) await reimprospateaza();
      else location.hash = `#/subiect/${salvat.id}`;
    },
  });
}

export async function ecranSubiect(id, caietCerut) {
  const prof = esteProfesor();
  const s = await api.subiect(id);
  if (!s) return gol('cauta', 'Subiectul nu există.', null, h('a', { href: '#/' }, 'Înapoi la programă'));
  const [pasi, aplicatie, notite, intrebari, progres, elevi, acces, teme] = await Promise.all([
    api.pasi(id),
    api.aplicatie(id),
    api.notite(id),
    api.intrebari({ subiectId: id }),
    prof ? [] : api.progres(stare.eu.id),
    prof ? api.elevi() : [],
    prof ? api.accesSubiect(id) : api.acces(stare.eu.id),
    prof ? [] : api.teme(),
  ]);
  const pasiCuTema = pasi.filter((p) => p.caiet === 'tema').map((p) => p.id);
  const solutii = new Map((pasiCuTema.length ? await api.rezolvariTeme(pasiCuTema) : []).map((r) => [r.pas_id, r.text]));
  const deschis = prof || acces.some((a) => a.subiect_id === s.id);
  const legaturi = await api.legaturiPoze(teme.filter((t) => pasiCuTema.includes(t.pas_id)).flatMap((t) => t.poze ?? []));
  // Pentru profesor: câți elevi aprobați au subiectul deschis, deci ar vedea lecția.
  const cati = prof ? acces.filter((a) => elevi.some((e) => e.id === a.elev_id && e.stare === 'aprobat')).length : 0;

  // Elevul a deschis pagina, deci a văzut răspunsurile.
  if (!prof && intrebari.some((i) => i.raspuns && !i.citit_de_elev)) {
    await api.marcheazaCitite(id);
    verifica();
  }

  const formularIntrebare = prof ? null : casetaIntrebare(s, pasi);

  return h('article', { class: 'pagina-subiect' },
    h('a', { class: 'inapoi', href: '#/' }, icon('inapoi'), 'Programa'),
    h('header', { class: 'card cap-subiect' },
      h('p', { class: 'traseu' }, `Clasa ${CLASE[s.clasa]} · ${s.domeniu}`),
      h('h1', null, s.titlu),
      h('p', { class: 'etichete' }, s.profiluri.map((p) =>
        h('span', { class: s.bac.includes(p) ? 'eticheta bac' : 'eticheta' },
          `${PROFILURI_SCURT[p]}: ${s.bac.includes(p) ? 'intră la bac' : 'doar la școală'}`))),
      s.detalii && textBogat(s.detalii),
      prof && h('div', { class: 'butoane' },
        h('button', { class: 'secundar', onclick: () => editeazaSubiect(s) }, icon('creion'), 'Modifică subiectul'),
        h('button', {
          class: 'pericol',
          onclick: actiune(async () => {
            if (!confirm(`Ștergi „${s.titlu}” cu tot cu pași, notițe și întrebări?`)) return;
            await api.stergePoze(pasiCuTema);
            await api.stergeSubiect(s.id);
            location.hash = '#/';
          }),
        }, icon('cos'), 'Șterge'))),
    prof ? lectieProfesor(s, pasi, aplicatie, cati, solutii, caietCerut)
      : deschis ? lectieElev(s, pasi, aplicatie, progres, teme, solutii, formularIntrebare, caietCerut, legaturi)
        : lectieInchisa(formularIntrebare),
    sectiuneNotite(s, notite, elevi),
    h('section', null,
      h('h2', null, 'Întrebări'),
      intrebari.length
        ? intrebari.map((i) => cartonasIntrebare(i, { peSubiect: true }))
        : h('p', { class: 'discret' }, prof ? 'Nicio întrebare la acest subiect.' : 'Nu ai întrebat încă nimic aici.'),
      formularIntrebare?.el));
}

// ---------------------------------------------------------------- lecția, pentru elev

function lectieInchisa(intrebare) {
  return h('section', { class: 'card' },
    gol('lacat', 'Lecția nu îți e deschisă încă', 'Profesorul îți deschide lecțiile pe rând.',
      h('button', { class: 'secundar', onclick: () => intrebare.despre('') }, icon('chat'), 'Întreabă profesorul')));
}

// Filele lecției. panouri: filă -> conținut, în ordinea în care apar; numar: filă -> text mic.
function caiete(s, curent, panouri, numar) {
  const panou = h('div');
  const file = Object.keys(panouri).map((cheie) => h('button', {
    type: 'button', role: 'tab', class: cheie, 'data-caiet': cheie, onclick: () => arata(cheie),
  }, h('strong', null, FILE[cheie]), h('small', null, numar[cheie])));
  function arata(cheie) {
    for (const f of file) {
      const ales = f.dataset.caiet === cheie;
      f.classList.toggle('ales', ales);
      f.setAttribute('aria-selected', ales);
    }
    panou.className = `caiet ${cheie}`;
    panou.replaceChildren(panouri[cheie]);
    tineMinte(s, cheie);
  }
  arata(curent);
  return h('div', null, h('div', { class: 'caiete', role: 'tablist' }, file), panou);
}

// Caietul deschis stă în adresă, ca să rămână același după o reîmprospătare.
function tineMinte(s, caiet) {
  if (location.hash.startsWith(`#/subiect/${s.id}`)) history.replaceState(null, '', `#/subiect/${s.id}/${caiet}`);
}

const folosElev = (aplicatie, intrebare) => h('div', { class: 'card' },
  textBogat(aplicatie.text),
  h('div', { class: 'butoane' },
    h('button', { class: 'secundar', onclick: () => intrebare.despre('') }, icon('chat'), 'Am o întrebare')));

function lectieElev(s, pasi, aplicatie, progres, teme, solutii, intrebare, caietCerut, legaturi) {
  if (!pasi.length && !aplicatie) {
    return h('section', { class: 'card' }, gol('ceas', 'Lecția nu este gata încă', 'Revino curând.'));
  }
  const bifate = new Map(progres.map((p) => [p.pas_id, p]));
  const lucrari = new Map(teme.map((t) => [t.pas_id, t]));
  const dinCaiet = Object.fromEntries(Object.keys(CAIETE).map((c) => [c, pasi.filter((p) => p.caiet === c)]));
  const temaGata = (p) => lucrari.has(p.id) && lucrari.get(p.id).verdict !== 'refacut';
  const gata = {
    teorie: dinCaiet.teorie.filter((p) => bifate.has(p.id)).length,
    clasa: dinCaiet.clasa.filter((p) => bifate.has(p.id)).length,
    tema: dinCaiet.tema.filter(temaGata).length,
  };
  // Fără alegere în adresă: la o lecție neîncepută întâi „La ce folosește”,
  // apoi primul caiet în care mai e ceva de făcut.
  const inceputa = pasi.some((p) => bifate.has(p.id) || lucrari.has(p.id));
  const exista = caietCerut === 'folos' ? Boolean(aplicatie) : Object.hasOwn(CAIETE, caietCerut ?? '');
  const curent = exista ? caietCerut
    : aplicatie && !inceputa ? 'folos'
      : Object.keys(CAIETE).find((c) => gata[c] < dinCaiet[c].length) ?? 'teorie';

  return h('section', null,
    caiete(s, curent, {
      // Elevul primește fila abia după ce textul e aprobat.
      ...(aplicatie && { folos: folosElev(aplicatie, intrebare) }),
      teorie: caietPeRand('teorie', dinCaiet.teorie, bifate, intrebare),
      clasa: caietPeRand('clasa', dinCaiet.clasa, bifate, intrebare),
      tema: dinCaiet.tema.length
        ? h('div', null, dinCaiet.tema.map((p) => temaElev(p, lucrari.get(p.id), solutii.get(p.id), () => intrebare.despre(p.id), legaturi)))
        : h('div', { class: 'card' }, gol('teme', 'Nicio temă la lecția asta', null)),
    }, {
      folos: 'de ce învăț asta',
      ...Object.fromEntries(Object.keys(CAIETE).map((c) => [c, dinCaiet[c].length ? `${gata[c]} din ${dinCaiet[c].length}` : '–'])),
    }));
}

// Teoria și exercițiile de la clasă: se văd pașii terminați și următorul.
function caietPeRand(caiet, pasi, bifate, intrebare) {
  const clasa = caiet === 'clasa';
  if (!pasi.length) {
    return h('div', { class: 'card' }, gol('carte', clasa ? 'Niciun exercițiu la clasă încă' : 'Nimic în caietul de teorie încă', null));
  }
  const primulNefacut = pasi.findIndex((p) => !bifate.has(p.id));
  const vizibili = primulNefacut === -1 ? pasi : pasi.slice(0, primulNefacut + 1);
  const gata = pasi.filter((p) => bifate.has(p.id)).length;
  const bifeaza = (p, singur) => actiune(async () => { await api.bifeaza(p.id, singur); await reimprospateaza(); });

  return h('div', null,
    baraProgres(gata, pasi.length),
    h('ol', { class: 'traseu-pasi' },
      vizibili.map((p, i) => {
        const facut = bifate.has(p.id);
        return h('li', { class: facut ? 'pas facut' : 'pas curent' },
          h('span', { class: 'bulina' }, facut ? icon('bifat') : i + 1),
          h('div', { class: 'card' },
            facut && clasa && h('span', { class: bifate.get(p.id).singur ? 'eticheta gata' : 'eticheta bac' },
              bifate.get(p.id).singur ? 'rezolvat singur' : 'rezolvat cu ajutor'),
            h('h3', null, p.titlu),
            textBogat(p.continut),
            rezolvare(p.rezolvare),
            h('div', { class: 'butoane' },
              !facut && !clasa && h('button', { onclick: bifeaza(p) }, 'Am înțeles, mai departe', icon('inainte')),
              !facut && clasa && h('button', { class: 'aproba', onclick: bifeaza(p, true) }, icon('bifat'), 'L-am rezolvat singur'),
              !facut && clasa && h('button', { class: 'secundar', onclick: bifeaza(p, false) }, 'Am avut nevoie de ajutor'),
              h('button', { class: 'secundar', onclick: () => intrebare.despre(p.id) }, icon('chat'), 'Nu am înțeles, întreb'))));
      }),
      pasi.slice(vizibili.length).map((p, i) => h('li', { class: 'pas urmeaza' },
        h('span', { class: 'bulina' }, icon('lacat')),
        h('p', null, `${clasa ? 'Exercițiul' : 'Pasul'} ${vizibili.length + i + 1} se deschide după cel de dinainte.`)))),
    primulNefacut === -1 && h('div', { class: 'card' },
      gol('bifat', clasa ? 'Ai făcut toate exercițiile. Bravo!' : 'Ai parcurs toată teoria. Bravo!', null)));
}

// ---------------------------------------------------------------- lecția, pentru profesor

const semnStare = (publicat) => publicat
  ? h('span', { class: 'stare public' }, icon('bifat'), 'PUBLIC')
  : h('span', { class: 'stare ciorna' }, icon('creion'), 'CIORNĂ');

// Cartonașul de deasupra lecției: ce văd elevii acum și butonul de aprobare.
function stareLectie(s, pasi, aplicatie, cati) {
  const parti = aplicatie ? [...pasi, aplicatie] : pasi;
  if (!parti.length) return null;
  const ciorne = parti.filter((p) => !p.publicat).length;
  const folosCiorna = aplicatie && !aplicatie.publicat;
  const elevi = cati === 0 ? 'Niciun elev nu are încă subiectul deschis (îl deschizi din Elevi → „Ce vede”).'
    : cati === 1 ? '1 elev are subiectul deschis.' : `${cati} elevi au subiectul deschis.`;
  const titlu = !ciorne ? 'Lecția e aprobată'
    : ciorne === parti.length ? 'Lecția e ciornă: elevii nu o văd'
      : folosCiorna && ciorne === 1 ? '„La ce folosește” e ciornă: elevii nu o văd'
        : folosCiorna ? `${ciorne} părți sunt ciornă: elevii nu le văd`
          : ciorne === 1 ? 'Un pas e ciornă: elevii nu îl văd' : `${ciorne} pași sunt ciornă: elevii nu îi văd`;
  const schimba = (publicat, intrebare) => actiune(async () => {
    if (!confirm(intrebare)) return;
    await api.publicaLectia(s.id, publicat);
    mesaj(publicat ? 'Aprobat. Lecția e publică.' : 'Lecția e din nou ciornă.');
    await reimprospateaza();
  });

  return h('div', { class: `card stare-lectie ${ciorne ? 'ciorna' : 'public'}` },
    h('div', null, semnStare(!ciorne), h('strong', null, titlu), h('small', null, elevi)),
    ciorne
      ? h('button', {
        class: 'aproba',
        onclick: schimba(true, `Aprobi lecția „${s.titlu}”? Tot ce e în lecție devine vizibil elevilor cu subiectul deschis.`),
      }, icon('bifat'), 'Aprobă și publică')
      : h('button', {
        class: 'secundar',
        onclick: schimba(false, `Retragi lecția „${s.titlu}” în ciornă? Elevii nu o vor mai vedea până o aprobi iar.`),
      }, 'Retrage toată lecția'));
}

const NOU = { teorie: 'Pas nou de teorie', clasa: 'Exercițiu nou', tema: 'Temă nouă' };

function folosProfesor(s, aplicatie) {
  const public_ = Boolean(aplicatie?.publicat);
  const editeaza = () => formular({
    titlu: 'La ce folosește',
    campuri: [{
      nume: 'text', eticheta: 'Unde se folosește în viața reală', tip: 'formule',
      randuri: 12, necesar: true, valoare: aplicatie?.text, maxim: 8000,
    }],
    ok: public_ ? 'Salvează' : 'Salvează ciorna',
    nota: h('span', { class: 'numarator' }, semnStare(public_),
      public_ ? ' Modificările se văd imediat la elevi.' : ' Elevii nu o văd până nu aprobi.'),
    salveaza: async ({ text }) => {
      if (!text) throw new Error('Scrie mai întâi textul.');
      await api.salveazaAplicatie(s.id, text);
      mesaj('Salvat.');
      await reimprospateaza();
    },
  });

  if (!aplicatie) {
    return h('div', null,
      h('p', { class: 'discret' }, 'Aici vine unde se folosește lecția în viața reală. Elevii văd fila abia după ce aprobi textul.'),
      h('button', { onclick: editeaza }, icon('plus'), 'Scrie la ce folosește'));
  }
  return h('div', { class: public_ ? 'card' : 'card nepublicat' },
    semnStare(public_),
    textBogat(aplicatie.text),
    h('div', { class: 'butoane' },
      h('button', {
        class: public_ ? 'secundar' : 'aproba',
        onclick: actiune(async () => { await api.publicaAplicatia(s.id, !public_); await reimprospateaza(); }),
      }, !public_ && icon('bifat'), public_ ? 'Retrage' : 'Aprobă'),
      h('button', { class: 'secundar', onclick: editeaza }, icon('creion'), 'Modifică'),
      h('button', {
        class: 'pericol',
        onclick: actiune(async () => {
          if (!confirm('Ștergi textul „La ce folosește” de la lecția asta?')) return;
          await api.stergeAplicatie(s.id);
          await reimprospateaza();
        }),
      }, icon('cos'), 'Șterge')));
}

function lectieProfesor(s, pasi, aplicatie, cati, solutii, caietCerut) {
  const editeaza = (p, caiet = p.caiet) => formular({
    titlu: p.id ? 'Modifică pasul' : NOU[caiet],
    campuri: [
      { nume: 'caiet', eticheta: 'În ce caiet', tip: 'select', valoare: caiet, optiuni: Object.entries(CAIETE) },
      { nume: 'titlu', eticheta: 'Titlu', necesar: true, valoare: p.titlu, maxim: 200 },
      { nume: 'continut', eticheta: 'Explicația sau enunțul', tip: 'formule', randuri: 8, valoare: p.continut, maxim: 20000 },
      {
        nume: 'rezolvare', tip: 'formule', randuri: 5, maxim: 20000,
        eticheta: 'Rezolvarea (la clasă o deschide elevul când vrea; la temă o vede abia după ce trimite tema)',
        valoare: p.caiet === 'tema' ? solutii.get(p.id) : p.rezolvare,
      },
    ],
    ok: p.publicat ? 'Salvează' : 'Salvează ciorna',
    nota: h('span', { class: 'numarator' }, semnStare(p.publicat),
      p.publicat ? ' Modificările se văd imediat la elevi.' : ' Elevii nu o văd până nu aprobi.'),
    salveaza: async (v) => {
      const tema = v.caiet === 'tema';
      const date = { caiet: v.caiet, titlu: v.titlu, continut: v.continut, rezolvare: tema ? '' : v.rezolvare };
      const pozitie = pasi.length ? Math.max(...pasi.map((x) => x.pozitie)) + 10 : 10;
      const salvat = await api.salveazaPas(p.id ? { id: p.id, ...date } : { subiect_id: s.id, pozitie, ...date });
      p = { ...p, id: salvat.id }; // dacă pasul următor eșuează, a doua apăsare nu creează încă unul
      // Rezolvarea temei stă separat, ca elevul să n-o primească odată cu enunțul.
      if (tema || solutii.has(p.id)) await api.salveazaRezolvareTema(p.id, tema ? v.rezolvare : '');
      mesaj('Salvat.');
      tineMinte(s, v.caiet);
      await reimprospateaza();
    },
  });

  // Schimbă între ele locurile a doi pași vecini din același caiet.
  const muta = (a, b) => actiune(async () => {
    await Promise.all([
      api.salveazaPas({ id: a.id, pozitie: b.pozitie }),
      api.salveazaPas({ id: b.id, pozitie: a.pozitie }),
    ]);
    await reimprospateaza();
  });

  const panou = (caiet) => {
    const ale = pasi.filter((p) => p.caiet === caiet);
    return h('div', null,
      !ale.length && h('p', { class: 'discret' }, 'Caietul e gol. Ce adaugi pornește ca ciornă.'),
      h('ol', { class: 'traseu-pasi' }, ale.map((p, i) => h('li', { class: p.publicat ? 'pas facut' : 'pas ciorna' },
        h('span', { class: 'bulina' }, i + 1),
        h('div', { class: 'card' },
          semnStare(p.publicat),
          h('h3', null, p.titlu),
          textBogat(p.continut),
          rezolvare(caiet === 'tema' ? solutii.get(p.id) : p.rezolvare),
          h('div', { class: 'butoane' },
            h('button', {
              class: p.publicat ? 'secundar' : 'aproba',
              onclick: actiune(async () => { await api.salveazaPas({ id: p.id, publicat: !p.publicat }); await reimprospateaza(); }),
            }, !p.publicat && icon('bifat'), p.publicat ? 'Retrage' : 'Aprobă'),
            h('button', { class: 'secundar', onclick: () => editeaza(p) }, icon('creion'), 'Modifică'),
            i > 0 && h('button', { class: 'secundar numai-icon', onclick: muta(p, ale[i - 1]), 'aria-label': 'Mută mai sus' }, icon('sus')),
            i < ale.length - 1 && h('button', { class: 'secundar numai-icon', onclick: muta(p, ale[i + 1]), 'aria-label': 'Mută mai jos' }, icon('jos')),
            h('button', {
              class: 'pericol',
              onclick: actiune(async () => {
                if (!confirm(`Ștergi „${p.titlu}”?${caiet === 'tema' ? ' Se șterg și temele și pozele trimise de elevi la el.' : ''}`)) return;
                if (caiet === 'tema') await api.stergePoze([p.id]);
                await api.stergePas(p.id);
                await reimprospateaza();
              }),
            }, icon('cos'), 'Șterge')))))),
      h('button', { onclick: () => editeaza({}, caiet) }, icon('plus'), NOU[caiet]));
  };

  const cuCiorne = (c) => pasi.some((p) => p.caiet === c && !p.publicat);
  return h('section', null,
    h('h2', null, 'Lecția'),
    stareLectie(s, pasi, aplicatie, cati),
    caiete(s, Object.hasOwn(FILE, caietCerut ?? '') ? caietCerut : 'teorie', {
      folos: folosProfesor(s, aplicatie),
      ...Object.fromEntries(Object.keys(CAIETE).map((c) => [c, panou(c)])),
    }, {
      folos: !aplicatie ? 'nescris' : aplicatie.publicat ? 'public' : 'ciornă',
      ...Object.fromEntries(Object.keys(CAIETE).map((c) => {
        const n = pasi.filter((p) => p.caiet === c).length;
        return [c, cuCiorne(c) ? `${n} · are ciorne` : String(n)];
      })),
    }));
}

// ---------------------------------------------------------------- notițe

function sectiuneNotite(s, notite, elevi) {
  const prof = esteProfesor();
  if (!prof && !notite.length) return null;
  const nume = new Map(elevi.map((e) => [e.id, e.nume]));
  const cine = (n) => ({ eu: 'doar eu', toti: 'toți elevii cu subiectul deschis', unul: `doar ${nume.get(n.elev_id) ?? 'un elev'}` })[n.vizibil];

  const editeaza = (n = {}) => formular({
    titlu: n.id ? 'Modifică notița' : 'Notiță nouă',
    campuri: [
      { nume: 'text', eticheta: 'Notița', tip: 'formule', necesar: true, valoare: n.text, maxim: 8000 },
      {
        nume: 'catre', eticheta: 'Cine o vede', tip: 'select',
        valoare: n.vizibil === 'unul' ? n.elev_id : n.vizibil || 'eu',
        optiuni: [['eu', 'Doar eu'], ['toti', 'Toți elevii cu subiectul deschis'],
          ...elevi.filter((e) => e.stare === 'aprobat').map((e) => [e.id, `Doar ${e.nume}`])],
      },
    ],
    salveaza: async ({ text, catre }) => {
      const unElev = catre !== 'eu' && catre !== 'toti';
      await api.salveazaNotita({
        ...(n.id ? { id: n.id } : { subiect_id: s.id }),
        text,
        vizibil: unElev ? 'unul' : catre,
        elev_id: unElev ? catre : null,
      });
      mesaj('Notiță salvată.');
      await reimprospateaza();
    },
  });

  return h('section', null,
    h('h2', null, prof ? 'Notițe' : 'Notițe de la profesor'),
    notite.map((n) => h('div', { class: `card notita ${n.vizibil}` },
      prof && h('p', { class: 'discret meta' }, icon('notita'), `Văzută de: ${cine(n)} · ${data(n.creat_la)}`),
      textBogat(n.text),
      prof && h('div', { class: 'butoane' },
        h('button', { class: 'secundar', onclick: () => editeaza(n) }, icon('creion'), 'Modifică'),
        h('button', {
          class: 'pericol',
          onclick: actiune(async () => {
            if (!confirm('Ștergi notița?')) return;
            await api.stergeNotita(n.id);
            await reimprospateaza();
          }),
        }, icon('cos'), 'Șterge')))),
    prof && h('button', { onclick: () => editeaza() }, icon('plus'), 'Notiță'));
}

// ---------------------------------------------------------------- întrebare nouă

function casetaIntrebare(s, pasi) {
  const numar = { teorie: 0, clasa: 0, tema: 0 };
  const fel = { teorie: 'Teorie', clasa: 'Exercițiul', tema: 'Tema' };
  const select = h('select', { name: 'pas' },
    h('option', { value: '' }, 'Despre tot subiectul'),
    pasi.map((p) => h('option', { value: p.id }, `${fel[p.caiet]} ${++numar[p.caiet]}: ${p.titlu}`)));
  const text = h('textarea', { name: 'text', rows: 4, required: true, maxlength: 2000, placeholder: 'Scrie ce nu ai înțeles…' });
  const el = h('form', {
    class: 'card',
    onsubmit: actiune(async () => {
      if (!text.value.trim()) return;
      await api.intreaba({ subiectId: s.id, pasId: select.value, text: text.value.trim() });
      mesaj('Întrebarea a fost trimisă profesorului.');
      text.value = '';
      await reimprospateaza();
    }),
  },
    h('h3', null, 'Întreabă profesorul'),
    pasi.length ? h('label', null, 'Despre ce?', select) : null,
    h('label', null, 'Întrebarea ta', text),
    h('small', null, 'Poți scrie formule între semne de dolar, de exemplu $x^2$.'),
    h('div', { class: 'butoane' }, h('button', { type: 'submit' }, icon('chat'), 'Trimite')));

  return {
    el,
    despre(pasId) {
      select.value = pasId;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      text.focus({ preventScroll: true });
    },
  };
}
