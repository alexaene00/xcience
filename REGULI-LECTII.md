# Cum se scriu lecțiile

Reguli de urmat la orice lecție nouă sau modificată.

## MUST

- **MUST: în lecție se pune doar ce e în manual.** Definițiile, denumirile, notațiile, proprietățile și figurile sunt cele din manual, fără adaosuri proprii (de exemplu „spre dreapta”), iar orice literă folosită se definește, ca în manual. Capitolul se caută în toate manualele din `materiale/`, și în cele de alte clase (intervalele sunt în Burtea de a XI-a). Ce nu e în manual nu se scrie: se întreabă profesorul. Exemplele și pașii de rezolvare rămân, după regulile de mai jos.
- **MUST: teoremele, definițiile și proprietățile se iau exact din carte, ca să nu învățăm elevii greșit.** Cartea se deschide de fiecare dată: pagina se randează ca imagine (captură de ecran) și se citește. Nu se scrie din memorie și nu se copiază din textul extras din PDF, care strică formulele. Explicațiile pas cu pas și exemplele pot fi ale mele, enunțul teoremei nu. „Carte” înseamnă orice manual sau culegere din `materiale/`.

- **MUST: explică de ce, nu arunca doar informații, în toate situațiile** (lecții, exerciții, curiozități și răspunsurile din conversație). O afirmație nu stă singură: chiar sub ea vine explicația, pas cu pas, adică de unde vine și de ce este adevărată. Nu se scrie „raportul laturilor este $\sqrt{2}$”, ci se arată calculul: latura scurtă $a$, latura lungă $b$; foaia tăiată în două are laturile $a$ și $\dfrac{b}{2}$; aceeași formă înseamnă $\dfrac{b}{a} = \dfrac{a}{b/2}$, de unde $b^2 = 2a^2$, deci $\dfrac{b}{a} = \sqrt{2}$. Se explică și afirmațiile de felul „nu există”, „nu se poate”, „se repetă”, „ajunge”, și fiecare cifră (de unde vine). Înainte de a spune că textul e gata, se caută fiecare afirmație rămasă fără explicație.

- **MUST: „Caietul meu” se actualizează odată cu lecția.** Steluțele și notițele din „Caietul meu” sunt legate de pas și de titlul exact al subtitlului la care au fost puse: titlul unui grup (de exemplu **Definiții**) sau al unei casete, scris „Grup › Titlu” când caseta stă sub un grup. Dacă o corectură schimbă un asemenea titlu (prin redenumire, prin mutarea casetei sub alt grup sau prin redenumirea grupului, care schimbă numele tuturor casetelor lui), însemnările nu se mai potrivesc: steluța și notița dispar din lecție, iar în caiet apare „Subtitlul s-a schimbat în lecție”, urmat de copia textului pe care elevul l-a salvat (`text_salvat`). De aceea, în aceeași rulare SQL în care se schimbă textul pasului, se mută și însemnările pasului: `sectiune` din `insemnari` primește titlul nou. Titlurile vechi și noi se compară cu `sectiuni()` din `js/ui.js`, înainte de a aplica textul. Se citesc numai titlurile, niciodată notițele, fiindcă sunt personale. Dacă un titlu dispare fără înlocuitor sau dacă se șterge un pas (însemnările lui se șterg odată cu el), se întreabă profesorul. Textul de sub subtitlu nu cere nimic: cât timp subtitlul există, caietul îl citește din lecție, iar la salvare se păstrează o copie a lui (`text_salvat`), pe care caietul o arată când subtitlul s-a schimbat, ca elevul să nu rămână fără text. Copia nu scutește de mutarea însemnărilor: doar mutarea readuce steluța în lecție.

## Așezare

