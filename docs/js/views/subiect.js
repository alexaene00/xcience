// Pagina unui subiect: lecția pas cu pas, notițele și întrebările.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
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
  if (!s) return h('p', null, 'Subiectul nu există. ', h('a', { href: '#/' }, 'Înapoi la programă'));
  const [pasi, notite, intrebari, progres, elevi] = await Promise.all([
    api.pasi(id),
    api.notite(id),
    api.intrebari({ subiectId: id }),
    prof ? [] : api.progres(stare.eu.id),
    prof ? api.elevi() : [],
  ]);

  // Elevul a deschis pagina, deci a văzut răspunsurile.
  if (!prof && intrebari.some((i) => i.raspuns && !i.citit_de_elev)) {
    await api.marcheazaCitite(id);
    verifica();
  }

  const formularIntrebare = prof ? null : casetaIntrebare(s, pasi);

  return h('article', null,
    h('p', { class: 'traseu' }, h('a', { href: '#/' }, 'Programa'), ` › Clasa ${CLASE[s.clasa]} › ${s.domeniu}`),
    h('h1', null, s.titlu),
    h('p', { class: 'etichete' }, s.profiluri.map((p) =>
      h('span', { class: s.bac.includes(p) ? 'eticheta bac' : 'eticheta' },
        `${PROFILURI_SCURT[p]}: ${s.bac.includes(p) ? 'intră la bac' : 'doar la școală'}`))),
    s.detalii && textBogat(s.detalii),
    prof && h('div', { class: 'butoane' },
      h('button', { class: 'secundar', onclick: () => editeazaSubiect(s) }, 'Modifică subiectul'),
      h('button', {
        class: 'pericol',
        onclick: actiune(async () => {
          if (!confirm(`Ștergi „${s.titlu}” cu tot cu pași, notițe și întrebări?`)) return;
          await api.stergeSubiect(s.id);
          location.hash = '#/';
        }),
      }, 'Șterge')),
    prof ? lectieProfesor(s, pasi) : lectieElev(pasi, new Set(progres.map((p) => p.pas_id)), formularIntrebare),
    sectiuneNotite(s, notite, elevi),
    h('section', null,
      h('h2', null, 'Întrebări'),
      intrebari.length
        ? intrebari.map((i) => cartonasIntrebare(i, { peSubiect: true }))
        : h('p', { class: 'discret' }, prof ? 'Nicio întrebare la acest subiect.' : 'Nu ai întrebat încă nimic aici.'),
      formularIntrebare?.el));
}

// ---------------------------------------------------------------- lecția, pentru elev

function lectieElev(pasi, facute, intrebare) {
  if (!pasi.length) {
    return h('section', null, h('h2', null, 'Lecția'),
      h('p', { class: 'discret' }, 'Lecția pentru acest subiect nu este gata încă.'));
  }
  // Se văd pașii terminați și următorul. Restul apar pe rând.
  const primulNefacut = pasi.findIndex((p) => !facute.has(p.id));
  const vizibili = primulNefacut === -1 ? pasi : pasi.slice(0, primulNefacut + 1);

  return h('section', null,
    h('h2', null, 'Lecția, pas cu pas'),
    h('progress', { max: pasi.length, value: pasi.filter((p) => facute.has(p.id)).length, 'aria-label': 'Progres' }),
    vizibili.map((p) => {
      const facut = facute.has(p.id);
      return h('div', { class: facut ? 'card pas facut' : 'card pas' },
        h('h3', null, `${facut ? '✓' : ''} Pasul ${pasi.indexOf(p) + 1} din ${pasi.length}: ${p.titlu}`),
        textBogat(p.continut),
        rezolvare(p),
        h('div', { class: 'butoane' },
          !facut && h('button', {
            onclick: actiune(async () => { await api.bifeaza(p.id); await reimprospateaza(); }),
          }, 'Am înțeles, mai departe'),
          h('button', { class: 'secundar', onclick: () => intrebare.despre(p.id) }, 'Întreabă despre acest pas')));
    }),
    primulNefacut === -1 && h('div', { class: 'card' },
      h('p', null, 'Ai terminat lecția. Bravo!'),
      h('button', {
        class: 'secundar',
        onclick: actiune(async () => { await api.debifeaza(stare.eu.id, pasi.map((p) => p.id)); await reimprospateaza(); }),
      }, 'Reia de la început')));
}

