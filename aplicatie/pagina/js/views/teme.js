// Temele: elevul le trimite, profesorul le corectează.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, textBogat, data, icon, avatar, gol, CLASE, PROFILURI_SCURT } from '../ui.js';
import { stare, esteProfesor, reimprospateaza } from '../app.js';

export const rezolvare = (text) => (text
  ? h('details', null, h('summary', null, icon('ochi'), 'Rezolvarea'), textBogat(text))
  : null);

export function semnTema(t) {
  if (!t) return h('span', { class: 'eticheta accent' }, 'de făcut');
  if (t.verdict === 'corect') return h('span', { class: 'eticheta gata' }, 'corectă ✓');
  if (t.verdict === 'refacut') return h('span', { class: 'eticheta asteapta' }, 'de refăcut');
  return h('span', { class: 'eticheta bac' }, 'trimisă, așteaptă corectarea');
}

// O temă, cum o vede elevul în lecție: enunțul, răspunsul lui și ce a zis profesorul.
export function temaElev(pas, t, solutie, intreaba) {
  const casuta = h('textarea', {
    rows: 3, maxlength: 4000, required: true, placeholder: 'Rezultatul și, pe scurt, cum ai ajuns la el…',
  }, t?.raspuns || '');
  const formularRaspuns = h('form', {
    onsubmit: actiune(async () => {
      const text = casuta.value.trim();
      if (!text) return;
      if (t) await api.refaTema(stare.eu.id, pas.id, text);
      else await api.trimiteTema(pas.id, text);
      mesaj('Tema a fost trimisă.');
      await reimprospateaza();
    }),
  },
    h('label', null, 'Răspunsul tău', casuta),
    h('small', null, 'Calculele le poți face pe hârtie. Formule între semne de dolar, de exemplu $x^2$.'),
    h('div', { class: 'butoane' }, h('button', { type: 'submit' }, icon('bifat'), t ? 'Trimite din nou' : 'Trimite tema')));

  const cadru = h('div', null, (!t || t.verdict === 'refacut') && formularRaspuns);

  return h('div', { class: 'card tema' },
    semnTema(t),
    h('h3', null, pas.titlu),
    textBogat(pas.continut),
    t && t.verdict !== 'refacut' && h('div', { class: 'bula' }, h('small', null, 'Răspunsul tău'), textBogat(t.raspuns)),
    t?.comentariu && h('div', { class: 'bula raspuns' }, h('small', null, 'Profesorul'), textBogat(t.comentariu)),
    t?.verdict === 'corect' && rezolvare(solutie),
    cadru,
    h('div', { class: 'butoane' },
      t && !t.verdict && h('button', {
        type: 'button',
        class: 'secundar',
        onclick: (ev) => { cadru.replaceChildren(formularRaspuns); ev.currentTarget.remove(); },
      }, icon('creion'), 'Schimbă răspunsul'),
      h('button', { type: 'button', class: 'secundar', onclick: intreaba }, icon('chat'), 'Întreabă despre această temă')));
}

// Cardul de corectat al profesorului.
function temaDeCorectat(t, pas, subiect, elev, solutie) {
  const nume = elev?.nume ?? 'Elev';
  const noteaza = async (verdict, comentariu, anunt) => {
    await api.corecteazaTema(t.elev_id, t.pas_id, verdict, comentariu);
    mesaj(anunt);
    await reimprospateaza();
  };
  const inapoi = () => formular({
    titlu: `Tema de refăcut: ${nume}`,
    ok: 'Trimite înapoi',
    campuri: [{ nume: 'comentariu', eticheta: 'Ce are de refăcut (poți lăsa gol)', tip: 'formule', randuri: 4, valoare: t.comentariu, maxim: 4000 }],
    salveaza: ({ comentariu }) => noteaza('refacut', comentariu, 'Tema a fost trimisă înapoi.'),
  });

  return h('div', { class: t.verdict ? 'card tema' : 'card tema nou' },
    h('div', { class: 'persoana' },
      avatar(nume),
      h('div', null,
        h('strong', null, nume),
        h('small', null, [elev?.clasa && `clasa ${CLASE[elev.clasa]}`, PROFILURI_SCURT[elev?.profil], data(t.trimis_la)].filter(Boolean).join(' · '))),
      t.verdict && semnTema(t)),
    h('p', { class: 'unde' },
      subiect && h('a', { href: `#/subiect/${subiect.id}/tema` }, `Clasa ${CLASE[subiect.clasa]} › ${subiect.domeniu} › ${subiect.titlu}`)),
    h('h3', null, pas.titlu),
    textBogat(pas.continut),
    h('div', { class: 'bula' }, h('small', null, 'Răspunsul elevului'), textBogat(t.raspuns)),
    t.comentariu && h('div', { class: 'bula raspuns' }, h('small', null, 'Tu'), textBogat(t.comentariu)),
    rezolvare(solutie),
    h('div', { class: 'butoane' },
      t.verdict !== 'corect' && h('button', {
        class: 'aproba',
        onclick: actiune(() => noteaza('corect', '', `Corect. ${nume} vede acum și rezolvarea.`)),
      }, icon('bifat'), 'Corect'),
      h('button', { class: 'secundar', onclick: inapoi }, icon('reincarca'), 'De refăcut')));
}

