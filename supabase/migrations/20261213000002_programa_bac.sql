-- Programa de examen pentru bacalaureat 2027 (anexa 2 la OMEN 4430/2014,
-- confirmată de OMEC 5211/2026), pe profiluri: m1 = M_mate-info,
-- sn = M_șt-nat, th = M_tehnologic.
-- Coloana "bac" spune la ce profiluri intră subiectul la examen.
-- Cele câteva subiecte cu bac = {} se fac la școală, dar nu intră la bac.

insert into public.subiecte (clasa, domeniu, titlu, detalii, profiluri, bac, pozitie) values

-- ================================================================ clasa a IX-a
(9, 'Algebră', 'Numere reale: operații, modul, intervale', 'Operații cu numere reale, ordonare, modulul unui număr real, aproximări prin lipsă și prin adaos, operații cu intervale.', '{m1,sn,th}', '{m1,sn,th}', 10),
(9, 'Algebră', 'Partea întreagă și partea fracționară', 'Partea întreagă și partea fracționară a unui număr real.', '{m1,sn}', '{m1,sn}', 20),
(9, 'Algebră', 'Elemente de logică matematică', 'Propoziție, predicat, cuantificatori; negație, conjuncție, disjuncție, implicație, echivalență, în legătură cu operațiile cu mulțimi. La mate-info și științe: și raționamentul prin reducere la absurd.', '{m1,sn,th}', '{m1,sn,th}', 30),
(9, 'Algebră', 'Inducția matematică', '', '{m1,sn,th}', '{m1,sn,th}', 40),
(9, 'Algebră', 'Șiruri: moduri de definire', 'Cum se descrie un șir. La mate-info și științe: și șiruri mărginite și monotone.', '{m1,sn,th}', '{m1,sn,th}', 50),
(9, 'Algebră', 'Progresii aritmetice', 'Termenul general, rația, suma primilor $n$ termeni, condiția ca $n \ge 3$ numere să fie în progresie.', '{m1,sn,th}', '{m1,sn,th}', 60),
(9, 'Algebră', 'Progresii geometrice', 'Termenul general, rația, suma primilor $n$ termeni, condiția ca $n \ge 3$ numere să fie în progresie.', '{m1,sn,th}', '{m1,sn,th}', 70),
(9, 'Funcții', 'Funcția: definiție și lecturi grafice', 'Reper cartezian, produs cartezian, drepte $x = m$ și $y = m$; domeniu, imagine, grafic, egalitatea a două funcții.', '{m1,sn,th}', '{m1,sn,th}', 100),
(9, 'Funcții', 'Proprietăți ale funcțiilor citite pe grafic', 'Intersecția cu axele, rezolvarea grafică a ecuațiilor și inecuațiilor, mărginire, monotonie, paritate, simetrie, periodicitate.', '{m1,sn,th}', '{m1,sn,th}', 110),
(9, 'Funcții', 'Compunerea funcțiilor', '', '{m1,sn,th}', '{m1,sn,th}', 120),
(9, 'Funcții', 'Funcția de gradul I', 'Grafic, ecuația $f(x) = 0$, monotonie și semn, inecuații de gradul I.', '{m1,sn,th}', '{m1,sn,th}', 130),
(9, 'Funcții', 'Sisteme de ecuații de gradul I și poziția a două drepte', 'Sisteme de forma $ax + by = c$, $mx + ny = p$.', '{m1,sn,th}', '{m1,sn,th}', 140),
(9, 'Funcții', 'Sisteme de inecuații de gradul I', '', '{m1,sn}', '{m1,sn}', 150),
(9, 'Funcții', 'Funcția de gradul al II-lea: grafic', 'Parabola, intersecția cu axele, simetrie.', '{m1,sn,th}', '{m1,sn,th}', 160),
(9, 'Funcții', 'Monotonie, vârful parabolei, punct de extrem', 'La mate-info și științe: și imagini ale unor intervale.', '{m1,sn,th}', '{m1,sn,th}', 170),
(9, 'Funcții', 'Semnul funcției și inecuații de gradul al II-lea', 'Poziția parabolei față de axa $Ox$; inecuații $ax^2 + bx + c \le 0$ și celelalte.', '{m1,sn,th}', '{m1,sn,th}', 180),
(9, 'Funcții', 'Relațiile lui Viète', 'Legătura dintre rădăcini și coeficienți; sisteme $x + y = s$, $xy = p$.', '{m1,sn,th}', '{m1,sn,th}', 190),
(9, 'Funcții', 'Poziția unei drepte față de o parabolă', '', '{m1,sn,th}', '{m1,sn,th}', 200),
(9, 'Geometrie vectorială', 'Vectori în plan', 'Segment orientat, vectori coliniari, adunare, înmulțire cu un scalar, descompunerea după doi vectori necoliniari.', '{m1,sn,th}', '{m1,sn,th}', 300),
(9, 'Geometrie vectorială', 'Coliniaritate, concurență, paralelism', 'Vector de poziție, punctul care împarte un segment într-un raport dat, teorema lui Thales, centrul de greutate, teoremele lui Menelau și Ceva.', '{m1,sn}', '{m1,sn}', 310),
(9, 'Trigonometrie', 'Cercul trigonometric și funcțiile trigonometrice', '', '{m1,sn,th}', '{m1,sn,th}', 400),
(9, 'Trigonometrie', 'Formule trigonometrice', 'Reducerea la primul cadran; $\sin(a \pm b)$, $\cos(a \pm b)$, $\sin 2a$, $\cos 2a$.', '{m1,sn,th}', '{m1,sn,th}', 410),
(9, 'Trigonometrie', 'Transformarea sumelor în produse', '', '{m1,sn}', '{m1,sn}', 420),
(9, 'Geometrie', 'Produsul scalar a doi vectori', 'Definiție, proprietăți, condiția de perpendicularitate.', '{m1,sn}', '{m1,sn}', 500),
(9, 'Geometrie', 'Teorema cosinusului și teorema sinusurilor', 'Rezolvarea triunghiului dreptunghic și a triunghiului oarecare.', '{m1,sn,th}', '{m1,sn,th}', 510),
(9, 'Geometrie', 'Razele cercurilor, lungimi și arii în triunghi', 'Raza cercului înscris și circumscris, segmente importante, arii.', '{m1,sn}', '{m1,sn}', 520),

