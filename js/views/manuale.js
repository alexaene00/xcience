// Manualele de consultat în timpul orei; pagina apare doar la profesor.
// Sunt linkuri către PDF-urile oficiale de pe manuale.edu.ro: aplicația nu ține copii.
import { h, icon } from '../ui.js';

const SITE = 'https://manuale.edu.ro/';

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

function rand([autor, detalii, mb, cale]) {
  return h('li', null, afara(`${SITE}manuale/${cale}`,
    h('span', { class: 'semn-rand plin' }, icon('manuale')),
    h('span', { class: 'titlu' }, autor, h('small', null, detalii)),
    h('span', { class: 'etichete' }, h('span', { class: 'eticheta' }, `PDF · ${mb} MB`)),
    icon('inainte')));
}

export function ecranManuale() {
  return h('div', null,
    h('h1', null, 'Manuale'),
    h('p', { class: 'discret' }, 'Se deschid într-o filă nouă, de pe site-ul ministerului.'),
    h('div', { class: 'coloane' }, MANUALE.map(([clasa, carti]) => h('section', null,
      h('h2', null, clasa),
      h('div', { class: 'card grup' }, h('ul', { class: 'subiecte' }, carti.map(rand)))))),
    h('p', { class: 'nota' }, afara(SITE, 'Toate manualele pe manuale.edu.ro'),
      '. La clasa a X-a nu e niciunul de matematică.'));
}