- Schematic, ușor de memorat, aerisit, pe toată lățimea paginii.
- O formulă întreagă pe un rând, de citit de la un capăt la altul. Se rupe pe mai multe rânduri numai când nu încape, iar membrul stâng nu rămâne niciodată singur pe un rând.
- Formulele și metodele stau în casete colorate.
- **Când un calcul se desface în două variante** (de exemplu $x - a = -r$ și $x - a = r$), ele se scriu una sub alta, sub o acoladă mare, ca în manual, și fiecare variantă se duce până la rezultat pe rândul ei.
- **La modul, variantele se scriu după definiția din manual:** fiecare cu condiția ei („pentru $x - a \geq 0$”, „pentru $x - a < 0$”), iar la final se verifică dacă soluțiile respectă condiția.
- **Condiția se scrie la finalul rândului**, ca în definiția modulului, nu în față. Calculul variantei continuă pe rândul de sub ea.
- După numărul unui pas („1.”, „2.”) se lasă spațiu, să nu fie înghesuit.
- Casetele stau una sub alta, pe coloane aliniate (nume, formulă, exemplu), nu înghesuite una lângă alta.
- **La fiecare metodă, proprietate sau formulă, exemplul stă imediat dedesubt**, în aceeași casetă, nu adunat la final.

## Conținut

- **Pas cu pas, pentru un elev începător:** fiecare pas pe rândul lui, cu ce se face și de ce. Niciun pas sărit.
- **Orice afirmație se explică.** Nu se spune doar „are două soluții”: se arată de ce, pas cu pas, chiar sub afirmație.
- **Fără pași în plus.** Aceeași operație nu se împarte în doi pași și nu se reia: ce s-a început într-un pas se duce până la capăt cu „=”.
- La o corectură se schimbă numai ce s-a cerut; restul rămâne cum era.
- **Niciun pas sărit, nici în formule, nu doar în exemple.** Se înmulțește și la numărător, și la numitor, se desfac parantezele termen cu termen, și abia apoi se scrie rezultatul. Elevul trebuie să vadă de unde vine fiecare număr, mai ales de ce se schimbă numitorul.
- **Calculul se continuă cu „=” de la început până la rezultat.** Numitorul nu se calculează separat: înmulțirea se scrie în fracție, pe rândul următor se continuă cu fracția întreagă.
- Amplificarea și simplificarea se scriu explicit, nu se dă direct rezultatul.
- **Amplificarea se notează în stânga fracției, simplificarea în dreapta**, cu factorul sus și o bară oblică mică, cât factorul (nu cât toată fracția).
  În textul lecției: `{}^{3)}\dfrac{1}{2}` pentru amplificare, `\dfrac{3}{6}{}^{(3}` pentru simplificare.
- Definiții și teoreme corecte, cu toate condițiile lor.
- **Noțiunea se definește complet și matematic, ca la clasă.** Întâi ce este, în cuvintele unui profesor de matematică (de exemplu „intervalul este mulțimea tuturor numerelor reale cuprinse între $a$ și $b$”), apoi toate cazurile, cu formulele din manual. Sub titlul „Definiții” stau definiții, nu remarci despre noțiune.
- Exprimare academică, clară.
- **Limbaj de matematician peste tot.** Notațiile din manual se păstrează: $(AB) \cup \{A\}$, „reunit cu mulțimea formată din punctul A”. Se scrie „aparține”, „reunim”, „eliminăm”, „disjuncte”, „analog”, „verifică condițiile”, „dacă și numai dacă”, nu „împreună cu”, „scoatem din mulțime”, „de la 0 încolo”, „la fel”, „sunt bune”. Înainte de a spune că lecția e gata, se recitește fiecare frază.
- Informații complete, după manuale.
- Fiecare idee stă lângă cele de care ține, fără salturi la altceva.

## Desene

- **Unde se spune „interpretare geometrică”, există și desenul, chiar sub ea.** Interpretarea se scrie în propoziții complete, pe pași: ce reprezintă pe axă fiecare literă, ce spune relația despre distanță și de ce extremitățile sunt acolo. O expresie fără verb, de exemplu „punctele aflate la o distanță mai mică decât $r$”, nu explică nimic.
- Pe un desen de exemplu apar numere, nu litere generale amestecate cu numere.
- Punctele se notează cu literă mare.
- **Capetele unui interval se desenează pe axă cu paranteze**, ca în manual: [ ] dacă numărul aparține, ( ) dacă nu aparține. Nu cu punct plin și punct gol. La capetele axei se scrie −∞ și +∞.

