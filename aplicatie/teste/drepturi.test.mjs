// Verifică cine ce poate face, prin același API pe care îl folosește pagina.
// Rulează doar pe Supabase local: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { clientAdmin, clientPublic, ok } from '../unelte/local.mjs';

const TABELE = ['utilizatori', 'subiecte', 'pasi', 'notite', 'intrebari', 'progres', 'acces', 'teme', 'rezolvari_teme', 'aplicatii', 'insemnari'];
const admin = clientAdmin();
const marca = `t${Date.now()}`;
const conturi = [];
let prof, ana, bogdan, nou, blocat, subiect, pasPublic, pasCiorna;

async function cont(nume, { rol = 'elev', stare = 'aprobat', meta = {} } = {}) {
  const email = `${marca}-${nume}@xcience.test`;
  const parola = 'parola-de-test-123';
  const client = clientPublic();
  // exact ca înregistrarea din pagină, inclusiv cu date pe care un elev le-ar putea falsifica
  const { user } = ok(await client.auth.signUp({ email, password: parola, options: { data: { nume, ...meta } } }));
  conturi.push(user.id);
  if (rol !== 'elev' || stare !== 'asteptare') {
    ok(await admin.from('utilizatori').update({ rol, stare }).eq('id', user.id));
  }
  return { client, id: user.id };
}

before(async () => {
  prof = await cont('prof', { rol: 'profesor' });
  ana = await cont('ana');
  bogdan = await cont('bogdan');
  nou = await cont('nou', { stare: 'asteptare', meta: { rol: 'profesor', stare: 'aprobat' } });
  blocat = await cont('blocat', { stare: 'blocat' });

  subiect = ok(await prof.client.from('subiecte')
    .insert({ clasa: 9, domeniu: 'Test', titlu: marca, profiluri: ['m1'], bac: ['m1'] }).select().single());
  [pasPublic, pasCiorna] = ok(await prof.client.from('pasi').insert([
    { subiect_id: subiect.id, pozitie: 1, titlu: 'public', publicat: true },
    { subiect_id: subiect.id, pozitie: 2, titlu: 'ciornă', publicat: false },
  ]).select().order('pozitie'));
  ok(await prof.client.from('notite').insert([
    { subiect_id: subiect.id, text: 'doar eu', vizibil: 'eu' },
    { subiect_id: subiect.id, text: 'toti', vizibil: 'toti' },
    { subiect_id: subiect.id, text: 'pentru ana', vizibil: 'unul', elev_id: ana.id },
    { subiect_id: subiect.id, text: 'pentru bogdan', vizibil: 'unul', elev_id: bogdan.id },
  ]));
  ok(await prof.client.from('acces').insert([
    { elev_id: ana.id, subiect_id: subiect.id },
    { elev_id: bogdan.id, subiect_id: subiect.id },
  ]));
});

test('fără subiectul deschis, elevul nu vede lecția și nu își poate deschide singur', async () => {
  const carina = await cont('carina');
  const pasi = async () => ok(await carina.client.from('pasi').select('titlu').eq('subiect_id', subiect.id));
  const notite = async () => ok(await carina.client.from('notite').select('text').eq('subiect_id', subiect.id));
  assert.deepEqual(await pasi(), []);
  assert.deepEqual(await notite(), []);
  assert.ok((await carina.client.from('acces').insert({ elev_id: carina.id, subiect_id: subiect.id })).error);
  assert.ok((await carina.client.from('progres').insert({ pas_id: pasPublic.id })).error);
  assert.deepEqual(ok(await carina.client.from('acces').select('*')), [], 'vede accesul altora');

  ok(await prof.client.from('acces').insert({ elev_id: carina.id, subiect_id: subiect.id }));
  assert.deepEqual((await pasi()).map((p) => p.titlu), ['public']);
  assert.deepEqual((await notite()).map((n) => n.text), ['toti']);
  await carina.client.from('acces').delete().eq('elev_id', carina.id);
  assert.equal((await pasi()).length, 1, 'elevul a șters accesul');

  ok(await prof.client.from('acces').delete().eq('elev_id', carina.id));
  assert.deepEqual(await pasi(), []);
});

