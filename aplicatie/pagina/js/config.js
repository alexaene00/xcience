// Unde se conectează pagina. Cheia "publishable" e făcută să fie publică:
// drepturile le impune baza de date. NU pune aici cheia secret / service_role.

// Baza de date online: aceeași pentru pagina publicată și pentru cea de pe calculator.
const online = {
  url: 'https://jdggkyjlnxoetijvgvvp.supabase.co',
  cheie: 'sb_publishable_cllBJVWG04nNeO-CtBSC6g_8ocL1Tfh',
};

// Baza de probă din Docker, doar pentru dezvoltare: http://127.0.0.1:8080/?baza=proba
// Cheia e cea implicită a Supabase local.
const proba = {
  url: 'http://127.0.0.1:54321',
  cheie: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
};

const peCalculator = ['localhost', '127.0.0.1'].includes(location.hostname);
const cereProba = new URLSearchParams(location.search).get('baza') === 'proba';

export const config = peCalculator && cereProba ? proba : online;
