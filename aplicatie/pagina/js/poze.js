// Pozele de la teme: se micșorează în browser înainte de trimitere.

export const POZE_MAXIM = 6;

// Desenarea din nou scoate și datele ascunse din fotografie (de exemplu locul unde a fost făcută).
export async function micsoreaza(fisier, latura = 1800) {
  let imagine;
  try {
    imagine = await createImageBitmap(fisier, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Nu pot citi fișierul ca fotografie. Alege o poză (JPG sau PNG).');
  }
  const k = Math.min(1, latura / Math.max(imagine.width, imagine.height));
  const panza = document.createElement('canvas');
  panza.width = Math.round(imagine.width * k);
  panza.height = Math.round(imagine.height * k);
  const c = panza.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, panza.width, panza.height);
  c.drawImage(imagine, 0, 0, panza.width, panza.height);
  imagine.close();
  return new Promise((gata, nu) => panza.toBlob(
    (b) => (b ? gata(b) : nu(new Error('Nu am putut pregăti poza.'))), 'image/jpeg', 0.82));
}
