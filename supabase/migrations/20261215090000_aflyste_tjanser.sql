-- ============================================================================
-- GODTGØRELSE FOR AFLYSTE TJANSER
--
-- Aflyses en tjans med kort varsel, har medlemmet holdt dagen fri for ingenting.
-- Klubben giver derfor HALVDELEN af pointene, når der aflyses 14 dage eller
-- mindre før tjansen — og de tæller med mod frivilligbidraget.
--
-- ---------------------------------------------------------------------------
-- HVORFOR EN HOVEDBOG OG IKKE BARE ET TAL
--
-- En aflysning er i virkeligheden en SLETNING: rækken i tasks forsvinder, og
-- tilmeldingerne går med den. Der er altså ingenting tilbage at hænge de 50 %
-- på bagefter.
--
-- Godtgørelsen får derfor sin egen tabel med tjansens titel, dato, varslet og
-- hvad den fulde værdi var. Det kunne også være lagt i bonus_points, men så
-- ville medlemmet se et tal uden historie — og om et halvt år kunne ingen
-- svare på, hvad de 15 point kom af.
--
-- Alternativet var at lade aflyste tjanser blive liggende med et "aflyst"-flag.
-- Det er pænere på papiret og rører hver eneste liste, kalender og
-- pladsoptælling i appen. Hovedbogen giver den samme historik for en brøkdel
-- af risikoen.
-- ============================================================================


-- ---------------------------------------------------------------- HOVEDBOGEN

create table if not exists public.aflyste_tjanser (
  id           uuid        primary key default gen_random_uuid(),
  -- Hvem pointene TÆLLER for. Tog en hjælper tjansen for sit barn, står
  -- barnet her — godtgørelsen følger samme vej som tjansen ville have gjort.
  user_id      uuid        not null references public.profiles(id) on delete cascade,
  -- Hvem der stod tilmeldt. De to er kun forskellige ved hjælpere og forældre.
  udfoert_af   uuid        references public.profiles(id) on delete set null,
  opgave_titel text        not null,
  opgave_dato  text        not null,
  point        int         not null check (point >= 0),
  fulde_point  int         not null,
  dages_varsel int,
  aflyst_af    uuid        references public.profiles(id) on delete set null,
  aflyst_at    timestamptz not null default now()
);

comment on table public.aflyste_tjanser is
  'Godtgørelse for tjanser, der blev aflyst med kort varsel. Pointene tæller mod frivilligbidraget. Skrives kun af admin_aflys_opgave().';

create index if not exists aflyste_tjanser_user_idx on public.aflyste_tjanser (user_id);

alter table public.aflyste_tjanser enable row level security;

-- Man ser sine egne; administratorer ser dem alle, fordi det er dem, der skal
-- kunne svare på, hvorfor et medlem har de point.
drop policy if exists aflyste_tjanser_select on public.aflyste_tjanser;
create policy aflyste_tjanser_select on public.aflyste_tjanser
  for select to authenticated
  using (user_id = (select auth.uid()) or public.get_my_role() in ('admin', 'super_admin'));

revoke all on public.aflyste_tjanser from anon;
revoke insert, update, delete on public.aflyste_tjanser from authenticated;


-- -------------------------------------------------------------------- REGLEN
--
-- Står ÉT sted, og både forhåndsvisningen og selve aflysningen spørger den.
-- Ellers kunne skærmen love noget andet, end der skete.
--
-- De to tal — 14 dage og halvdelen — står her og kun her.

create or replace function public.aflysning_godtgoerelse(
  p_point     int,
  p_varsel    int,
  p_enkeltdag boolean
)
returns int
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    -- Lange opgaver holdes ude. "14 dage før start" betyder ingenting for en
    -- rolle, der begyndte i juni; skal den stoppe midtvejs, er det rigtige at
    -- gøre den op, ikke at give halvdelen.
    when not coalesce(p_enkeltdag, false) then 0
    -- Kan datoen ikke læses, kan varslet ikke regnes ud, og så gætter vi ikke.
    when p_varsel is null                 then 0
    when p_varsel > 14                    then 0
    -- Rundet NED: klubben giver aldrig mere end halvdelen.
    else greatest(0, floor(coalesce(p_point, 0) / 2.0)::int)
  end;
