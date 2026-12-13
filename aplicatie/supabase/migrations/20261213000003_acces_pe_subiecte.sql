-- Fiecare elev vede lecțiile doar la subiectele pe care i le deschide profesorul.
-- Titlurile din programă rămân vizibile; pașii și notițele comune, nu.

create table public.acces (
  elev_id uuid not null references public.utilizatori (id) on delete cascade,
  subiect_id uuid not null references public.subiecte (id) on delete cascade,
  dat_la timestamptz not null default now(),
  primary key (elev_id, subiect_id)
);
create index acces_subiect on public.acces (subiect_id);

revoke all on public.acces from anon, authenticated;
grant all on public.acces to service_role;
grant select, delete on public.acces to authenticated;
grant insert (elev_id, subiect_id) on public.acces to authenticated;

alter table public.acces enable row level security;

create policy acces_citire on public.acces for select to authenticated
  using (
    (select public.este_profesor())
    or ((select public.are_acces()) and elev_id = (select auth.uid()))
  );
create policy acces_profesor on public.acces for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));

drop policy pasi_citire on public.pasi;
create policy pasi_citire on public.pasi for select to authenticated
  using (
    (select public.este_profesor())
    or (
      (select public.are_acces())
      and publicat
      and exists (
        select 1 from public.acces a
        where a.elev_id = (select auth.uid()) and a.subiect_id = pasi.subiect_id
      )
    )
  );

-- O notiță scrisă pentru un singur elev ajunge la el și dacă subiectul nu e deschis.
drop policy notite_citire on public.notite;
create policy notite_citire on public.notite for select to authenticated
  using (
    (select public.este_profesor())
    or (
      (select public.are_acces())
      and (
        (vizibil = 'unul' and elev_id = (select auth.uid()))
        or (vizibil = 'toti' and exists (
          select 1 from public.acces a
          where a.elev_id = (select auth.uid()) and a.subiect_id = notite.subiect_id
        ))
      )
    )
  );
