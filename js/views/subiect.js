// Pagina unui subiect: lecția pas cu pas, notițele și întrebările.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, icon, gol, baraProgres, CLASE, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor, reimprospateaza, verifica } from '../app.js';
import { cartonasIntrebare } from './intrebari.js';
import { temaElev, rezolvare } from './teme.js';
import { citesteInsemnari, cuInsemnari } from './caiet.js';
import { CAIETE, peSubiect, mers } from '../statistici.js';
import { stele, steleMisiune } from '../joc.js';
import { carte, corpPoveste, personalizeaza } from '../poveste.js';

// Filele unei lecții: cele trei caiete și, la urmă, „Curiozități”.
const FILE = { ...CAIETE, folos: 'Curiozități', poveste: 'Poveste', poveste2: 'Poveste' };
// Elevul își parcurge misiunea în patru faze; sub nume rămâne cuvântul obișnuit.
// Povestea e în primul și în ultimul tab: prima parte se citește înainte de lecție, a doua după lecție, exerciții și teme.
const FAZE = { teorie: 'Briefing', clasa: 'Antrenament', tema: 'Teren', folos: 'Dosar secret', poveste: 'Poveste', poveste2: 'Poveste' };
const FAZE_SUB = { teorie: 'teorie', clasa: 'exerciții', tema: 'teme', folos: 'curiozități' };

export async function ecranSubiect(id, caietCerut) {
  const prof = esteProfesor();
  const s = await api.subiect(id);
  if (!s) return gol('cauta', 'Subiectul nu există.', null, h('a', { href: '#/' }, 'Înapoi la programă'));
  const [pasi, aplicatie, misiune, notite, intrebari, progres, elevi, acces, teme, insemnari] = await Promise.all([
    api.pasi(id),
    api.aplicatie(id),
    api.misiune(id),
    api.notite(id),
    api.intrebari({ subiectId: id }),
    prof ? [] : api.progres(stare.eu.id),
    prof ? api.elevi() : [],
    prof ? [] : api.acces(stare.eu.id),
    prof ? [] : api.teme(),
    citesteInsemnari(),
  ]);
  // Textul unui pas, cu steluță și notiță la fiecare subtitlu.
  const text = (p) => cuInsemnari(p, insemnari);
  const pasiCuTema = pasi.filter((p) => p.caiet === 'tema').map((p) => p.id);
  const solutii = new Map((pasiCuTema.length ? await api.rezolvariTeme(pasiCuTema) : []).map((r) => [r.pas_id, r.text]));
  const deschis = prof || acces.some((a) => a.subiect_id === s.id);
  const legaturi = await api.legaturiPoze(teme.filter((t) => pasiCuTema.includes(t.pas_id)).flatMap((t) => t.poze ?? []));
  // Elevul a deschis pagina, deci a văzut răspunsurile.
  if (!prof && intrebari.some((i) => i.raspuns && !i.citit_de_elev)) {
    await api.marcheazaCitite(id);
    verifica();
  }

  const formularIntrebare = prof ? null : casetaIntrebare(s, pasi);

  // Misiunea următoare din program, ca să se vadă că povestea continuă și când se deschide.
  let urmatoarea = null;
  if (!prof && deschis) {
    const program = (await api.subiecte()).filter((x) => x.profiluri.includes(stare.eu.profil || 'm1'));
    const urmator = program[program.findIndex((x) => x.id === s.id) + 1];
    if (urmator && program.some((x) => x.id === s.id)) urmatoarea = { s: urmator, deschisa: acces.some((x) => x.subiect_id === urmator.id) };
  }

  const lectie = prof ? lectieProfesor(s, pasi, aplicatie, misiune, solutii, caietCerut, text)
    : deschis ? lectieElev(s, pasi, aplicatie, misiune, progres, teme, solutii, formularIntrebare, caietCerut, legaturi, text, urmatoarea)
      : lectieInchisa(formularIntrebare);

  // Sus titlul, apoi lecția pe toată lățimea; notițele și întrebările vin dedesubt.
  return h('article', { class: 'pagina-subiect' },
    h('header', { class: 'card cap-subiect' },
      h('p', { class: 'traseu' },
        h('a', { class: 'inapoi', href: '#/' }, icon('inapoi'), 'Înapoi'),
        `Clasa ${CLASE[s.clasa]} · ${s.domeniu}`,
        prof && stareLectie(s, pasi, [aplicatie, misiune])),
      h('div', { class: 'cap-titlu' },
        h('h1', null, s.titlu),
        h('p', { class: 'etichete' }, s.profiluri.map((p) =>
          h('span', { class: s.bac.includes(p) ? 'eticheta bac' : 'eticheta' },
            `${PROFILURI_SCURT[p]}: ${s.bac.includes(p) ? 'intră la bac' : 'doar la școală'}`)))),
      s.detalii && textBogat(s.detalii),
      !prof && deschis && bandaMisiunii(pasi, progres, teme)),
    h('div', { class: 'subiect-grila' },
      h('div', null, lectie),
      h('aside', { class: 'subiect-lateral' },
        sectiuneNotite(s, notite, elevi),
        h('section', null,
          h('h2', null, 'Întrebări'),
          intrebari.length
            ? intrebari.map((i) => cartonasIntrebare(i, { peSubiect: true }))
            : h('p', { class: 'discret' }, prof ? 'Nicio întrebare la acest subiect.' : 'Nu ai întrebat încă nimic aici.'),
          formularIntrebare?.el))));
}