## Curiozități

- **MUST: „De ce a apărut?” stă la lecție, sub fiecare noțiune, nu într-o filă separată.** Textul se scrie în câmpul „De ce a apărut?” al pasului de teorie (`pasi.de_ce`) și elevul îl vede chiar sub explicație și exemple, înainte de „Am înțeles, mai departe”. O noțiune fără un motiv real clar (de exemplu scrierea zecimală) poate rămâne fără. Restul regulilor de mai jos (titlul-întrebare, ❓ Problema, 💡 Ideea, 📜 Povestea, imaginile SVG) rămân aceleași. Fila „Curiozități” a rămas doar la lecțiile care o aveau deja.
- **Scopul textelor „De ce a apărut?” (fosta filă „Curiozități”):** elevul vede cum se aplică în lumea reală ce a învățat în capitol (ce se întâmplă și fizic), cum au fost descoperite noțiunile și de ce au fost create, ca să prindă drag de matematică.
- **Fiecare noțiune din capitol răspunde la întrebarea „de ce a apărut?”, legat de lumea reală.** Titlul curiozității este întrebarea („De ce au apărut radicalii?”). Sub imagine urmează, în ordine: ❓ **Problema** (ce nevoie reală a făcut să apară noțiunea), 💡 **Ideea** (cum o rezolvă noțiunea, cu notațiile din lecție) și, numai dacă există una verificată, 📜 **Povestea** (cine și când). Rândul „Din capitol” nu se mai scrie: repeta titlul și lua loc din cele 8000 de caractere. Aplicațiile de azi (foaia A4, calculatorul) sunt exemple pentru aceeași întrebare, nu în locul ei.
- **Motivul ales este cel mai direct din lumea reală, iar propozițiile au logică.** „Problema” descrie o situație așa cum o spun oamenii, fără reformulări matematice prezentate drept fapt real (nu „între 2 °C și 8 °C, adică la cel mult 3 °C depărtare de 5 °C”). La modul, motivul este distanța (diferența poate fi negativă, distanța nu); toleranța unui frigider este doar o aplicație.
- **Ușor de parcurs, cu imagini, să se citească lejer și cu plăcere.** Fiecare curiozitate are titlul ei, o imagine (desen), paragrafele „Problema” și „Ideea” (și „Povestea”, dacă există una). Propozițiile sunt scurte, iar explicația („de ce”) se scrie în pași mici, câte unul pe rând, ca în exemplul foii A4: fără demonstrații lungi și fără formule înșirate.
- **Imaginile sunt desene SVG** din `aplicatie/pagina/img/curiozitati/`, puse în text pe un rând singur: `![descriere](img/curiozitati/nume.svg)`. Descrierea nu conține paranteza pătrată de închidere.
- **Informațiile pot depăși manualul** (istorie, aplicații), pentru că așa cere profesorul. Notațiile și denumirile matematice rămân cele din lecție.
- **Faptele și cifrele se verifică pe surse și prin calcul.** Ce este doar legendă se scrie ca legendă, iar o dată disputată se scrie aproximativ (de exemplu „secolul al XIX-lea”).
- Fiecare text „De ce a apărut?” are cel mult 8000 de caractere (limita coloanei `de_ce`) și rămâne ciornă odată cu pasul lui, până îl aprobă profesorul. Când explicațiile nu încap, se taie întâi „Povestea”, aplicațiile și faptele care nu pot fi explicate pe loc, niciodată explicațiile. Limita se ridică numai cu acordul profesorului (constrângerea din baza de date și formularul din aplicație).

## Publicare

- Lecțiile rămân ciornă până le aprobă profesorul.

## Ordine în proiect

- Fișierele de lucru (ciorne, SQL, scripturi de o singură folosință) stau doar în `privat/lucru/`.
- După ce textul e în Supabase și verificat, fișierele de lucru se șterg. Nu se țin copii și versiuni vechi.