// Un rând din caietul de teme al elevului: duce la tema din lecție.
function randTema(pas, subiect, t) {
  return h('li', null, h('a', { href: `#/subiect/${pas.subiect_id}/tema` },
    h('span', { class: t?.verdict === 'corect' ? 'semn-rand gata' : 'semn-rand plin' }, icon(t?.verdict === 'corect' ? 'bifat' : 'teme')),
    h('span', { class: 'titlu' }, pas.titlu, h('small', null, subiect ? `${subiect.titlu} · clasa ${CLASE[subiect.clasa]}` : '')),
    h('span', { class: 'etichete' }, semnTema(t)),
    icon('inainte')));
}

const lista = (randuri) => h('div', { class: 'card grup' }, h('ul', { class: 'subiecte' }, randuri));

export async function ecranTeme() {
  const prof = esteProfesor();
  const [pasi, teme, subiecte, elevi] = await Promise.all([
    api.pasiTeme(), api.teme(), api.subiecte(), prof ? api.elevi() : [],
  ]);
  const pas = new Map(pasi.map((p) => [p.id, p]));
  const subiect = new Map(subiecte.map((s) => [s.id, s]));

  if (prof) {
    const trimise = teme.filter((t) => pas.has(t.pas_id));
    const solutii = new Map((trimise.length ? await api.rezolvariTeme([...pas.keys()]) : []).map((r) => [r.pas_id, r.text]));
    const elev = new Map(elevi.map((e) => [e.id, e]));
    const card = (t) => {
      const p = pas.get(t.pas_id);
      return temaDeCorectat(t, p, subiect.get(p.subiect_id), elev.get(t.elev_id), solutii.get(p.id));
    };
    const deCorectat = trimise.filter((t) => !t.verdict);
    const corectate = trimise.filter((t) => t.verdict).reverse();
    return h('div', { class: 'ingust-mediu' },
      h('h1', null, 'Teme'),
      h('h2', null, `De corectat (${deCorectat.length})`),
      deCorectat.length
        ? deCorectat.map(card)
        : h('div', { class: 'card' }, gol('bifat', 'Nimic de corectat', 'Temele trimise de elevi apar aici.')),
      corectate.length > 0 && h('details', { class: 'corectate' },
        h('summary', null, `Corectate (${corectate.length})`),
        corectate.map(card)));
  }

  const lucrare = new Map(teme.map((t) => [t.pas_id, t]));
  const rand = (p) => randTema(p, subiect.get(p.subiect_id), lucrare.get(p.id));
  const deFacut = pasi.filter((p) => !lucrare.has(p.id) || lucrare.get(p.id).verdict === 'refacut')
    // întâi cele de refăcut
    .sort((a, b) => Number(lucrare.has(b.id)) - Number(lucrare.has(a.id)));
  const laCorectat = pasi.filter((p) => lucrare.has(p.id) && !lucrare.get(p.id).verdict);
  const corecte = pasi.filter((p) => lucrare.get(p.id)?.verdict === 'corect');

  return h('div', { class: 'ingust-mediu' },
    h('h1', null, 'Caietul de teme'),
    !pasi.length && h('div', { class: 'card' }, gol('teme', 'Nicio temă deocamdată', 'Când primești teme, le găsești aici.')),
    deFacut.length > 0 && [h('h2', null, `De făcut (${deFacut.length})`), lista(deFacut.map(rand))],
    pasi.length > 0 && !deFacut.length && h('div', { class: 'card' }, gol('bifat', 'Ai făcut toate temele', null)),
    laCorectat.length > 0 && [h('h2', null, `La corectat (${laCorectat.length})`), lista(laCorectat.map(rand))],
    corecte.length > 0 && [h('h2', null, `Corecte (${corecte.length})`), lista(corecte.map(rand))]);
}