-- ================================================================ clasa a X-a
(10, 'Algebră', 'Puteri cu exponent real', 'Puteri cu exponent rațional, irațional și real.', '{m1,sn,th}', '{m1,sn,th}', 10),
(10, 'Algebră', 'Radicali', 'Proprietăți. La tehnologic: radicali de ordinul 2 și 3.', '{m1,sn,th}', '{m1,sn,th}', 20),
(10, 'Algebră', 'Logaritmi', 'Proprietăți, calcule, operația de logaritmare.', '{m1,sn,th}', '{m1,sn,th}', 30),
(10, 'Algebră', 'Medii', 'Media aritmetică, ponderată, geometrică și armonică.', '{th}', '{th}', 40),
(10, 'Algebră', 'Numere complexe în formă algebrică', 'Conjugat, operații. La mate-info și științe: și interpretarea geometrică a adunării, scăderii și înmulțirii cu un număr real.', '{m1,sn,th}', '{m1,sn,th}', 50),
(10, 'Algebră', 'Ecuația de gradul al II-lea în mulțimea numerelor complexe', 'Coeficienți reali. La mate-info și științe: și ecuații bipătrate.', '{m1,sn,th}', '{m1,sn,th}', 60),
(10, 'Algebră', 'Forma trigonometrică a numerelor complexe', 'Formula lui Moivre, rădăcinile de ordinul $n$, ecuații binome. Se face la școală, nu intră la bac.', '{m1}', '{}', 70),
(10, 'Funcții și ecuații', 'Funcția putere și funcția radical', '', '{m1,sn,th}', '{m1,sn,th}', 100),
(10, 'Funcții și ecuații', 'Funcția exponențială și funcția logaritmică', '', '{m1,sn,th}', '{m1,sn,th}', 110),
(10, 'Funcții și ecuații', 'Injectivitate, surjectivitate, funcții inversabile', '', '{m1,sn,th}', '{m1,sn,th}', 120),
(10, 'Funcții și ecuații', 'Funcții trigonometrice directe și inverse', '', '{m1,sn,th}', '{m1,sn,th}', 130),
(10, 'Funcții și ecuații', 'Ecuații cu radicali', 'Radicali de ordinul 2 sau 3.', '{m1,sn,th}', '{m1,sn,th}', 140),
(10, 'Funcții și ecuații', 'Ecuații exponențiale și logaritmice', '', '{m1,sn,th}', '{m1,sn,th}', 150),
(10, 'Funcții și ecuații', 'Ecuații trigonometrice', '$\sin x = a$, $\cos x = a$, $\operatorname{tg} x = a$ și formele $\sin f(x) = \sin g(x)$.', '{m1,sn}', '{m1,sn}', 160),
(10, 'Combinatorică', 'Permutări, aranjamente, combinări', 'Mulțimi finite ordonate, numărul de submulțimi. La mate-info și științe: și numărarea funcțiilor.', '{m1,sn,th}', '{m1,sn,th}', 200),
(10, 'Combinatorică', 'Binomul lui Newton', '', '{m1,sn}', '{m1,sn}', 210),
(10, 'Matematici financiare', 'Procente, dobânzi, TVA', 'Aplicații: profit, preț de cost, credite, buget.', '{m1,sn,th}', '{m1,sn,th}', 300),
(10, 'Matematici financiare', 'Elemente de statistică', 'Date statistice și reprezentări grafice. La mate-info și științe: medii, dispersie, abateri de la medie.', '{m1,sn,th}', '{m1,sn,th}', 310),
(10, 'Matematici financiare', 'Probabilități', 'Evenimente egal probabile.', '{m1,sn,th}', '{m1,sn,th}', 320),
(10, 'Matematici financiare', 'Probabilități condiționate, schemele Bernoulli și Poisson', 'Se fac la școală, nu intră la bac.', '{m1}', '{}', 330),
(10, 'Geometrie analitică', 'Reper cartezian, coordonate, distanțe', 'Coordonatele vectorilor, distanța dintre două puncte.', '{m1,sn,th}', '{m1,sn,th}', 400),
(10, 'Geometrie analitică', 'Ecuația dreptei', 'Dreapta dată de un punct și o direcție sau de două puncte.', '{m1,sn,th}', '{m1,sn,th}', 410),
(10, 'Geometrie analitică', 'Paralelism, perpendicularitate, distanțe și arii', '', '{m1,sn,th}', '{m1,sn,th}', 420),

