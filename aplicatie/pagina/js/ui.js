// Unelte mici pentru construit pagina. Textul scris de oameni ajunge în pagină
// doar ca text (niciodată ca HTML), ca să nu poată rula cod.
import { axa } from './desen.js';

export function h(tag, props, ...copii) {
  const el = document.createElement(tag);
  for (const [cheie, val] of Object.entries(props || {})) {
    if (val === null || val === undefined || val === false) continue;
    if (cheie === 'class') el.className = val;
    else if (cheie.startsWith('on')) el.addEventListener(cheie.slice(2), val);
    else if (cheie === 'value' || cheie === 'checked' || cheie === 'selected') el[cheie] = val;
    else el.setAttribute(cheie, val === true ? '' : val);
  }
  adauga(el, copii);
  return el;
}

function adauga(el, copii) {
  for (const c of copii.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
}

export const CLASE = { 9: 'a IX-a', 10: 'a X-a', 11: 'a XI-a', 12: 'a XII-a' };
export const PROFILURI = { m1: 'Mate-info (M1)', sn: 'Științele naturii', th: 'Tehnologic' };
export const PROFILURI_SCURT = { m1: 'M1', sn: 'Științe', th: 'Tehnologic' };

export function data(iso) {
  return iso ? new Date(iso).toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' }) : '';
}

// ---------------------------------------------------------------- pictograme și mici piese

const PICTOGRAME = {
  carte: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14A2.5 2.5 0 0 0 6.5 22H20v-5',
  chat: 'M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z',
  elevi: 'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8',
  lacat: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4',
  bifat: 'M20 6 9 17l-5-5',
  stea: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z',
  start: 'M8 5.5v13l10.5-6.5z',
  cauta: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  inainte: 'M9 6l6 6-6 6',
  inapoi: 'M15 6l-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  creion: 'M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  notita: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  ochi: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  ochiTaiat: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 4l16 16',
  clopot: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  reincarca: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
  sus: 'M12 19V5M6 11l6-6 6 6',
  jos: 'M12 5v14M6 13l6 6 6-6',
  cos: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  iesire: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  ceas: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  teme: 'M9 3h6v4H9zM9 5H5v16h14V5h-4M8.5 14l2.5 2.5 4.5-4.5',
  manuale: 'M4 4h4v16H4zM10 4h4v16h-4zM15.2 5.2l3.8-1 3.6 14.6-3.8 1z',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z',
  bec: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4',
};

export function icon(nume) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({
    viewBox: '0 0 24 24', class: 'icon', fill: 'none', stroke: 'currentColor',
    'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(k, v);
  const cale = document.createElementNS(NS, 'path');
  cale.setAttribute('d', PICTOGRAME[nume] || '');
  svg.append(cale);
  return svg;
}

// Câmp de parolă cu buton care arată sau ascunde ce ai scris.
export function campParola(atribute) {
  const camp = h('input', { type: 'password', autocapitalize: 'off', spellcheck: 'false', ...atribute });
  const buton = h('button', {
    type: 'button', class: 'ochi', title: 'Arată parola', 'aria-label': 'Arată parola',
    onclick: () => {
      const arata = camp.type === 'password';
      camp.type = arata ? 'text' : 'password';
      buton.title = arata ? 'Ascunde parola' : 'Arată parola';
      buton.setAttribute('aria-label', buton.title);
      buton.replaceChildren(icon(arata ? 'ochiTaiat' : 'ochi'));
    },
  }, icon('ochi'));
  return h('span', { class: 'parola' }, camp, buton);
}

// Numele, desenat ca un singur cuvânt în care primul x e semnul aplicației.
// E desen, nu font, ca să arate la fel pe orice telefon sau calculator.
let numarLogo = 0;
export function logo() {
  const nod = (tag, atribute, ...copii) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(atribute)) el.setAttribute(k, v);
    el.append(...copii);
    return el;
  };
  // Id diferit la fiecare desen: un degrade aflat într-un antet ascuns nu s-ar mai vedea.
  const id = `logo-${++numarLogo}`;
  const culoare = `url(#${id})`;
  // Semnul radicalului acoperă x-ul din nume, apoi urmează „cience”, din litere cu colțuri rotunjite.
  const c = (x) => `M${x + 14} 10H${x + 6}a6 6 0 0 0-6 6v4a6 6 0 0 0 6 6h8`;
  const e = (x) => `M${x} 18h14v-2a6 6 0 0 0-6-6h-2a6 6 0 0 0-6 6v4a6 6 0 0 0 6 6h8`;
  const n = (x) => `M${x} 26V10h8a6 6 0 0 1 6 6v10`;
  return nod('svg', { class: 'logo-desen', viewBox: '-1 0 153 29', role: 'img', 'aria-label': 'xcience' },
    nod('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 26, x2: 33, y2: 2 },
      nod('stop', { offset: 0 }), nod('stop', { offset: 1 })),
    nod('path', { class: 'radical', stroke: culoare, d: 'M2 19h4l5 8 6-23h17' }),
    nod('path', { class: 'x', stroke: culoare, d: 'M19 10l13 16M32 10l-13 16' }),
    nod('path', { d: c(39) + 'M61 10v16' + e(69) + n(91) + c(113) + e(135) }), // c i e n c e
    nod('rect', { x: 58.9, y: 1.4, width: 4.2, height: 4.2, rx: .6, fill: culoare })); // punctul de pe i
}