// ---------------------------------------------------------------- lecția, pentru elev

// Starea misiunii, sub titlu: cât s-a făcut și, la final, stelele.
function bandaMisiunii(pasi, progres, teme) {
  const situatie = peSubiect(pasi, progres, teme).values().next().value;
  if (!situatie) return null;
  const { facut, total } = mers(situatie);
  if (!total) return null;
  const gata = facut === total;
  const stelute = gata ? steleMisiune(situatie) : null;
  return h('div', { class: 'banda-misiune' },
    h('span', { class: gata ? 'nod gata' : 'nod', 'aria-hidden': 'true' }, icon(gata ? 'medalie' : 'start')),
    h('div', { class: 'banda-text' },
      h('strong', null, gata ? 'Misiune îndeplinită · ai primit medalia' : 'Misiune în desfășurare'),
      baraProgres(facut, total),
      h('small', null, `${facut} din ${total} pași`)),
    stelute && stele(stelute));
}

function lectieInchisa(intrebare) {
  return h('section', { class: 'card' },
    gol('lacat', 'Lecția nu îți e deschisă încă', 'Profesorul îți deschide lecțiile pe rând.',
      h('button', { class: 'secundar', onclick: () => intrebare.despre('') }, icon('chat'), 'Întreabă profesorul')));
}

// Filele lecției. panouri: filă -> conținut, în ordinea în care apar; numar: filă -> text mic.
function caiete(s, curent, panouri, numar, nume = FILE) {
  const panou = h('div');
  const file = Object.keys(panouri).map((cheie) => h('button', {
    type: 'button', role: 'tab', class: cheie, 'data-caiet': cheie, onclick: () => arata(cheie),
  }, h('strong', null, nume[cheie]), h('small', null, numar[cheie])));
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
  const radacina = h('div', null, h('div', { class: 'caiete', role: 'tablist' }, file), panou);
  radacina.arata = arata; // cartea trimite de pe ultima pagină la lecție
  return radacina;
}

// Caietul deschis stă în adresă, ca să rămână același după o reîmprospătare.
function tineMinte(s, caiet) {
  if (location.hash.startsWith(`#/subiect/${s.id}`)) history.replaceState(null, '', `#/subiect/${s.id}/${caiet}`);
}

// „De ce a apărut?”: sub noțiune, după explicație și exemple. Titlul îl dă textul (întrebarea), așa că aici e doar eticheta.
const deCe = (p) => (p.de_ce ? h('div', { class: 'de-ce' }, h('small', null, 'Dosar secret'), textBogat(p.de_ce)) : null);