-- ================================================================ clasa a XI-a
(11, 'Algebră', 'Permutări: operații, inversiuni, semn', '', '{m1}', '{m1}', 10),
(11, 'Algebră', 'Matrice și operații cu matrice', 'Adunare, înmulțire, înmulțirea cu un scalar, proprietăți.', '{m1,sn,th}', '{m1,sn,th}', 20),
(11, 'Algebră', 'Determinanți', 'Mate-info: ordin $n$. Științe și tehnologic: ordin cel mult 3.', '{m1,sn,th}', '{m1,sn,th}', 30),
(11, 'Algebră', 'Matrice inversabile și ecuații matriceale', 'Mate-info: ordin cel mult 4. Științe și tehnologic: ordin 2 și 3.', '{m1,sn,th}', '{m1,sn,th}', 40),
(11, 'Algebră', 'Sisteme liniare: metoda lui Cramer', '', '{m1,sn,th}', '{m1,sn,th}', 50),
(11, 'Algebră', 'Rang și compatibilitatea sistemelor', 'Teoremele Kronecker-Capelli și Rouché, metoda lui Gauss.', '{m1}', '{m1}', 60),
(11, 'Algebră', 'Aplicații ale determinanților în geometrie', 'Ecuația dreptei prin două puncte, aria triunghiului, coliniaritatea a trei puncte.', '{m1,sn,th}', '{m1,sn,th}', 70),
(11, 'Analiză', 'Limite de șiruri', 'Șiruri convergente, operații, proprietatea lui Weierstrass, numărul $e$.', '{m1}', '{m1}', 100),
(11, 'Analiză', 'Limite de funcții', 'Limite laterale, interpretare grafică, cazuri exceptate.', '{m1,sn,th}', '{m1,sn,th}', 110),
(11, 'Analiză', 'Asimptote', 'Verticale, orizontale și oblice.', '{m1,sn,th}', '{m1,sn,th}', 120),
(11, 'Analiză', 'Continuitate', 'Funcții continue, proprietatea lui Darboux, semnul unei funcții continue.', '{m1,sn,th}', '{m1,sn,th}', 130),
(11, 'Analiză', 'Derivata și tangenta la grafic', 'Funcții derivabile, operații, derivate de ordinul I și II.', '{m1,sn,th}', '{m1,sn,th}', 140),
(11, 'Analiză', 'Teoremele lui Fermat, Rolle și Lagrange', '', '{m1}', '{m1}', 150),
(11, 'Analiză', 'Regulile lui l''Hospital', 'La științe și tehnologic: cazurile $0/0$ și $\infty/\infty$.', '{m1,sn,th}', '{m1,sn,th}', 160),
(11, 'Analiză', 'Studiul funcțiilor cu ajutorul derivatelor', 'Monotonie, puncte de extrem, concavitate și convexitate. La mate-info: și puncte de inflexiune.', '{m1,sn,th}', '{m1,sn,th}', 170),
(11, 'Analiză', 'Reprezentarea grafică a funcțiilor', 'La mate-info: și numărul de soluții ale unei ecuații citit de pe grafic.', '{m1,sn,th}', '{m1,sn,th}', 180),
(11, 'Analiză', 'Conice', 'Cerc, elipsă, hiperbolă, parabolă.', '{m1}', '{m1}', 190),

