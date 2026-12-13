// Fereastra „Ce vede”: profesorul bifează subiectele deschise unui elev.
import { api } from '../api.js';
import { h, fereastra, mesaj, CLASE, PROFILURI_SCURT } from '../ui.js';
import { reimprospateaza } from '../app.js';

export async function alegeAccesul(elev) {
  const [subiecte, acces, pasi] = await Promise.all([api.subiecte(), api.acces(elev.id), api.toatePasii()]);
  const inainte = new Set(acces.map((a) => a.subiect_id));
  const cuLectie = new Set(pasi.filter((p) => p.publicat).map((p) => p.subiect_id));
  const cuCiorne = new Set(pasi.filter((p) => !p.publicat).map((p) => p.subiect_id));
  const casute = new Map(); // id subiect -> căsuța lui
  const totaluri = []; // bifele „tot capitolul”

  const numar = h('span', { class: 'discret numarator' });
  const recalculeaza = () => {
    const n = [...casute.values()].filter((c) => c.checked).length;
    numar.textContent = n === 1 ? '1 subiect deschis' : `${n} subiecte deschise`;
    for (const { tot, ale } of totaluri) {
      tot.checked = ale.every((c) => c.checked);
      tot.indeterminate = !tot.checked && ale.some((c) => c.checked);
    }
  };

  // Subiectele de la profilul elevului, plus orice e deja deschis din alt profil.
  const potrivite = subiecte.filter((s) => !elev.profil || s.profiluri.includes(elev.profil) || inainte.has(s.id));

  const corp = Object.keys(CLASE).map(Number).map((clasa) => {
    const aleClasei = potrivite.filter((s) => s.clasa === clasa);
    if (!aleClasei.length) return null;
    const domenii = [...new Set(aleClasei.map((s) => s.domeniu))];
    const deschisaDinStart = clasa === elev.clasa || aleClasei.some((s) => inainte.has(s.id));

    return h('details', { class: 'clasa-acces', open: deschisaDinStart },
      h('summary', null, `Clasa ${CLASE[clasa]}`),
      domenii.map((domeniu) => {
        const ale = [];
        const randuri = aleClasei.filter((s) => s.domeniu === domeniu).map((s) => {
          const casuta = h('input', { type: 'checkbox', checked: inainte.has(s.id), onchange: recalculeaza });
          casute.set(s.id, casuta);
          ale.push(casuta);
          return h('label', { class: 'bifa rand' }, casuta, h('span', null, s.titlu),
            cuLectie.has(s.id) && h('span', { class: 'eticheta accent' }, 'lecție'),
            cuCiorne.has(s.id) && h('span', { class: 'eticheta ciorna' }, 'ciornă'));
        });
        const tot = h('input', {
          type: 'checkbox',
          onchange: () => { for (const c of ale) c.checked = tot.checked; recalculeaza(); },
        });
        totaluri.push({ tot, ale });
        return h('div', { class: 'capitol' }, h('label', { class: 'bifa cap' }, tot, `${domeniu}: tot capitolul`), randuri);
      }));
  });

  recalculeaza();
  fereastra({
    titlu: `Ce vede ${elev.nume}`,
    corp: [
      h('p', { class: 'discret' },
        elev.profil ? `Subiectele de la profilul ${PROFILURI_SCURT[elev.profil]}. ` : '',
        'Elevul vede pașii și temele publicate doar la ce bifezi aici.'),
      corp,
    ],
    nota: numar,
    salveaza: async () => {
      const acum = [...casute].filter(([, c]) => c.checked).map(([id]) => id);
      const adaugate = acum.filter((id) => !inainte.has(id));
      const scoase = [...inainte].filter((id) => casute.has(id) && !casute.get(id).checked);
      if (adaugate.length) await api.deschide(elev.id, adaugate);
      if (scoase.length) await api.inchide(elev.id, scoase);
      mesaj(`Salvat. ${elev.nume} vede acum ${acum.length} ${acum.length === 1 ? 'subiect' : 'subiecte'}.`);
      await reimprospateaza();
    },
  });
}
