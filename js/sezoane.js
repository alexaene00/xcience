// Sezoanele jocului: fiecare clasă (IX–XII) e un an, cu capitolele ei. După fiecare lecție elevul primește o medalie,
// iar după fiecare capitol o piesă de puzzle; la sfârșitul anului pune piesele în ordine, primește un grad și intră în anul următor.

export const ANI = [9, 10, 11, 12];
// Gradul de la începutul jocului și cele patru primite la sfârșitul fiecărui an: RANGURI[câți ani a încheiat].
export const RANGURI = ['Recrut', 'Detectiv', 'Locotenent', 'Căpitan', 'Comandant'];
export const ROMAN = { 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII' };

// Imaginea puzzle-ului unui an: 900 × 600, aceeași proporție pentru toate.
export const imagineAn = (clasa) => `img/puzzle/anul-${clasa - 8}.svg`;
export const LATIME = 900;
export const INALTIME = 600;

// Un capitol are cel mult atâtea misiuni; un domeniu mai lung se împarte în părți egale, ca recompensele să vină des.
const MAX_PARTE = 4;

// subiecte: ale profilului elevului, în ordinea programei. Întoarce clasa -> lista capitolelor ei.
// Un capitol e un domeniu al programei (Algebră, Funcții...) sau o parte dintr-un domeniu lung.
export function capitole(subiecte) {
  const pe = new Map();
  for (const s of subiecte) {
    if (!pe.has(s.clasa)) pe.set(s.clasa, new Map());
    const domenii = pe.get(s.clasa);
    if (!domenii.has(s.domeniu)) domenii.set(s.domeniu, []);
    domenii.get(s.domeniu).push(s.id);
  }
  const rezultat = new Map();
  for (const [clasa, domenii] of pe) {
    const lista = [];
    for (const [domeniu, ids] of domenii) {
      const parti = Math.ceil(ids.length / MAX_PARTE);
      const baza = Math.floor(ids.length / parti);
      const plus = ids.length % parti;
      let de = 0;
      for (let p = 0; p < parti; p += 1) {
        const n = baza + (p < plus ? 1 : 0);
        lista.push({
          cheie: `${clasa}|${domeniu}|${p + 1}`, clasa, domeniu, parte: p + 1, parti,
          titlu: parti > 1 ? `${domeniu} (${p + 1}/${parti})` : domeniu,
          ids: ids.slice(de, de + n),
        });
        de += n;
      }
    }
    lista.forEach((c, i) => { c.nr = i; });
    rezultat.set(clasa, lista);
  }
  return rezultat;
}

// Cum se așază cele n piese ale unui puzzle, pe o imagine de 3:2: coloane și rânduri, cu cât mai puține locuri goale.
// Locurile rămase (ultimele din ultimul rând) au imaginea deja pusă, ca să fie imaginea întreagă.
export function asezare(n) {
  let cel = null;
  for (let rand = 1; rand <= 4; rand += 1) {
    const col = Math.ceil(n / rand);
    const scor = (rand * col - n) * 2 + Math.abs(col / rand - 1.5);
    if (!cel || scor < cel.scor) cel = { rand, col, scor };
  }
  return { coloane: cel.col, randuri: cel.rand, fixe: cel.rand * cel.col - n };
}

// Amestecă piesele la fel de fiecare dată pentru același elev și același an (să nu se schimbe la reîncărcarea paginii),
// și niciodată în ordinea corectă. Întoarce ordine[loc] = piesa care stă acum în acel loc.
export function amestecata(seminta, n) {
  let x = 17;
  for (const ch of String(seminta)) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
  const urmatorul = (m) => { x = (x * 1103515245 + 12345) >>> 0; return (x >>> 8) % m; };
  const ordine = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return ordine;
  do {
    for (let i = n - 1; i > 0; i -= 1) {
      const j = urmatorul(i + 1);
      [ordine[i], ordine[j]] = [ordine[j], ordine[i]];
    }
  } while (ordine.every((v, i) => v === i));
  return ordine;
}

export const estePusaCorect = (ordine) => ordine.every((v, i) => v === i);
