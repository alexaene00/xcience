// Întrebările: profesorul vede de la cine și unde, elevul vede răspunsurile.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, CLASE, PROFILURI_SCURT } from '../ui.js';
import { esteProfesor, reimprospateaza, verifica } from '../app.js';

export function cartonasIntrebare(i, { peSubiect = false } = {}) {
  const prof = esteProfesor();
  const elev = i.utilizatori;
  const despreElev = elev && [elev.clasa && `clasa ${CLASE[elev.clasa]}`, PROFILURI_SCURT[elev.profil]].filter(Boolean).join(', ');

  const raspunde = () => formular({
    titlu: `Răspuns pentru ${elev?.nume ?? 'elev'}`,
    ok: 'Trimite răspunsul',
    campuri: [{ nume: 'raspuns', eticheta: 'Răspunsul', tip: 'formule', randuri: 6, necesar: true, valoare: i.raspuns, maxim: 8000 }],
    salveaza: async ({ raspuns }) => {
      await api.raspunde(i.id, raspuns);
      mesaj('Răspuns trimis.');
      await reimprospateaza();
    },
  });

  return h('div', { class: i.raspuns ? 'card intrebare' : 'card intrebare deschisa' },
    h('p', { class: 'discret' },
      prof && h('strong', null, elev?.nume ?? 'Elev'),
      prof && despreElev ? ` (${despreElev})` : null,
      prof ? ' · ' : null,
      data(i.creat_la),
      !i.raspuns && h('span', { class: 'eticheta' }, 'fără răspuns'),
      !prof && i.raspuns && !i.citit_de_elev && h('span', { class: 'eticheta bac' }, 'răspuns nou')),
    h('p', { class: 'unde' },
      !peSubiect && i.subiecte && h('a', { href: `#/subiect/${i.subiect_id}` },
        `Clasa ${CLASE[i.subiecte.clasa]} › ${i.subiecte.domeniu} › ${i.subiecte.titlu}`),
      i.pasi && `${peSubiect ? '' : ' › '}pasul „${i.pasi.titlu}”`),
    textBogat(i.text),
    i.raspuns && h('div', { class: 'raspuns' }, h('strong', null, 'Răspunsul profesorului'), textBogat(i.raspuns)),
    prof && h('div', { class: 'butoane' },
      h('button', { class: i.raspuns ? 'secundar' : '', onclick: raspunde }, i.raspuns ? 'Modifică răspunsul' : 'Răspunde'),
      h('button', {
        class: 'pericol',
        onclick: actiune(async () => {
          if (!confirm('Ștergi întrebarea?')) return;
          await api.stergeIntrebare(i.id);
          await reimprospateaza();
        }),
      }, 'Șterge')));
}

export async function ecranIntrebari() {
  const prof = esteProfesor();
  const toate = await api.intrebari(); // cele mai noi întâi

  // Profesorul: întâi cele fără răspuns, în ordinea în care au venit.
  const lista = prof
    ? [...toate.filter((i) => !i.raspuns).reverse(), ...toate.filter((i) => i.raspuns)]
    : toate;
  const noduri = lista.map((i) => cartonasIntrebare(i));

  if (!prof && toate.some((i) => i.raspuns && !i.citit_de_elev)) {
    await api.marcheazaCitite();
    verifica();
  }

  const potNotifica = prof && 'Notification' in window && Notification.permission === 'default';
  return h('div', null,
    h('div', { class: 'bara' },
      h('h1', null, prof ? 'Întrebări' : 'Întrebările mele'),
      h('button', { class: 'secundar', onclick: actiune(reimprospateaza) }, 'Actualizează'),
      potNotifica && h('button', {
        class: 'secundar',
        onclick: actiune(async () => { await Notification.requestPermission(); await reimprospateaza(); }),
      }, 'Pornește notificările în browser')),
    prof && h('p', { class: 'discret' }, 'Notificările apar cât timp aplicația este deschisă într-o filă.'),
    noduri.length ? noduri : h('p', { class: 'discret' }, prof
      ? 'Nicio întrebare deocamdată.'
      : 'Nu ai întrebat încă nimic. Poți întreba din pagina oricărui subiect.'));
}
