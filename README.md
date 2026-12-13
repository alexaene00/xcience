# xcience

Matematică de liceu pas cu pas, pentru elevi care au cont aprobat de profesor.

- Fiecare lecție are trei **caiete**: Teorie, Exerciții la clasă și Teme, fiecare cu culoarea lui.
- La teme elevul trimite **poze din caiet**, text sau amândouă. **Rezolvarea** apare după ce a trimis, iar tema trimisă nu se mai schimbă decât dacă profesorul o trimite înapoi (**De refăcut**).
- **Statistici:** elevul are nivel, puncte, zile la rând și teme corecte; profesorul vede la **Elevi → Situația** cum stă fiecare la fiecare lecție.
- **Elevul** vede programa de bac (mate-info, științele naturii, tehnologic), parcurge pas cu pas lecțiile care i-au fost deschise și pune întrebări.
- **Profesorul** modifică subiectele și lecțiile, scrie notițe (doar pentru sine, pentru toți sau pentru un elev), aprobă conturi, alege ce vede fiecare elev și răspunde la întrebări.
- Orice pas nou e **ciornă** (portocaliu) și nu se vede la elevi până nu apeși **Aprobă**. Un pas aprobat e **public** (verde) pentru elevii cărora le-ai deschis subiectul, iar ce modifici la el se vede imediat.

## Pornire pe calculator

Dublu clic pe **`PORNESTE.bat`**. Se deschide http://127.0.0.1:8080. Ai nevoie doar de Node.js și de internet.

Pagina de pe calculator folosește aceeași bază de date ca pagina publicată, deci ce scrii în ea e real.

## Ce e în folder

| Loc | Ce e în el |
|---|---|
| `PORNESTE.bat` | pornește aplicația |
| `aplicatie/` | codul aplicației; detaliile tehnice sunt în [aplicatie/README.md](aplicatie/README.md) |
| `materiale/` | programele de matematică (rămân doar pe calculator, nu se urcă pe GitHub) |
| `privat/` | parolele, de exemplu cea a bazei de date (`privat/parole.txt`, nu se urcă pe GitHub) |

Proiectul din Supabase se numește `xcience`. Parolele nu se scriu în fișierul ăsta, pentru că e public.
