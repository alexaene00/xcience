// Manuale, subiecte de bac și culegeri de consultat în timpul orei; pagina apare doar la profesor.
// Sunt doar linkuri: aplicația nu ține copii. Fișierele se deschid din folderul „xcience” din Drive-ul
// profesorului. Codul e public, deci folderul trebuie să rămână privat: unele cărți sunt comerciale.
import { h, icon } from '../ui.js';

const drive = (id) => `https://drive.google.com/file/d/${id}/view`;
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

// Cărțile din Drive: [autor, detalii, mărime în MB, id-ul fișierului]
const MANUALE_IX = [['Intuitext', 'Mate-info, programa nouă', 30, '1v1ZlqbpjwN62nhnV04mDsrkA1lSLZbUe']];
const MANUALE_X = [['Burtea (Carminis)', 'M1, ediția 2000', 242, '1WLfPT6nqlZmGYnVgZFS1qUDe_r4OS4H3']];
const MANUALE_XI = [
  ['Burtea (Carminis)', 'M1', 8, '1YHJ_Y6zsQ7ffsGlF3iCYXtw83Nvt5q3S'],
  ['Ganga (Mathpress)', 'Varianta de 4 ore', 64, '1Yg7g1ytgpP3YLB1RoRvwTvDHh4lH0tS7'],
];
const MANUALE_XII = [
  ['Burtea (Carminis)', 'M1', 7, '1o0q_wEWQtkz3SrYWkmoTe9HQNevVHDe8'],
  ['Ganga (Mathpress)', 'M1, algebră', 6, '1Mhr2FdEnnRGJ1gFPQ9xJF_85wMDc1zNI'],
  ['Ganga (Mathpress)', 'M1, analiză', 5, '1r6fEs8Qs7WwcMo-skmDOzhi3_nTdQmcx'],
];

// Modelele de bac din 2027: [profil, id subiect, id barem]
const MODELE = [
  ['Mate-info', '1GOJ0nPfjtv1Usnjf1yDo4qemRP5ltAZr', '19b9tQwi3B6hYvsBBaPhPMPgEilXToeSq'],
  ['Științele naturii', '1Emos_9ByFIqTpgnsV8J2f0yggLmG8cHT', '1KjoHvyphXir3IJ8GvTdBWDx4Kth9UNpl'],
  ['Tehnologic', '1S4DtHPFRl6uzpLt03FMSKUXxNntjhSwU', '1DTzupmdIe_954HBruiego58mKP613bMI'],
  ['Pedagogic', '1D-1avbtwmPsJLU80ZuLFzhE-uJPk058y', '1VDW3nh0sk9KL7j9L-DfY198yo3e96wLU'],
];
// [profil, id-ul programei de examen]
const PROGRAME = [
  ['Mate-info', '1K1g7GRDbgBmY2e3hl-3oCbar9YythwPO'],
  ['Științele naturii', '1rquCGYRfUN3XTGPELyw6mI26YD5twURC'],
  ['Tehnologic', '1DgB0eUxJC8OY2Aj_uV6vvhshfa9bUpKH'],
];
// Subiectele date la examen: paginile ministerului. [titlu, detalii, etichetă, adresa]
const BAC = [
  ['Subiecte și bareme 2026', 'Toate sesiunile', 'Pagină web', 'http://subiecte2026.edu.ro/2026/bacalaureat/Subiecte_si_bareme/'],
  ['Subiecte și bareme 2025', 'Toate sesiunile', 'Pagină web', 'http://subiecte2025.edu.ro/2025/bacalaureat/Subiecte_si_bareme/'],
  ['Subiecte și bareme 2024', 'Toate sesiunile', 'Pagină web', 'http://subiecte2024.edu.ro/2024/bacalaureat/Subiecte_si_bareme/'],
];
const CULEGERI = [
  ['Academia Tehnică Militară', 'Culegere 2025, pe programa M1', 'PDF · 2 MB', drive('1G__xac9h31IHfFcZRmZbIc9MqsL0aedz')],
  ['UTCN Cluj', 'Teste grilă 2026', 'PDF · 1 MB', drive('1xLQ4N7peFGRUUVvWuwoN1YIic5EBtgeu')],
  ['Politehnica Timișoara', 'Culegere de admitere 2022', 'PDF · 7 MB', drive('1coPtF3VjW5SDs0DatZfttA1033aTeNlV')],
  ['Culegere de bac, tehnologic', 'Teorie și teste, 2027', 'PDF · 2 MB', drive('1PjhlsHSeFVhp5978Qz40XFnHa6FIwHw2')],
  ['Paralela 45, bac 2023', 'Mate-info, fragment de 25 de pagini', 'PDF', drive('1sUbb3NgulJggpE_NYSWPq5CLNjMHr86q')],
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

const carte = ([autor, detalii, mb, id]) => rand(autor, detalii, `PDF · ${mb} MB`, drive(id));

const sectiune = (clasa, randuri, nota) => h('section', null,
  h('h2', null, clasa),
  h('div', { class: 'card grup' }, h('ul', { class: 'subiecte' }, randuri)),
  nota ? h('p', { class: 'discret' }, nota) : null);

export function ecranManuale() {
  const sectiuni = [
    sectiune('Clasa a IX-a', MANUALE_IX.map(carte)),
    sectiune('Clasa a X-a',
      [...MANUALE_X.map(carte), ...LECTII_X.map(([titlu, capitol, cale]) => rand(titlu, capitol, 'Pagină web', LECTII + cale))],
      'Manualul e din 2000, după programa veche. Lecțiile sunt de pe matepenet.ro, site privat: verifică-le înainte să le predai. Dreapta prin două puncte e și în Burtea de a XI-a, paginile 55–58.'),
    sectiune('Clasa a XI-a', MANUALE_XI.map(carte)),
    sectiune('Clasa a XII-a', MANUALE_XII.map(carte)),
    sectiune('Bac 2027: modele', MODELE.flatMap(([profil, subiect, barem]) => [
      rand(`${profil}: subiect`, 'Modelul ministerului', 'PDF', drive(subiect)),
      rand(`${profil}: barem`, 'Modelul ministerului', 'PDF', drive(barem)),
    ])),
    sectiune('Bac: subiecte oficiale', BAC.map((r) => rand(...r))),
    sectiune('Programe de bac', PROGRAME.map(([profil, id]) => rand(profil, 'Programa de examen', 'PDF', drive(id)))),
    sectiune('Culegeri', CULEGERI.map((r) => rand(...r)), 'Sunt culegeri de admitere și de bac, pe aceeași materie.'),
  ];
  return h('div', null,
    h('h1', null, 'Materiale'),
    h('p', { class: 'discret' }, 'Se deschid într-o filă nouă. Fișierele sunt în folderul xcience din Drive, deci merg numai cu contul tău Google.'),
    h('div', { class: 'coloane' }, sectiuni),
    h('p', { class: 'nota' }, afara(SITE, 'Toate manualele pe manuale.edu.ro'),
      '. La clasa a X-a nu e niciunul de matematică.'));
}