$$;

comment on function public.aflysning_godtgoerelse(int, int, boolean) is
  'Halvdelen af pointene, når en enkeltdags-tjans aflyses 14 dage eller mindre før. Reglen står kun her.';


-- ------------------------------------------------------------ VARSLET I DAGE
--
-- Tjansens dato står som tekst. Kun ISO-formen kan regnes på; alt andet giver
-- null, og så godtgøres der ikke.

create or replace function public.aflysning_varsel(p_task uuid)
returns int
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select (t.date_full::date - current_date)
    from public.tasks t
   where t.id = p_task
     and t.date_full ~ '^\d{4}-\d{2}-\d{2}';
$$;


-- ----------------------------------------------------------- FORHÅNDSVISNING
--
-- Skærmen skal kunne fortælle, hvad der sker, FØR der trykkes: hvor mange der
-- står tilmeldt, hvor længe der er til, og hvad hver især får. Den spørger
-- samme regel som aflysningen selv.

create or replace function public.aflysning_forhaandsvisning(p_task uuid)
returns table (
  titel        text,
  dato         text,
  enkeltdag    boolean,
  dages_varsel int,
  tilmeldte    bigint,
  point_hver   int,
  navne        text,
  -- Tjanser, der ALLEREDE er gjort op. Aflyses opgaven, trækker appen deres
  -- point tilbage — og det skal stå på skærmen, før nogen trykker. Det er
  -- næsten altid tegn på, at det er en anden handling, man leder efter.
  gjort_op     bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_task   record;
  v_varsel int;
  v_enkelt boolean;
begin
  if public.get_my_role() not in ('admin', 'super_admin') then
    raise exception 'Kun administratorer kan aflyse tjanser';
  end if;

  select t.title, t.date, t.points, coalesce(t.duration_type, 'single') as dt
    into v_task
    from public.tasks t where t.id = p_task;

  if not found then
    raise exception 'Tjansen findes ikke';
  end if;

  v_enkelt := v_task.dt = 'single';
  v_varsel := public.aflysning_varsel(p_task);

  return query
    select v_task.title,
           v_task.date,
           v_enkelt,
           v_varsel,
           count(*) filter (where tc.status = 'signed_up'),
           public.aflysning_godtgoerelse(v_task.points, v_varsel, v_enkelt),
           coalesce(string_agg(p.name, ', ' order by p.name)
                      filter (where tc.status = 'signed_up'), ''),
           count(*) filter (where tc.status = 'completed')
      from public.task_claims tc
      join public.profiles p on p.id = tc.user_id
     where tc.task_id = p_task;
end;
$$;

comment on function public.aflysning_forhaandsvisning(uuid) is
  'Hvad en aflysning vil gøre: hvor mange der rammes, varslet i dage og pointene til hver. Samme regel som admin_aflys_opgave().';


-- ------------------------------------------------------------- AFLYSNINGEN
--
-- Rækkefølgen er det hele:
--
--   1. godtgørelsen skrives ned, MENS tjansen stadig findes
--   2. beskeden sendes, MENS tjansen stadig findes (mailen henter titel og
--      dato fra den)
--   3. først derefter slettes tjansen
--
-- Bytter man om på 1 og 3, er der ingen tjans at læse titlen af, og
-- godtgørelsen ville stå med et tomt navn.

create or replace function public.admin_aflys_opgave(p_task uuid)
returns table (
  ramte      int,
  point_hver int,
  varsel     int
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_task    record;
  v_varsel  int;
  v_enkelt  boolean;
  v_hver    int;
  v_ramte   int := 0;
  v_navn    text;
begin
  if public.get_my_role() not in ('admin', 'super_admin') then
    raise exception 'Kun administratorer kan aflyse tjanser';
  end if;

  select t.title, t.date, t.points, coalesce(t.duration_type, 'single') as dt
    into v_task
    from public.tasks t where t.id = p_task;

  if not found then
    raise exception 'Tjansen findes ikke';
  end if;

  v_enkelt := v_task.dt = 'single';
  v_varsel := public.aflysning_varsel(p_task);
  v_hver   := public.aflysning_godtgoerelse(v_task.points, v_varsel, v_enkelt);

  -- --- 1. Godtgørelsen ------------------------------------------------------
  -- Kun dem, der står TILMELDT. En tjans, der allerede er gjort op, har sine
  -- fulde point — er den udført, skal den ikke aflyses.
  if v_hver > 0 then
    insert into public.aflyste_tjanser
      (user_id, udfoert_af, opgave_titel, opgave_dato, point, fulde_point, dages_varsel, aflyst_af)
    select coalesce(tc.credited_to, tc.user_id),
           tc.user_id,
           v_task.title,
           v_task.date,
           v_hver,
           v_task.points,
           v_varsel,
           auth.uid()
      from public.task_claims tc
     where tc.task_id = p_task
       and tc.status = 'signed_up';
    get diagnostics v_ramte = row_count;
  else
    select count(*) into v_ramte
      from public.task_claims tc
     where tc.task_id = p_task and tc.status = 'signed_up';
  end if;

  -- --- 2. Beskeden ----------------------------------------------------------
  insert into public.notifications (user_id, type, title, body, action_task_id)
  select tc.user_id, 'task_cancelled',
         'En opgave er aflyst',
         '"' || v_task.title || '" den ' || v_task.date || ' er aflyst. '
           || case when v_hver > 0
                then 'Tjansen blev aflyst '
                     || case when v_varsel <= 0 then 'på selve dagen'
                             when v_varsel = 1  then 'dagen før'
                             else v_varsel || ' dage før' end
                     || ', og derfor får du ' || v_hver || ' point — halvdelen af de '
                     || v_task.points || '. De tæller med mod dit frivilligbidrag.'
                else 'Du skal ikke møde op. Du kan nå at tage en anden tjans i stedet.'
           end,
         p_task
    from public.task_claims tc
   where tc.task_id = p_task
     and tc.status = 'signed_up';

  -- --- 3. Og så væk med den -------------------------------------------------
  -- Flaget slår den gamle aflysningsbesked fra, så ingen får to.
  perform set_config('app.aflyser', 'on', true);
  delete from public.tasks where id = p_task;
  perform set_config('app.aflyser', 'off', true);

  insert into public.audit_log (type, action, actor_name, actor_id)
  select 'task',
         format('Aflyste "%s" (%s) — %s tilmeldte, %s point hver',
                v_task.title, v_task.date, v_ramte, v_hver),
         coalesce(p.name, 'Ukendt'), p.id
    from public.profiles p where p.id = auth.uid();

  return query select v_ramte, v_hver, v_varsel;
end;
$$;

comment on function public.admin_aflys_opgave(uuid) is
  'Aflyser en tjans: godtgør de tilmeldte med halvdelen ved kort varsel, giver dem besked og mail, og sletter derefter opgaven.';


-- ------------------------------------------------------- MED I REGNSKABET
--
-- Godtgørelsen tæller mod frivilligbidraget på linje med point fra tjanser.
-- Det er dét, der gør den til noget værd: bidragslisten, der afgør hvem der
-- skal have en regning på 400 kr., læser netop dette tal.
--
-- Den tæller IKKE på ranglisten. Ranglisten er, hvad man selv har lavet, og en
-- aflyst tjans er ikke lavet. Det er samme skel, appen allerede har mellem
-- egne point og bidrag.

create or replace function public.bidrag_point(p_user uuid)
returns int
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select greatest(0,
    coalesce((
      select sum(coalesce(tc.points_awarded, 0))::int
        from public.task_claims tc
       where tc.status = 'completed'
         and coalesce(tc.credited_to, tc.user_id) = p_user
    ), 0)
    + coalesce((
      select sum(a.point)::int
        from public.aflyste_tjanser a
       where a.user_id = p_user
    ), 0)
    + coalesce((select bonus_points from public.profiles where id = p_user), 0)
  );
$$;

comment on function public.bidrag_point(uuid) is
  'Point der tæller mod frivilligbidraget: egne tjanser + hjælpernes + godtgørelse for aflyste + bonus. Ranglisten bruger profiles.points i stedet.';


-- --------------------------------------------------------- MEDLEMMETS EGNE

create or replace function public.mine_aflyste()
returns table (
  opgave_titel text,
  opgave_dato  text,
  point        int,
  fulde_point  int,
  dages_varsel int,
  aflyst_at    timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select a.opgave_titel, a.opgave_dato, a.point, a.fulde_point, a.dages_varsel, a.aflyst_at
    from public.aflyste_tjanser a
   where a.user_id = auth.uid()
   order by a.aflyst_at desc;
$$;

comment on function public.mine_aflyste() is
  'Mine godtgørelser for aflyste tjanser. Vises på dashboardet, så pointene ikke dukker op af ingenting.';


-- ------------------------------------------------ INGEN DOBBELTE BESKEDER
--
-- task_changed_notify() sender "er fjernet. Dine point for opgaven er trukket
-- tilbage" til alle tilmeldte, hver gang en opgave slettes. Den besked er
-- forkert ved en godtgjort aflysning — og den ville komme OVEN I den rigtige.
-- Funktionen får derfor et flag at se efter; den er ellers uændret.

create or replace function public.task_changed_notify()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_changed text;
begin
  if tg_op = 'DELETE' then
    -- Aflyser admin gennem admin_aflys_opgave(), skriver DEN beskeden — og
    -- den kan fortælle om godtgørelsen, som denne her ikke kender til. Uden
    -- flaget ville medlemmet få to beskeder om den samme aflysning, og den
    -- ene ville sige, at pointene var trukket tilbage.
    if coalesce(current_setting('app.aflyser', true), '') = 'on' then
      return old;
    end if;

    insert into public.notifications (user_id, type, title, body)
    select tc.user_id, 'task_cancelled',
           'En opgave er aflyst',
           '"' || old.title || '" den ' || old.date || ' er fjernet. '
             || 'Dine point for opgaven er trukket tilbage.'
      from public.task_claims tc
     where tc.task_id = old.id;
    return old;
  end if;

  if new.date     is distinct from old.date
  or new.time     is distinct from old.time
  or new.location is distinct from old.location
  or new.title    is distinct from old.title then

    v_changed := case
      when new.date is distinct from old.date         then 'Ny dato: ' || new.date
      when new.time is distinct from old.time         then 'Nyt tidsrum: ' || coalesce(new.time, '–')
      when new.location is distinct from old.location then 'Nyt sted: ' || new.location
      else 'Opgaven har fået ny titel: ' || new.title
    end;

    insert into public.notifications (user_id, type, title, body, action_task_id)
    select tc.user_id, 'task_changed',
           'En af dine opgaver er ændret',
           '"' || new.title || '" · ' || v_changed,
           new.id
      from public.task_claims tc
     where tc.task_id = new.id
       and tc.user_id is distinct from auth.uid();
  end if;

  return new;
end;
$$;

-- --------------------------------------------- SÆSONNULSTILLINGEN RYDDER MED
--
-- Godtgørelserne hører til den sæson, de blev givet i. Funktionen er den
-- samme som før med én sætning tilføjet.

create or replace function public.admin_reset_season(
  p_confirm text,
  p_label   text
)
returns table (
  archived_members int,
  deleted_claims   int,
  closed_swaps     int,
  freed_tasks      int
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor  uuid := auth.uid();
  v_label  text := nullif(btrim(coalesce(p_label, '')), '');
  v_start  text;
  v_end    text;
  v_goal   int;
  v_members int;
  v_claims  int;
  v_swaps   int;
  v_tasks   int;
  v_points  int;
begin
  if public.get_my_role() <> 'super_admin' then
    raise exception 'Kun en super admin kan nulstille sæsonen';
  end if;

  -- Låsen. Uden det præcise ord sker der ingenting.
  if p_confirm is distinct from 'NULSTIL' then
    raise exception 'Nulstillingen blev ikke bekræftet. Skriv NULSTIL for at gennemføre.';
  end if;

  if v_label is null then
    raise exception 'Sæsonen skal have et navn, så arkivet kan findes igen';
  end if;

  if exists (select 1 from public.season_results where season_label = v_label) then
    raise exception 'Der findes allerede et arkiv med navnet "%". Vælg et andet navn.', v_label;
  end if;

  select value into v_start from public.settings where key = 'season_start';
  select value into v_end   from public.settings where key = 'season_end';
  select nullif(value, '')::int into v_goal from public.settings where key = 'point_goal';

  select coalesce(sum(points), 0)::int into v_points from public.profiles;

  -- Tælles FØR sletningen. Bagefter har tc_after_delete allerede givet
  -- pladserne fri, og en optælling ville vise 0 og se ud som om intet skete.
  select count(distinct task_id)::int into v_tasks from public.task_claims;

  -- --- 1. Arkivér, før noget slettes ---------------------------------------
  insert into public.season_results (
    season_label, season_start, season_end, user_id, name, team,
    points, bonus_points, tasks_done, point_goal, archived_by
  )
  select v_label, v_start, v_end, p.id, p.name, p.team,
         p.points, p.bonus_points, p.tasks_done, v_goal, v_actor
    from public.profiles p;

  get diagnostics v_members = row_count;

  -- --- 2. Ti triggerne, så ingen får 40 beskeder ---------------------------
  perform set_config('app.season_reset', 'on', true);

  -- --- 3. Luk byttetilbud, der peger på tilmeldinger der forsvinder --------
  update public.swap_offers
     set status = 'declined'
   where status in ('available', 'incoming', 'outgoing');
  get diagnostics v_swaps = row_count;

  -- --- 4. Slet tilmeldingerne ----------------------------------------------
  delete from public.task_claims;
  get diagnostics v_claims = row_count;

  -- --- 4b. Ryd godtgørelserne for aflyste tjanser --------------------------
  -- De tæller mod frivilligbidraget ligesom point fra tjanser, og de hører
  -- til den sæson, de blev givet i. Blev de stående, ville en godtgørelse fra
  -- sidste sæson tælle med i den nye — og det ville ingen opdage før til
  -- foråret, hvor regningerne skal sendes.
  delete from public.aflyste_tjanser;

  -- --- 5. Nulstil medlemmerne ----------------------------------------------
  update public.profiles
     set points       = 0,
         bonus_points = 0,
         tasks_done   = 0;

  -- --- 6. Giv pladserne fri igen -------------------------------------------
  -- tc_after_delete har allerede talt hver plads op. Dette er et sikkerhedsnet
  -- mod skævheder fra før, ikke selve frigivelsen — derfor rammer det normalt
  -- ingen rækker, og v_tasks er talt ovenfor.
  update public.tasks set spots_left = spots_total
   where spots_left is distinct from spots_total;

  perform set_config('app.season_reset', 'off', true);

  -- --- 7. Skriv det i loggen ------------------------------------------------
  insert into public.audit_log (type, action, actor_id, actor_name)
  values ('settings',
          'Nulstillede sæsonen "' || v_label || '". Arkiverede ' || v_members
            || ' medlemmer med i alt ' || v_points || ' point, slettede '
            || v_claims || ' tilmeldinger.',
          v_actor,
          (select name from public.profiles where id = v_actor));

  -- --- 8. Fortæl medlemmerne hvorfor deres point er væk --------------------
  insert into public.notifications (user_id, type, title, body)
  select p.id, 'season_reset', 'Ny sæson er begyndt',
         'Sæsonen "' || v_label || '" er gjort op, og alle er startet forfra på 0 point. '
           || 'Din stilling fra sidste sæson er gemt i klubbens arkiv.'
    from public.profiles p;

  return query select v_members, v_claims, v_swaps, v_tasks;
end;
$$;

-- --------------------------------------------------------------- RETTIGHEDER

revoke all on function public.aflysning_godtgoerelse(int, int, boolean) from public, anon;
revoke all on function public.aflysning_varsel(uuid)                    from public, anon;
revoke all on function public.aflysning_forhaandsvisning(uuid)          from public, anon;
revoke all on function public.admin_aflys_opgave(uuid)                  from public, anon;
revoke all on function public.mine_aflyste()                            from public, anon;
revoke all on function public.task_changed_notify()                     from public, anon, authenticated;

grant execute on function public.aflysning_godtgoerelse(int, int, boolean) to authenticated;
grant execute on function public.aflysning_varsel(uuid)                    to authenticated;
grant execute on function public.aflysning_forhaandsvisning(uuid)          to authenticated;
grant execute on function public.admin_aflys_opgave(uuid)                  to authenticated;
grant execute on function public.mine_aflyste()                            to authenticated;
