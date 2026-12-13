// Manualele de consultat în timpul orei; pagina apare doar la profesor.
// Sunt doar linkuri (PDF-urile oficiale de pe manuale.edu.ro și lecții de pe
// matepenet.ro pentru a X-a, unde ministerul nu are manual): aplicația nu ține copii.
import { h, icon } from '../ui.js';

const SITE = 'https://manuale.edu.ro/';
const LECTII = 'https://www.matepenet.ro/formule/';
const ANALITICA = 'geometrie-and-trigonometrie/geom-analitica/';

// [titlu, capitol, calea de pe matepenet.ro]
const LECTII_X = [
  ['Coordonate și distanțe', 'Geometrie analitică', `${ANALITICA}coordonate/`],
  ['Vectori în coordonate', 'Geometrie analitică', `${ANALITICA}coord-vectori/`],
  ['Ecuația dreptei', 'Geometrie analitică', `${ANALITICA}ec-panta-dreptei-unghi/`],
  ['Paralele și perpendiculare', 'Geometrie analitică', `${ANALITICA}dr-paralele-perp-inters/`],
  ['Distanțe și arii', 'Geometrie analitică', `${ANALITICA}dist-arii/`],
  ['Procente, dobânzi, TVA', 'Matematici financiare', 'algebra/matematici-financiare/'],
];

// [autor, detalii, mărime în MB, calea de pe site]
const MANUALE = [
  ['Clasa a IX-a', [
    ['Intuitext', 'Mate-info, programa nouă', 30, 'Clasa a IX-a/Matematica/SU5UVUlURVhU/A2016.pdf'],
  ]],
  ['Clasa a XI-a', [
    ['Burtea (Carminis)', 'M1', 8, 'Clasa a XI-a/Matematica/Carminis/A196.pdf'],
    ['Ganga (Mathpress)', 'Varianta de 4 ore', 64, 'Clasa a XI-a/Matematica/MathPress1/A306.pdf'],
  ]],
  ['Clasa a XII-a', [
    ['Burtea (Carminis)', 'M1', 7, 'Clasa a XII-a/Matematica/Carminis1/A197.pdf'],
    ['Ganga (Mathpress)', 'M1, algebră', 6, 'Clasa a XII-a/Matematica/MathPress1/A303.pdf'],
    ['Ganga (Mathpress)', 'M1, analiză', 5, 'Clasa a XII-a/Matematica/MathPress2/A304.pdf'],
  ]],
];

const afara = (adresa, ...copii) =>
  h('a', { href: encodeURI(adresa), target: '_blank', rel: 'noopener noreferrer' }, ...copii);

function rand(titlu, detalii, eticheta, adresa) {
  return h('li', null, afara(adresa,
    h('span', { class: 'semn-rand plin' }, icon('manuale')),
    h('span', { class: 'titlu' }, titlu, h('small', null, detalii)),
    h('span', { class: 'etichete' }, h('span', { class: 'eticheta' }, eticheta)),
    icon('inainte')));
}

const sectiune = (clasa, randuri, nota) => h('section', null,
  h('h2', null, clasa),
  h('div', { class: 'card grup' }, h('ul', { class: 'subiecte' }, randuri)),
  nota ? h('p', { class: 'discret' }, nota) : null);

export function ecranManuale() {
  const sectiuni = MANUALE.map(([clasa, carti]) => sectiune(clasa,
    carti.map(([autor, detalii, mb, cale]) => rand(autor, detalii, `PDF · ${mb} MB`, `${SITE}manuale/${cale}`))));
  // a X-a vine între a IX-a și a XI-a
  sectiuni.splice(1, 0, sectiune('Clasa a X-a',
    LECTII_X.map(([titlu, capitol, cale]) => rand(titlu, capitol, 'Pagină web', LECTII + cale)),
    'Lecții de pe matepenet.ro, site privat: verifică-le înainte să le predai. Dreapta prin două puncte e și în Burtea de a XI-a, paginile 55–58.'));
  return h('div', null,
    h('h1', null, 'Materiale'),
    h('p', { class: 'discret' }, 'Se deschid într-o filă nouă.'),
    h('div', { class: 'coloane' }, sectiuni),
    h('p', { class: 'nota' }, afara(SITE, 'Toate manualele pe manuale.edu.ro'),
      '. La clasa a X-a nu e niciunul de matematică.'));
}