-- ================================================================ clasa a XII-a
(12, 'Algebră', 'Legi de compoziție', 'Tabla operației, parte stabilă.', '{m1,sn,th}', '{m1,sn,th}', 10),
(12, 'Algebră', 'Grupuri', 'Exemple de grupuri; clase de resturi modulo $n$. La mate-info: și subgrup, ordinul unui element.', '{m1,sn,th}', '{m1,sn,th}', 20),
(12, 'Algebră', 'Morfisme și izomorfisme de grupuri', '', '{m1,sn,th}', '{m1,sn,th}', 30),
(12, 'Algebră', 'Inele și corpuri', '', '{m1,sn,th}', '{m1,sn,th}', 40),
(12, 'Algebră', 'Polinoame: formă algebrică și operații', '', '{m1,sn,th}', '{m1,sn,th}', 50),
(12, 'Algebră', 'Împărțirea polinoamelor și schema lui Horner', 'Teorema împărțirii cu rest, împărțirea la $X - a$.', '{m1,sn,th}', '{m1,sn,th}', 60),
(12, 'Algebră', 'Divizibilitate și teorema lui Bézout', 'La mate-info și științe: și c.m.m.d.c., c.m.m.m.c., descompunere în factori ireductibili.', '{m1,sn,th}', '{m1,sn,th}', 70),
(12, 'Algebră', 'Rădăcinile polinoamelor și relațiile lui Viète', 'Științe: grad cel mult 4. Tehnologic: grad cel mult 3.', '{m1,sn,th}', '{m1,sn,th}', 80),
(12, 'Algebră', 'Ecuații algebrice', 'Coeficienți în $\mathbb{Z}$, $\mathbb{Q}$, $\mathbb{R}$, $\mathbb{C}$; ecuații binome, bipătrate, reciproce.', '{m1,sn}', '{m1,sn}', 90),
(12, 'Analiză', 'Primitive', 'Integrala nedefinită, primitive uzuale.', '{m1,sn,th}', '{m1,sn,th}', 100),
(12, 'Analiză', 'Integrala definită', 'Formula Leibniz-Newton și proprietățile integralei.', '{m1,sn,th}', '{m1,sn,th}', 110),
(12, 'Analiză', 'Sume Riemann și teorema de medie', 'Integrabilitate; integrabilitatea funcțiilor continue.', '{m1}', '{m1}', 120),
(12, 'Analiză', 'Integrare prin părți și prin schimbare de variabilă', '', '{m1,sn,th}', '{m1,sn,th}', 130),
(12, 'Analiză', 'Integrarea funcțiilor raționale', 'Descompunere în fracții simple. Mate-info și științe: numitor de grad cel mult 4. Tehnologic: cel mult 2.', '{m1,sn,th}', '{m1,sn,th}', 140),
(12, 'Analiză', 'Aria unei suprafețe plane', '', '{m1,sn,th}', '{m1,sn,th}', 150),
(12, 'Analiză', 'Volumul corpului de rotație', '', '{m1,sn,th}', '{m1,sn,th}', 160),
(12, 'Analiză', 'Limite de șiruri cu ajutorul integralei', '', '{m1}', '{m1}', 170);

