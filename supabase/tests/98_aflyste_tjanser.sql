-- Godtgørelse for aflyste tjanser. Kør efter 00_supabase_stub.sql og alle
-- migrationer.
--
-- Datoerne regnes ud fra current_date, så prøven ikke går i stykker, når
-- kalenderen går videre.

\set ON_ERROR_STOP on
\pset pager off

-- ---------------------------------------------------------------- opsætning
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111','anna@rvk.dk',  '{"name":"Anna Berg","team":"Damer 2"}'),
  ('a2222222-2222-2222-2222-222222222222','bo@rvk.dk',    '{"name":"Bo Dahl","team":"Herrer 1"}'),
  ('a3333333-3333-3333-3333-333333333333','sanne@rvk.dk', '{"name":"Sanne Mor"}'),
  ('a5555555-5555-5555-5555-555555555555','sara@rvk.dk',  '{"name":"Sara Datter","team":"Teen"}'),
  ('a4444444-4444-4444-4444-444444444444','formand@randersVK.dk','{"name":"Frida Mand"}');

select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
select public.admin_set_approval('a1111111-1111-1111-1111-111111111111', true);
select public.admin_set_approval('a2222222-2222-2222-2222-222222222222', true);
select public.admin_set_approval('a3333333-3333-3333-3333-333333333333', true);
select public.admin_set_approval('a5555555-5555-5555-5555-555555555555', true);

-- Sanne er hjælper for Sara: hun møder op, Sara får pointene.
select public.admin_set_helper('a3333333-3333-3333-3333-333333333333',
                               'a5555555-5555-5555-5555-555555555555', true, 'helper');

-- Fem tjanser, der rammer hver sin side af reglen.
insert into public.tasks (id, title, category, date, date_full, duration_type, time, location, points, spots_total, spots_left) values
  ('b0000000-0000-0000-0000-00000000000a','Kioskvagt om 5 dage','Hygge','om 5 dage',(current_date + 5)::text,'single','16:00','Arena',30,3,3),
  ('b0000000-0000-0000-0000-00000000000b','Kiosk om 14 dage','Hygge','om 14 dage',(current_date + 14)::text,'single','16:00','Arena',30,2,2),
  ('b0000000-0000-0000-0000-00000000000c','Kiosk om 15 dage','Hygge','om 15 dage',(current_date + 15)::text,'single','16:00','Arena',30,2,2),
  ('b0000000-0000-0000-0000-00000000000d','Sæsonrolle','Klubadministration','okt–apr',(current_date + 3)::text,'half_season','–','Klubhuset',150,2,2),
  ('b0000000-0000-0000-0000-00000000000e','Ulige point','Hygge','om 2 dage',(current_date + 2)::text,'single','16:00','Arena',25,2,2);

\echo ''
\echo '=== 1. Reglen: 14 dage giver, 15 dage giver ikke ==='
select public.aflysning_godtgoerelse(30,  0, true)  as paa_dagen,
       public.aflysning_godtgoerelse(30,  1, true)  as dagen_foer,
       public.aflysning_godtgoerelse(30, 14, true)  as fjorten_dage,
       public.aflysning_godtgoerelse(30, 15, true)  as femten_dage,
       public.aflysning_godtgoerelse(30, -3, true)  as efter_datoen;
\echo '    forventet: 15 | 15 | 15 | 0 | 15'

\echo ''
\echo '=== 2. Lange opgaver og ulæselige datoer holdes ude ==='
select public.aflysning_godtgoerelse(150, 3, false) as saesonrolle,
       public.aflysning_godtgoerelse(30, null, true) as uden_dato;
\echo '    forventet: 0 | 0'

\echo ''
\echo '=== 3. Der rundes NED — klubben giver aldrig mere end halvdelen ==='
select public.aflysning_godtgoerelse(25, 2, true) as af_25,
       public.aflysning_godtgoerelse(30, 2, true) as af_30,
       public.aflysning_godtgoerelse(0,  2, true) as af_0;
\echo '    forventet: 12 | 15 | 0'

