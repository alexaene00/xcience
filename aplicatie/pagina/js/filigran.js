// Numele și emailul elevului, repetate peste pagină, ca o captură să spună a cui e.
// Descurajează distribuirea; cine se pricepe la browser îl poate scoate.

const scapa = (t) => String(t).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

// elev = null îl scoate.
export function puneFiligran(elev) {
  document.body.classList.toggle('cu-filigran', Boolean(elev));
  if (!elev) return;
  const rand = (y, text) =>
    `<text x="210" y="${y}" text-anchor="middle" transform="rotate(-24 210 120)">${scapa(text)}</text>`;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240">'
    + '<g font-family="sans-serif" font-size="14" font-weight="600" fill="#7d7f99" fill-opacity="0.2">'
    + rand(112, elev.nume) + rand(132, elev.email)
    + '</g></svg>';
  document.body.style.setProperty('--filigran', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
}