-- ---------------------------------------------------------------- o lecție de exemplu
-- Rămâne ciornă (nepublicată) până o verifică profesorul.

insert into public.pasi (subiect_id, pozitie, titlu, continut, rezolvare, publicat)
select s.id, v.pozitie, v.titlu, v.continut, v.rezolvare, false
from public.subiecte s,
(values
  (10, 'Ce este o progresie aritmetică',
   'Un șir $(a_n)$ este **progresie aritmetică** dacă diferența dintre doi termeni vecini este mereu aceeași:

$$a_{n+1} - a_n = r$$

Numărul $r$ se numește **rație**.

Exemplu: $3, 7, 11, 15, \dots$ are $r = 4$.

**Încearcă:** care este rația șirului $10, 7, 4, 1, \dots$ și care e termenul următor?',
   'Rația este $r = 7 - 10 = -3$.

Termenul următor este $1 + (-3) = -2$.'),
  (20, 'Termenul general',
   'Ca să ajungi de la $a_1$ la $a_n$ adaugi rația de $n - 1$ ori:

$$a_n = a_1 + (n - 1) \cdot r$$

**Încearcă:** dacă $a_1 = 2$ și $r = 5$, cât este $a_{10}$?',
   '$$a_{10} = 2 + 9 \cdot 5 = 47$$'),
  (30, 'Suma primilor n termeni',
   'Primul și ultimul termen, al doilea și penultimul și așa mai departe dau aceeași sumă. De aici:

$$S_n = \frac{(a_1 + a_n) \cdot n}{2}$$

**Încearcă:** pentru $a_1 = 2$ și $r = 5$, calculează $S_{10}$.',
   'Știm că $a_{10} = 47$.

$$S_{10} = \frac{(2 + 47) \cdot 10}{2} = 245$$'),
  (40, 'Trei termeni consecutivi',
   'Numerele $a, b, c$ sunt în progresie aritmetică (în această ordine) exact atunci când cel din mijloc este media celorlalte două:

$$2b = a + c$$

**Ca la bac:** determină numărul real $x$ pentru care $x - 1$, $x + 3$ și $2x + 1$ sunt termeni consecutivi ai unei progresii aritmetice.',
   '$$2(x + 3) = (x - 1) + (2x + 1)$$

$$2x + 6 = 3x$$

Deci $x = 6$. Verificare: $5, 9, 13$, cu rația $4$.')
) as v (pozitie, titlu, continut, rezolvare)
where s.titlu = 'Progresii aritmetice';
