// Pornirea aplicației, meniul, navigarea și notificările.
import { api, configurat, sb } from './api.js';
import { h, eroare, mesaj, icon, avatar, gol, logo } from './ui.js';
import { ecranIntrare, ecranAsteptare, ecranNeconfigurat } from './views/intrare.js';
import { ecranPrograma } from './views/programa.js';
import { ecranSubiect } from './views/subiect.js';
import { ecranIntrebari } from './views/intrebari.js';
import { ecranElevi } from './views/elevi.js';
import { ecranTeme } from './views/teme.js';
import { ecranCont } from './views/cont.js';
import { ecranManuale } from './views/manuale.js';
import { ecranCaiet } from './views/caiet.js';
import { ecranPersonaj, amSaritAlegerea } from './views/personaj.js';
import { ecranPuzzle } from './views/puzzle.js';
import { ecranHarta } from './views/harta.js';
import { personajulMeu } from './personaj.js';
import { puneFiligran } from './filigran.js';
import { agent, hud, noutati, sarbatoreste, xpPlutitor, subiectelePentru, puzzleleMele } from './joc.js';
import { butonTema } from './tema.js';
import { personalizeaza } from './poveste.js';

const antet = document.getElementById('antet');
const continut = document.getElementById('continut');

export const stare = { eu: null, agent: null, personaj: null };
export const esteProfesor = () => stare.eu?.rol === 'profesor';

let numarCerere = 0;
let ceas = null;
let cunoscute = null; // întrebările deja văzute, ca să notificăm doar ce e nou