// Cerc cu inițialele, cu o culoare care ține de nume.
export function avatar(nume, clasa = '') {
  const cuvinte = String(nume || '?').trim().split(/\s+/);
  const initiale = (cuvinte[0][0] + (cuvinte.length > 1 ? cuvinte.at(-1)[0] : '')).toUpperCase();
  const el = h('span', { class: `avatar ${clasa}`, 'aria-hidden': 'true' }, initiale);
  const nuanta = [...String(nume)].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 360, 7);
  el.style.setProperty('--nuanta', nuanta);
  return el;
}

export function baraProgres(facut, total) {
  return h('progress', { max: total || 1, value: facut, 'aria-label': `Progres: ${facut} din ${total}` });
}

// Ce se vede când nu e nimic de arătat.
export function gol(pictograma, titlu, text, ...actiuni) {
  return h('div', { class: 'gol' },
    h('span', { class: 'gol-icon' }, icon(pictograma)),
    h('strong', null, titlu),
    text && h('p', null, text),
    actiuni);
}

// ---------------------------------------------------------------- text cu formule

// O casetă colorată: rândurile încep cu "> ", primul e titlul, cu culoarea în față: "> [verde] Titlu".
function caseta(linii, grup) {
  const { culoare, titlu, rest } = parteCaseta(linii);
  // De la primul „Exemplu” în jos, rândurile stau într-o coloană a lor, lângă formule.
  // La fel rezultatul de sub un calcul pe mai multe etaje ($$…$$): stă alături de el.
  const dupaCalcul = rest.length === 2 && rest[0].startsWith('$$') && !rest[1].startsWith('$$');
  const i = dupaCalcul ? 1 : rest.findIndex((l) => l.startsWith('**Exemplu'));
  const [formule, exemple] = i < 0 ? [rest, []] : [rest.slice(0, i), rest.slice(i)];
  // rândurile vecine care încep cu "@" fac un singur desen pe axă (vezi desen.js)
  const coloana = (clasa, linii) => linii.length > 0 && h('div', { class: clasa }, linii
    .reduce((r, l) => {
      if (!/^@\s/.test(l)) r.push(l);
      else if (Array.isArray(r.at(-1))) r.at(-1).push(l);
      else r.push([l]);
      return r;
    }, [])
    .map((r) => h('div', null, Array.isArray(r) ? axa(r) || inLinie(r.join('\n')) : inLinie(r))));
  // un șir lung de egalități (fără fracții, care sunt înalte, nu late) are nevoie de toată lățimea
  const cuPasi = exemple.length > 2 || formule.length > 3;
  // casetele cu pași au deja coloane late
  const lat = !cuPasi && rest.some((l) => (l.match(/\$[^$]+\$/g) || []).some((f) => f.length > 62 && !f.includes('\\dfrac')));
  return h('div', { class: `caseta ${culoare}${lat ? ' lat' : ''}${exemple.length ? '' : ' fara-exemplu'}${cuPasi ? ' cu-pasi' : ''}` },
    h('h5', { 'data-titlu': numeCaseta(titlu, grup) }, inLinie(titlu)),
    coloana('formule', formule), coloana('exemple', exemple));
}

