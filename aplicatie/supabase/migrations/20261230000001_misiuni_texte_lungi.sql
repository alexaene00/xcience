-- Povestea unui episod e un roman, nu un paragraf: briefingul și raportul final pot avea până la 20.000 de caractere.
-- Un episod se întinde pe mai multe lecții (un capitol): începutul stă la prima, încheierea la ultima,
-- deci una dintre cele două părți poate lipsi, dar nu amândouă.
alter table public.misiuni
  alter column briefing set default '',
  drop constraint misiuni_briefing_check,
  drop constraint misiuni_epilog_check,
  add constraint misiuni_briefing_lungime check (char_length(briefing) <= 20000),
  add constraint misiuni_epilog_lungime check (char_length(epilog) <= 20000),
  add constraint misiuni_nu_e_goala check (char_length(btrim(briefing)) + char_length(btrim(epilog)) > 0);
