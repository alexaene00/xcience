// Contul meu: date, schimbare de parolă, ieșire.
import { api } from '../api.js';
import { h, actiune, mesaj, icon, avatar, campParola, baraProgres, CLASE, PROFILURI } from '../ui.js';
import { stare, porneste } from '../app.js';
import { situatiaMea, subiectelePentru, insigna, insignaRang, medalieEl, figuraAgent } from '../joc.js';
import { PRAGURI } from '../statistici.js';
import { RANGURI } from '../sezoane.js';

export async function ecranCont() {
  const eu = stare.eu;
  const elev = eu.rol !== 'profesor';
  const [a, subiecte] = elev ? await Promise.all([situatiaMea(eu), subiectelePentru(eu)]) : [null, []];
  const despre = [eu.rol === 'profesor' ? 'profesor' : null,
    eu.clasa && `clasa ${CLASE[eu.clasa]}`, PROFILURI[eu.profil]].filter(Boolean).join(' · ');
  return h('div', null,
    h('div', { class: elev ? 'pagina-cont dosar' : 'pagina-cont' },
    elev ? dosar(a, eu, despre, subiecte) : h('div', { class: 'card profil' },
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

// Dosarul agentului: gradul, cifrele, distincțiile, medaliile misiunilor și drumul spre cel mai înalt grad.
function dosar(a, eu, despre, subiecte) {
  const n = a.nivel;
  const titluri = new Map(subiecte.map((s) => [s.id, s.titlu]));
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
        h('small', null, n.ramase ? `${n.puncte} XP · încă ${n.ramase} XP până la nivelul ${n.numar + 1}` : `${n.puncte} XP · cel mai înalt nivel`))),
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
      h('h2', null, 'Distincții'),
      h('div', { class: 'medalii mari' }, a.medalii.map((m) => medalieEl(m, { mare: true })))),
    h('div', { class: 'card' },
      h('h2', null, `Drumul spre ${RANGURI.at(-1)}`),
      h('p', { class: 'discret' }, 'Gradul se primește la sfârșitul fiecărui an, după ce pui puzzle-ul în ordine.'),
      h('ol', { class: 'grade' }, RANGURI.map((nume, i) => h('li', { class: i < a.rang ? 'parcurs' : i === a.rang ? 'curent' : '' },
        insignaRang(i, 'mica'),
        h('strong', null, nume),
        h('small', null, i === 0 ? 'începutul' : `după anul ${i}`))))),
    // Câte o medalie pentru fiecare misiune a anului; capitolele încheiate dau piesele de puzzle.
    ...a.ani.map((an) => {
      const lectii = an.capitole.flatMap((c) => c.ids).filter((id) => titluri.has(id));
      const medalii = lectii.filter((id) => a.misiuniGata.has(id)).length;
      return h('div', { class: 'card' },
        h('h2', null, `Anul ${an.clasa - 8} · clasa ${CLASE[an.clasa]}`,
          h('small', { class: 'nume-ales' }, an.total
            ? `${medalii} din ${lectii.length} medalii · ${an.piese} din ${an.total} capitole încheiate`
            : 'capitolele apar când sunt scrise lecțiile')),
        lectii.length > 0 && h('div', { class: 'medalii mari' }, lectii.map((id) => medalieEl({
          castigata: a.misiuniGata.has(id), ico: 'medalie', nume: titluri.get(id),
          cum: a.misiuniGata.has(id) ? 'Misiune îndeplinită.' : 'Îndeplinește misiunea ca să primești medalia.',
        }, { mare: true }))));
    }),
    h('div', { class: 'card' },
      h('h2', null, 'Nivelurile'),
      h('p', { class: 'discret' }, 'Nivelul crește cu XP-ul: puncte pentru fiecare pas făcut, exercițiu rezolvat singur și temă corectă.'),
      h('ol', { class: 'grade' }, PRAGURI.map((prag, i) => h('li', { class: i + 1 < n.numar ? 'parcurs' : i + 1 === n.numar ? 'curent' : '' },
        insigna(i + 1, 'mica'),
        h('strong', null, `Nivelul ${i + 1}`),
        h('small', null, `de la ${prag} XP`))))));
}