const folosElev = (aplicatie, intrebare) => h('div', { class: 'card curiozitati' },
  h('div', { class: 'coloana' },
    textBogat(aplicatie.text),
    h('div', { class: 'butoane' },
      h('button', { class: 'secundar', onclick: () => intrebare.despre('') }, icon('chat'), 'Am o întrebare'))));

// Povestea misiunii, în două părți, în primul și în ultimul tab, cu lecția între ele: partea întâi se citește înainte
// de lecție (ca într-un serial, sus „Până acum”, apoi textul, dintr-o bucată, cu scroll), iar partea a doua se deschide după lecție,
// exerciții și teme. Un episod se poate întinde pe mai multe lecții: începutul stă la prima, încheierea la ultima; o parte
// poate lipsi. laLectie: ce se face pe ultima pagină din carte (și pe cardul încuiat al părții a doua).
function parteaIntai(misiune, terminat, laLectie = null) {
  if (!misiune) return null;
  const recapitulare = !terminat && misiune.recapitulare;
  const pagini = misiune.briefing ? carte({ titlu: misiune.titlu, eticheta: 'Partea întâi', text: personalizeaza(misiune.briefing, stare.eu), laLectie }) : null;
  if (!pagini && !recapitulare) return null;
  return h('div', { class: 'povestea' },
    recapitulare && h('div', { class: 'card serial-recap' }, h('small', null, 'Până acum, în serial'), corpPoveste(personalizeaza(misiune.recapitulare, stare.eu))),
    pagini);
}

// urmatoarea: { s, deschisa } sau null.
function parteaADoua(misiune, terminat, urmatoarea = null, laLectie = null) {
  if (!misiune?.epilog) return null;
  if (!terminat) {
    return h('div', { class: 'povestea' }, h('div', { class: 'card poveste-incuiata' },
      gol('lacat', 'Restul poveștii se deschide la final', 'Termină lecția, exercițiile și temele și afli ce descoperă agentul.',
        laLectie && h('button', { onclick: laLectie }, 'Continuă lecția', icon('inainte')))));
  }
  return h('div', { class: 'povestea' },
    carte({ titlu: misiune.titlu, eticheta: 'Partea a doua', text: personalizeaza(misiune.epilog, stare.eu) }),
    urmatoarea && h(urmatoarea.deschisa ? 'a' : 'div', {
      class: `card poveste-urmeaza${urmatoarea.deschisa ? '' : ' asteapta'}`, href: urmatoarea.deschisa ? `#/subiect/${urmatoarea.s.id}` : null,
    },
    icon(urmatoarea.deschisa ? 'inainte' : 'ceas'),
    h('span', null, h('small', null, 'Urmează în serial'), h('strong', null, urmatoarea.s.titlu),
      h('span', null, urmatoarea.deschisa ? 'Paginile următoare din carte te așteaptă. Deschide misiunea.' : 'Profesorul deschide misiunea în curând. Revino când apare următorul episod.'))));
}

