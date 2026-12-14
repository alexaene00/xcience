-- „Caietul meu”: steluțe și notițe pe care fiecare și le pune la subtitlurile din lecții.
-- Sunt personale: nici profesorul nu le vede pe ale elevilor.

create table public.insemnari (
  id uuid primary key default gen_random_uuid(),
  utilizator_id uuid not null default auth.uid() references public.utilizatori (id) on delete cascade,
  pas_id uuid not null references public.pasi (id) on delete cascade,
  -- textul subtitlului din pas
  sectiune text not null check (char_length(sectiune) between 1 and 300),
  stea boolean not null default false,
  notita text not null default '' check (char_length(notita) <= 4000),
  creat_la timestamptz not null default now(),
  unique (utilizator_id, pas_id, sectiune),
  check (stea or btrim(notita) <> '')
);

revoke all on public.insemnari from anon, authenticated;
grant all on public.insemnari to service_role;
grant select, delete on public.insemnari to authenticated;
grant insert (pas_id, sectiune, stea, notita) on public.insemnari to authenticated;
grant update (stea, notita) on public.insemnari to authenticated;

alter table public.insemnari enable row level security;

create policy insemnari_citire on public.insemnari for select to authenticated
  using ((select public.are_acces()) and utilizator_id = (select auth.uid()));
-- "pasi" are regulile lui, deci pui însemnări doar la pașii pe care îi vezi.
create policy insemnari_adaugare on public.insemnari for insert to authenticated
  with check (
    (select public.are_acces())
    and utilizator_id = (select auth.uid())
    and exists (select 1 from public.pasi p where p.id = pas_id)
  );
create policy insemnari_modificare on public.insemnari for update to authenticated
  using ((select public.are_acces()) and utilizator_id = (select auth.uid()))
  with check (utilizator_id = (select auth.uid()));
create policy insemnari_stergere on public.insemnari for delete to authenticated
  using (utilizator_id = (select auth.uid()));
