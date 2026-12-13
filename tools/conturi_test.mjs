// Creează conturi de probă în baza de date LOCALĂ: npm run conturi-test
import { clientAdmin, ok } from './local.mjs';

const admin = clientAdmin();

const conturi = [
  { email: 'profesor@xcience.test', parola: 'proba-profesor', nume: 'Profesor (probă)', rol: 'profesor', stare: 'aprobat' },
  { email: 'elev@xcience.test', parola: 'proba-elev', nume: 'Elev de probă', rol: 'elev', stare: 'aprobat', profil: 'm1', clasa: 9 },
  { email: 'nou@xcience.test', parola: 'proba-nou1', nume: 'Elev neaprobat', rol: 'elev', stare: 'asteptare', profil: 'sn', clasa: 11 },
];

const existente = ok(await admin.auth.admin.listUsers({ perPage: 1000 })).users;

for (const c of conturi) {
  const vechi = existente.find((u) => u.email === c.email);
  if (vechi) ok(await admin.auth.admin.deleteUser(vechi.id));
  const { user } = ok(await admin.auth.admin.createUser({
    email: c.email,
    password: c.parola,
    email_confirm: true,
    user_metadata: { nume: c.nume, profil: c.profil, clasa: c.clasa && String(c.clasa) },
  }));
  ok(await admin.from('utilizatori').update({ rol: c.rol, stare: c.stare }).eq('id', user.id));
  console.log(`${c.rol.padEnd(8)} ${c.stare.padEnd(9)} ${c.email}  parola: ${c.parola}`);
}
