// Pagina unui subiect: lecția pas cu pas, notițele și întrebările.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, icon, gol, baraProgres, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor, reimprospateaza, verifica } from '../app.js';
import { cartonasIntrebare } from './intrebari.js';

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

export async function ecranSubiect(id) {
  const prof = esteProfesor();
  const s = await api.subiect(id);
  if (!s) return gol('cauta', 'Subiectul nu există.', null, h('a', { href: '#/' }, 'Înapoi la programă'));
  const [pasi, notite, intrebari, progres, elevi, acces] = await Promise.all([
    api.pasi(id),
    api.notite(id),
    api.intrebari({ subiectId: id }),
    prof ? [] : api.progres(stare.eu.id),
    prof ? api.elevi() : [],
    prof ? api.accesSubiect(id) : api.acces(stare.eu.id),
  ]);
  const deschis = prof || acces.some((a) => a.subiect_id === s.id);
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
            await api.stergeSubiect(s.id);
            location.hash = '#/';
          }),
        }, icon('cos'), 'Șterge'))),
    prof ? lectieProfesor(s, pasi, cati)
      : deschis ? lectieElev(pasi, new Set(progres.map((p) => p.pas_id)), formularIntrebare)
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

function lectieElev(pasi, facute, intrebare) {
  if (!pasi.length) {
    return h('section', { class: 'card' }, gol('ceas', 'Lecția nu este gata încă', 'Revino curând.'));
  }
  // Se văd pașii terminați și următorul. Restul apar pe rând.
  const primulNefacut = pasi.findIndex((p) => !facute.has(p.id));
  const vizibili = primulNefacut === -1 ? pasi : pasi.slice(0, primulNefacut + 1);
  const gata = pasi.filter((p) => facute.has(p.id)).length;

  return h('section', null,
    h('div', { class: 'cap-lectie' },
      h('h2', null, 'Lecția, pas cu pas'),
      h('span', { class: 'discret' }, `${gata} din ${pasi.length}`)),
    baraProgres(gata, pasi.length),
    h('ol', { class: 'traseu-pasi' },
      vizibili.map((p, i) => {
        const facut = facute.has(p.id);
        return h('li', { class: facut ? 'pas facut' : 'pas curent' },
          h('span', { class: 'bulina' }, facut ? icon('bifat') : i + 1),
          h('div', { class: 'card' },
            h('h3', null, p.titlu),
            textBogat(p.continut),
            rezolvare(p),
            h('div', { class: 'butoane' },
              !facut && h('button', {
                onclick: actiune(async () => { await api.bifeaza(p.id); await reimprospateaza(); }),
              }, 'Am înțeles, mai departe', icon('inainte')),
              h('button', { class: 'secundar', onclick: () => intrebare.despre(p.id) }, icon('chat'), 'Întreabă despre acest pas'))));
      }),
      pasi.slice(vizibili.length).map((p, i) => h('li', { class: 'pas urmeaza' },
        h('span', { class: 'bulina' }, icon('lacat')),
        h('p', null, `Pasul ${vizibili.length + i + 1} se deschide după cel de dinainte.`)))),
    primulNefacut === -1 && h('div', { class: 'card' },
      gol('bifat', 'Ai terminat lecția. Bravo!', null,
        h('button', {
          class: 'secundar',
          onclick: actiune(async () => { await api.debifeaza(stare.eu.id, pasi.map((p) => p.id)); await reimprospateaza(); }),
        }, icon('reincarca'), 'Reia de la început'))));
}

function rezolvare(p) {
  if (!p.rezolvare) return null;
  return h('details', null, h('summary', null, icon('ochi'), 'Rezolvarea'), textBogat(p.rezolvare));
}

// ---------------------------------------------------------------- lecția, pentru profesor

const semnStare = (publicat) => publicat
  ? h('span', { class: 'stare public' }, icon('bifat'), 'PUBLIC')
  : h('span', { class: 'stare ciorna' }, icon('creion'), 'CIORNĂ');

