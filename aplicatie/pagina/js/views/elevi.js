// Doar pentru profesor: aprobă conturi, alege ce vede fiecare și cât a lucrat.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, data, icon, avatar, gol, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { reimprospateaza } from '../app.js';
import { alegeAccesul } from './acces.js';

function numara(randuri) {
  const n = new Map();
  for (const r of randuri) n.set(r.elev_id, (n.get(r.elev_id) || 0) + 1);
  return n;
}

export async function ecranElevi() {
  const [elevi, progres, intrebari, acces] = await Promise.all([
    api.elevi(), api.toatProgresul(), api.intrebari(), api.toatAccesul(),
  ]);
  const pasi = numara(progres);
  const puse = numara(intrebari);
  const deschise = numara(acces);

  const schimbaStare = (e, stareNoua) => actiune(async () => {
    if (stareNoua === 'blocat' && !confirm(`Oprești accesul pentru ${e.nume}?`)) return;
    await api.modificaElev(e.id, { stare: stareNoua });
    mesaj(stareNoua === 'aprobat' ? `${e.nume} are acum cont activ.` : `Accesul pentru ${e.nume} este oprit.`);
    await reimprospateaza();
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

  const card = (e) => h('div', { class: e.stare === 'asteptare' ? 'card elev deschisa' : 'card elev' },
    h('div', { class: 'persoana' },
      avatar(e.nume),
      h('div', null, h('strong', null, e.nume), h('small', null, e.email))),
    h('p', { class: 'etichete' },
      e.clasa && h('span', { class: 'eticheta' }, `clasa ${CLASE[e.clasa]}`),
      e.profil && h('span', { class: 'eticheta' }, PROFILURI_SCURT[e.profil]),
      h('span', { class: 'eticheta' }, `cont din ${data(e.creat_la)}`)),
    e.stare === 'aprobat' && h('div', { class: 'cifre' },
      cifra(deschise.get(e.id) || 0, 'subiecte deschise'),
      cifra(pasi.get(e.id) || 0, 'pași făcuți'),
      cifra(puse.get(e.id) || 0, 'întrebări')),
    h('div', { class: 'butoane' },
      e.stare !== 'aprobat' && h('button', { onclick: schimbaStare(e, 'aprobat') }, icon('bifat'), e.stare === 'blocat' ? 'Redă accesul' : 'Aprobă'),
      e.stare === 'aprobat' && h('button', { onclick: actiune(() => alegeAccesul(e)) }, icon('ochi'), 'Ce vede'),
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
