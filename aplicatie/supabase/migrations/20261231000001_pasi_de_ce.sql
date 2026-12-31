-- „De ce a apărut?”: textul care apare sub o noțiune din Teorie, după explicație și exemple (înainte de „Am înțeles”).
-- Până acum stătea într-o filă separată pe lecție („Curiozități”). Fiecare pas de teorie poate avea unul;
-- se citește odată cu pasul (aceleași politici RLS: elevul îl vede doar dacă pasul e publicat și lecția îi e deschisă).
alter table public.pasi add column de_ce text not null default '' check (char_length(de_ce) <= 8000);
