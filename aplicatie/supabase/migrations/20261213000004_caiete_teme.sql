-- Fiecare lecție are trei caiete (teorie, exerciții la clasă, teme).
-- Elevul trimite tema, profesorul o corectează.

alter table public.pasi add column caiet text not null default 'teorie'
  check (caiet in ('teorie', 'clasa', 'tema'));
-- Rezolvarea unei teme nu stă în "pasi", pe care elevul o citește; are tabelul ei.
alter table public.pasi add constraint tema_fara_rezolvare check (caiet <> 'tema' or rezolvare = '');

-- La un exercițiu din clasă elevul spune dacă l-a scos singur.
alter table public.progres add column singur boolean;
grant insert (singur) on public.progres to authenticated;

create table public.teme (
  elev_id uuid not null default auth.uid() references public.utilizatori (id) on delete cascade,
  pas_id uuid not null references public.pasi (id) on delete cascade,
  raspuns text not null check (char_length(btrim(raspuns)) between 1 and 4000),
  trimis_la timestamptz not null default now(),
  verdict text check (verdict in ('corect', 'refacut')),
  comentariu text not null default '' check (char_length(comentariu) <= 4000),
  corectat_la timestamptz,
  primary key (elev_id, pas_id)
);
create index teme_pas on public.teme (pas_id);

create table public.rezolvari_teme (
  pas_id uuid primary key references public.pasi (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 20000)
);

-- Elevul schimbă doar răspunsul (și atunci corectura veche se șterge),
-- profesorul doar verdictul și comentariul.
create function public.la_tema()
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
    new.trimis_la := old.trimis_la;
    new.corectat_la := case when new.verdict is null then null else now() end;
  end if;
  return new;
end;
$$;
create trigger la_tema
  before update on public.teme
  for each row execute function public.la_tema();
revoke execute on function public.la_tema() from public, anon, authenticated;

revoke all on public.teme, public.rezolvari_teme from anon, authenticated;
grant all on public.teme, public.rezolvari_teme to service_role;
grant select, delete on public.teme to authenticated;
grant insert (pas_id, raspuns) on public.teme to authenticated;
grant update (raspuns, verdict, comentariu) on public.teme to authenticated;
grant select, insert, update, delete on public.rezolvari_teme to authenticated;

alter table public.teme enable row level security;
alter table public.rezolvari_teme enable row level security;

create policy teme_citire on public.teme for select to authenticated
  using (
    (select public.este_profesor())
    or ((select public.are_acces()) and elev_id = (select auth.uid()))
  );
-- "pasi" are regulile lui, deci elevul trimite teme doar la pașii pe care îi vede.
create policy teme_trimitere on public.teme for insert to authenticated
  with check (
    (select public.are_acces())
    and elev_id = (select auth.uid())
    and exists (select 1 from public.pasi p where p.id = pas_id and p.caiet = 'tema')
  );
-- O temă marcată corectă nu se mai schimbă.
create policy teme_refacere on public.teme for update to authenticated
  using (
    (select public.are_acces())
    and elev_id = (select auth.uid())
    and verdict is distinct from 'corect'
  )
  with check (elev_id = (select auth.uid()) and verdict is null);
create policy teme_corectare on public.teme for update to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));
create policy teme_stergere on public.teme for delete to authenticated
  using ((select public.este_profesor()));

-- Elevul vede rezolvarea abia după ce tema lui a fost marcată corectă.
create policy rezolvari_teme_citire on public.rezolvari_teme for select to authenticated
  using (
    (select public.are_acces())
    and exists (
      select 1 from public.teme t
      where t.pas_id = rezolvari_teme.pas_id
        and t.elev_id = (select auth.uid())
        and t.verdict = 'corect'
    )
  );
create policy rezolvari_teme_profesor on public.rezolvari_teme for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));
