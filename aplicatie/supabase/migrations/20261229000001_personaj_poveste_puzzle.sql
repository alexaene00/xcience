-- The Heptagon Unit, lumea de joc: personajul elevului, povestea fiecărei misiuni și puzzle-urile de sfârșit de an.

-- ---------------------------------------------------------------- personaje
-- Agentul fiecărui elev: un nume de cod și alegerile de aspect (față, păr, costum...), ca JSON.
-- Pagina desenează personajul doar din opțiunile ei cunoscute, deci conținutul nu poate rula cod.
create table public.personaje (
  elev_id uuid primary key default auth.uid() references public.utilizatori (id) on delete cascade,
  nume_cod text not null default '' check (char_length(nume_cod) <= 30),
  aspect jsonb not null default '{}'::jsonb
    check (jsonb_typeof(aspect) = 'object' and pg_column_size(aspect) <= 2000)
);

-- ---------------------------------------------------------------- misiuni
-- Povestea unei lecții: briefingul de la început și raportul final. Ca „Curiozități”:
-- e ciornă până o aprobă profesorul și o vede doar elevul cu subiectul deschis.
create table public.misiuni (
  subiect_id uuid primary key references public.subiecte (id) on delete cascade,
  titlu text not null check (char_length(btrim(titlu)) between 1 and 120),
  briefing text not null check (char_length(btrim(briefing)) between 1 and 8000),
  epilog text not null default '' check (char_length(epilog) <= 4000),
  publicat boolean not null default false
);

-- ---------------------------------------------------------------- puzzle
-- Sezoanele (clasele) la care elevul a pus puzzle-ul în ordine.
create table public.puzzle (
  elev_id uuid not null default auth.uid() references public.utilizatori (id) on delete cascade,
  clasa smallint not null check (clasa between 9 and 12),
  rezolvat_la timestamptz not null default now(),
  primary key (elev_id, clasa)
);

revoke all on public.personaje, public.misiuni, public.puzzle from anon, authenticated;
grant all on public.personaje, public.misiuni, public.puzzle to service_role;
grant select on public.personaje, public.puzzle to authenticated;
grant insert (nume_cod, aspect) on public.personaje to authenticated;
grant update (nume_cod, aspect) on public.personaje to authenticated;
grant insert (elev_id, clasa) on public.puzzle to authenticated;
grant delete on public.puzzle to authenticated;
grant select, insert, update, delete on public.misiuni to authenticated;

alter table public.personaje enable row level security;
alter table public.misiuni enable row level security;
alter table public.puzzle enable row level security;

-- personaje: elevul își vede și își schimbă doar personajul lui; profesorul le vede pe toate.
create policy personaje_citire on public.personaje for select to authenticated
  using ((select public.este_profesor()) or ((select public.are_acces()) and elev_id = (select auth.uid())));
create policy personaje_adaugare on public.personaje for insert to authenticated
  with check ((select public.are_acces()) and elev_id = (select auth.uid()));
create policy personaje_modificare on public.personaje for update to authenticated
  using ((select public.are_acces()) and elev_id = (select auth.uid()))
  with check (elev_id = (select auth.uid()));

-- misiuni: la fel ca „Curiozități”.
create policy misiuni_citire on public.misiuni for select to authenticated
  using (
    (select public.este_profesor())
    or (
      (select public.are_acces())
      and publicat
      and exists (
        select 1 from public.acces a
        where a.elev_id = (select auth.uid()) and a.subiect_id = misiuni.subiect_id
      )
    )
  );
create policy misiuni_profesor on public.misiuni for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));

-- puzzle: elevul își vede și își notează doar sezoanele lui; profesorul le vede pe toate și le poate nota
-- sau șterge pentru oricine (de exemplu ca să deschidă un an unui elev care vine din altă școală).
create policy puzzle_citire on public.puzzle for select to authenticated
  using ((select public.este_profesor()) or ((select public.are_acces()) and elev_id = (select auth.uid())));
create policy puzzle_adaugare on public.puzzle for insert to authenticated
  with check ((select public.are_acces()) and elev_id = (select auth.uid()));
create policy puzzle_profesor on public.puzzle for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));