function parteCaseta(linii) {
  const [cap, ...rest] = linii.map((l) => l.replace(/^\s*>\s?/, ''));
  const [, culoare = 'violet', titlu] = cap.match(/^(?:\[(verde|albastru|portocaliu|rosu|violet)\]\s*)?(.*)$/);
  return { culoare, titlu, rest };
}

const esteCaseta = (linii) => linii.every((l) => /^\s*>/.test(l));

// Titluri ca „De bază” se repetă, deci caseta se ține minte împreună cu grupul ei.
const numeCaseta = (titlu, grup) => (grup ? `${grup} › ${titlu}` : titlu);

// Bucățile sunt despărțite de rânduri goale. Rândurile cu "@" fac o bucată aparte și fără ele.
const blocuri = (sursa) => String(sursa || '').replace(/\r\n/g, '\n')
  .replace(/^[ \t]*@[ \t].*(?:\n[ \t]*@[ \t].*)*$/gm, '\n$&\n')
  .split(/\n\s*\n/)
  .map((b) => b.replace(/^\n+|\n+$/g, ''));

// Un rând întreg îngroșat (eventual cu o precizare după el) e titlul unui grup; altfel null.
function titluGrup(bloc) {
  const rand = bloc.trim();
  return !rand.includes('\n') && /^\*\*[^*]+\*\*[^.!?]*$/.test(rand) ? rand.replaceAll('**', '') : null;
}

// Textul unui pas, împărțit pe subtitluri: grupurile și, în ele, casetele.
export function sectiuni(sursa) {
  const parti = [];
  let grup = null;
  for (const bloc of blocuri(sursa)) {
    if (!bloc.trim()) continue;
    const titlu = titluGrup(bloc);
    if (titlu !== null) {
      grup = { titlu, sursa: '' };
      parti.push(grup);
      continue;
    }
    const linii = bloc.split('\n');
    if (esteCaseta(linii)) parti.push({ titlu: numeCaseta(parteCaseta(linii).titlu, grup?.titlu), sursa: bloc });
    if (grup) grup.sursa += `${bloc}\n\n`;
  }
  return parti;
}

// O imagine stă singură pe un rând: ![descriere](img/folder/nume.svg).
// Se acceptă doar fișierele din folderul img/ al aplicației, nicio altă adresă.
const POZA = /^!\[([^\]\n]*)\]\((img\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:svg|png|jpe?g|webp))\)$/;

// Acceptă: paragrafe, liste cu "- " sau "1. ", casete cu "> ", desene cu "@ " (vezi desen.js),
// imagini cu "![descriere](img/...)", **îngroșat**, $formulă$ și $$formulă$$.
export function textBogat(sursa) {
  const radacina = h('div', { class: 'bogat' });
  let grup = null; // casetele vecine stau una lângă alta
  let subtitlu = null; // ultimul titlu de grup
  for (const bloc of blocuri(sursa)) {
    if (!bloc.trim()) continue;
    const linii = bloc.split('\n');
    const marcat = /^\s*-\s+/;
    const numerotat = /^\s*\d+[.)]\s+/;
    if (esteCaseta(linii)) {
      if (!grup) radacina.append(grup = h('div', { class: 'casete' }));
      grup.append(caseta(linii, subtitlu));
      continue;
    }
    grup = null;
    const titlu = titluGrup(bloc);
    const desen = linii.every((l) => /^\s*@\s/.test(l)) ? axa(linii) : null;
    const poza = POZA.exec(bloc.trim());
    if (desen) {
      radacina.append(desen);
    } else if (poza) {
      radacina.append(h('figure', { class: 'poza' }, h('img', { src: poza[2], alt: poza[1] })));
    } else if (titlu !== null) {
      subtitlu = titlu;
      radacina.append(h('h4', { class: 'grup', 'data-titlu': titlu }, inLinie(titlu)));
    } else if (linii.every((l) => marcat.test(l))) {
      radacina.append(h('ul', null, linii.map((l) => h('li', null, inLinie(l.replace(marcat, ''))))));
    } else if (linii.every((l) => numerotat.test(l))) {
      radacina.append(h('ol', null, linii.map((l) => h('li', null, inLinie(l.replace(numerotat, ''))))));
    } else {
      radacina.append(h('p', null, inLinie(bloc)));
    }
  }
  return radacina;
}

