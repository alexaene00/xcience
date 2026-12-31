# xcience: partea tehnică

| Folder | Ce e în el |
|---|---|
| `pagina/` | aplicația din browser (HTML și JavaScript, fără compilare) |
| `supabase/` | baza de date: tabele, drepturi și programa (`migrations/`) |
| `unelte/` | serverul de pe calculator și conturile de probă |
| `teste/` | teste pentru drepturi (cine ce poate vedea și schimba) |

Conturile și datele sunt în Supabase, iar drepturile sunt impuse de baza de date, nu de pagină.

## Logare

**În aplicație (profesor și elevi):** deschizi pagina, alegi **Intră** și scrii emailul și parola contului din aplicație.

**În Supabase (baza de date):**

1. Intră pe https://supabase.com/dashboard/project/jdggkyjlnxoetijvgvvp.
2. Loghează-te la fel cum ai făcut contul: cu **GitHub** sau cu **email și parolă**.
3. Ai uitat parola (la email și parolă): https://supabase.com/dashboard/forgot-password.

Contul din aplicație și contul Supabase sunt separate, deci pot avea parole diferite. Mai există parola bazei de date (cea aleasă la crearea proiectului): aplicația nu o folosește și se poate reseta din panoul Supabase, la setările bazei de date.

**Parolele nu se scriu aici: depozitul e public.** Ține-le într-un manager de parole sau în `privat/parole.txt`, care rămâne doar pe calculator.

## Legarea la baza de date (o singură dată)

1. Pe https://supabase.com, un proiect nou într-o regiune din Europa.
2. În **SQL Editor**, rulează pe rând fișierele din `supabase/migrations/`, în ordinea numelor.
3. În **Authentication**, la furnizorul **Email**: oprește **Confirm email** (conturile le aprobă profesorul) și pune lungimea minimă a parolei la 8.
4. Copiază **Project URL** și **publishable key** în `pagina/js/config.js`, la `online`.

Cheia publishable e făcută să fie publică. **Cheia secret (service_role) nu se pune niciodată în pagină sau pe GitHub.**

## Cine ce vede

