-- Sfârșitul anului: când elevul are medalia la toate misiunile unui an (clasa IX–XII), primește gradul și află o parte din mister.
-- Textul dezvăluirii stă aici, în baza de date, nu în depozitul public. Ca „misiuni”: ciornă până o aprobă profesorul.
-- Puzzle-ul de până acum nu mai e folosit; tabelul `puzzle` rămâne neatins, cu ce a notat fiecare elev.
create table public.finaluri_an (
  clasa smallint primary key check (clasa between 9 and 12),
  titlu text not null check (char_length(btrim(titlu)) between 1 and 120),
  continut text not null check (char_length(btrim(continut)) between 1 and 20000),
  publicat boolean not null default false
);

revoke all on public.finaluri_an from anon, authenticated;
grant all on public.finaluri_an to service_role;
grant select, insert, update, delete on public.finaluri_an to authenticated;

alter table public.finaluri_an enable row level security;

-- Elevul o vede doar după ce profesorul a publicat-o; ce arată pagina și când (după medalii) hotărăște jocul.
create policy finaluri_an_citire on public.finaluri_an for select to authenticated
  using ((select public.este_profesor()) or ((select public.are_acces()) and publicat));
create policy finaluri_an_profesor on public.finaluri_an for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));
