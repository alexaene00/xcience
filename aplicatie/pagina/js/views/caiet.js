// Caietul meu: steluțe și notițe puse la subtitlurile din lecții.
import { api } from '../api.js';
import { h, actiune, formular, textBogat, inLinie, sectiuni, icon, gol, CLASE } from '../ui.js';
import { reimprospateaza } from '../app.js';

// Dacă tabelul nu există încă în baza de date, lecția se vede fără steluțe.
export async function citesteInsemnari() {
  try {
    return await api.insemnari();
  } catch (e) {
    console.warn('Caietul meu nu a putut fi citit:', e.message);
    return null;
  }
}

// Butoanele de lângă un subtitlu și notița de sub el.
function unelte(titluNod, pasId, sectiune, rand, dupaSalvare) {
  const stea = h('button', { type: 'button', class: 'secundar unealta stea' }, icon('stea'));
  const notita = h('button', { type: 'button', class: 'secundar unealta' });
  const text = h('div', { class: 'nota-mea' });

  const deseneaza = () => {
    const pusa = Boolean(rand?.stea);
    stea.classList.toggle('pusa', pusa);
    stea.setAttribute('aria-pressed', pusa);
    stea.title = pusa ? 'Scoate steluța' : 'Pune steluță';
    stea.setAttribute('aria-label', stea.title);
    notita.title = rand?.notita ? 'Modifică notița' : 'Pune o notiță';
    notita.setAttribute('aria-label', notita.title);
    // În casete textul se ascunde și rămâne doar creionul.
    notita.replaceChildren(icon('creion'), h('span', null, rand?.notita ? 'Modifică notița' : 'Notiță'));
    text.replaceChildren(...(rand?.notita ? [textBogat(rand.notita)] : []));
    text.hidden = !rand?.notita;
  };

  // Fără steluță și fără notiță, însemnarea se șterge.
  const salveaza = async (schimbari) => {
    const nou = { stea: rand?.stea ?? false, notita: rand?.notita ?? '', ...schimbari };
    if (!nou.stea && !nou.notita) {
      if (rand) await api.stergeInsemnare(rand.id);
      rand = null;
    } else if (rand) {
      rand = await api.modificaInsemnare(rand.id, nou);
    } else {
      rand = await api.adaugaInsemnare({ pas_id: pasId, sectiune, ...nou });
    }
    deseneaza();
    await dupaSalvare?.();
  };

  stea.addEventListener('click', actiune(() => salveaza({ stea: !rand?.stea })));
  notita.addEventListener('click', () => formular({
    titlu: 'Notița mea',
    campuri: [{ nume: 'notita', eticheta: 'Notița', tip: 'formule', randuri: 5, valoare: rand?.notita, maxim: 4000 }],
    salveaza: ({ notita: scris }) => salveaza({ notita: scris }),
  }));

  deseneaza();
  titluNod.append(h('span', { class: 'unelte' }, stea, notita));
  titluNod.after(text);
}

// Subtitlul la care să sară lecția, după o apăsare în caiet.
let tinta = null;

// Pune butoanele la toate subtitlurile dintr-un text de lecție.
export function cuInsemnari(nod, pasId, insemnari, dupaSalvare) {
  for (const titlu of nod.querySelectorAll('h4.grup, .caseta > h5')) {
    const sectiune = titlu.dataset.titlu;
    if (tinta?.pasId === pasId && tinta.sectiune === sectiune) {
      tinta = null;
      // lecția intră în pagină abia după ce e construită toată
      setTimeout(() => titlu.scrollIntoView({ block: 'start' }), 50);
    }
    if (!insemnari) continue;
    const rand = insemnari.find((x) => x.pas_id === pasId && x.sectiune === sectiune);
    unelte(titlu, pasId, sectiune, rand, dupaSalvare);
  }
  return nod;
}

export async function ecranCaiet() {
  const insemnari = await api.insemnari();
  const [pasi, subiecte] = await Promise.all([
    api.pasiDupaId([...new Set(insemnari.map((x) => x.pas_id))]),
    api.subiecte(),
  ]);
  const pas = new Map(pasi.map((p) => [p.id, p]));

  // O însemnare: subtitlul, ce scrie sub el în lecție și notița.
  const card = (x) => {
    const p = pas.get(x.pas_id);
    const parte = p && sectiuni(p.continut).find((s) => s.titlu === x.sectiune);
    // Apăsarea pe titlu deschide lecția întreagă, la locul de unde e salvat.
    const titlu = h('h4', { class: 'grup' }, p
      ? h('a', {
        href: `#/subiect/${p.subiect_id}/${p.caiet}`,
        onclick: () => { tinta = { pasId: x.pas_id, sectiune: x.sectiune }; },
      }, inLinie(x.sectiune), icon('inainte'))
      : inLinie(x.sectiune));
    const nod = h('div', { class: 'card insemnare' },
      p && h('p', { class: 'unde' },
        h('a', { href: `#/subiect/${p.subiect_id}/${p.caiet}` }, p.titlu)),
      h('div', { class: 'bogat' },
        titlu,
        parte ? textBogat(parte.sursa)
          : h('p', { class: 'discret' }, p ? 'Subtitlul s-a schimbat în lecție.' : 'Lecția nu mai e disponibilă.')));
    // În caiet, butoanele stau doar la subtitlul salvat.
    unelte(titlu, x.pas_id, x.sectiune, x, reimprospateaza);
    return nod;
  };

  // Pe subiecte, în ordinea din programă; în subiect, în ordinea din lecție.
  const loc = (x) => {
    const p = pas.get(x.pas_id);
    const nr = p ? sectiuni(p.continut).findIndex((s) => s.titlu === x.sectiune) : 0;
    return [p?.pozitie ?? 0, nr];
  };
  const ordonate = [...insemnari].sort((a, b) => loc(a)[0] - loc(b)[0] || loc(a)[1] - loc(b)[1]);
  const grupe = subiecte
    .map((s) => [s, ordonate.filter((x) => pas.get(x.pas_id)?.subiect_id === s.id)])
    .filter(([, ale]) => ale.length);
  const ramase = ordonate.filter((x) => !pas.has(x.pas_id));

  return h('div', null,
    h('h1', null, 'Caietul meu'),
    !insemnari.length && h('div', { class: 'card' },
      gol('stea', 'Caietul e gol', 'Într-o lecție, apasă steluța sau „Notiță” de lângă un subtitlu.')),
    grupe.map(([s, ale]) => h('section', null,
      h('h2', null, `${s.titlu} · clasa ${CLASE[s.clasa]}`),
      h('div', { class: 'lista-caiet' }, ale.map(card)))),
    ramase.length > 0 && h('section', null,
      h('h2', null, 'Din lecții care nu mai sunt disponibile'),
      h('div', { class: 'lista-caiet' }, ramase.map(card))));
}
