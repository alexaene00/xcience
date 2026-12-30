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

// Paginile se fac singure: paragrafele se adună până la cam atâtea litere, fără să rupă un paragraf.
// Un titlu nu rămâne singur la sfârșitul paginii.
const LITERE_PE_PAGINA = 1800;
const esteTitlu = (bloc) => /^\*\*[^*\n]+\*\*$/.test(bloc);

export function pagini(text) {
  const blocuri = String(text ?? '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const rezultat = [];
  let curenta = [];
  let lungime = 0;
  for (const bloc of blocuri) {
    if (curenta.length && lungime + bloc.length > LITERE_PE_PAGINA) {
      const coada = esteTitlu(curenta.at(-1)) ? [curenta.pop()] : [];
      if (curenta.length) rezultat.push(curenta);
      curenta = coada;
      lungime = coada.reduce((s, b) => s + b.length, 0);
    }
    curenta.push(bloc);
    lungime += bloc.length;
  }
  if (curenta.length) rezultat.push(curenta);
  return rezultat.map((p) => p.join('\n\n'));
}

// Locul unde a rămas elevul în carte, ținut în browser.
const locul = (id) => `hu:carte:${id}`;
const citeste = (id) => { try { return Number(localStorage.getItem(locul(id))) || 0; } catch { return 0; } };
const tine = (id, i) => { try { localStorage.setItem(locul(id), String(i)); } catch { /* fără memorie în browser, se ia de la început */ } };

// Paginile din carte dinaintea lecției: se întorc una câte una, iar pe ultima elevul e trimis la lecție,
// ca să afle ce urmează în poveste.
export function carte(misiune, eu) {
  const foi = pagini(personalizeaza(misiune.briefing, eu));
  if (!foi.length) return null;
  const total = foi.length;
  const id = misiune.subiect_id;
  let curenta = Math.min(total - 1, Math.max(0, citeste(id)));

  const corp = h('div', { class: 'carte-pagina' });
  const folio = h('span', { class: 'carte-folio' });
  const puncte = foi.map((_, i) => h('button', { type: 'button', class: 'carte-punct', 'aria-label': `Pagina ${i + 1}`, onclick: () => mergi(i, true) }));
  const inapoi = h('button', { type: 'button', class: 'secundar', onclick: () => mergi(curenta - 1, true) }, icon('inapoi'), 'Înapoi');
  const inainte = h('button', { type: 'button', class: 'carte-mai-departe', onclick: () => {
    if (curenta < total - 1) mergi(curenta + 1, true);
    else document.querySelector('.pagina-subiect .caiete')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } });
  const radacina = h('section', { class: 'card carte' },
    h('header', { class: 'carte-cap' },
      icon('carte'),
      h('span', null, h('small', null, 'Cartea'), h('strong', null, misiune.titlu)),
      folio),
    corp,
    h('footer', { class: 'carte-subsol' }, inapoi, h('span', { class: 'carte-puncte' }, puncte), inainte));

  function mergi(i, deLaElev = false) {
    curenta = Math.min(total - 1, Math.max(0, i));
    tine(id, curenta);
    corp.replaceChildren(corpPoveste(foi[curenta]));
    corp.classList.remove('intoarce');
    void corp.offsetWidth; // repornește animația
    corp.classList.add('intoarce');
    folio.textContent = `Pagina ${curenta + 1} din ${total}`;
    puncte.forEach((p, k) => p.classList.toggle('aici', k === curenta));
    inapoi.disabled = curenta === 0;
    const ultima = curenta === total - 1;
    inainte.replaceChildren(ultima ? 'Deschide lecția' : 'Pagina următoare', icon(ultima ? 'jos' : 'inainte'));
    inainte.classList.toggle('ultima', ultima);
    if (deLaElev && radacina.getBoundingClientRect().top < 0) radacina.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  mergi(curenta);
  return radacina;
}
