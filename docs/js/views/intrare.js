// Login, cont nou și ecranele de așteptare.
import { api } from '../api.js';
import { h, actiune, mesaj, CLASE, PROFILURI } from '../ui.js';
import { porneste } from '../app.js';

export function ecranIntrare() {
  const cutie = h('div', { class: 'card intrare' });
  const autentificare = () => cutie.replaceChildren(
    h('h1', null, 'xcience'),
    h('p', { class: 'discret' }, 'Matematică de liceu, pas cu pas.'),
    h('form', {
      onsubmit: actiune(async (ev) => {
        const f = new FormData(ev.target);
        await api.intra(f.get('email').trim(), f.get('parola'));
        await porneste();
      }),
    },
      h('label', null, 'Email', h('input', { type: 'email', name: 'email', required: true, autocomplete: 'username' })),
      h('label', null, 'Parola', h('input', { type: 'password', name: 'parola', required: true, autocomplete: 'current-password' })),
      h('button', { type: 'submit' }, 'Intră')),
    h('button', { class: 'link', type: 'button', onclick: contNou }, 'Nu ai cont? Creează unul'));

  const contNou = () => cutie.replaceChildren(
    h('h1', null, 'Cont nou'),
    h('p', { class: 'discret' }, 'După înregistrare, profesorul trebuie să îți aprobe contul.'),
    h('form', {
      onsubmit: actiune(async (ev) => {
        const f = new FormData(ev.target);
        const raspuns = await api.inregistreaza({
          nume: f.get('nume').trim(),
          email: f.get('email').trim(),
          parola: f.get('parola'),
          profil: f.get('profil'),
          clasa: f.get('clasa'),
        });
        if (raspuns.session) await porneste();
        else { mesaj('Cont creat. Verifică emailul, apoi intră.'); autentificare(); }
      }),
    },
      h('label', null, 'Nume și prenume', h('input', { name: 'nume', required: true, maxlength: 80, autocomplete: 'name' })),
      h('label', null, 'Email', h('input', { type: 'email', name: 'email', required: true, autocomplete: 'username' })),
      h('label', null, 'Parola (minimum 8 caractere)', h('input', { type: 'password', name: 'parola', required: true, minlength: 8, autocomplete: 'new-password' })),
      h('label', null, 'Profil', h('select', { name: 'profil' },
        Object.entries(PROFILURI).map(([v, t]) => h('option', { value: v }, t)))),
      h('label', null, 'Clasa', h('select', { name: 'clasa' },
        Object.entries(CLASE).map(([v, t]) => h('option', { value: v }, `Clasa ${t}`)))),
      h('button', { type: 'submit' }, 'Creează contul')),
    h('button', { class: 'link', type: 'button', onclick: autentificare }, 'Am deja cont'));

  autentificare();
  return cutie;
}

export function ecranAsteptare(eu) {
  const blocat = eu.stare === 'blocat';
  return h('div', { class: 'card intrare' },
    h('h1', null, blocat ? 'Cont oprit' : 'Așteaptă aprobarea'),
    h('p', null, blocat
      ? 'Accesul tău a fost oprit. Vorbește cu profesorul.'
      : `Salut, ${eu.nume}! Contul e creat. Poți intra după ce profesorul îl aprobă.`),
    h('div', { class: 'butoane' },
      !blocat && h('button', { onclick: porneste }, 'Verifică din nou'),
      h('button', { class: 'secundar', onclick: async () => { await api.iesire(); porneste(); } }, 'Ieși din cont')));
}

export function ecranNeconfigurat() {
  return h('div', { class: 'card intrare' },
    h('h1', null, 'xcience'),
    h('p', null, 'Aplicația nu este încă legată la baza de date. Completează adresa și cheia publică în fișierul docs/js/config.js (pașii sunt în README).'));
}
