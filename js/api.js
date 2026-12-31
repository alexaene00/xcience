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

  toatePasii: () => q(sb.from('pasi').select('id, subiect_id, publicat, caiet')),
  pasi: (subiectId) => q(sb.from('pasi').select('*').eq('subiect_id', subiectId).order('pozitie').order('id')),
  salveazaPas: ({ id, ...p }) =>
    q(id ? sb.from('pasi').update(p).eq('id', id).select('id').single()
         : sb.from('pasi').insert(p).select('id').single()),
  stergePas: (id) => q(sb.from('pasi').delete().eq('id', id)),
  // Aprobă (publicat = true) sau retrage în ciornă tot ce e într-o lecție.
  async publicaLectia(subiectId, publicat) {
    await q(sb.from('pasi').update({ publicat }).eq('subiect_id', subiectId));
    await api.publicaAplicatia(subiectId, publicat);
    // Povestea se aprobă odată cu lecția; fără tabel (migrația nerulată) lecția se publică oricum.
    try { await api.publicaMisiunea(subiectId, publicat); } catch (e) { console.warn('Povestea nu a putut fi publicată:', e.message); }
  },

  // „Curiozități”: un text pe lecție; null dacă nu e scris sau nu ai voie să-l vezi.
  aplicatie: (subiectId) => q(sb.from('aplicatii').select('*').eq('subiect_id', subiectId).maybeSingle()),
  salveazaAplicatie: (subiectId, text) =>
    q(sb.from('aplicatii').upsert({ subiect_id: subiectId, text }, { onConflict: 'subiect_id' })),
  publicaAplicatia: (subiectId, publicat) => q(sb.from('aplicatii').update({ publicat }).eq('subiect_id', subiectId)),
  stergeAplicatie: (subiectId) => q(sb.from('aplicatii').delete().eq('subiect_id', subiectId)),
  // Starea „Curiozităților” de la toate lecțiile (doar profesorul le vede pe toate), fără text.
  toateAplicatiile: () => q(sb.from('aplicatii').select('subiect_id, publicat')),

  // „Caietul meu”: baza întoarce doar însemnările celui autentificat.
  // Copia textului de la salvare (text_salvat) se citește doar în caiet, nu la fiecare lecție.
  insemnari: (cuCopie = false) => q(sb.from('insemnari')
    .select(cuCopie ? '*' : 'id, pas_id, sectiune, stea, notita, creat_la').order('creat_la')),
  adaugaInsemnare: (rand) => q(sb.from('insemnari').insert(rand).select().single()),
  modificaInsemnare: (id, { stea, notita, text_salvat }) =>
    q(sb.from('insemnari').update({ stea, notita, ...(text_salvat === undefined ? {} : { text_salvat }) })
      .eq('id', id).select().single()),
  actualizeazaCopia: (id, text_salvat) => q(sb.from('insemnari').update({ text_salvat }).eq('id', id)),
  stergeInsemnare: (id) => q(sb.from('insemnari').delete().eq('id', id)),
  pasiDupaId: async (ids) => (ids.length ? q(sb.from('pasi').select('*').in('id', ids)) : []),

  // Agentul elevului (aspect și nume de cod); null dacă nu și l-a ales încă. Baza întoarce doar personajul celui autentificat.
  personaj: (elevId) => q(sb.from('personaje').select('*').eq('elev_id', elevId).maybeSingle()),
  salveazaPersonaj: (elevId, exista, { nume_cod, aspect }) =>
    q(exista ? sb.from('personaje').update({ nume_cod, aspect }).eq('elev_id', elevId)
             : sb.from('personaje').insert({ nume_cod, aspect })),

  // Povestea unei misiuni (lecții): partea întâi (briefing) și partea a doua (epilog). Ca „Curiozități”, e ciornă până o aprobă profesorul.
  // Citirea e îngăduitoare: dacă baza nu are încă tabelul, lecția merge fără poveste.
  async misiune(subiectId) {
    try { return await q(sb.from('misiuni').select('*').eq('subiect_id', subiectId).maybeSingle()); } catch (e) { console.warn('Povestea nu a putut fi citită:', e.message); return null; }
  },
  async toateMisiunile() {
    try { return await q(sb.from('misiuni').select('subiect_id, publicat')); } catch (e) { console.warn('Poveștile nu au putut fi citite:', e.message); return []; }
  },
  salveazaMisiune: (subiectId, { titlu, recapitulare, briefing, epilog }) =>
    q(sb.from('misiuni').upsert({ subiect_id: subiectId, titlu, recapitulare, briefing, epilog }, { onConflict: 'subiect_id' })),
  publicaMisiunea: (subiectId, publicat) => q(sb.from('misiuni').update({ publicat }).eq('subiect_id', subiectId)),
  stergeMisiunea: (subiectId) => q(sb.from('misiuni').delete().eq('subiect_id', subiectId)),

  // Anii (clasele) pe care profesorul i-a notat ca încheiați pentru elev (tabelul `puzzle`, rămas din prima variantă a jocului).
  puzzle: (elevId) => q(sb.from('puzzle').select('*').eq('elev_id', elevId)),

  // Seiful anului: ce se dezvăluie din mister când elevul încheie anul. Ciornă până o aprobă profesorul; elevul o primește doar publicată.
  async finalAn(clasa) {
    try { return await q(sb.from('finaluri_an').select('*').eq('clasa', clasa).maybeSingle()); } catch (e) { console.warn('Dezvăluirea nu a putut fi citită:', e.message); return null; }
  },

  // Ce subiecte sunt deschise fiecărui elev.
  acces: (elevId) => q(sb.from('acces').select('subiect_id').eq('elev_id', elevId)),
  toatAccesul: () => q(sb.from('acces').select('*')),
  deschide: (elevId, subiectIds) => q(sb.from('acces').upsert(
    subiectIds.map((subiect_id) => ({ elev_id: elevId, subiect_id })),
    { onConflict: 'elev_id,subiect_id', ignoreDuplicates: true })),
  inchide: (elevId, subiectIds) => q(sb.from('acces').delete().eq('elev_id', elevId).in('subiect_id', subiectIds)),

  notite: (subiectId) =>q(sb.from('notite').select('*').eq('subiect_id', subiectId).order('creat_la')),
  salveazaNotita: ({ id, ...n }) =>
    q(id ? sb.from('notite').update(n).eq('id', id) : sb.from('notite').insert(n)),
  stergeNotita: (id) => q(sb.from('notite').delete().eq('id', id)),

  progres: (elevId) => q(sb.from('progres').select('*').eq('elev_id', elevId)),
  toatProgresul: () => q(sb.from('progres').select('*')),
  // singur: doar la exercițiile din clasă (scos fără ajutor sau nu).
  bifeaza: (pasId, singur) => q(sb.from('progres').insert(singur === undefined ? { pas_id: pasId } : { pas_id: pasId, singur })),

  // Temele: elevul primește doar ale lui, profesorul pe toate, în ordinea în care au venit.
  teme: () => q(sb.from('teme').select('*').order('trimis_la')),
  trimiteTema: (pasId, raspuns, poze) => q(sb.from('teme').insert({ pas_id: pasId, raspuns, poze })),
  refaTema: (elevId, pasId, raspuns, poze) =>
    q(sb.from('teme').update({ raspuns, poze }).eq('elev_id', elevId).eq('pas_id', pasId)),

  // Pozele stau într-un spațiu privat; se văd prin legături care expiră într-o oră.
  incarcaPoza: (cale, blob) => q(sb.storage.from('teme').upload(cale, blob, { contentType: 'image/jpeg' })),
  async legaturiPoze(cai) {
    if (!cai.length) return new Map();
    const date = await q(sb.storage.from('teme').createSignedUrls(cai, 3600));
    return new Map(date.map((d) => [d.path, d.signedUrl]));
  },
  // Profesorul șterge un pas cu temă: se duc și pozele trimise la el.
  async stergePoze(pasIds) {
    if (!pasIds.length) return;
    const lucrari = await q(sb.from('teme').select('elev_id, pas_id').in('pas_id', pasIds));
    for (const { elev_id, pas_id } of lucrari) {
      const folder = `${elev_id}/${pas_id}`;
      const fisiere = await q(sb.storage.from('teme').list(folder));
      if (fisiere.length) await q(sb.storage.from('teme').remove(fisiere.map((x) => `${folder}/${x.name}`)));
    }
  },
  corecteazaTema: (elevId, pasId, verdict, comentariu = '') =>
    q(sb.from('teme').update({ verdict, comentariu }).eq('elev_id', elevId).eq('pas_id', pasId)),
  // Enunțurile tuturor temelor pe care le poate vedea cel autentificat.
  pasiTeme: () => q(sb.from('pasi').select('*').eq('caiet', 'tema').order('pozitie').order('id')),
  rezolvariTeme: (pasIds) => q(sb.from('rezolvari_teme').select('*').in('pas_id', pasIds)),
  salveazaRezolvareTema: (pasId, text) =>
    q(text ? sb.from('rezolvari_teme').upsert({ pas_id: pasId, text }, { onConflict: 'pas_id' })
           : sb.from('rezolvari_teme').delete().eq('pas_id', pasId)),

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
