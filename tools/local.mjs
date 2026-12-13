// Citește adresa și cheile Supabase-ului LOCAL. Refuză orice altă adresă.
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const radacina = fileURLToPath(new URL('..', import.meta.url));

const text = execSync('npx supabase status -o env', {
  cwd: radacina,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
  env: { ...process.env, DO_NOT_TRACK: '1' },
});
export const env = Object.fromEntries([...text.matchAll(/^([A-Z0-9_]+)="?(.*?)"?$/gm)].map((m) => [m[1], m[2]]));

if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.API_URL || '')) {
  throw new Error('Scriptul merge doar cu Supabase local (rulează întâi: npm run db:start).');
}

const fara = { auth: { persistSession: false, autoRefreshToken: false } };
export const cheiePublica = env.PUBLISHABLE_KEY || env.ANON_KEY;
export const clientPublic = () => createClient(env.API_URL, cheiePublica, fara);
export const clientAdmin = () => createClient(env.API_URL, env.SECRET_KEY || env.SERVICE_ROLE_KEY, fara);

export function ok({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}
