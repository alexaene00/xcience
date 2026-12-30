// Comutatorul dintre tema întunecată (implicită) și cea luminoasă; alegerea rămâne în browser.
import { h, icon } from './ui.js';

const CHEIE = 'hu:tema';
const CULORI = { intunecat: '#09090b', luminos: '#f6f3ec' }; // culoarea barei browserului pe telefon

export const esteLuminoasa = () => document.documentElement.dataset.tema === 'luminos';

function aplica(luminos) {
  if (luminos) document.documentElement.dataset.tema = 'luminos';
  else delete document.documentElement.dataset.tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', luminos ? CULORI.luminos : CULORI.intunecat);
  try { localStorage.setItem(CHEIE, luminos ? 'luminos' : 'intunecat'); } catch { /* alegerea nu se păstrează, dar tema se schimbă */ }
}

// Butonul arată ce se întâmplă la apăsare: în tema întunecată, soarele și „Temă luminoasă”.
export function butonTema(clasa = '') {
  const buton = h('button', { type: 'button', class: `comuta-tema ${clasa}`.trim() });
  const deseneaza = () => {
    const text = esteLuminoasa() ? 'Temă întunecată' : 'Temă luminoasă';
    buton.title = text;
    buton.setAttribute('aria-label', text);
    buton.replaceChildren(icon(esteLuminoasa() ? 'luna' : 'soare'), h('span', { class: 'nume-link' }, text));
  };
  buton.addEventListener('click', () => { aplica(!esteLuminoasa()); deseneaza(); });
  deseneaza();
  return buton;
}

// La pornire bara browserului primește culoarea temei alese.
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', esteLuminoasa() ? CULORI.luminos : CULORI.intunecat);
