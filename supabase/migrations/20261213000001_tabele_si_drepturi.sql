-- xcience: tabelele aplicației și drepturile de acces.
-- Toată securitatea este aici, în baza de date. Pagina de pe GitHub este publică,
-- deci regulile de mai jos decid cine ce poate citi sau schimba.

-- ---------------------------------------------------------------- tabele

create table public.utilizatori (
  id uuid primary key references auth.users (id) on delete cascade,
  nume text not null check (char_length(nume) between 1 and 80),
  email text not null default '',
  rol text not null default 'elev' check (rol in ('profesor', 'elev')),
  stare text not null default 'asteptare' check (stare in ('asteptare', 'aprobat', 'blocat')),
  profil text check (profil in ('m1', 'sn', 'th')),
  clasa int check (clasa between 9 and 12),
  creat_la timestamptz not null default now()
);

create table public.subiecte (
  id uuid primary key default gen_random_uuid(),
  clasa int not null check (clasa between 9 and 12),
  domeniu text not null check (char_length(domeniu) between 1 and 60),
  titlu text not null check (char_length(titlu) between 1 and 200),
  detalii text not null default '' check (char_length(detalii) <= 4000),
  -- profilurile la care apare subiectul: m1 (mate-info), sn (științele naturii), th (tehnologic)
  profiluri text[] not null default '{m1}'
    check (profiluri <@ array['m1', 'sn', 'th'] and cardinality(profiluri) > 0),
  -- profilurile la care subiectul intră la bac
  bac text[] not null default '{}',
  pozitie int not null default 0,
  check (bac <@ profiluri)
);

create table public.pasi (
  id uuid primary key default gen_random_uuid(),
  subiect_id uuid not null references public.subiecte (id) on delete cascade,
  pozitie int not null default 0,
  titlu text not null check (char_length(titlu) between 1 and 200),
  continut text not null default '' check (char_length(continut) <= 20000),
  rezolvare text not null default '' check (char_length(rezolvare) <= 20000),
  publicat boolean not null default false
);
create index pasi_subiect on public.pasi (subiect_id, pozitie);

create table public.notite (
  id uuid primary key default gen_random_uuid(),
  subiect_id uuid not null references public.subiecte (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 8000),
  -- eu = doar profesorul, toti = toți elevii aprobați, unul = un singur elev
  vizibil text not null default 'eu' check (vizibil in ('eu', 'toti', 'unul')),
  elev_id uuid references public.utilizatori (id) on delete cascade,
  creat_la timestamptz not null default now(),
  check ((vizibil = 'unul') = (elev_id is not null))
);
create index notite_subiect on public.notite (subiect_id);

create table public.intrebari (
  id uuid primary key default gen_random_uuid(),
  elev_id uuid not null default auth.uid() references public.utilizatori (id) on delete cascade,
  subiect_id uuid not null references public.subiecte (id) on delete cascade,
  pas_id uuid references public.pasi (id) on delete set null,
  text text not null check (char_length(btrim(text)) between 1 and 2000),
  creat_la timestamptz not null default now(),
  raspuns text check (char_length(raspuns) <= 8000),
  raspuns_la timestamptz,
  citit_de_elev boolean not null default false
);
create index intrebari_elev on public.intrebari (elev_id);
create index intrebari_subiect on public.intrebari (subiect_id);

create table public.progres (
  elev_id uuid not null default auth.uid() references public.utilizatori (id) on delete cascade,
  pas_id uuid not null references public.pasi (id) on delete cascade,
  facut_la timestamptz not null default now(),
  primary key (elev_id, pas_id)
);

-- ---------------------------------------------------------------- funcții

-- Creează fișa utilizatorului la înregistrare. Rolul și starea nu se iau
-- niciodată din datele trimise de browser: orice cont nou e elev în așteptare.
create function public.utilizator_nou()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.utilizatori (id, nume, email, profil, clasa)
  values (
    new.id,
    coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'nume'), 80), ''), 'Elev fără nume'),
    coalesce(new.email, ''),
    case when new.raw_user_meta_data ->> 'profil' in ('m1', 'sn', 'th')
         then new.raw_user_meta_data ->> 'profil' end,
    case when new.raw_user_meta_data ->> 'clasa' in ('9', '10', '11', '12')
         then (new.raw_user_meta_data ->> 'clasa')::int end
  );
  return new;
end;
$$;

create trigger la_utilizator_nou
  after insert on auth.users
  for each row execute function public.utilizator_nou();

create function public.este_profesor()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.utilizatori
    where id = auth.uid() and rol = 'profesor' and stare = 'aprobat'
  );
$$;