// Cartonașul de deasupra lecției: ce văd elevii acum și butonul de aprobare.
function stareLectie(s, pasi, cati) {
  if (!pasi.length) return null;
  const ciorne = pasi.filter((p) => !p.publicat).length;
  const elevi = cati === 0 ? 'Niciun elev nu are încă subiectul deschis (îl deschizi din Elevi → „Ce vede”).'
    : cati === 1 ? '1 elev are subiectul deschis.' : `${cati} elevi au subiectul deschis.`;
  const titlu = !ciorne ? 'Lecția e aprobată'
    : ciorne === pasi.length ? 'Lecția e ciornă: elevii nu o văd'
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
        onclick: schimba(true, `Aprobi lecția „${s.titlu}”? Toți pașii devin vizibili elevilor cu subiectul deschis.`),
      }, icon('bifat'), 'Aprobă și publică')
      : h('button', {
        class: 'secundar',
        onclick: schimba(false, `Retragi lecția „${s.titlu}” în ciornă? Elevii nu o vor mai vedea până o aprobi iar.`),
      }, 'Retrage toată lecția'));
}

function lectieProfesor(s, pasi, cati) {
  const editeaza = (p = {}) => formular({
    titlu: p.id ? 'Modifică pasul' : 'Pas nou',
    campuri: [
      { nume: 'titlu', eticheta: 'Titlul pasului', necesar: true, valoare: p.titlu, maxim: 200 },
      { nume: 'continut', eticheta: 'Explicația și exercițiul', tip: 'formule', randuri: 8, valoare: p.continut, maxim: 20000 },
      { nume: 'rezolvare', eticheta: 'Rezolvarea (ascunsă până o cere elevul)', tip: 'formule', randuri: 5, valoare: p.rezolvare, maxim: 20000 },
    ],
    ok: p.publicat ? 'Salvează' : 'Salvează ciorna',
    nota: h('span', { class: 'numarator' }, semnStare(p.publicat),
      p.publicat ? ' Modificările se văd imediat la elevi.' : ' Elevii nu o văd până nu aprobi.'),
    salveaza: async (v) => {
      const pozitie = pasi.length ? Math.max(...pasi.map((x) => x.pozitie)) + 10 : 10;
      await api.salveazaPas(p.id ? { id: p.id, ...v } : { subiect_id: s.id, pozitie, ...v });
      mesaj('Pas salvat.');
      await reimprospateaza();
    },
  });

  const muta = (i, pas) => actiune(async () => {
    const ordine = [...pasi];
    [ordine[i], ordine[i + pas]] = [ordine[i + pas], ordine[i]];
    await Promise.all(ordine.map((p, k) => api.salveazaPas({ id: p.id, pozitie: (k + 1) * 10 })));
    await reimprospateaza();
  });

  return h('section', null,
    h('h2', null, 'Lecția, pas cu pas'),
    !pasi.length && h('p', { class: 'discret' }, 'Niciun pas încă. Ce adaugi pornește ca ciornă.'),
    stareLectie(s, pasi, cati),
    h('ol', { class: 'traseu-pasi' }, pasi.map((p, i) => h('li', { class: p.publicat ? 'pas facut' : 'pas ciorna' },
      h('span', { class: 'bulina' }, i + 1),
      h('div', { class: 'card' },
        semnStare(p.publicat),
        h('h3', null, p.titlu),
        textBogat(p.continut),
        rezolvare(p),
        h('div', { class: 'butoane' },
          h('button', {
            class: p.publicat ? 'secundar' : 'aproba',
            onclick: actiune(async () => { await api.salveazaPas({ id: p.id, publicat: !p.publicat }); await reimprospateaza(); }),
          }, !p.publicat && icon('bifat'), p.publicat ? 'Retrage' : 'Aprobă'),
          h('button', { class: 'secundar', onclick: () => editeaza(p) }, icon('creion'), 'Modifică'),
          i > 0 && h('button', { class: 'secundar numai-icon', onclick: muta(i, -1), 'aria-label': 'Mută mai sus' }, icon('sus')),
          i < pasi.length - 1 && h('button', { class: 'secundar numai-icon', onclick: muta(i, 1), 'aria-label': 'Mută mai jos' }, icon('jos')),
          h('button', {
            class: 'pericol',
            onclick: actiune(async () => {
              if (!confirm(`Ștergi pasul „${p.titlu}”?`)) return;
              await api.stergePas(p.id);
              await reimprospateaza();
            }),
          }, icon('cos'), 'Șterge')))))),
    h('button', { onclick: () => editeaza() }, icon('plus'), 'Pas nou'));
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
  const select = h('select', { name: 'pas' },
    h('option', { value: '' }, 'Despre tot subiectul'),
    pasi.map((p, i) => h('option', { value: p.id }, `Pasul ${i + 1}: ${p.titlu}`)));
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
    pasi.length ? h('label', null, 'La ce pas?', select) : null,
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
