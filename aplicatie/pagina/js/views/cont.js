// Contul meu: date, schimbare de parolă, ieșire.
import { api } from '../api.js';
import { h, actiune, mesaj, icon, avatar, CLASE, PROFILURI } from '../ui.js';
import { stare, porneste } from '../app.js';

export function ecranCont() {
  const eu = stare.eu;
  const despre = [eu.rol === 'profesor' ? 'profesor' : null,
    eu.clasa && `clasa ${CLASE[eu.clasa]}`, PROFILURI[eu.profil]].filter(Boolean).join(' · ');
  return h('div', null,
    h('div', { class: 'coloane' },
    h('div', { class: 'card profil' },
      avatar(eu.nume, 'mare'),
      h('h1', null, eu.nume),
      h('p', { class: 'discret' }, eu.email),
      despre && h('p', null, h('span', { class: 'eticheta accent' }, despre))),
    h('form', {
      class: 'card',
      onsubmit: actiune(async (ev) => {
        const f = new FormData(ev.target);
        if (f.get('parola') !== f.get('repeta')) throw new Error('Cele două parole nu sunt la fel.');
        await api.schimbaParola(f.get('parola'));
        ev.target.reset();
        mesaj('Parola a fost schimbată.');
      }),
    },
      h('h2', null, 'Schimbă parola'),
      h('label', null, 'Parola nouă', h('input', { type: 'password', name: 'parola', minlength: 8, required: true, autocomplete: 'new-password' })),
      h('label', null, 'Parola nouă, încă o dată', h('input', { type: 'password', name: 'repeta', minlength: 8, required: true, autocomplete: 'new-password' })),
      h('div', { class: 'butoane' }, h('button', { type: 'submit' }, 'Schimbă parola')))),
    h('div', { class: 'butoane centru' }, h('button', {
      class: 'secundar',
      onclick: async () => { await api.iesire(); location.hash = ''; porneste(); },
    }, icon('iesire'), 'Ieși din cont')));
}
