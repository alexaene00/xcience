// Doar pentru profesor: aprobă conturi și vede cât a lucrat fiecare.
import { api } from '../api.js';
import { h, actiune, formular, mesaj, data, CLASE, PROFILURI, PROFILURI_SCURT } from '../ui.js';
import { reimprospateaza } from '../app.js';

function numara(randuri) {
  const n = new Map();
  for (const r of randuri) n.set(r.elev_id, (n.get(r.elev_id) || 0) + 1);
  return n;
}

export async function ecranElevi() {
  const [elevi, progres, intrebari] = await Promise.all([api.elevi(), api.toatProgresul(), api.intrebari()]);
  const pasi = numara(progres);
  const puse = numara(intrebari);

  const schimbaStare = (e, stareNoua) => actiune(async () => {
    if (stareNoua === 'blocat' && !confirm(`Oprești accesul pentru ${e.nume}?`)) return;
    await api.modificaElev(e.id, { stare: stareNoua });
    mesaj(stareNoua === 'aprobat' ? `${e.nume} are acum acces.` : `Accesul pentru ${e.nume} este oprit.`);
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

  const card = (e) => h('div', { class: e.stare === 'asteptare' ? 'card deschisa' : 'card' },
    h('h3', null, e.nume),
    h('p', { class: 'discret' },
      [e.email, e.clasa && `clasa ${CLASE[e.clasa]}`, PROFILURI_SCURT[e.profil], `cont din ${data(e.creat_la)}`]
        .filter(Boolean).join(' · ')),
    e.stare === 'aprobat' && h('p', null, `Pași terminați: ${pasi.get(e.id) || 0} · Întrebări puse: ${puse.get(e.id) || 0}`),
    h('div', { class: 'butoane' },
      e.stare !== 'aprobat' && h('button', { onclick: schimbaStare(e, 'aprobat') }, e.stare === 'blocat' ? 'Redă accesul' : 'Aprobă'),
      e.stare === 'asteptare' && h('button', { class: 'pericol', onclick: schimbaStare(e, 'blocat') }, 'Respinge'),
      e.stare === 'aprobat' && h('button', { class: 'pericol', onclick: schimbaStare(e, 'blocat') }, 'Oprește accesul'),
      h('button', { class: 'secundar', onclick: () => editeaza(e) }, 'Modifică')));

  const grup = (titlu, stareElev) => {
    const ai = elevi.filter((e) => e.stare === stareElev);
    return ai.length ? h('section', null, h('h2', null, `${titlu} (${ai.length})`), ai.map(card)) : null;
  };

  return h('div', null,
    h('h1', null, 'Elevi'),
    elevi.length === 0 && h('p', { class: 'discret' }, 'Niciun elev încă. Trimite-le linkul aplicației și îi vei vedea aici.'),
    grup('Așteaptă aprobarea', 'asteptare'),
    grup('Cu acces', 'aprobat'),
    grup('Fără acces', 'blocat'));
}