function lectieElev(s, pasi, aplicatie, misiune, progres, teme, solutii, intrebare, caietCerut, legaturi, text, urmatoarea) {
  if (!pasi.length && !aplicatie) {
    return h('section', null, parteaIntai(misiune, false), h('div', { class: 'card' }, gol('ceas', 'Lecția nu este gata încă', 'Revino curând.')));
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
  const total = pasi.length;
  const terminat = total > 0 && Object.keys(CAIETE).every((c) => gata[c] === dinCaiet[c].length);
  // Primul caiet în care mai e ceva de făcut: aici duce și ultima pagină din carte.
  const primul = Object.keys(CAIETE).find((c) => gata[c] < dinCaiet[c].length) ?? 'teorie';
  let tabs = null;
  const laLectie = () => {
    tabs.arata(primul);
    tabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const partea1 = parteaIntai(misiune, terminat, laLectie);
  const partea2 = parteaADoua(misiune, terminat, urmatoarea, laLectie);
  // Fără alegere în adresă: la o misiune neîncepută, partea întâi a poveștii; la una terminată, partea a doua;
  // altfel primul caiet în care mai e ceva de făcut. O lecție care are doar „Curiozități” se deschide pe fila aceea.
  const exista = caietCerut === 'folos' ? Boolean(aplicatie)
    : caietCerut === 'poveste' ? Boolean(partea1)
      : caietCerut === 'poveste2' ? Boolean(partea2)
        : Object.hasOwn(CAIETE, caietCerut ?? '');
  const nimicFacut = Object.values(gata).every((n) => !n);
  const curent = exista ? caietCerut
    : partea1 && nimicFacut ? 'poveste'
      : partea2 && terminat ? 'poveste2'
        : !pasi.length ? 'folos' : primul;
  return h('section', null,
    tabs = caiete(s, curent, {
      // Povestea încadrează lecția: partea întâi în primul tab, partea a doua în ultimul. Elevul primește filele
      // „Dosar secret” și „Poveste” abia după ce textele sunt aprobate.
      ...(partea1 && { poveste: partea1 }),
      teorie: caietPeRand('teorie', dinCaiet.teorie, bifate, intrebare, text),
      clasa: caietPeRand('clasa', dinCaiet.clasa, bifate, intrebare, text),
      tema: dinCaiet.tema.length
        ? h('div', null, dinCaiet.tema.map((p) => temaElev(p, lucrari.get(p.id), solutii.get(p.id), () => intrebare.despre(p.id), legaturi)))
        : h('div', { class: 'card' }, gol('teme', 'Nicio temă la lecția asta', null)),
      ...(aplicatie && { folos: folosElev(aplicatie, intrebare) }),
      ...(partea2 && { poveste2: partea2 }),
    }, {
      ...Object.fromEntries(Object.keys(CAIETE).map((c) => [c, `${FAZE_SUB[c]} · ${dinCaiet[c].length ? `${gata[c]} din ${dinCaiet[c].length}` : '–'}`])),
      folos: 'de ce învăț asta',
      poveste: 'partea întâi',
      poveste2: terminat ? 'partea a doua' : 'se deschide la final',
    }, FAZE));
}

// Teoria (toți pașii) și exercițiile de la clasă (cele terminate și următorul).
function caietPeRand(caiet, pasi, bifate, intrebare, text) {
  const clasa = caiet === 'clasa';
  if (!pasi.length) {
    return h('div', { class: 'card' }, gol('carte', clasa ? 'Niciun exercițiu la clasă încă' : 'Nimic în caietul de teorie încă', null));
  }
  const primulNefacut = pasi.findIndex((p) => !bifate.has(p.id));
  // La teorie se văd toți pașii, în orice ordine; exercițiile de la clasă se deschid pe rând.
  const vizibili = clasa && primulNefacut !== -1 ? pasi.slice(0, primulNefacut + 1) : pasi;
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
            text(p),
            rezolvare(p.rezolvare),
            deCe(p),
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
  ? h('span', { class: 'stare public' }, icon('bifat'), 'PUBLICAT')
  : h('span', { class: 'stare ciorna' }, icon('creion'), 'CIORNĂ');

// În antetul lecției, la dreapta: cât mai e în ciornă și butonul de publicare.
function stareLectie(s, pasi, anexe) {
  // anexe: „Curiozități” și povestea misiunii, dacă sunt scrise.
  const parti = [...pasi, ...anexe.filter(Boolean)];
  if (!parti.length) return null;
  const ciorne = parti.filter((p) => !p.publicat).length;
  const rezumat = !ciorne ? 'Lecție publicată'
    : ciorne === parti.length ? 'Lecție în ciornă'
      : ciorne === 1 ? 'O parte în ciornă' : `${ciorne} părți în ciornă`;
  const schimba = (publicat, intrebare) => actiune(async () => {
    if (!confirm(intrebare)) return;
    await api.publicaLectia(s.id, publicat);
    mesaj(publicat ? 'Aprobat. Lecția e publicată.' : 'Lecția e din nou ciornă.');
    await reimprospateaza();
  });

  return h('span', { class: `stare-lectie ${ciorne ? 'ciorna' : 'public'}` },
    h('span', { class: 'rezumat' }, rezumat),
    ciorne
      ? h('button', {
        class: 'aproba',
        onclick: schimba(true, `Publici lecția „${s.titlu}”? Tot ce e în ea devine vizibil elevilor cărora le-ai deblocat-o.`),
      }, icon('bifat'), 'Publică lecția')
      : h('button', {
        class: 'secundar',
        onclick: schimba(false, `Retragi lecția „${s.titlu}” în ciornă? Elevii nu o vor mai vedea până o publici iar.`),
      }, 'Retrage'));
}

const NOU = { teorie: 'Pas nou de teorie', clasa: 'Exercițiu nou', tema: 'Temă nouă' };

function folosProfesor(s, aplicatie) {
  const public_ = Boolean(aplicatie?.publicat);
  const editeaza = () => formular({
    titlu: 'Curiozități',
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
      h('button', { onclick: editeaza }, icon('plus'), 'Scrie textul'));
  }
  return h('div', { class: public_ ? 'card curiozitati' : 'card curiozitati nepublicat' },
    h('div', { class: 'coloana' },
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
            if (!confirm('Ștergi textul „Curiozități” de la lecția asta?')) return;
            await api.stergeAplicatie(s.id);
            await reimprospateaza();
          }),
        }, icon('cos'), 'Șterge'))));
}

