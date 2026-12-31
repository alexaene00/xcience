// Sezoanele jocului: fiecare clasă (IX–XII) e un an, cu capitolele ei. După fiecare lecție elevul primește o medalie,
// iar când le are pe toate anul se încheie: primește un grad, află o parte din mister (seiful anului) și intră în anul următor.

export const ANI = [9, 10, 11, 12];
// Gradul de la începutul jocului și cele patru primite la sfârșitul fiecărui an: RANGURI[câți ani a încheiat].
export const RANGURI = ['Recrut', 'Detectiv', 'Locotenent', 'Căpitan', 'Comandant'];
export const ROMAN = { 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII' };

// Scena unui an (fundalul hărții): 900 × 600, aceeași proporție pentru toate.
export const imagineAn = (clasa) => `img/puzzle/anul-${clasa - 8}.svg`;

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
