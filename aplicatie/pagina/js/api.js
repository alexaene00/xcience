// Toate discuțiile cu baza de date. Drepturile le verifică serverul (RLS),
// nu codul de aici.
import { config } from './config.js';

export const configurat = Boolean(config.url && config.cheie);
export const sb = configurat ? window.supabase.createClient(config.url, config.cheie) : null;

const TRADUCERI = [
  [/invalid login credentials/i, 'Email sau parolă greșite.'],
  [/already (been )?registered/i, 'Există deja un cont cu acest email.'],
  [/password should be at least/i, 'Parola trebuie să aibă cel puțin 8 caractere.'],
  [/should be different from the old/i, 'Parola nouă trebuie să fie diferită de cea veche.'],
  [/email not confirmed/i, 'Emailul nu este confirmat încă.'],
  [/rate limit/i, 'Prea multe încercări. Așteaptă câteva minute.'],
  [/failed to fetch|networkerror|load failed/i, 'Nu pot ajunge la server. Verifică internetul și încearcă din nou.'],
  [/row-level security|permission denied/i, 'Nu ai dreptul pentru această acțiune.'],
];

function rezultat({ data, error }) {
  if (!error) return data;
  const gasit = TRADUCERI.find(([tipar]) => tipar.test(error.message));
  throw new Error(gasit ? gasit[1] : error.message);
}

const q = async (cerere) => rezultat(await cerere);

export const api = {
  async sesiune() {
    return rezultat(await sb.auth.getSession()).session;
  },
  intra: (email, parola) => q(sb.auth.signInWithPassword({ email, password: parola })),
  inregistreaza: ({ nume, email, parola, profil, clasa }) =>
    q(sb.auth.signUp({ email, password: parola, options: { data: { nume, profil, clasa: String(clasa) } } })),
  iesire: () => sb.auth.signOut(),
  schimbaParola: (parola) => q(sb.auth.updateUser({ password: parola })),

  eu: (id) => q(sb.from('utilizatori').select('*').eq('id', id).maybeSingle()),
  elevi: () => q(sb.from('utilizatori').select('*').eq('rol', 'elev').order('creat_la', { ascending: false })),
  modificaElev: (id, schimbari) => q(sb.from('utilizatori').update(schimbari).eq('id', id)),

  subiecte: () => q(sb.from('subiecte').select('*').order('clasa').order('pozitie')),
  subiect: (id) => q(sb.from('subiecte').select('*').eq('id', id).maybeSingle()),
  salveazaSubiect: ({ id, ...s }) =>
    q(id ? sb.from('subiecte').update(s).eq('id', id).select().single()
         : sb.from('subiecte').insert(s).select().single()),
  stergeSubiect: (id) => q(sb.from('subiecte').delete().eq('id', id)),

  toatePasii: () => q(sb.from('pasi').select('id, subiect_id, publicat')),
  pasi: (subiectId) => q(sb.from('pasi').select('*').eq('subiect_id', subiectId).order('pozitie').order('id')),
  salveazaPas: ({ id, ...p }) =>
    q(id ? sb.from('pasi').update(p).eq('id', id) : sb.from('pasi').insert(p)),
  stergePas: (id) => q(sb.from('pasi').delete().eq('id', id)),
  // Aprobă (publicat = true) sau retrage în ciornă toți pașii unui subiect.
  publicaLectia: (subiectId, publicat) => q(sb.from('pasi').update({ publicat }).eq('subiect_id', subiectId)),

  // Ce subiecte sunt deschise fiecărui elev.
  acces: (elevId) => q(sb.from('acces').select('subiect_id').eq('elev_id', elevId)),
  toatAccesul: () => q(sb.from('acces').select('elev_id')),
  accesSubiect: (subiectId) => q(sb.from('acces').select('elev_id').eq('subiect_id', subiectId)),
  deschide: (elevId, subiectIds) => q(sb.from('acces').upsert(
    subiectIds.map((subiect_id) => ({ elev_id: elevId, subiect_id })),
    { onConflict: 'elev_id,subiect_id', ignoreDuplicates: true })),
  inchide: (elevId, subiectIds) => q(sb.from('acces').delete().eq('elev_id', elevId).in('subiect_id', subiectIds)),

  notite: (subiectId) =>q(sb.from('notite').select('*').eq('subiect_id', subiectId).order('creat_la')),
  salveazaNotita: ({ id, ...n }) =>
    q(id ? sb.from('notite').update(n).eq('id', id) : sb.from('notite').insert(n)),
  stergeNotita: (id) => q(sb.from('notite').delete().eq('id', id)),

  progres: (elevId) => q(sb.from('progres').select('pas_id').eq('elev_id', elevId)),
  toatProgresul: () => q(sb.from('progres').select('elev_id')),
  bifeaza: (pasId) => q(sb.from('progres').insert({ pas_id: pasId })),
  debifeaza: (elevId, pasIds) => q(sb.from('progres').delete().eq('elev_id', elevId).in('pas_id', pasIds)),

  intrebari({ subiectId } = {}) {
    let cerere = sb.from('intrebari')
      .select('*, utilizatori(nume, email, profil, clasa), subiecte(titlu, clasa, domeniu), pasi(titlu)')
      .order('creat_la', { ascending: false });
    if (subiectId) cerere = cerere.eq('subiect_id', subiectId);
    return q(cerere);
  },
  intreaba: ({ subiectId, pasId, text }) =>
    q(sb.from('intrebari').insert({ subiect_id: subiectId, pas_id: pasId || null, text })),
  raspunde: (id, raspuns) => q(sb.from('intrebari').update({ raspuns }).eq('id', id)),
  stergeIntrebare: (id) => q(sb.from('intrebari').delete().eq('id', id)),
  marcheazaCitite: (subiectId) => q(sb.rpc('marcheaza_citite', { p_subiect: subiectId || null })),
};
