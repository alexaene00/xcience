-- Tema se poate trimite ca poză. Rezolvarea apare după trimitere, iar tema trimisă
-- nu se mai schimbă decât dacă profesorul o trimite înapoi.

alter table public.teme add column poze text[] not null default '{}';

-- Fiecare elev are folderul lui: elev/pas/fișier.
create function public.poze_din_folder(poze text[], folder text)
returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(bool_and(starts_with(p, folder)), true) from unnest(poze) as p;
$$;

alter table public.teme drop constraint teme_raspuns_check;
alter table public.teme add constraint teme_continut check (
  char_length(raspuns) <= 4000
  and cardinality(poze) <= 6
  and (btrim(raspuns) <> '' or cardinality(poze) > 0)
);
alter table public.teme add constraint teme_poze_proprii
  check (public.poze_din_folder(poze, elev_id::text || '/' || pas_id::text || '/'));

grant insert (poze), update (poze) on public.teme to authenticated;

create or replace function public.la_tema()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.elev_id := old.elev_id;
  new.pas_id := old.pas_id;
  if auth.uid() = old.elev_id then
    new.verdict := null;
    new.comentariu := '';
    new.corectat_la := null;
    new.trimis_la := now();
  else
    new.raspuns := old.raspuns;
    new.poze := old.poze;
    new.trimis_la := old.trimis_la;
    new.corectat_la := case when new.verdict is null then null else now() end;
  end if;
  return new;
end;
$$;

drop policy teme_refacere on public.teme;
create policy teme_refacere on public.teme for update to authenticated
  using (
    (select public.are_acces())
    and elev_id = (select auth.uid())
    and verdict = 'refacut'
  )
  with check (elev_id = (select auth.uid()) and verdict is null);

drop policy rezolvari_teme_citire on public.rezolvari_teme;
create policy rezolvari_teme_citire on public.rezolvari_teme for select to authenticated
  using (
    (select public.are_acces())
    and exists (select 1 from public.pasi p where p.id = rezolvari_teme.pas_id)
    and exists (
      select 1 from public.teme t
      where t.pas_id = rezolvari_teme.pas_id and t.elev_id = (select auth.uid())
    )
  );

-- Pozele stau într-un spațiu privat. Elevul adaugă doar în folderul lui și nu poate
-- înlocui sau șterge un fișier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('teme', 'teme', false, 5242880, array['image/jpeg']);

create policy teme_poze_incarcare on storage.objects for insert to authenticated
  with check (
    bucket_id = 'teme'
    and (select public.are_acces())
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.pasi p
      where p.id::text = (storage.foldername(objects.name))[2] and p.caiet = 'tema'
    )
  );
create policy teme_poze_citire on storage.objects for select to authenticated
  using (
    bucket_id = 'teme'
    and (
      (select public.este_profesor())
      or ((select public.are_acces()) and (storage.foldername(objects.name))[1] = (select auth.uid())::text)
    )
  );
create policy teme_poze_stergere on storage.objects for delete to authenticated
  using (bucket_id = 'teme' and (select public.este_profesor()));