export function inLinie(text) {
  const noduri = [];
  const bucati = String(text || '').split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*)/g);
  for (const [i, b] of bucati.entries()) {
    if (!b) continue;
    if (b.startsWith('$$') && b.endsWith('$$') && b.length > 4) noduri.push(formula(b.slice(2, -2), true));
    else if (b.startsWith('$') && b.endsWith('$') && b.length > 2) {
      const el = formula(b.slice(1, -1), false);
      // un calcul (fracții sau paranteze de înmulțit) după „:”, la capăt de rând, stă singur pe rândul lui,
      // la fel ca rândurile care îl continuă, începute cu „=” sau „\quad”
      const capat = /^[\s.;,]*$/.test(bucati.slice(i + 1).join(''));
      if (capat && /\\dfrac|\)\(/.test(b) && /:\s*$/.test(bucati[i - 1] || '')) el.className += ' pe-rand';
      else if (capat && i === 1 && !bucati[0] && /^\$\s*(=|\\quad)/.test(b)) el.className += ' pe-rand sir';
      noduri.push(el);
    } else if (b.startsWith('**') && b.endsWith('**') && b.length > 4) {
      // Numărul unui pas („**1.**”) primește mai mult loc până la text.
      noduri.push(h('strong', /^\*\*\d+\.\*\*$/.test(b) ? { class: 'nr' } : null, inLinie(b.slice(2, -2))));
    } else {
      b.split('\n').forEach((linie, i) => {
        if (i) noduri.push(h('br'));
        noduri.push(document.createTextNode(linie));
      });
    }
  }
  return noduri;
}

// Ca pe caiet: amplificarea în stânga fracției, simplificarea în dreapta, cu bară oblică.
// În text: „{}^{factor)}” înaintea fracției, „{}^{(factor}” după ea.
const FACTOR = String.raw`((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*?)`;
const AMPLIFICARE = new RegExp(String.raw`\{\}\^\{${FACTOR}\)\}`, 'g');
const SIMPLIFICARE = new RegExp(String.raw`\{\}\^\{\(${FACTOR}\}`, 'g');
const cuBare = (tex) => tex
  .replace(AMPLIFICARE, (_, f) => `\\raisebox{0.95em}{$\\scriptstyle ${f}/$}\\mkern-2mu `)
  .replace(SIMPLIFICARE, (_, f) => `\\mkern-2mu\\raisebox{0.95em}{$\\scriptstyle\\backslash ${f}$}`);

export function formula(tex, bloc = false) {
  const el = h(bloc ? 'div' : 'span', { class: bloc ? 'formula-bloc' : 'formula' });
  if (window.katex) {
    window.katex.render(cuBare(tex), el, { displayMode: bloc, throwOnError: false, maxSize: 20, maxExpand: 200 });
  } else {
    el.textContent = tex;
  }
  return el;
}

// ---------------------------------------------------------------- mesaje și formulare

export function mesaj(text, fel = 'ok') {
  const el = h('div', { class: `mesaj ${fel}` }, text);
  document.getElementById('mesaje').append(el);
  setTimeout(() => el.remove(), fel === 'eroare' ? 7000 : 3500);
}

export function eroare(e) {
  console.error(e);
  mesaj(e?.message || String(e), 'eroare');
}

