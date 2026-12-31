// Textul poveștilor: numele elevului și Dosarul de ghicit („real, contestat sau inventat”).
import { h, icon, textBogat, inLinie } from './ui.js';

// Povestea e scrisă la persoana întâi, cu elevul narator. În text, „[NUME]” ține locul numelui din cont;
// se folosește doar ca adresare („Detectiv [NUME]”), niciodată la genitiv, ca să sune bine la orice nume.
// Ca în salutul de pe Baza, e ultimul cuvânt din numele contului.
export const numeAgent = (eu) => (eu?.nume ?? '').trim().split(/\s+/).at(-1) || 'Agent';
export const personalizeaza = (text, eu) => String(text ?? '').replaceAll('[NUME]', numeAgent(eu));

const ETICHETE = { real: 'Real', contestat: 'Contestat', inventat: 'Inventat' };

// Un rând din Dosar: „? afirmația || real | contestat | inventat || ce se știe”.
function afirmatie(linie) {
  const [text, adevar, explicatie] = linie.replace(/^\?\s+/, '').split(/\s*\|\|\s*/);
  if (!text || !Object.hasOwn(ETICHETE, adevar) || !explicatie) return null;

  const raspuns = h('p', { class: 'dosar-raspuns' });
  raspuns.hidden = true;
  const butoane = Object.entries(ETICHETE).map(([cheie, nume]) => h('button', {
    type: 'button',
    class: 'secundar dosar-buton',
    onclick: () => {
      for (const b of butoane) b.disabled = true;
      const ghicit = cheie === adevar;
      butoane.find((b) => b.dataset.cheie === adevar).classList.add('corect');
      if (!ghicit) butoane.find((b) => b.dataset.cheie === cheie).classList.add('gresit');
      raspuns.replaceChildren(h('strong', null, ghicit ? 'Ai ghicit: ' : 'Nu chiar: '), `${ETICHETE[adevar]}. `, ...inLinie(explicatie));
      raspuns.hidden = false;
    },
  }, nume));
  for (const [i, b] of butoane.entries()) b.dataset.cheie = Object.keys(ETICHETE)[i];
  return h('div', { class: 'dosar-afirmatie' },
    h('p', null, ...inLinie(text)),
    h('div', { class: 'dosar-butoane' }, butoane),
    raspuns);
}

// Textul unei povești: ca peste tot, plus rândurile care încep cu „? ” (Dosarul), care devin afirmații de ghicit.
export function corpPoveste(text) {
  const radacina = h('div', { class: 'corp-poveste' });
  let obisnuit = [];
  let dosar = [];
  const scoateObisnuit = () => {
    if (obisnuit.some((l) => l.trim())) radacina.append(textBogat(obisnuit.join('\n')));
    obisnuit = [];
  };
  const scoateDosar = () => {
    const intrebari = dosar.map(afirmatie);
    // un rând greșit scris rămâne la vedere ca text, nu dispare
    if (intrebari.every(Boolean)) radacina.append(h('div', { class: 'dosar-ghici' }, intrebari));
    else radacina.append(textBogat(dosar.join('\n\n')));
    dosar = [];
  };
  for (const linie of String(text ?? '').split('\n')) {
    if (/^\?\s+/.test(linie)) {
      if (!dosar.length) scoateObisnuit();
      dosar.push(linie);
    } else if (dosar.length && !linie.trim()) {
      continue;
    } else {
      if (dosar.length) scoateDosar();
      obisnuit.push(linie);
    }
  }
  if (dosar.length) scoateDosar();
  scoateObisnuit();
  return radacina;
}

// ---------------------------------------------------------------- cartea

// O parte a poveștii, citită dintr-o bucată, cu scroll (nu pe pagini). Între scene stă un rând „* * *”, care se vede ca un ornament.
// text: povestea, deja cu numele elevului; eticheta: „Partea întâi” / „Partea a doua”; laLectie: dacă există, la sfârșit apare
// butonul „Intră la oră”, care duce la lecție.
export function carte({ titlu, eticheta, text, laLectie = null }) {
  if (!String(text ?? '').trim()) return null;
  return h('section', { class: 'card carte' },
    h('header', { class: 'carte-cap' },
      icon('carte'),
      h('span', null, h('small', null, eticheta), h('strong', null, titlu))),
    h('div', { class: 'carte-pagina' }, corpPoveste(text)),
    laLectie && h('footer', { class: 'carte-subsol' },
      h('button', { type: 'button', class: 'carte-mai-departe ultima', onclick: laLectie }, 'Intră la oră', icon('inainte'))));
}
