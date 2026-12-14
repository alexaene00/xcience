// Doar pentru profesor: aprobă conturi, alege ce vede fiecare și cât a lucrat.
import { api } from '../api.js';
import { h, actiune, formular, fereastra, mesaj, data, icon, avatar, gol, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { reimprospateaza } from '../app.js';
import { alegeAccesul } from './acces.js';
import { peSubiect, aduna, mers, calificativ, puncte, nivel, zileLaRand } from '../statistici.js';

function numara(randuri) {
  const n = new Map();
  for (const r of randuri) n.set(r.elev_id, (n.get(r.elev_id) || 0) + 1);
  return n;
}

// Ce a lucrat un elev, din pașii publicați la subiectele deschise lui.
function situatiaElevului(e, { pasi, progres, teme, acces }) {
  const deschise = new Set(acces.filter((a) => a.elev_id === e.id).map((a) => a.subiect_id));
  const bifate = progres.filter((p) => p.elev_id === e.id);
  const trimise = teme.filter((t) => t.elev_id === e.id);
  const situatii = peSubiect(pasi.filter((p) => p.publicat && deschise.has(p.subiect_id)), bifate, trimise);
  return { situatii, suma: aduna(situatii.values()), deschise, zile: zileLaRand(bifate, trimise).zile };
}

async function arataSituatia(e, date) {
  const subiecte = await api.subiecte();
  const { situatii } = situatiaElevului(e, date);
  const randuri = subiecte.filter((s) => situatii.has(s.id)).map((s) => {
    const x = situatii.get(s.id);
    const c = calificativ(x);
    const { facut, total } = mers(x);
    return h('div', { class: 'situatie' },
      h('div', { class: 'situatie-titlu' },
        h('a', { href: `#/subiect/${s.id}`, onclick: (ev) => ev.target.closest('dialog').remove() }, s.titlu),
        c ? h('span', { class: `eticheta ${c.fel}` }, c.text) : h('span', { class: 'eticheta' }, 'fără exerciții încă')),
      h('progress', { max: total || 1, value: facut }),
      h('p', { class: 'caiete-mic' },
        x.teorie.total > 0 && h('span', { class: 'teorie' }, `Teorie ${x.teorie.facut}/${x.teorie.total}`),
        x.clasa.total > 0 && h('span', { class: 'clasa' }, `Exerciții ${x.clasa.facut}/${x.clasa.total}, singur ${x.clasa.singur}`),
        x.tema.total > 0 && h('span', { class: 'tema' },
          [`Teme corecte ${x.tema.corecte}/${x.tema.total}`,
            x.tema.asteapta && `de corectat ${x.tema.asteapta}`,
            x.tema.refacut && `de refăcut ${x.tema.refacut}`].filter(Boolean).join(', '))));
  });
  fereastra({
    titlu: `Situația: ${e.nume}`,
    ok: null,
    corp: randuri.length ? randuri : h('p', { class: 'discret' }, 'Nu are încă nicio lecție deschisă cu pași publicați.'),
  });
}

export async function ecranElevi() {
  const [elevi, progres, intrebari, acces, pasi, teme] = await Promise.all([
    api.elevi(), api.toatProgresul(), api.intrebari(), api.toatAccesul(), api.toatePasii(), api.teme(),
  ]);
  const date = { pasi, progres, teme, acces };
  const puse = numara(intrebari);

  const schimbaStare = (e, stareNoua) => actiune(async () => {
    if (stareNoua === 'blocat' && !confirm(`Oprești accesul pentru ${e.nume}?`)) return;
    await api.modificaElev(e.id, { stare: stareNoua });
    mesaj(stareNoua === 'aprobat' ? `${e.nume} are acum cont activ.` : `Accesul pentru ${e.nume} este oprit.`);
    await reimprospateaza();
    // Contul nou nu vede nicio lecție: se deschide direct alegerea lor.
    if (e.stare === 'asteptare' && stareNoua === 'aprobat') await alegeAccesul(e);
  });

  const editeaza = (e) => formular({
    titlu: 'Datele elevului',
    campuri: [
      { nume: 'nume', eticheta: 'Nume', necesar: true, valoare: e.nume, maxim: 80 },
      { nume: 'clasa', eticheta: 'Clasa', tip: 'select', valoare: e.clasa, optiuni: [['', '–'], ...Object.entries(CLASE).map(([v, t]) => [v, `Clasa ${t}`])] },
      { nume: 'profil', eticheta: 'Profil', tip: 'select', valoare: e.profil, optiuni: [['', '–'], ...Object.entries(PROFILURI)] },
    ],
    salveaza: async (v) => {
      await api.modificaElev(e.id, { nume: v.nume, clasa: v.clasa ? Number(v.clasa) : null, profil: v.profil || null });
      await reimprospateaza();
    },
  });

  const cifra = (numar, text) => h('div', { class: 'cifra' }, h('strong', null, numar), h('span', null, text));

  const statistici = (e) => {
    const { suma, deschise, zile } = situatiaElevului(e, date);
    const n = nivel(puncte(suma));
    const intrebate = puse.get(e.id) || 0;
    return [
      h('div', { class: 'cifre' },
        cifra(n.numar, `nivel · ${n.puncte} puncte`),
        cifra(`${suma.tema.corecte}/${suma.tema.total}`, 'teme corecte'),
        cifra(`${suma.clasa.singur}/${suma.clasa.facut}`, 'exerciții singur')),
      h('p', { class: 'etichete' },
        h('span', { class: 'eticheta' }, deschise.size === 1 ? '1 lecție deblocată' : `${deschise.size} lecții deblocate`),
        h('span', { class: 'eticheta' }, zile === 1 ? '1 zi la rând' : `${zile} zile la rând`),
        h('span', { class: 'eticheta' }, intrebate === 1 ? '1 întrebare' : `${intrebate} întrebări`)),
    ];
  };

  // La un elev aprobat, apăsarea pe nume deschide alegerea lecțiilor.
  const persoana = (e) => {
    const continut = [avatar(e.nume), h('div', null, h('strong', null, e.nume), h('small', null, e.email))];
    if (e.stare !== 'aprobat') return h('div', { class: 'persoana' }, continut);
    return h('button', { type: 'button', class: 'persoana apasabila', title: 'Deblochează lecții', onclick: actiune(() => alegeAccesul(e)) },
      continut, icon('inainte'));
  };

  const card = (e) => h('div',{ class: e.stare === 'asteptare' ? 'card elev deschisa' : 'card elev' },
    persoana(e),
    h('p', { class: 'etichete' },
      e.clasa && h('span', { class: 'eticheta' }, `clasa ${CLASE[e.clasa]}`),
      e.profil && h('span', { class: 'eticheta' }, PROFILURI_SCURT[e.profil]),
      h('span', { class: 'eticheta' }, `cont din ${data(e.creat_la)}`)),
    e.stare === 'aprobat' && statistici(e),
    e.stare === 'asteptare' && h('p', { class: 'discret' }, 'După „Aprobă” alegi ce lecții îi deblochezi.'),
    h('div', { class: 'butoane' },
      e.stare !== 'aprobat' && h('button', { onclick: schimbaStare(e, 'aprobat') }, icon('bifat'), e.stare === 'blocat' ? 'Redă accesul' : 'Aprobă'),
      e.stare === 'aprobat' && h('button', { onclick: actiune(() => alegeAccesul(e)) }, icon('lacat'), 'Deblochează lecții'),
      e.stare === 'aprobat' && h('button', { class: 'secundar', onclick: actiune(() => arataSituatia(e, date)) }, icon('carte'), 'Situația'),
      h('button', { class: 'secundar', onclick: () => editeaza(e) }, icon('creion'), 'Modifică'),
      e.stare === 'asteptare' && h('button', { class: 'pericol', onclick: schimbaStare(e, 'blocat') }, 'Respinge'),
      e.stare === 'aprobat' && h('button', { class: 'pericol', onclick: schimbaStare(e, 'blocat') }, 'Oprește accesul')));

  const grup = (titlu, stareElev) => {
    const ai = elevi.filter((e) => e.stare === stareElev);
    return ai.length ? h('section', null, h('h2', null, `${titlu} (${ai.length})`), h('div', { class: 'grila larga' }, ai.map(card))) : null;
  };

  return h('div', null,
    h('h1', null, 'Elevi'),
    elevi.length === 0 && h('div', { class: 'card' },
      gol('elevi', 'Niciun elev încă', 'Trimite-le linkul aplicației și îi vei vedea aici.')),
    grup('Așteaptă aprobarea', 'asteptare'),
    grup('Cu acces', 'aprobat'),
    grup('Fără acces', 'blocat'));
}