export async function porneste() {
  opresteVerificarea();
  stare.eu = null;
  stare.agent = null;
  stare.personaj = null;
  antet.hidden = true;
  document.body.classList.remove('in-aplicatie');
  puneFiligran(null);
  if (!configurat) return afiseaza(ecranNeconfigurat());
  try {
    const sesiune = await api.sesiune();
    if (!sesiune) return afiseaza(ecranIntrare());
    stare.eu = await api.eu(sesiune.user.id);
    if (!stare.eu) {
      await api.iesire();
      return afiseaza(ecranIntrare());
    }
    if (stare.eu.stare !== 'aprobat') return afiseaza(ecranAsteptare(stare.eu));
    if (!esteProfesor()) {
      stare.personaj = await personajulMeu(stare.eu);
      // Elevul nou își alege întâi agentul (o singură dată; „Mai târziu” îl lasă să intre).
      if (!stare.personaj.exista && !stare.personaj.lipsa && !amSaritAlegerea(stare.eu.id) && !location.hash.replace(/^#\/?/, '')) {
        location.hash = '#/personaj';
      }
    }
    deseneazaAntet();
    await navigheaza();
    await verifica();
    ceas = setInterval(verifica, 30_000);
  } catch (e) {
    eroare(e);
    afiseaza(gol('reincarca', 'Aplicația nu a putut porni.', 'Verifică internetul.',
      h('button', { onclick: porneste }, 'Încearcă din nou')));
  }
}

function afiseaza(nod) {
  continut.replaceChildren(nod);
}

export async function navigheaza() {
  if (!stare.eu || stare.eu.stare !== 'aprobat') return;
  const cerere = ++numarCerere;
  const [ruta = '', id, caiet] = location.hash.replace(/^#\/?/, '').split('/');
  for (const a of antet.querySelectorAll('a[data-ruta]')) {
    const activ = a.dataset.ruta === (['subiect', 'harta'].includes(ruta) ? '' : ruta);
    a.classList.toggle('activ', activ);
    if (activ) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  // Lecțiile și răspunsurile poartă numele elevului care le vede.
  puneFiligran(!esteProfesor() && ['subiect', 'intrebari', 'caiet'].includes(ruta) ? stare.eu : null);
  try {
    let nod;
    if (ruta === 'subiect' && id) nod = await ecranSubiect(id, caiet);
    else if (ruta === 'teme') nod = await ecranTeme();
    else if (ruta === 'caiet') nod = await ecranCaiet();
    else if (ruta === 'intrebari') nod = await ecranIntrebari();
    else if (ruta === 'elevi' && esteProfesor()) nod = await ecranElevi();
    else if (ruta === 'manuale' && esteProfesor()) nod = ecranManuale();
    else if (ruta === 'cont') nod = await ecranCont();
    else if (ruta === 'personaj') nod = await ecranPersonaj();
    else if (ruta === 'puzzle' && !esteProfesor()) nod = await ecranPuzzle(id);
    // Baza: la profesor programa, la elev harta anului (#/harta/<clasa> e aceeași pagină, pe alt an).
    else nod = esteProfesor() ? await ecranPrograma() : await ecranHarta(ruta === 'harta' ? id : '');
    // Dacă între timp utilizatorul a mers în altă parte, nu mai desenăm.
    if (cerere === numarCerere) afiseaza(nod);
  } catch (e) {
    eroare(e);
    if (cerere === numarCerere) afiseaza(gol('reincarca', 'Nu am putut încărca pagina.'));
  }
}

// Redesenează ecranul curent fără să sară la începutul paginii.
export async function reimprospateaza() {
  const y = window.scrollY;
  await navigheaza();
  window.scrollTo(0, y);
  await verifica();
}

function deseneazaAntet() {
  const link = (ruta, pictograma, text, insigna) =>
    h('a', { href: `#/${ruta}`, 'data-ruta': ruta },
      pictograma, h('span', { class: 'nume-link' }, text),
      insigna && h('span', { class: 'insigna', id: insigna, hidden: true }));
  const cont = link('cont', avatar(stare.eu.nume, 'mic'), stare.eu.nume.trim());
  cont.classList.add('link-cont');
  antet.replaceChildren(
    h('a', { class: 'logo', href: '#/', 'aria-label': 'Heptagon Unit, prima pagină' }, logo()),
    // gradul și XP-ul elevului; se completează în verifica()
    ...(esteProfesor() ? [] : [h('div', { id: 'hud-loc', class: 'hud-loc' })]),
    h('nav', { 'aria-label': 'Meniu' },
      esteProfesor() ? link('', icon('carte'), 'Programa') : link('', icon('baza'), 'Baza'),
      link('teme', icon('teme'), 'Teme', 'n-teme'),
      link('caiet', icon('stea'), 'Caietul meu'),
      link('intrebari', icon('chat'), 'Întrebări', 'n-intrebari'),
      esteProfesor() && link('manuale', icon('manuale'), 'Materiale'),
      esteProfesor() && link('elevi', icon('elevi'), 'Elevi', 'n-elevi'),
      cont),
    butonTema());
  antet.hidden = false;
  document.body.classList.add('in-aplicatie');
}

function insigna(id, numar) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = numar;
  el.hidden = !numar;
}

// Profesor: întrebări fără răspuns, teme de corectat, conturi de aprobat.
// Elev: răspunsuri necitite și teme de făcut.
export async function verifica() {
  if (!stare.eu || stare.eu.stare !== 'aprobat') return;
  try {
    const [intrebari, teme] = await Promise.all([api.intrebari(), api.teme()]);
    if (esteProfesor()) {
      const noi = intrebari.filter((i) => !i.raspuns);
      const elevi = await api.elevi();
      const deCorectat = teme.filter((t) => !t.verdict).length;
      insigna('n-intrebari', noi.length);
      insigna('n-teme', deCorectat);
      insigna('n-elevi', elevi.filter((e) => e.stare === 'asteptare').length);
      document.title = noi.length + deCorectat ? `(${noi.length + deCorectat}) Heptagon Unit` : 'Heptagon Unit';
      if (cunoscute) for (const i of noi.filter((x) => !cunoscute.has(x.id))) anunta(i);
      cunoscute = new Set(intrebari.map((i) => i.id));
    } else {
      const necitite = intrebari.filter((i) => i.raspuns && !i.citit_de_elev).length;
      insigna('n-intrebari', necitite);
      const facute = new Set(teme.filter((t) => t.verdict !== 'refacut').map((t) => t.pas_id));
      const pasi = await api.toatePasii();
      insigna('n-teme', pasi.filter((p) => p.caiet === 'tema' && p.publicat && !facute.has(p.id)).length);
      document.title = necitite ? `(${necitite}) Heptagon Unit` : 'Heptagon Unit';
      await actualizeazaAgentul(pasi, teme, intrebari);
    }
  } catch (e) {
    console.warn('Verificarea întrebărilor a eșuat:', e.message);
  }
}

// Gradul, XP-ul și medaliile elevului. Ce e nou față de data trecută se sărbătorește (fără să blocheze pagina).
let sarbatori = Promise.resolve();

// Agentul, gradul și XP-ul din meniu; se redesenează când se schimbă ceva din ele.
export function deseneazaHud() {
  if (stare.agent) document.getElementById('hud-loc')?.replaceChildren(hud(stare.agent, stare.personaj));
}

// Titlul misiunii și, dacă profesorul a scris povestea și a aprobat-o, raportul ei final.
const infoMisiune = async (id) => ({
  titlu: (await api.subiect(id))?.titlu ?? 'Misiune',
  epilog: personalizeaza((await api.misiune(id))?.epilog ?? '', stare.eu),
});

async function actualizeazaAgentul(pasi, teme, intrebari) {
  const [progres, subiecte, puzzle] = await Promise.all([api.progres(stare.eu.id), subiectelePentru(stare.eu), puzzleleMele(stare.eu.id)]);
  const a = agent({ pasi: pasi.filter((p) => p.publicat), progres, teme, intrebari, subiecte, puzzle, clasa: stare.eu.clasa || 9 });
  const inainte = stare.agent;
  stare.agent = a;
  deseneazaHud();
  if (inainte && a.xp > inainte.xp) xpPlutitor(a.xp - inainte.xp);
  const noi = noutati(stare.eu.id, a);
  if (noi.length) sarbatori = sarbatori.then(() => sarbatoreste(noi, a, infoMisiune)).catch(eroare);
}

function anunta(i) {
  const titlu = `Întrebare de la ${i.utilizatori?.nume ?? 'un elev'}`;
  const corp = `${i.subiecte?.titlu ?? ''}\n${i.text.slice(0, 140)}`;
  mesaj(`${titlu}: ${i.subiecte?.titlu ?? ''}`);
  if ('Notification' in window && Notification.permission === 'granted') {
    const n = new Notification(titlu, { body: corp, tag: i.id });
    n.onclick = () => { window.focus(); location.hash = '#/intrebari'; };
  }
}

function opresteVerificarea() {
  clearInterval(ceas);
  ceas = null;
  cunoscute = null;
  document.title = 'Heptagon Unit';
}

window.addEventListener('hashchange', () => { window.scrollTo(0, 0); navigheaza(); });
sb?.auth.onAuthStateChange((eveniment) => {
  if (eveniment === 'SIGNED_OUT' && stare.eu) { location.hash = ''; porneste(); }
});

porneste();