function rezolvare(p) {
  if (!p.rezolvare) return null;
  return h('details', null, h('summary', null, 'Arată rezolvarea'), textBogat(p.rezolvare));
}

// ---------------------------------------------------------------- lecția, pentru profesor

function lectieProfesor(s, pasi) {
  const editeaza = (p = {}) => formular({
    titlu: p.id ? 'Modifică pasul' : 'Pas nou',
    campuri: [
      { nume: 'titlu', eticheta: 'Titlul pasului', necesar: true, valoare: p.titlu, maxim: 200 },
      { nume: 'continut', eticheta: 'Explicația și exercițiul', tip: 'formule', randuri: 8, valoare: p.continut, maxim: 20000 },
      { nume: 'rezolvare', eticheta: 'Rezolvarea (ascunsă până o cere elevul)', tip: 'formule', randuri: 5, valoare: p.rezolvare, maxim: 20000 },
      { nume: 'publicat', eticheta: 'Publicat (îl văd elevii)', tip: 'bifa', valoare: p.publicat },
    ],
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
    pasi.map((p, i) => h('div', { class: p.publicat ? 'card pas' : 'card pas ciorna' },
      h('h3', null, `Pasul ${i + 1}: ${p.titlu} `, !p.publicat && h('span', { class: 'eticheta' }, 'ciornă: elevii nu o văd')),
      textBogat(p.continut),
      rezolvare(p),
      h('div', { class: 'butoane' },
        h('button', { class: 'secundar', onclick: () => editeaza(p) }, 'Modifică'),
        h('button', {
          class: 'secundar',
          onclick: actiune(async () => { await api.salveazaPas({ id: p.id, publicat: !p.publicat }); await reimprospateaza(); }),
        }, p.publicat ? 'Ascunde' : 'Publică'),
        i > 0 && h('button', { class: 'secundar', onclick: muta(i, -1), 'aria-label': 'Mută mai sus' }, '↑'),
        i < pasi.length - 1 && h('button', { class: 'secundar', onclick: muta(i, 1), 'aria-label': 'Mută mai jos' }, '↓'),
        h('button', {
          class: 'pericol',
          onclick: actiune(async () => {
            if (!confirm(`Ștergi pasul „${p.titlu}”?`)) return;
            await api.stergePas(p.id);
            await reimprospateaza();
          }),
        }, 'Șterge')))),
    h('button', { onclick: () => editeaza() }, '+ Pas nou'));
}

// ---------------------------------------------------------------- notițe

function sectiuneNotite(s, notite, elevi) {
  const prof = esteProfesor();
  if (!prof && !notite.length) return null;
  const nume = new Map(elevi.map((e) => [e.id, e.nume]));
  const cine = (n) => ({ eu: 'doar eu', toti: 'toți elevii', unul: `doar ${nume.get(n.elev_id) ?? 'un elev'}` })[n.vizibil];

  const editeaza = (n = {}) => formular({
    titlu: n.id ? 'Modifică notița' : 'Notiță nouă',
    campuri: [
      { nume: 'text', eticheta: 'Notița', tip: 'formule', necesar: true, valoare: n.text, maxim: 8000 },
      {
        nume: 'catre', eticheta: 'Cine o vede', tip: 'select',
        valoare: n.vizibil === 'unul' ? n.elev_id : n.vizibil || 'eu',
        optiuni: [['eu', 'Doar eu'], ['toti', 'Toți elevii'],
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
      prof && h('p', { class: 'discret' }, `Văzută de: ${cine(n)} · ${data(n.creat_la)}`),
      textBogat(n.text),
      prof && h('div', { class: 'butoane' },
        h('button', { class: 'secundar', onclick: () => editeaza(n) }, 'Modifică'),
        h('button', {
          class: 'pericol',
          onclick: actiune(async () => {
            if (!confirm('Ștergi notița?')) return;
            await api.stergeNotita(n.id);
            await reimprospateaza();
          }),
        }, 'Șterge')))),
    prof && h('button', { onclick: () => editeaza() }, '+ Notiță'));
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
    h('button', { type: 'submit' }, 'Trimite'));

  return {
    el,
    despre(pasId) {
      select.value = pasId;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      text.focus();
    },
  };
}