- Un elev aprobat vede titlurile din programă, dar pașii unei lecții doar dacă profesorul i-a deschis subiectul (**Elevi → Ce vede**). Regula e în baza de date (tabelul `acces`), nu doar în pagină.
- Fiecare pas de teorie poate avea „De ce a apărut?” (coloana `pasi.de_ce`, până la 8000 de caractere): elevul îl vede sub noțiune, după explicație și exemple, înainte de „Am înțeles, mai departe”; se scrie în formularul pasului și se aprobă odată cu pasul. Fila separată „Curiozități” (tabelul `aplicatii`, un text pe lecție, afișată elevului ca „Dosar secret”) există doar la lecțiile care o au încă.
- Temele trimise le vede doar elevul care le-a scris și profesorul (tabelul `teme`). Rezolvările temelor stau separat (`rezolvari_teme`), iar baza le dă elevului abia după ce și-a trimis tema. O temă trimisă se poate schimba doar dacă profesorul a marcat-o „De refăcut”.
- Pozele stau în spațiul privat `teme` din Supabase Storage (`elev/pas/fișier.jpg`). Elevul adaugă și vede doar în folderul lui și nu poate înlocui un fișier. Pagina le micșorează înainte de trimitere (și scoate datele ascunse din fotografie) și le arată prin legături care expiră într-o oră.
- Punctele (XP), nivelul, gradul, stelele misiunilor și medaliile se calculează în pagină (`pagina/js/statistici.js` și `pagina/js/joc.js`) din ce a bifat elevul; nu sunt salvate în baza de date. „L-am rezolvat singur” e spus de elev; temele sunt singurul lucru verificat de profesor. Sărbătorile (misiune îndeplinită cu medalie, seiful anului deschis, distincție, grad nou) se arată o singură dată, după ce pagina compară situația cu cea ținută în browser (`localStorage`, cheia `hu:v1:<id elev>`).
- Fiecare elev are un agent (personaj) pe care îl alege singur: tabelul `personaje` ține doar numere (ce piesă din fiecare categorie), iar `pagina/js/personaj.js` desenează agentul ca SVG din piesele lui cunoscute. Unele piese se deschid cu distincții (cele 10 din `MEDALII`, în `joc.js`) și niveluri.
- Jocul are patru ani (clasele IX–XII), definiți în `pagina/js/sezoane.js`: un capitol e un domeniu al programei (domeniile lungi se împart în părți de cel mult 4 misiuni). Fiecare misiune îndeplinită (lecție terminată) aduce o medalie, cu stele după cât a rezolvat elevul singur; capitolele sunt doar grupuri de misiuni pe hartă și nu dau premii. Când elevul are medalia la toate misiunile anului, anul se încheie: primește gradul anului (Recrut la început, apoi Detectiv după anul 1, Locotenent după anul 2, Căpitan după anul 3, Comandant după anul 4; `RANGURI` în `sezoane.js`), se deschide anul următor **pe hartă** și se deschide seiful anului (`#/final/<clasa>`, `pagina/js/views/final.js`), unde află o parte din misterul romanului: textul stă în tabelul `finaluri_an` (titlu, conținut până la 20.000 de caractere, `publicat`), nu în depozit, care e public, și rămâne ciornă până îl aprobă profesorul. Elevul îl vede doar publicat, dar ce îl deschide (medaliile) se hotărăște în pagină, nu în baza de date: de aceea dezvăluirile anilor următori se publică abia când e nevoie. Blocarea e doar în joc: ce lecții are deschise un elev hotărăște tot profesorul, prin tabelul `acces`. Anii dinaintea clasei elevului se socotesc făcuți la școală. Profesorul poate nota un an ca încheiat pentru un elev (de exemplu unul care vine din altă școală) în tabelul `puzzle`, rămas din prima variantă a jocului, în care anul se încheia cu un puzzle.
- Romanul-joc (un episod pentru fiecare capitol din programă) stă în tabelul `misiuni`, ca „Curiozități”: ciornă până o aprobă profesorul (fila „Poveste” a lecției), iar elevul o vede doar la lecțiile deschise lui. Povestea unei lecții are două părți: partea întâi (`briefing`) se citește înainte de lecție și se oprește înainte ca agentul să aibă ideea pe care o aduce lecția, iar partea a doua (`epilog`) se deschide după lecție, exerciții și teme și continuă cu ce descoperă agentul. Un episod se poate întinde pe mai multe lecții: ce nu ține de prima lecție (de exemplu răspunsurile la problemele de logică) rămâne în partea a doua a lecției potrivite. În text, `[NUME]` e înlocuit cu numele elevului din cont (ultimul cuvânt), iar rândurile `? afirmația || real (sau contestat, sau inventat) || ce se știe` devin Dosarul de ghicit (`pagina/js/poveste.js`). Imaginile poveștilor, dacă există, se pun în `pagina/img/povesti/`. Povestea stă în două taburi „Poveste”, primul și ultimul al lecției, cu „Briefing”, „Antrenament” și „Teren” între ele (plus „Dosar secret” înaintea ultimului, la lecțiile cu fila „Curiozități”): partea întâi în primul, partea a doua în ultimul, care rămâne încuiat (cu „Continuă lecția”) până se termină lecția, exercițiile și temele. Lecția se deschide pe primul tab când misiunea nu e începută și pe ultimul când e terminată; profesorul vede aceleași două taburi. Ca într-un serial, primul tab are sus „Până acum” (coloana `recapitulare`, episodul trecut pe scurt), apoi textul întreg, cu scroll, fără pagini (între scene se scrie un rând `* * *`, care se vede ca un ornament), cu butonul „Intră la oră” la sfârșit, iar partea a doua și misiunea următoare stau în ultimul tab. „Intră la oră” trece la primul tab cu ceva de făcut.
- Baza elevului e harta anului (`#/`, sau `#/harta/<clasa>` pentru alt an; `pagina/js/views/harta.js`): sus agentul și butonul „Începe misiunea” / „Continuă misiunea”, apoi drumul misiunilor: un nod pe lecție (medalie când misiunea e îndeplinită), la capăt seiful anului (gradul și dezvăluirea din mister); chipurile anilor arată gradul pe care îl dă fiecare. Programa pe liste (`views/programa.js`) e numai pentru profesor. Agentul stă pe misiunea curentă, capitolele încă neîncepute sunt în ceață, iar o carte pe nod arată că lecția are pagini de citit. Fundalul e scena anului din `pagina/img/puzzle/` (numele folderului a rămas de la puzzle).
- Marca Heptagon Unit (semnul vector, pictogramele și poza de profil) stă în `pagina/img/marca/`.
- Tema e întunecată implicit; comutatorul din meniu (și de pe ecranul de intrare) trece la tema luminoasă. Alegerea rămâne în browser (`localStorage`, cheia `hu:tema`), iar `pagina/js/tema-init.js` o aplică înainte să se deseneze pagina. Culorile ambelor teme sunt la începutul lui `pagina/css/app.css`.
- Lecțiile reale se scriu din aplicație. Nu le pune în fișiere din depozit: e public.