after(async () => {
  if (subiect) ok(await admin.from('subiecte').delete().eq('id', subiect.id));
  for (const id of conturi) ok(await admin.auth.admin.deleteUser(id));
});

test('fără login nu se vede nimic', async () => {
  const anonim = clientPublic();
  for (const tabel of TABELE) {
    const { data } = await anonim.from(tabel).select('*');
    assert.ok(!data?.length, `anonim vede rânduri din ${tabel}`);
  }
});

test('un cont nou e elev în așteptare, orice ar trimite browserul', async () => {
  const eu = ok(await nou.client.from('utilizatori').select('*').single());
  assert.equal(eu.rol, 'elev');
  assert.equal(eu.stare, 'asteptare');
});

test('contul neaprobat și cel blocat nu văd materialele și nu pot întreba', async () => {
  for (const c of [nou, blocat]) {
    for (const tabel of ['subiecte', 'pasi', 'notite']) {
      assert.deepEqual(ok(await c.client.from(tabel).select('*')), [], tabel);
    }
    const { error } = await c.client.from('intrebari').insert({ subiect_id: subiect.id, text: 'salut' });
    assert.ok(error, 'a putut întreba');
  }
});

test('elevul nu se poate aproba sau promova singur', async () => {
  await nou.client.from('utilizatori').update({ stare: 'aprobat' }).eq('id', nou.id);
  await ana.client.from('utilizatori').update({ rol: 'profesor' }).eq('id', ana.id);
  const randuri = ok(await admin.from('utilizatori').select('id, rol, stare').in('id', [nou.id, ana.id]));
  assert.equal(randuri.find((r) => r.id === nou.id).stare, 'asteptare');
  assert.equal(randuri.find((r) => r.id === ana.id).rol, 'elev');
});

test('elevul doar vede programa', async () => {
  assert.ok(ok(await ana.client.from('subiecte').select('id')).length > 60);
  const ins = await ana.client.from('subiecte').insert({ clasa: 9, domeniu: 'x', titlu: 'x' });
  assert.ok(ins.error, 'a putut adăuga un subiect');
  await ana.client.from('subiecte').update({ titlu: 'stricat' }).eq('id', subiect.id);
  await ana.client.from('subiecte').delete().eq('id', subiect.id);
  assert.equal(ok(await admin.from('subiecte').select('titlu').eq('id', subiect.id).single()).titlu, marca);
  assert.ok((await ana.client.from('notite').insert({ subiect_id: subiect.id, text: 'x' })).error);
  assert.ok((await ana.client.from('pasi').insert({ subiect_id: subiect.id, titlu: 'x' })).error);
});

test('elevul vede doar pașii publicați', async () => {
  const pasi = ok(await ana.client.from('pasi').select('titlu').eq('subiect_id', subiect.id));
  assert.deepEqual(pasi.map((p) => p.titlu), ['public']);
});

test('notițele private rămân private', async () => {
  const ale = async (c) => ok(await c.client.from('notite').select('text').eq('subiect_id', subiect.id)).map((n) => n.text).sort();
  assert.deepEqual(await ale(ana), ['pentru ana', 'toti']);
  assert.deepEqual(await ale(bogdan), ['pentru bogdan', 'toti']);
  assert.equal((await ale(prof)).length, 4);
});

