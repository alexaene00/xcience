// Agentul meu: elevul își alege înfățișarea personajului care îl reprezintă în Heptagon Unit.
import { api } from '../api.js';
import { h, icon, actiune, mesaj } from '../ui.js';
import { stare, esteProfesor, deseneazaHud } from '../app.js';
import { situatiaMea } from '../joc.js';
import { CATEGORII, portret, aleator, esteDeschisa, curata } from '../personaj.js';

const cheieSarit = (id) => `hu:personaj-sarit:${id}`;

export const amSaritAlegerea = (id) => {
  try { return localStorage.getItem(cheieSarit(id)) === '1'; } catch { return false; }
};

export async function ecranPersonaj() {
  if (esteProfesor()) {
    location.hash = '';
    return h('div');
  }
  const eu = stare.eu;
  const a = stare.agent ?? await situatiaMea(eu.id);
  const salvat = stare.personaj;
  const prima = !salvat.exista;
  const alegere = { aspect: { ...salvat.aspect }, nume_cod: salvat.nume_cod };

  const previzualizare = h('div', { class: 'previz-portret' });
  const sectiuni = h('div', { class: 'optiuni-personaj' });

  const deseneazaPrevizualizare = () => previzualizare.replaceChildren(portret(alegere.aspect, 'mare'));

  const alege = (cheie, i) => {
    alegere.aspect[cheie] = i;
    deseneazaPrevizualizare();
    deseneazaOptiuni();
  };

  const buton = (c, opt, i) => {
    const deschisa = esteDeschisa(opt, a);
    const activa = alegere.aspect[c.cheie] === i;
    const continut = c.tip === 'culoare' || opt.culoare
      ? h('span', { class: 'proba', style: `background:${opt.culoare}` })
      : null;
    // Piesele de stil se arată pe personajul lui, cu piesa respectivă pusă.
    const mic = c.tip === 'stil' && !opt.culoare
      ? portret({ ...alegere.aspect, [c.cheie]: i }, 'mic', c.cheie === 'cravata' ? 'piept' : 'cap') : null;
    return h('button', {
      type: 'button',
      class: `optiune${activa ? ' activa' : ''}${deschisa ? '' : ' blocata'}${c.tip === 'culoare' ? ' culoare' : ''}`,
      'aria-pressed': String(activa),
      title: deschisa ? opt.nume : `${opt.nume}: ${opt.cer.cum}`,
      onclick: () => (deschisa ? alege(c.cheie, i) : mesaj(`${opt.nume}. ${opt.cer.cum}`)),
    }, continut, mic,
    c.tip === 'stil' && h('span', { class: 'optiune-nume' }, opt.nume),
    !deschisa && h('span', { class: 'lacat-mic', 'aria-hidden': 'true' }, icon('lacat')));
  };

  function deseneazaOptiuni() {
    sectiuni.replaceChildren(...CATEGORII.map((c) => h('section', { class: 'card optiuni-grup' },
      h('h2', null, c.nume, h('small', { class: 'nume-ales' }, c.optiuni[alegere.aspect[c.cheie]].nume)),
      h('div', { class: `optiuni-rand ${c.tip}` }, c.optiuni.map((opt, i) => buton(c, opt, i))))));
  }

  const camp = h('input', {
    type: 'text', name: 'nume_cod', maxlength: 24, placeholder: 'ex. Vulpea', autocomplete: 'off',
    value: alegere.nume_cod, 'aria-label': 'Numele de cod',
    oninput: (ev) => { alegere.nume_cod = ev.target.value; },
  });

  deseneazaPrevizualizare();
  deseneazaOptiuni();

  return h('div', { class: 'personaj-pagina' },
    h('header', { class: 'personaj-cap' },
      h('small', { class: 'agent-gradul' }, prima ? 'Recrutare' : 'Dosarul agentului'),
      h('h1', null, prima ? 'Cine ești, agent?' : 'Agentul tău'),
      h('p', { class: 'discret' }, prima
        ? 'Alege cum arată agentul care te reprezintă în Unitate. Îl vei vedea în meniu, pe hartă și în dosar. Piesele cu lacăt se deschid pe parcurs, odată cu medaliile.'
        : 'Schimbă-ți înfățișarea oricând. Piesele cu lacăt se deschid odată cu medaliile și nivelurile.')),
    h('div', { class: 'creator' },
      h('aside', { class: 'card previz' },
        previzualizare,
        h('label', { class: 'nume-cod' }, 'Nume de cod', camp),
        h('small', null, 'Apare lângă gradul tău. Nu folosi numele tău real, ca să rămâi secret.'),
        h('div', { class: 'butoane' },
          h('button', {
            type: 'button',
            onclick: actiune(async () => {
              const nume_cod = alegere.nume_cod.replace(/\s+/g, ' ').trim().slice(0, 24);
              const aspect = curata(alegere.aspect);
              await api.salveazaPersonaj(eu.id, salvat.exista, { nume_cod, aspect });
              stare.personaj = { exista: true, nume_cod, aspect };
              deseneazaHud();
              mesaj(prima ? 'Agent înregistrat. Bun venit în Unitate!' : 'Înfățișarea a fost salvată.');
              location.hash = '#/';
            }),
          }, icon('bifat'), 'Salvează agentul'),
          h('button', {
            type: 'button', class: 'secundar',
            onclick: () => {
              alegere.aspect = { ...alegere.aspect, ...aleator(a) };
              deseneazaPrevizualizare();
              deseneazaOptiuni();
            },
          }, icon('fulger'), 'Surprinde-mă'),
          h('button', {
            type: 'button', class: 'secundar',
            onclick: () => {
              if (prima) { try { localStorage.setItem(cheieSarit(eu.id), '1'); } catch { /* fără memorie locală: se va cere din nou */ } }
              location.hash = '#/';
            },
          }, prima ? 'Mai târziu' : 'Renunță'))),
      sectiuni));
}
