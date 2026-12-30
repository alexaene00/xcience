-- Serialul: la începutul fiecărei misiuni, „Până acum” rezumă pe scurt episodul trecut.
alter table public.misiuni
  add column recapitulare text not null default '' check (char_length(recapitulare) <= 3000);