// parte: 1 = înainte de lecție (Până acum + briefing), 2 = după lecție (epilog); formularul și butoanele sunt la fel în ambele.
function povesteProfesor(s, misiune, parte = 1) {
  const public_ = Boolean(misiune?.publicat);
  const editeaza = () => formular({
    titlu: 'Povestea misiunii',
    campuri: [
      { nume: 'titlu', eticheta: 'Numele cazului', necesar: true, valoare: misiune?.titlu, maxim: 120 },
      {
        nume: 'recapitulare', eticheta: 'Până acum: episodul trecut, pe scurt', tip: 'formule', randuri: 5, valoare: misiune?.recapitulare, maxim: 3000,
        ajutor: 'Câteva propoziții, ca la începutul unui serial. Apare deasupra paginilor până când elevul termină misiunea. Poate lipsi.',
      },
      {
        nume: 'briefing', eticheta: 'Partea întâi, înainte de lecție: paginile din carte, până unde agentul nu are încă ideea', tip: 'formule',
        randuri: 14, valoare: misiune?.briefing, maxim: 20000,
        ajutor: 'Scrie [NUME] unde apare numele elevului. Poate lipsi, dacă lecția doar încheie un episod început la o lecție anterioară.',
      },
      {
        nume: 'epilog', eticheta: 'Partea a doua, după lecție, exerciții și teme: restul poveștii (primul paragraf apare și în sărbătoare)', tip: 'formule',
        randuri: 10, valoare: misiune?.epilog, maxim: 20000,
        ajutor: 'Dosarul de ghicit: un rând pe afirmație, scris „? afirmația || real (sau contestat, sau inventat) || ce se știe”.',
      },
    ],
    ok: public_ ? 'Salvează' : 'Salvează ciorna',
    nota: h('span', { class: 'numarator' }, semnStare(public_),
      public_ ? ' Modificările se văd imediat la elevi.' : ' Elevii nu o văd până nu aprobi.'),
    salveaza: async ({ titlu, recapitulare, briefing, epilog }) => {
      if (!titlu || (!briefing && !epilog)) throw new Error('Scrie numele cazului și cel puțin una dintre cele două părți ale poveștii.');
      await api.salveazaMisiune(s.id, { titlu, recapitulare, briefing, epilog });
      mesaj('Salvat.');
      await reimprospateaza();
    },
  });

  if (!misiune) {
    return h('div', null,
      h('p', { class: 'discret' }, 'Povestea misiunii: un caz în care agentul folosește ce învață în lecție. Elevii citesc partea întâi înainte de lecție și partea a doua după ce termină lecția, exercițiile și temele, abia după ce o aprobi.'),
      h('button', { onclick: editeaza }, icon('plus'), 'Scrie povestea'));
  }
  return h('div', { class: public_ ? 'card poveste-dosar' : 'card poveste-dosar nepublicat' },
    h('div', { class: 'coloana' },
      semnStare(public_),
      h('h3', null, misiune.titlu),
      parte === 1 && misiune.recapitulare && h('div', { class: 'serial-recap' }, h('small', null, 'Până acum, în serial'), corpPoveste(misiune.recapitulare)),
      parte === 1 && (misiune.briefing ? corpPoveste(misiune.briefing) : h('p', { class: 'discret' }, 'Partea întâi nu e scrisă.')),
      parte === 2 && (misiune.epilog ? corpPoveste(misiune.epilog) : h('p', { class: 'discret' }, 'Partea a doua nu e scrisă.')),
      h('div', { class: 'butoane' },
        h('button', {
          class: public_ ? 'secundar' : 'aproba',
          onclick: actiune(async () => { await api.publicaMisiunea(s.id, !public_); await reimprospateaza(); }),
        }, !public_ && icon('bifat'), public_ ? 'Retrage' : 'Aprobă'),
        h('button', { class: 'secundar', onclick: editeaza }, icon('creion'), 'Modifică'),
        h('button', {
          class: 'pericol',
          onclick: actiune(async () => {
            if (!confirm('Ștergi povestea de la lecția asta?')) return;
            await api.stergeMisiunea(s.id);
            await reimprospateaza();
          }),
        }, icon('cos'), 'Șterge'))));
}