test('întrebare și răspuns: cine, unde, și fără a vedea întrebările altora', async () => {
  const falsuri = [{ elev_id: bogdan.id }, { raspuns: 'mi-am răspuns singur' }];
  for (const fals of falsuri) {
    const { error } = await ana.client.from('intrebari').insert({ subiect_id: subiect.id, text: 'x', ...fals });
    assert.ok(error, `a putut trimite ${Object.keys(fals)}`);
  }
  ok(await ana.client.from('intrebari').insert({ subiect_id: subiect.id, pas_id: pasPublic.id, text: 'Nu înțeleg' }));
  assert.deepEqual(ok(await bogdan.client.from('intrebari').select('*')), []);

  // aceeași cerere cu legături pe care o face pagina
  const [i] = ok(await prof.client.from('intrebari')
    .select('*, utilizatori(nume, email, profil, clasa), subiecte(titlu, clasa, domeniu), pasi(titlu)')
    .eq('subiect_id', subiect.id));
  assert.equal(i.utilizatori.nume, 'ana');
  assert.equal(i.subiecte.titlu, marca);
  assert.equal(i.pasi.titlu, 'public');

  await ana.client.from('intrebari').update({ raspuns: 'fals' }).eq('id', i.id);
  assert.equal(ok(await admin.from('intrebari').select('raspuns').eq('id', i.id).single()).raspuns, null);

  ok(await prof.client.from('intrebari').update({ raspuns: 'Uite așa.' }).eq('id', i.id));
  const laAna = async () => ok(await ana.client.from('intrebari').select('*').eq('id', i.id).single());
  let primit = await laAna();
  assert.equal(primit.raspuns, 'Uite așa.');
  assert.ok(primit.raspuns_la);
  assert.equal(primit.citit_de_elev, false);
  ok(await ana.client.rpc('marcheaza_citite', { p_subiect: subiect.id }));
  primit = await laAna();
  assert.equal(primit.citit_de_elev, true);
});

test('progresul: doar pe pași publicați și doar al meu', async () => {
  ok(await ana.client.from('progres').insert({ pas_id: pasPublic.id }));
  assert.ok((await ana.client.from('progres').insert({ pas_id: pasCiorna.id })).error, 'a bifat o ciornă');
  assert.deepEqual(ok(await bogdan.client.from('progres').select('*')), []);
  assert.ok(ok(await prof.client.from('progres').select('*')).some((p) => p.elev_id === ana.id));
});

test('elevul se vede doar pe el; profesorul nu poate face alți profesori din aplicație', async () => {
  assert.deepEqual(ok(await ana.client.from('utilizatori').select('id')).map((u) => u.id), [ana.id]);
  const { error } = await prof.client.from('utilizatori').update({ rol: 'profesor' }).eq('id', ana.id);
  assert.ok(error);
});

test('însemnările sunt personale și doar la pașii pe care îi vezi', async () => {
  ok(await ana.client.from('insemnari').insert({ pas_id: pasPublic.id, sectiune: 'Definiții', stea: true }));
  assert.ok((await ana.client.from('insemnari').insert({ pas_id: pasCiorna.id, sectiune: 'x', stea: true })).error,
    'a pus steluță la o ciornă');
  assert.ok((await ana.client.from('insemnari')
    .insert({ pas_id: pasPublic.id, sectiune: 'y', stea: true, utilizator_id: bogdan.id })).error);
  for (const c of [bogdan, prof]) assert.deepEqual(ok(await c.client.from('insemnari').select('*')), []);
  await bogdan.client.from('insemnari').delete().eq('pas_id', pasPublic.id);
  assert.equal(ok(await ana.client.from('insemnari').select('*')).length, 1);
  // copia textului de sub subtitlu (text_salvat): o scrie doar proprietarul, cel mult 20000 de caractere
  ok(await ana.client.from('insemnari')
    .insert({ pas_id: pasPublic.id, sectiune: 'Formule', stea: true, text_salvat: '> [verde] Formule' }));
  ok(await ana.client.from('insemnari').update({ text_salvat: '> [verde] Formule, corectat' }).eq('sectiune', 'Formule'));
  assert.ok((await ana.client.from('insemnari').update({ text_salvat: 'x'.repeat(20001) }).eq('sectiune', 'Formule')).error,
    'a salvat o copie mai lungă de 20000 de caractere');
  await bogdan.client.from('insemnari').update({ text_salvat: 'schimbat de altcineva' }).eq('sectiune', 'Formule');
  const [formule] = ok(await ana.client.from('insemnari').select('text_salvat').eq('sectiune', 'Formule'));
  assert.equal(formule.text_salvat, '> [verde] Formule, corectat');
  ok(await ana.client.from('insemnari').delete().eq('sectiune', 'Formule'));
});

test('după blocare, accesul dispare imediat', async () => {
  ok(await prof.client.from('utilizatori').update({ stare: 'blocat' }).eq('id', bogdan.id));
  assert.deepEqual(ok(await bogdan.client.from('subiecte').select('id')), []);
});