create function public.are_acces()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.utilizatori
    where id = auth.uid() and stare = 'aprobat'
  );
$$;

create function public.la_raspuns()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.raspuns is distinct from old.raspuns then
    new.raspuns_la := case when new.raspuns is null then null else now() end;
    new.citit_de_elev := false;
  end if;
  return new;
end;
$$;

create trigger la_raspuns
  before update on public.intrebari
  for each row execute function public.la_raspuns();

-- Elevul își poate marca răspunsurile ca citite, fără să poată modifica altceva.
create function public.marcheaza_citite(p_subiect uuid default null)
returns void
language sql security definer set search_path = ''
as $$
  update public.intrebari
     set citit_de_elev = true
   where elev_id = auth.uid()
     and raspuns is not null
     and not citit_de_elev
     and (p_subiect is null or subiect_id = p_subiect);
$$;

revoke execute on function public.utilizator_nou(), public.la_raspuns()
  from public, anon, authenticated;
revoke execute on function public.este_profesor(), public.are_acces(), public.marcheaza_citite(uuid)
  from public, anon;
grant execute on function public.este_profesor(), public.are_acces(), public.marcheaza_citite(uuid)
  to authenticated, service_role;

-- ---------------------------------------------------------------- drepturi pe tabele și coloane

revoke all on public.utilizatori, public.subiecte, public.pasi,
              public.notite, public.intrebari, public.progres
  from anon, authenticated;

grant all on public.utilizatori, public.subiecte, public.pasi,
             public.notite, public.intrebari, public.progres
  to service_role;

grant select on public.utilizatori to authenticated;
-- rolul NU se poate schimba din aplicație, doar din panoul Supabase (SQL)
grant update (nume, stare, profil, clasa) on public.utilizatori to authenticated;

grant select, insert, update, delete on public.subiecte, public.pasi, public.notite to authenticated;

grant select, delete on public.intrebari to authenticated;
grant insert (subiect_id, pas_id, text) on public.intrebari to authenticated;
grant update (raspuns) on public.intrebari to authenticated;

grant select, delete on public.progres to authenticated;
grant insert (pas_id) on public.progres to authenticated;

-- ---------------------------------------------------------------- reguli pe rânduri

alter table public.utilizatori enable row level security;
alter table public.subiecte    enable row level security;
alter table public.pasi        enable row level security;
alter table public.notite      enable row level security;
alter table public.intrebari   enable row level security;
alter table public.progres     enable row level security;

create policy utilizatori_citire on public.utilizatori for select to authenticated
  using (id = (select auth.uid()) or (select public.este_profesor()));
create policy utilizatori_modificare on public.utilizatori for update to authenticated
  using ((select public.este_profesor()) and rol = 'elev')
  with check ((select public.este_profesor()) and rol = 'elev');

create policy subiecte_citire on public.subiecte for select to authenticated
  using ((select public.are_acces()));
create policy subiecte_profesor on public.subiecte for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));

create policy pasi_citire on public.pasi for select to authenticated
  using ((select public.este_profesor()) or ((select public.are_acces()) and publicat));
create policy pasi_profesor on public.pasi for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));

create policy notite_citire on public.notite for select to authenticated
  using (
    (select public.este_profesor())
    or (
      (select public.are_acces())
      and (vizibil = 'toti' or (vizibil = 'unul' and elev_id = (select auth.uid())))
    )
  );
create policy notite_profesor on public.notite for all to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));

create policy intrebari_citire on public.intrebari for select to authenticated
  using (
    (select public.este_profesor())
    or ((select public.are_acces()) and elev_id = (select auth.uid()))
  );
create policy intrebari_adaugare on public.intrebari for insert to authenticated
  with check (
    (select public.are_acces())
    and elev_id = (select auth.uid())
    and (
      pas_id is null
      or exists (select 1 from public.pasi p where p.id = pas_id and p.subiect_id = intrebari.subiect_id)
    )
  );
create policy intrebari_raspuns on public.intrebari for update to authenticated
  using ((select public.este_profesor())) with check ((select public.este_profesor()));
create policy intrebari_stergere on public.intrebari for delete to authenticated
  using ((select public.este_profesor()));

create policy progres_citire on public.progres for select to authenticated
  using (
    (select public.este_profesor())
    or ((select public.are_acces()) and elev_id = (select auth.uid()))
  );
create policy progres_adaugare on public.progres for insert to authenticated
  with check (
    (select public.are_acces())
    and elev_id = (select auth.uid())
    and exists (select 1 from public.pasi p where p.id = pas_id)
  );
create policy progres_stergere on public.progres for delete to authenticated
  using (elev_id = (select auth.uid()));
