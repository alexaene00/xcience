// Întrebările: profesorul vede de la cine și unde, elevul vede răspunsurile.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, icon, avatar, gol, CLASE, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor, reimprospateaza, verifica } from '../app.js';

export function cartonasIntrebare(i, { peSubiect = false } = {}) {
  const prof = esteProfesor();
  const elev = i.utilizatori;
  const nume = prof ? elev?.nume ?? 'Elev' : stare.eu.nume;
  const despreElev = prof && elev && [elev.clasa && `clasa ${CLASE[elev.clasa]}`, PROFILURI_SCURT[elev.profil]].filter(Boolean).join(', ');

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
    h('div', { class: 'persoana' },
      avatar(nume),
      h('div', null,
        h('strong', null, prof ? nume : 'Tu'),
        h('small', null, [despreElev, data(i.creat_la)].filter(Boolean).join(' · '))),
      !i.raspuns && h('span', { class: 'eticheta asteapta' }, 'fără răspuns'),
      !prof && i.raspuns && !i.citit_de_elev && h('span', { class: 'eticheta bac' }, 'răspuns nou')),
    h('p', { class: 'unde' },
      !peSubiect && i.subiecte && h('a', { href: `#/subiect/${i.subiect_id}` },
        `Clasa ${CLASE[i.subiecte.clasa]} › ${i.subiecte.domeniu} › ${i.subiecte.titlu}`),
      i.pasi && `${peSubiect ? '' : ' › '}pasul „${i.pasi.titlu}”`),
    h('div', { class: 'bula' }, textBogat(i.text)),
    i.raspuns && h('div', { class: 'bula raspuns' }, h('small', null, 'Profesorul'), textBogat(i.raspuns)),
    prof && h('div', { class: 'butoane' },
      h('button', { class: i.raspuns ? 'secundar' : '', onclick: raspunde }, icon('chat'), i.raspuns ? 'Modifică răspunsul' : 'Răspunde'),
      h('button', {
        class: 'pericol',
        onclick: actiune(async () => {
          if (!confirm('Ștergi întrebarea?')) return;
          await api.stergeIntrebare(i.id);
          await reimprospateaza();
        }),
      }, icon('cos'), 'Șterge')));
}

let doarFaraRaspuns = false;

export async function ecranIntrebari() {
  const prof = esteProfesor();
  const toate = await api.intrebari(); // cele mai noi întâi

  // Profesorul: întâi cele fără răspuns, în ordinea în care au venit.
  const faraRaspuns = toate.filter((i) => !i.raspuns);
  const ordonate = prof ? [...faraRaspuns].reverse().concat(toate.filter((i) => i.raspuns)) : toate;

  const lista = h('div', { class: 'carduri' });
  const deseneaza = () => {
    const alese = prof && doarFaraRaspuns ? ordonate.filter((i) => !i.raspuns) : ordonate;
    lista.replaceChildren(...(alese.length
      ? alese.map((i) => cartonasIntrebare(i))
      : [h('div', { class: 'card' }, gol('chat',
        prof ? (doarFaraRaspuns ? 'Ai răspuns la tot' : 'Nicio întrebare deocamdată') : 'Nu ai întrebat încă nimic',
        !prof && 'Poți întreba din pagina oricărui subiect.'))]));
  };
  deseneaza();

  if (!prof && toate.some((i) => i.raspuns && !i.citit_de_elev)) {
    await api.marcheazaCitite();
    verifica();
  }

  const filtru = (valoare, text) => h('button', {
    type: 'button',
    class: doarFaraRaspuns === valoare ? 'ales' : '',
    onclick: (ev) => {
      doarFaraRaspuns = valoare;
      for (const b of ev.currentTarget.parentNode.children) b.classList.toggle('ales', b === ev.currentTarget);
      deseneaza();
    },
  }, text);

  const potNotifica = prof && 'Notification' in window && Notification.permission === 'default';
  return h('div', null,
    h('div', { class: 'bara titlu-pagina' },
      h('h1', null, prof ? 'Întrebări' : 'Întrebările mele'),
      h('button', { class: 'secundar', onclick: actiune(reimprospateaza) }, icon('reincarca'), 'Actualizează'),
      potNotifica && h('button', {
        class: 'secundar',
        onclick: actiune(async () => { await Notification.requestPermission(); await reimprospateaza(); }),
      }, icon('clopot'), 'Pornește notificările')),
    prof && h('p', { class: 'discret' }, 'Notificările apar cât timp aplicația este deschisă într-o filă.'),
    prof && h('div', { class: 'comutator' }, filtru(false, `Toate (${toate.length})`), filtru(true, `Fără răspuns (${faraRaspuns.length})`)),
    lista);
}
