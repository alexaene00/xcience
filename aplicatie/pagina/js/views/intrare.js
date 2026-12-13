// Login, cont nou și ecranele de așteptare.
import { api } from '../api.js';
import { h, actiune, mesaj, gol, formula, CLASE, PROFILURI } from '../ui.js';
import { porneste } from '../app.js';

function vitrina() {
  const simboluri = [
    'a_n = a_1 + (n-1)\\,r', '\\int_a^b f(x)\\,dx', '\\sqrt{b^2 - 4ac}', '\\lim_{n \\to \\infty}', 'e^{i\\pi} + 1 = 0',
  ];
  return h('section', { class: 'vitrina' },
    h('p', { class: 'logo' }, h('span', { class: 'semn' }, 'x'), 'xcience'),
    h('h1', null, 'Matematică de liceu, pas cu pas.'),
    h('ul', null,
      h('li', null, 'Lecții împărțite în pași mici'),
      h('li', null, 'Rezolvarea apare doar când o ceri'),
      h('li', null, 'Întrebi exact acolo unde te-ai blocat')),
    h('div', { class: 'simboluri', 'aria-hidden': 'true' }, simboluri.map((s) => formula(s))));
}

export function ecranIntrare() {
  const cutie = h('div', { class: 'card formular-intrare' });

  const file = (aleasa) => h('div', { class: 'comutator plin' },
    h('button', { type: 'button', class: aleasa === 'intra' ? 'ales' : '', onclick: autentificare }, 'Intră'),
    h('button', { type: 'button', class: aleasa === 'nou' ? 'ales' : '', onclick: contNou }, 'Cont nou'));

  function autentificare() {
    cutie.replaceChildren(
      file('intra'),
      h('h2', null, 'Bine ai revenit'),
      h('form', {
        onsubmit: actiune(async (ev) => {
          const f = new FormData(ev.target);
          await api.intra(f.get('email').trim(), f.get('parola'));
          await porneste();
        }),
      },
        h('label', null, 'Email', h('input', { type: 'email', name: 'email', required: true, autocomplete: 'username' })),
        h('label', null, 'Parola', h('input', { type: 'password', name: 'parola', required: true, autocomplete: 'current-password' })),
        h('button', { type: 'submit', class: 'mare' }, 'Intră')));
  }

  function contNou() {
    cutie.replaceChildren(
      file('nou'),
      h('h2', null, 'Creează-ți contul'),
      h('p', { class: 'discret' }, 'Intri după ce profesorul îți aprobă contul.'),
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
        h('div', { class: 'doua' },
          h('label', null, 'Profil', h('select', { name: 'profil' },
            Object.entries(PROFILURI).map(([v, t]) => h('option', { value: v }, t)))),
          h('label', null, 'Clasa', h('select', { name: 'clasa' },
            Object.entries(CLASE).map(([v, t]) => h('option', { value: v }, `Clasa ${t}`))))),
        h('button', { type: 'submit', class: 'mare' }, 'Creează contul')));
  }

  autentificare();
  return h('div', { class: 'intrare' }, vitrina(), cutie);
}

export function ecranAsteptare(eu) {
  const blocat = eu.stare === 'blocat';
  return h('div', { class: 'card ingust' },
    gol(blocat ? 'lacat' : 'ceas',
      blocat ? 'Cont oprit' : 'Așteaptă aprobarea',
      blocat
        ? 'Accesul tău a fost oprit. Vorbește cu profesorul.'
        : `Salut, ${eu.nume}! Contul e creat. Poți intra după ce profesorul îl aprobă.`,
      h('div', { class: 'butoane' },
        !blocat && h('button', { onclick: porneste }, 'Verifică din nou'),
        h('button', { class: 'secundar', onclick: async () => { await api.iesire(); porneste(); } }, 'Ieși din cont'))));
}

export function ecranNeconfigurat() {
  return h('div', { class: 'card ingust' },
    gol('ceas', 'xcience', 'Aplicația nu este încă legată la baza de date. Revino puțin mai târziu.'));
}
