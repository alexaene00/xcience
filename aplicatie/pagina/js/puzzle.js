// Piesele de puzzle ale unui an: fiecare capitol încheiat dă o piesă din imaginea anului.
import { h, icon } from './ui.js';
import { asezare, imagineAn, LATIME, INALTIME } from './sezoane.js';

// Bucata k (în ordinea corectă) din imaginea anului, într-un loc cu forma ei.
export function celula(clasa, k, g) {
  const col = k % g.coloane;
  const rand = Math.floor(k / g.coloane);
  const poz = (i, n) => (n > 1 ? (i / (n - 1)) * 100 : 0);
  return h('span', {
    class: 'celula',
    style: `background-image:url(${imagineAn(clasa)});background-size:${g.coloane * 100}% ${g.randuri * 100}%;`
      + `background-position:${poz(col, g.coloane)}% ${poz(rand, g.randuri)}%;`,
  });
}

// Fotografia anului, descoperită bucată cu bucată: piesele câștigate se văd, restul sunt acoperite.
// castigate: setul de piese (0..n-1) pe care elevul le are.
export function mozaic(clasa, n, castigate, clasaCss = '') {
  const g = asezare(n);
  const tabla = h('div', { class: `mozaic ${clasaCss}`.trim(), role: 'img', 'aria-label': `Fotografia anului: ${castigate.size} din ${n} piese` });
  tabla.style.setProperty('--coloane', g.coloane);
  tabla.style.setProperty('--proportie', `${LATIME * g.randuri} / ${INALTIME * g.coloane}`);
  for (let k = 0; k < g.coloane * g.randuri; k += 1) {
    const deschisa = k >= n || castigate.has(k);
    tabla.append(h('span', { class: `loc${deschisa ? '' : ' acoperita'}` },
      deschisa ? celula(clasa, k, g) : h('span', { class: 'semn-intrebare' }, icon('lacat'))));
  }
  return tabla;
}
