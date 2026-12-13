# xcience

Matematică de liceu pas cu pas, pentru elevi care au cont aprobat de profesor.

- **Elevul** vede programa de bac (mate-info, științele naturii, tehnologic), parcurge lecțiile pas cu pas și pune întrebări.
- **Profesorul** modifică subiectele și lecțiile, scrie notițe (doar pentru sine, pentru toți sau pentru un elev), aprobă conturi și răspunde la întrebări.

Pagina e în `docs/` (HTML și JavaScript, fără pas de compilare). Conturile și datele sunt în Supabase, iar drepturile sunt impuse de baza de date (`supabase/migrations/`).

## Pe calculatorul tău

Ai nevoie de Docker Desktop pornit și de Node.js.

```bash
npm install
npm run db:start      # baza de date și login-ul, în Docker
npm run conturi-test  # conturi de probă (parolele apar în terminal)
npm run server        # pagina: http://127.0.0.1:8080
```

Alte comenzi:

| Comandă | Ce face |
|---|---|
| `npm test` | verifică drepturile (cine ce poate vedea și schimba) |
| `npm run db:reset` | șterge datele locale și reface baza de la zero |
| `npm run db:stop` | oprește Supabase local |

Panoul bazei de date locale: http://127.0.0.1:54323

## Publicare (o singură dată)

### 1. Supabase (baza de date online)

1. Fă un cont pe https://supabase.com și un proiect nou, într-o regiune din Europa.
2. În **SQL Editor**, rulează pe rând conținutul fișierelor din `supabase/migrations/`, în ordinea numelor.
3. În **Authentication**, la furnizorul **Email**: oprește **Confirm email** (conturile le aprobi tu) și pune lungimea minimă a parolei la 8.
4. Copiază **Project URL** și **publishable key** în `docs/js/config.js`, la varianta „online”.

Cheia publishable e făcută să fie publică. **Cheia secret (service_role) nu se pune niciodată în pagină sau pe GitHub.**

### 2. GitHub (pagina)

1. `gh auth login`
2. Creează repository-ul `xcience` și urcă proiectul.
3. Pe GitHub: **Settings → Pages → Deploy from a branch**, ramura `main`, folderul `/docs`.

### 3. Contul tău de profesor

Deschide pagina publicată, creează-ți cont, apoi rulează în SQL Editor:

```sql
update public.utilizatori set rol = 'profesor', stare = 'aprobat'
where email = 'emailul-tau@exemplu.com';
```

## Administrare

**Un elev și-a uitat parola** (SQL Editor):

```sql
update auth.users
set encrypted_password = extensions.crypt('parola-noua', extensions.gen_salt('bf'))
where email = 'emailul-elevului@exemplu.com';
```

**Ștergerea completă a unui elev:** Authentication → Users → Delete. Din aplicație îi poți doar opri accesul.

## De știut

- Planul gratuit Supabase se oprește după o săptămână fără activitate; se repornește din panou.
- [Regulile GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) spun să nu fie folosit pentru parole sau pentru o afacere online. Dacă accesul devine plătit, mută folderul `docs/` pe alt serviciu de pagini statice.
- Elevii sunt minori: cere acordul părinților pentru conturi. Se păstrează doar numele, emailul, clasa, profilul, progresul și întrebările.

## Sursa programei

Programa de examen pentru bacalaureat 2027: anexa 2 la OMEN 4430/2014, confirmată de OMEC 5211/2026. Copiile folosite:
[mate-info](https://isj.vs.edu.ro/download/Programa_Bac_Matematica_M1_mate-info.pdf),
[științele naturii](https://isj.vs.edu.ro/download/Programa_Bac_Matematica_M2_stiinte_ale_naturii.pdf),
[tehnologic](https://isj.vs.edu.ro/download/Programa_Bac_Matematica_M3_tehnologic.pdf).
Modificările de după 2014 pomenite în ordinul pentru 2027 nu au fost verificate.
