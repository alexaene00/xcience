// Unde se conectează pagina. Cheia "publishable" e făcută să fie publică:
// drepturile le impune baza de date. NU pune aici cheia secret / service_role.

const peCalculator = ['localhost', '127.0.0.1'].includes(location.hostname);

export const config = peCalculator
  ? {
      // Supabase local (Docker). Cheia e cea implicită pentru dezvoltare.
      url: 'http://127.0.0.1:54321',
      cheie: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
    }
  : {
      // Supabase online: completează după ce creezi proiectul (vezi README).
      url: '',
      cheie: '',
    };