-- Anna og Bo tager den nære tjans; Sanne tager den for Sara.
select set_config('test.uid','a1111111-1111-1111-1111-111111111111',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000a','a1111111-1111-1111-1111-111111111111');
select set_config('test.uid','a2222222-2222-2222-2222-222222222222',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000a','a2222222-2222-2222-2222-222222222222');
select set_config('test.uid','a3333333-3333-3333-3333-333333333333',false);
insert into public.task_claims (task_id, user_id, credited_to)
values ('b0000000-0000-0000-0000-00000000000a','a3333333-3333-3333-3333-333333333333','a5555555-5555-5555-5555-555555555555');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);

\echo ''
\echo '=== 4. Forhåndsvisningen siger, hvad der vil ske ==='
select titel, dato, enkeltdag, dages_varsel, tilmeldte, point_hver, navne
  from public.aflysning_forhaandsvisning('b0000000-0000-0000-0000-00000000000a');
\echo '    forventet: Kioskvagt om 5 dage | 5 dage | t | 3 tilmeldte | 15 point | Anna, Bo, Sanne'

\echo ''
\echo '=== 5. Aflysningen godtgør de tilmeldte ==='
select * from public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000a');
\echo '    forventet: 3 ramte | 15 point hver | 5 dages varsel'

select p.name, a.opgave_titel, a.point, a.fulde_point, a.dages_varsel
  from public.aflyste_tjanser a join public.profiles p on p.id = a.user_id
 order by p.name;
\echo '    forventet: Anna 15/30, Bo 15/30 — og SARA 15/30, ikke Sanne'

\echo ''
\echo '=== 6. Æren og pointene følger hver sin vej (hjælperen) ==='
select (select count(*) from public.aflyste_tjanser where user_id   = 'a5555555-5555-5555-5555-555555555555') as star_hos_sara,
       (select count(*) from public.aflyste_tjanser where user_id   = 'a3333333-3333-3333-3333-333333333333') as star_hos_sanne,
       (select count(*) from public.aflyste_tjanser where udfoert_af = 'a3333333-3333-3333-3333-333333333333') as sanne_moedte_op;
\echo '    forventet: 1 | 0 | 1'

\echo ''
\echo '=== 7. Det tæller i BIDRAGET, men ikke på ranglisten ==='
select p.name,
       p.points                     as ranglisten,
       public.bidrag_point(p.id)    as bidraget
  from public.profiles p
 where p.id in ('a1111111-1111-1111-1111-111111111111','a5555555-5555-5555-5555-555555555555')
 order by p.name;
\echo '    forventet: Anna 0 på ranglisten / 15 i bidraget — Sara 0 / 15'

\echo ''
\echo '=== 8. Opgaven er væk, og tilmeldingerne med den ==='
select (select count(*) from public.tasks where id = 'b0000000-0000-0000-0000-00000000000a')       as opgaven,
       (select count(*) from public.task_claims where task_id = 'b0000000-0000-0000-0000-00000000000a') as tilmeldinger;
\echo '    forventet: 0 | 0'

\echo ''
\echo '=== 9. ÉN besked pr. medlem — ikke to ==='
select p.name, count(*) as beskeder,
       bool_and(n.body like '%15 point%')        as naevner_pointene,
       bool_and(n.body like '%5 dage før%')      as naevner_varslet,
       bool_or(n.body like '%trukket tilbage%')  as siger_forkert_ting
  from public.notifications n join public.profiles p on p.id = n.user_id
 where n.type = 'task_cancelled'
 group by p.name order by p.name;
\echo '    forventet: Anna 1, Bo 1, Sanne 1 — alle med point og varsel, ingen "trukket tilbage"'

\echo ''
\echo '=== 10. Mailen er lagt i udbakken til alle tre ==='
select count(*) as mails, count(distinct to_email) as modtagere
  from public.email_outbox where kind = 'task_cancelled';
\echo '    forventet: 3 | 3'

\echo ''
\echo '=== 11. Aflyses der i god tid, godtgøres der ikke — og beskeden siger noget andet ==='
select set_config('test.uid','a1111111-1111-1111-1111-111111111111',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000c','a1111111-1111-1111-1111-111111111111');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
delete from public.notifications;
select * from public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000c');
select count(*) as godtgoerelser from public.aflyste_tjanser where opgave_titel = 'Kiosk om 15 dage';
select body like '%tage en anden tjans%' as siger_tag_en_anden,
       body like '%point%'               as lover_point
  from public.notifications where type = 'task_cancelled';
\echo '    forventet: 1 ramt, 0 point, 15 dages varsel | 0 godtgørelser | t | f'

\echo ''
\echo '=== 12. Grænsen: 14 dage godtgøres ==='
select set_config('test.uid','a2222222-2222-2222-2222-222222222222',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000b','a2222222-2222-2222-2222-222222222222');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
select point_hver, varsel from public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000b');
\echo '    forventet: 15 point | 14 dages varsel'

\echo ''
\echo '=== 13. En sæsonrolle godtgøres ikke, selv om den aflyses i morgen ==='
select set_config('test.uid','a1111111-1111-1111-1111-111111111111',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000d','a1111111-1111-1111-1111-111111111111');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
select ramte, point_hver from public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000d');
\echo '    forventet: 1 ramt | 0 point — den skal gøres op, ikke aflyses'

\echo ''
\echo '=== 14. En tjans, der ALLEREDE er gjort op, godtgøres ikke oveni ==='
insert into public.tasks (id, title, category, date, date_full, duration_type, time, location, points, spots_total, spots_left)
values ('b0000000-0000-0000-0000-00000000000f','Allerede gjort op','Hygge','i går',(current_date - 1)::text,'single','16:00','Arena',30,2,2);
select set_config('test.uid','a1111111-1111-1111-1111-111111111111',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000f','a1111111-1111-1111-1111-111111111111');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
select public.admin_confirm_task('b0000000-0000-0000-0000-00000000000f');
select ramte, point_hver from public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000f');
select count(*) as godtgoerelser from public.aflyste_tjanser where opgave_titel = 'Allerede gjort op';
\echo '    forventet: 0 ramte | 0 godtgørelser — den var udført'

\echo ''
\echo '=== 15. Ulige pointtal rundes ned hele vejen igennem ==='
select set_config('test.uid','a2222222-2222-2222-2222-222222222222',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-00000000000e','a2222222-2222-2222-2222-222222222222');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
select point_hver from public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000e');
select point, fulde_point from public.aflyste_tjanser where opgave_titel = 'Ulige point';
\echo '    forventet: 12 | 12 af 25'

\echo ''
\echo '=== 16. Medlemmet kan se sine egne godtgørelser ==='
select set_config('test.uid','a1111111-1111-1111-1111-111111111111',false);
select opgave_titel, point, fulde_point, dages_varsel from public.mine_aflyste();
\echo '    forventet: kun Annas egne — Kioskvagt om 5 dage, 15 af 30'

\echo ''
\echo '=== 17. Et almindeligt medlem kan hverken aflyse eller se forhåndsvisningen ==='
do $$ begin
  perform public.admin_aflys_opgave('b0000000-0000-0000-0000-00000000000f');
  raise notice 'FEJL: et medlem kunne aflyse';
exception when others then raise notice 'OK  – afvist: %', sqlerrm; end $$;
do $$ begin
  perform * from public.aflysning_forhaandsvisning('b0000000-0000-0000-0000-00000000000f');
  raise notice 'FEJL: et medlem kunne se forhåndsvisningen';
exception when others then raise notice 'OK  – afvist: %', sqlerrm; end $$;

\echo ''
\echo '=== 18. Ingen kan skrive i hovedbogen udenom funktionen ==='
select has_table_privilege('authenticated','public.aflyste_tjanser','select') as maa_laese,
       has_table_privilege('authenticated','public.aflyste_tjanser','insert') as maa_skrive,
       has_table_privilege('authenticated','public.aflyste_tjanser','update') as maa_rette,
       has_table_privilege('anon','public.aflyste_tjanser','select')          as anon_laeser;
\echo '    forventet: t | f | f | f'

\echo ''
\echo '=== 19. Sæsonnulstillingen rydder godtgørelserne med ==='
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
select count(*) as foer_nulstilling from public.aflyste_tjanser;
select archived_members, deleted_claims from public.admin_reset_season('NULSTIL', '2026/2027');
select count(*) as efter_nulstilling from public.aflyste_tjanser;
select public.bidrag_point('a1111111-1111-1111-1111-111111111111') as annas_bidrag_efter;
\echo '    forventet: flere før | 0 efter | 0 i bidraget'

\echo ''
\echo '=== 20. Forhåndsvisningen advarer om tjanser, der allerede er gjort op ==='
insert into public.tasks (id, title, category, date, date_full, duration_type, time, location, points, spots_total, spots_left)
values ('b0000000-0000-0000-0000-000000000010','Blandet','Hygge','om 3 dage',(current_date + 3)::text,'single','16:00','Arena',30,3,3);
select set_config('test.uid','a1111111-1111-1111-1111-111111111111',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-000000000010','a1111111-1111-1111-1111-111111111111');
select set_config('test.uid','a2222222-2222-2222-2222-222222222222',false);
insert into public.task_claims (task_id, user_id) values ('b0000000-0000-0000-0000-000000000010','a2222222-2222-2222-2222-222222222222');
select set_config('test.uid','a4444444-4444-4444-4444-444444444444',false);
-- Kun Anna gøres op.
select public.admin_set_claim_status('b0000000-0000-0000-0000-000000000010',
                                     'a1111111-1111-1111-1111-111111111111', 'completed', null);
select tilmeldte, gjort_op, point_hver, navne
  from public.aflysning_forhaandsvisning('b0000000-0000-0000-0000-000000000010');
\echo '    forventet: 1 tilmeldt (Bo) | 1 gjort op (Anna) | 15 point | kun Bo i navnene'

\echo ''
\echo '=== FÆRDIG ==='
