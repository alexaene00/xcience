// Situația unui elev: ce a lucrat în fiecare caiet, puncte, nivel și zile la rând.
// Totul se calculează din pașii pe care îi vede, din ce a bifat și din temele trimise.

export const CAIETE = { teorie: 'Teorie', clasa: 'Exerciții la clasă', tema: 'Teme' };

const gol = () => ({
  teorie: { facut: 0, total: 0 },
  clasa: { facut: 0, singur: 0, total: 0 },
  tema: { corecte: 0, refacut: 0, asteapta: 0, total: 0 },
});

// pasi: cei publicați; progres și teme: ale unui singur elev.
export function peSubiect(pasi, progres, teme) {
  const bifat = new Map(progres.map((p) => [p.pas_id, p]));
  const trimisa = new Map(teme.map((t) => [t.pas_id, t]));
  const rezultat = new Map();
  for (const p of pasi) {
    if (!rezultat.has(p.subiect_id)) rezultat.set(p.subiect_id, gol());
    const c = rezultat.get(p.subiect_id)[p.caiet];
    c.total += 1;
    if (p.caiet === 'tema') {
      const t = trimisa.get(p.id);
      if (t) c[t.verdict === 'corect' ? 'corecte' : t.verdict === 'refacut' ? 'refacut' : 'asteapta'] += 1;
    } else if (bifat.has(p.id)) {
      c.facut += 1;
      if (p.caiet === 'clasa' && bifat.get(p.id).singur) c.singur += 1;
    }
  }
  return rezultat;
}

// Pentru profesor: ce e scris în fiecare filă a unei lecții (cele trei caiete și „Curiozități”),
// cu partea publică și partea în ciornă. pasi: toți, și cei în ciornă; aplicatii: textele „Curiozități”.
const fara = () => ({
  teorie: { publice: 0, ciorne: 0 },
  clasa: { publice: 0, ciorne: 0 },
  tema: { publice: 0, ciorne: 0 },
  folos: null, // null = nescris, apoi 'public' sau 'ciorna'
  poveste: null, // la fel pentru povestea misiunii
});

export const fileGoale = fara;

export function fileScrise(pasi, aplicatii, misiuni = []) {
  const rezultat = new Map();
  const al = (id) => {
    if (!rezultat.has(id)) rezultat.set(id, fara());
    return rezultat.get(id);
  };
  for (const p of pasi) al(p.subiect_id)[p.caiet][p.publicat ? 'publice' : 'ciorne'] += 1;
  for (const a of aplicatii) al(a.subiect_id).folos = a.publicat ? 'public' : 'ciorna';
  for (const m of misiuni) al(m.subiect_id).poveste = m.publicat ? 'public' : 'ciorna';
  return rezultat;
}

// Adună situația mai multor lecții.
export function aduna(situatii) {
  const suma = gol();
  for (const s of situatii) {
    for (const [caiet, valori] of Object.entries(s)) {
      for (const [cheie, n] of Object.entries(valori)) suma[caiet][cheie] += n;
    }
  }
  return suma;
}

export const goala = gol;

// Din câți pași are lecția, câți sunt lucrați. O temă „de refăcut” nu e gata.
export function mers(s) {
  return {
    facut: s.teorie.facut + s.clasa.facut + s.tema.corecte + s.tema.asteapta,
    total: s.teorie.total + s.clasa.total + s.tema.total,
  };
}

// Nivelul la o lecție se judecă doar după exerciții: scoase singur și teme corecte.
export function calificativ(s) {
  const incercate = s.clasa.facut + s.tema.corecte + s.tema.refacut;
  if (!incercate) return null;
  const parte = (s.clasa.singur + s.tema.corecte) / incercate;
  if (parte >= 0.8) return { text: 'stăpânește', alTau: 'stăpânești', fel: 'gata' };
  if (parte >= 0.5) return { text: 'mai are de exersat', alTau: 'mai exersează', fel: 'accent' };
  return { text: 'de insistat', alTau: 'de insistat', fel: 'asteapta' };
}

// Puncte: 5 la teorie, 10 la exercițiu scos singur (5 cu ajutor), 5 la temă trimisă + 15 dacă e corectă.
export function puncte(s) {
  return 5 * s.teorie.facut
    + 10 * s.clasa.singur + 5 * (s.clasa.facut - s.clasa.singur)
    + 5 * (s.tema.asteapta + s.tema.refacut) + 20 * s.tema.corecte;
}

export const PRAGURI = [0, 50, 120, 220, 350, 520, 750, 1050, 1400, 1850];

// Gradele din Heptagon Unit, câte unul pentru fiecare nivel.
export const GRADE = ['Recrut', 'Cadet', 'Agent stagiar', 'Agent', 'Agent special', 'Strateg',
  'Cercetător principal', 'Șef de laborator', 'Maestru', 'Director'];

export function nivel(p) {
  let n = PRAGURI.findLastIndex((prag) => p >= prag) + 1;
  const jos = PRAGURI[n - 1];
  const sus = PRAGURI[n] ?? null;
  return { numar: n, grad: GRADE[n - 1], puncte: p, facut: sus ? p - jos : 1, total: sus ? sus - jos : 1, ramase: sus ? sus - p : 0 };
}

const zi = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// Câte zile la rând a lucrat și dacă a lucrat azi. Ziua de azi încă nelucrată nu rupe șirul.
export function zileLaRand(progres, teme, azi = new Date()) {
  const lucrate = new Set([...progres.map((p) => p.facut_la), ...teme.map((t) => t.trimis_la)]
    .filter(Boolean).map((t) => zi(new Date(t))));
  const d = new Date(azi);
  const lucratAzi = lucrate.has(zi(d));
  if (!lucratAzi) d.setDate(d.getDate() - 1);
  let zile = 0;
  while (lucrate.has(zi(d))) {
    zile += 1;
    d.setDate(d.getDate() - 1);
  }
  return { zile, azi: lucratAzi };
}
