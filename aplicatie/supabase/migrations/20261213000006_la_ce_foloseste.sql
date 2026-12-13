-- "La ce folosește": un text pe lecție despre unde se folosește în viața reală.
-- Ca pașii: e ciornă până îl aprobă profesorul și îl vede doar elevul cu subiectul deschis.

create table public.aplicatii (
  subiect_id uuid primary key references public.subiecte (id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 8000),
  publicat boolean not null default false
);

revoke all on public.aplicatii from anon, authenticated;
grant all on public.aplicatii to service_role;
grant select, insert, update, delete on public.aplicatii to authenticated;

alter table public.aplicatii enable row level security;

create policy aplicatii_citire on public.aplicatii for select to authenticated
  using (
    (select public.este_profesor())
    or (
      (select public.are_acces())
      and publicat
      and exists (
        select 1 from public.acces a
        where a.elev_id = (select auth.uid()) and a.subiect_id = aplicatii.subiect_id
      )
    )
  );
create policy aplicatii_profesor on public.aplicatii for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));