## Publicare

Codul stă pe ramura `main`, iar GitHub Pages servește ramura `gh-pages`, care conține doar folderul `pagina/`. Din folderul de sus al proiectului:

```bash
git push origin main
git subtree push --prefix aplicatie/pagina origin gh-pages
```

## Contul de profesor

Creează-ți cont în aplicație, apoi rulează în SQL Editor:

```sql
update public.utilizatori set rol = 'profesor', stare = 'aprobat'
where email = 'emailul-tau@exemplu.com';
```

## Administrare (SQL Editor)

**Un elev și-a uitat parola:**

```sql
update auth.users
set encrypted_password = extensions.crypt('parola-noua', extensions.gen_salt('bf'))
where email = 'emailul-elevului@exemplu.com';
```

**Ștergerea completă a unui elev:** Authentication → Users → Delete. Pozele lui se șterg separat: Storage → teme → folderul cu id-ul elevului. Din aplicație îi poți doar opri accesul.

## Dezvoltare cu baza de probă (cere Docker Desktop)

Doar pentru modificări la aplicație, fără să atingi datele reale. Din folderul `aplicatie/`:

```bash
npm install
npm run db:start      # baza de date și login-ul, în Docker
npm run conturi-test  # conturi de probă (parolele apar în terminal)
npm run server        # apoi deschide http://127.0.0.1:8080/?baza=proba
npm test              # verifică drepturile
npm run db:stop
```

`npm run db:reset` șterge datele de probă și reface baza de la zero.

## De știut

- Planul gratuit Supabase se oprește după o săptămână fără activitate; se repornește din panou.
- [Regulile GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) spun să nu fie folosit pentru parole sau pentru o afacere online. Dacă accesul devine plătit, mută folderul `pagina/` pe alt serviciu de pagini statice.
- Elevii sunt minori: cere acordul părinților pentru conturi. Se păstrează doar numele, emailul, clasa, profilul, progresul, temele (cu pozele lor) și întrebările.

## Sursa programei

Programa de examen pentru bacalaureat 2027: anexa 2 la OMEN 4430/2014, confirmată de OMEC 5211/2026. Copiile folosite:
[mate-info](https://isj.vs.edu.ro/download/Programa_Bac_Matematica_M1_mate-info.pdf),
[științele naturii](https://isj.vs.edu.ro/download/Programa_Bac_Matematica_M2_stiinte_ale_naturii.pdf),
[tehnologic](https://isj.vs.edu.ro/download/Programa_Bac_Matematica_M3_tehnologic.pdf).
Modificările de după 2014 pomenite în ordinul pentru 2027 nu au fost verificate.