function lectieProfesor(s, pasi, aplicatie, misiune, solutii, caietCerut, text) {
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
      {
        nume: 'de_ce', tip: 'formule', randuri: 8, maxim: 8000, valoare: p.de_ce,
        eticheta: 'De ce a apărut? (la Teorie: apare sub explicație și exemple, înainte de „Am înțeles”)',
        ajutor: 'Titlul e întrebarea („De ce au apărut radicalii?”), apoi ❓ Problema, 💡 Ideea și, dacă există una verificată, 📜 Povestea. Poate lipsi.',
      },
    ],
    ok: p.publicat ? 'Salvează' : 'Salvează ciorna',
    nota: h('span', { class: 'numarator' }, semnStare(p.publicat),
      p.publicat ? ' Modificările se văd imediat la elevi.' : ' Elevii nu o văd până nu aprobi.'),
    salveaza: async (v) => {
      const tema = v.caiet === 'tema';
      const date = { caiet: v.caiet, titlu: v.titlu, continut: v.continut, rezolvare: tema ? '' : v.rezolvare, de_ce: v.caiet === 'teorie' ? v.de_ce : '' };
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
          text(p),
          rezolvare(caiet === 'tema' ? solutii.get(p.id) : p.rezolvare),
          deCe(p),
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
    caiete(s, Object.hasOwn(FILE, caietCerut ?? '') ? caietCerut : 'teorie', {
      // ca la elev: povestea încadrează lecția, partea întâi în primul tab, partea a doua în ultimul
      poveste: povesteProfesor(s, misiune, 1),
      ...Object.fromEntries(Object.keys(CAIETE).map((c) => [c, panou(c)])),
      folos: folosProfesor(s, aplicatie),
      poveste2: povesteProfesor(s, misiune, 2),
    }, {
      folos: !aplicatie ? 'nescris' : aplicatie.publicat ? 'publicat' : 'ciornă',
      poveste: `partea întâi · ${!misiune?.briefing ? 'nescrisă' : misiune.publicat ? 'publicată' : 'ciornă'}`,
      poveste2: `partea a doua · ${!misiune?.epilog ? 'nescrisă' : misiune.publicat ? 'publicată' : 'ciornă'}`,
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
