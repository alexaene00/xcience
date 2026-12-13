// Unelte mici pentru construit pagina. Textul scris de oameni ajunge în pagină
// doar ca text (niciodată ca HTML), ca să nu poată rula cod.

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

// ---------------------------------------------------------------- text cu formule

// Acceptă: paragrafe, liste cu "- " sau "1. ", **îngroșat**, $formulă$ și $$formulă$$.
export function textBogat(sursa) {
  const radacina = h('div', { class: 'bogat' });
  for (const bloc of String(sursa || '').replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    if (!bloc.trim()) continue;
    const linii = bloc.split('\n');
    const marcat = /^\s*-\s+/;
    const numerotat = /^\s*\d+[.)]\s+/;
    if (linii.every((l) => marcat.test(l))) {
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
  for (const b of bucati) {
    if (!b) continue;
    if (b.startsWith('$$') && b.endsWith('$$') && b.length > 4) noduri.push(formula(b.slice(2, -2), true));
    else if (b.startsWith('$') && b.endsWith('$') && b.length > 2) noduri.push(formula(b.slice(1, -1), false));
    else if (b.startsWith('**') && b.endsWith('**') && b.length > 4) noduri.push(h('strong', null, inLinie(b.slice(2, -2))));
    else {
      b.split('\n').forEach((linie, i) => {
        if (i) noduri.push(h('br'));
        noduri.push(document.createTextNode(linie));
      });
    }
  }
  return noduri;
}

function formula(tex, bloc) {
  const el = h(bloc ? 'div' : 'span', { class: bloc ? 'formula-bloc' : 'formula' });
  if (window.katex) {
    window.katex.render(tex, el, { displayMode: bloc, throwOnError: false, maxSize: 20, maxExpand: 200 });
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

// Fereastră cu un formular. campuri: { nume, eticheta, tip, valoare, optiuni, necesar, ajutor }
// tip: text | arie | formule | select | bife | bifa. "salveaza" primește valorile.
export function formular({ titlu, campuri, ok = 'Salvează', salveaza }) {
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
      h('small', null, 'Formule între $…$ sau $$…$$, **îngroșat**, liste cu „- ”. Mai jos vezi cum arată:'), vedere);
  });

  const fereastra = h('dialog', { class: 'fereastra' });
  const inchide = () => { fereastra.close(); fereastra.remove(); };
  fereastra.append(h('form', {
    onsubmit: actiune(async () => {
      await salveaza(Object.fromEntries(citiri.map((f) => f())));
      inchide();
    }),
  },
    h('h2', null, titlu),
    corp,
    h('div', { class: 'butoane' },
      h('button', { type: 'submit' }, ok),
      h('button', { type: 'button', class: 'secundar', onclick: inchide }, 'Renunță'))));
  fereastra.addEventListener('cancel', () => fereastra.remove());
  document.body.append(fereastra);
  fereastra.showModal();
}
