// Seiful anului: când elevul are medalia la toate misiunile unui an primește gradul anului și află o parte din mister.
// Textul dezvăluirii îl scrie profesorul (tabelul `finaluri_an`) și rămâne ciornă până îl aprobă; până atunci pagina spune că se pregătește.
import { api } from '../api.js';
import { h, icon, gol, CLASE } from '../ui.js';
import { stare } from '../app.js';
import { situatiaMea, insignaRang } from '../joc.js';
import { RANGURI } from '../sezoane.js';
import { carte, personalizeaza } from '../poveste.js';

const inapoi = (clasa) => h('a', { class: 'inapoi', href: `#/harta/${clasa}` }, icon('inapoi'), 'Harta');

export async function ecranFinal(clasaText) {
  const clasa = Number(clasaText);
  const eu = stare.eu;
  const a = await situatiaMea(eu);
  const an = a.ani.find((x) => x.clasa === clasa);
  if (!an) {
    location.hash = '#/';
    return h('div');
  }
  const grad = RANGURI[clasa - 8];
  const cap = (text) => h('header', { class: 'final-cap' },
    inapoi(clasa), h('small', { class: 'agent-gradul' }, `Anul ${clasa - 8} · clasa ${CLASE[clasa]}`), h('h1', null, `Seiful anului ${clasa - 8}`), text && h('p', { class: 'discret' }, text));

  if (!an.deschis) {
    return h('div', { class: 'final-pagina' }, cap(),
      h('div', { class: 'card' }, gol('lacat', 'Anul acesta e încă închis',
        `Ai nevoie de medalia la toate misiunile anului ${clasa - 9} ca să intri aici.`, h('a', { class: 'inapoi', href: `#/final/${clasa - 1}` }, `Spre seiful anului ${clasa - 9}`))));
  }

  // Încă nu are medalia la toate misiunile: seiful e închis, iar pagina arată cât mai are de făcut.
  if (!an.incheiat) {
    const lipsa = an.lectii - an.medalii;
    const lista = h('ul', { class: 'capitole-final' }, an.capitole.map((c) => {
      const facute = c.ids.filter((id) => a.misiuniGata.has(id)).length;
      return h('li', { class: c.gata ? 'gata' : '' },
        h('span', { class: 'bifa', 'aria-hidden': 'true' }, icon(c.gata ? 'bifat' : 'lacat')),
        h('span', null, c.titlu),
        h('small', null, `${facute} din ${c.ids.length} ${c.ids.length === 1 ? 'medalie' : 'medalii'}`));
    }));
    return h('div', { class: 'final-pagina' },
      cap(`Seiful se deschide când ai medalia la toate misiunile anului. Atunci primești gradul ${grad} și afli o parte din mister.`),
      h('div', { class: 'card final-panou' },
        h('h2', null, `${an.medalii} din ${an.lectii} medalii`),
        h('p', { class: 'discret' }, `Mai ai de îndeplinit ${lipsa} ${lipsa === 1 ? 'misiune' : 'misiuni'}.`),
        lista));
  }

  // Anul e încheiat: gradul primit și dezvăluirea, dacă profesorul a publicat-o.
  const final = await api.finalAn(clasa);
  const urmeaza = clasa < 12
    ? h('a', { class: 'inapoi', href: `#/harta/${clasa + 1}` }, icon('inainte'), `Spre harta anului ${clasa - 7}`)
    : h('a', { class: 'inapoi', href: '#/' }, icon('inainte'), 'Spre hartă');
  return h('div', { class: 'final-pagina' },
    cap(an.scoala && !an.terminat
      ? 'Acest an l-ai făcut la școală, înainte să intri în Unitate.'
      : 'Ai medalia la toate misiunile anului. Seiful s-a deschis.'),
    h('div', { class: 'card final-panou rang-castigat' }, insignaRang(clasa - 8, 'mare'),
      h('div', null, h('small', { class: 'agent-gradul' }, 'Grad primit'), h('strong', null, grad))),
    final
      ? carte({ titlu: final.titlu, eticheta: `Anul ${clasa - 8} · din seif`, text: personalizeaza(final.continut, eu) })
      : h('div', { class: 'card' }, gol('ceas', 'Dezvăluirea se pregătește', 'Profesorul o adaugă în curând. Până atunci, anul următor te așteaptă pe hartă.')),
    h('div', { class: 'butoane' }, urmeaza));
}
