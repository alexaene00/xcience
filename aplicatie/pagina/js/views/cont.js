// Contul meu: date, schimbare de parolă, ieșire.
import { api } from '../api.js';
import { h, actiune, mesaj, icon, avatar, campParola, baraProgres, CLASE, PROFILURI } from '../ui.js';
import { stare, porneste } from '../app.js';
import { situatiaMea, insigna, medalieEl, figuraAgent } from '../joc.js';
import { GRADE, PRAGURI } from '../statistici.js';

export async function ecranCont() {
  const eu = stare.eu;
  const elev = eu.rol !== 'profesor';
  const a = elev ? await situatiaMea(eu.id) : null;
  const despre = [eu.rol === 'profesor' ? 'profesor' : null,
    eu.clasa && `clasa ${CLASE[eu.clasa]}`, PROFILURI[eu.profil]].filter(Boolean).join(' · ');
  return h('div', null,
    h('div', { class: elev ? 'pagina-cont dosar' : 'pagina-cont' },
    elev ? dosar(a, eu, despre) : h('div', { class: 'card profil' },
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
      h('label', null, 'Parola nouă', campParola({ name: 'parola', minlength: 8, required: true, autocomplete: 'new-password' })),
      h('label', null, 'Parola nouă, încă o dată', campParola({ name: 'repeta', minlength: 8, required: true, autocomplete: 'new-password' })),
      h('div', { class: 'butoane' }, h('button', { type: 'submit' }, 'Schimbă parola')))),
    h('div', { class: 'butoane centru' }, h('button', {
      class: 'secundar',
      onclick: async () => { await api.iesire(); location.hash = ''; porneste(); },
    }, icon('iesire'), 'Ieși din cont')));
}

const cifra = (numar, text) => h('div', { class: 'cifra' }, h('strong', null, numar), h('span', null, text));

// Dosarul agentului: gradul, cifrele, medaliile și drumul spre cel mai înalt grad.
function dosar(a, eu, despre) {
  const n = a.nivel;
  return h('div', null,
    h('section', { class: 'card agent dosar-cap' },
      figuraAgent(a, stare.personaj),
      h('div', { class: 'agent-text' },
        h('small', { class: 'agent-gradul' }, `${a.grad} · nivelul ${n.numar}`),
        h('h1', null, eu.nume),
        h('p', { class: 'discret' }, stare.personaj?.nume_cod ? `Nume de cod: ${stare.personaj.nume_cod} · ${eu.email}` : eu.email),
        !stare.personaj?.lipsa && h('a', { class: 'schimba-agent', href: '#/personaj' }, icon('fulger'), stare.personaj?.exista ? 'Schimbă înfățișarea' : 'Alege-ți agentul'),
        despre && h('p', null, h('span', { class: 'eticheta accent' }, despre)),
        baraProgres(n.facut, n.total),
        h('small', null, n.ramase ? `${n.puncte} XP · încă ${n.ramase} XP până la gradul ${GRADE[n.numar]}` : `${n.puncte} XP · cel mai înalt grad`))),
    h('div', { class: 'card' },
      h('h2', null, 'Dosarul meu'),
      h('div', { class: 'cifre mari' },
        cifra(a.xp, 'XP'),
        cifra(a.misiuniGata.size, 'misiuni îndeplinite'),
        cifra(a.singur, 'exerciții rezolvate singur'),
        cifra(a.temeCorecte, 'teme corecte'),
        cifra(a.zile, a.zile === 1 ? 'zi la rând acum' : 'zile la rând acum'),
        cifra(a.maxSir, 'cel mai lung șir de zile'))),
    h('div', { class: 'card' },
      h('h2', null, 'Medalii'),
      h('div', { class: 'medalii mari' }, a.medalii.map((m) => medalieEl(m, { mare: true })))),
    h('div', { class: 'card' },
      h('h2', null, 'Drumul gradelor'),
      h('ol', { class: 'grade' }, GRADE.map((nume, i) => h('li', { class: i + 1 < n.numar ? 'parcurs' : i + 1 === n.numar ? 'curent' : '' },
        insigna(i + 1, 'mica'),
        h('strong', null, nume),
        h('small', null, `de la ${PRAGURI[i]} XP`))))));
}