// Rulează o acțiune pornită de un buton: îl blochează cât durează și afișează erorile.
export function actiune(fn) {
  return async (ev) => {
    ev.preventDefault();
    const buton = ev.submitter || ev.currentTarget;
    if (buton.disabled) return;
    buton.disabled = true;
    try {
      await fn(ev);
    } catch (e) {
      eroare(e);
    } finally {
      buton.disabled = false;
    }
  };
}

// Fereastră peste pagină. "salveaza" rulează la butonul principal; dacă reușește, se închide.
// Cu ok = null fereastra e doar de citit.
export function fereastra({ titlu, corp, ok = 'Salvează', nota, salveaza }) {
  const el = h('dialog', { class: 'fereastra' });
  const inchide = () => { el.close(); el.remove(); };
  el.append(h('form', {
    onsubmit: actiune(async () => {
      await salveaza();
      inchide();
    }),
  },
    h('h2', null, titlu),
    h('div', { class: 'fereastra-corp' }, corp),
    h('div', { class: 'fereastra-subsol' },
      nota,
      h('button', { type: 'button', class: 'secundar', autofocus: !ok, onclick: inchide }, ok ? 'Renunță' : 'Închide'),
      ok && h('button', { type: 'submit' }, ok))));
  el.addEventListener('cancel', () => el.remove());
  document.body.append(el);
  el.showModal();
  return el;
}

// Fereastră cu un formular. campuri: { nume, eticheta, tip, valoare, optiuni, necesar, ajutor }
// tip: text | arie | formule | select | bife | bifa. "salveaza" primește valorile.
export function formular({ titlu, campuri, ok, nota, salveaza }) {
  const citiri = [];
  const corp = campuri.map((c) => {
    let control;
    if (c.tip === 'select') {
      control = h('select', { name: c.nume, required: c.necesar },
        c.optiuni.map(([v, t]) => h('option', { value: v, selected: String(v) === String(c.valoare ?? '') }, t)));
      citiri.push(() => [c.nume, control.value]);
    } else if (c.tip === 'bife') {
      const bife = c.optiuni.map(([v, t]) => {
        const casuta = h('input', { type: 'checkbox', value: v, checked: (c.valoare || []).includes(v) });
        return { casuta, el: h('label', { class: 'bifa' }, casuta, t) };
      });
      control = h('div', { class: 'bife' }, bife.map((b) => b.el));
      citiri.push(() => [c.nume, bife.filter((b) => b.casuta.checked).map((b) => b.casuta.value)]);
      return h('fieldset', null, h('legend', null, c.eticheta), control);
    } else if (c.tip === 'bifa') {
      control = h('input', { type: 'checkbox', checked: !!c.valoare });
      citiri.push(() => [c.nume, control.checked]);
      return h('label', { class: 'bifa' }, control, c.eticheta);
    } else if (c.tip === 'arie' || c.tip === 'formule') {
      control = h('textarea', { name: c.nume, rows: c.randuri || 4, required: c.necesar, maxlength: c.maxim }, c.valoare || '');
      citiri.push(() => [c.nume, control.value.trim()]);
    } else {
      control = h('input', { type: 'text', name: c.nume, value: c.valoare || '', required: c.necesar, maxlength: c.maxim });
      citiri.push(() => [c.nume, control.value.trim()]);
    }
    const eticheta = h('label', null, c.eticheta, control, c.ajutor && h('small', null, c.ajutor));
    if (c.tip !== 'formule') return eticheta;
    const vedere = h('div', { class: 'previzualizare' });
    const arata = () => vedere.replaceChildren(textBogat(control.value));
    control.addEventListener('input', arata);
    arata();
    return h('div', null, eticheta,
      h('small', null, 'Formule între $…$ sau $$…$$, **îngroșat**, liste cu „- ”, casete colorate cu „> [verde] Titlu” și apoi „> text”, desen pe axă cu „@ punct -3 A”, „@ distanta -3 0 text”, „@ interval [-1; 4)”. Mai jos vezi cum arată:'), vedere);
  });

  fereastra({ titlu, corp, ok, nota, salveaza: () => salveaza(Object.fromEntries(citiri.map((f) => f()))) });
}
