// Pune tema aleasă înainte să se deseneze pagina, ca să nu clipească. Comutatorul e în tema.js.
try {
  if (localStorage.getItem('hu:tema') === 'luminos') document.documentElement.dataset.tema = 'luminos';
} catch { /* fără memorie locală: rămâne tema întunecată */ }
