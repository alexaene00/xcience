-- „Caietul meu”: copia textului de la subtitlul salvat.
-- Steluța și notița se leagă de lecție prin titlul exact al subtitlului. Dacă profesorul schimbă titlul sau scoate
-- secțiunea, caietul nu o mai găsește în lecție și, fără copie, nu are ce arăta. Cu copia, elevul vede ce a salvat.
-- Copia o scrie aplicația, numai la rândurile proprii: când pune steluța sau notița și când deschide caietul.

alter table public.insemnari
  add column text_salvat text not null default '' check (char_length(text_salvat) <= 20000);

grant insert (text_salvat) on public.insemnari to authenticated;
grant update (text_salvat) on public.insemnari to authenticated;
