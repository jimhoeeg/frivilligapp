// Browsertjek af aflysning med godtgørelse: admin-dialogen og dashboardet.
import { chromium } from "playwright";
import { findChromium } from "./hjaelp.mjs";

const REF  = "mohrmjirotuabsjppank";
const BASE = "http://127.0.0.1:4192";

let ok = 0, fejl = 0;
const tjek = (navn, b, ekstra = "") => {
  if (b) { ok++; console.log(`  ok   ${navn}`); }
  else { fejl++; console.log(`  FEJL ${navn}${ekstra ? " — " + ekstra : ""}`); }
};

const FRIDA = "99999999-9999-9999-9999-999999999999";
const ANNA  = "11111111-1111-1111-1111-111111111111";

const profil = (id, navn, rolle) => ({
  id, name: navn, email: `${navn.split(" ")[0].toLowerCase()}@rvk.dk`, phone: "", team: "Damer 2",
  initials: navn.split(" ").map((n) => n[0]).slice(0, 2).join(""), role: rolle,
  points: 60, tasks_done: 2, avatar_url: null, approved: true,
  admin_requested: false, email_reminders: true,
});

const OPGAVER = [
  { id: "t-naer",   title: "Kioskvagt om 5 dage", category: "Hygge og Socialt", icon: "kiosk",
    date: "Lør 20. dec", date_full: "2026-12-20", duration_type: "single", time: "16:00",
    location: "Arena", points: 30, difficulty: "Let", urgent: false, spots_total: 3, spots_left: 0, event_navn: null },
  { id: "t-fjern",  title: "Kiosk om en måned", category: "Hygge og Socialt", icon: "kiosk",
    date: "Fre 15. jan", date_full: "2027-01-15", duration_type: "single", time: "16:00",
    location: "Arena", points: 30, difficulty: "Let", urgent: false, spots_total: 2, spots_left: 1, event_navn: null },
  { id: "t-saeson", title: "Bestyrelsespost", category: "Klubadministration", icon: "board",
    date: "jun–dec", date_full: "2026-06-13", duration_type: "half_season", time: "–",
    location: "Klubhuset", points: 150, difficulty: "Hård", urgent: false, spots_total: 5, spots_left: 4, event_navn: null },
  { id: "t-tom",    title: "Ingen har taget den", category: "Hygge og Socialt", icon: "cake",
    date: "Man 21. dec", date_full: "2026-12-21", duration_type: "single", time: "–",
    location: "Hjemme", points: 10, difficulty: "Let", urgent: false, spots_total: 2, spots_left: 2, event_navn: null },
  { id: "t-gjort",  title: "Allerede gjort op", category: "Hygge og Socialt", icon: "kiosk",
    date: "Søn 14. dec", date_full: "2026-12-14", duration_type: "single", time: "16:00",
    location: "Arena", points: 30, difficulty: "Let", urgent: false, spots_total: 2, spots_left: 1, event_navn: null },
];

// Hvad databasen ville svare for hver af dem.
const FORHAAND = {
  "t-naer":   { titel: "Kioskvagt om 5 dage", dato: "Lør 20. dec", enkeltdag: true,  dages_varsel: 5,  tilmeldte: 3, point_hver: 15, navne: "Anna Berg, Bo Dahl, Sanne Mor", gjort_op: 0 },
  "t-fjern":  { titel: "Kiosk om en måned",   dato: "Fre 15. jan", enkeltdag: true,  dages_varsel: 31, tilmeldte: 1, point_hver: 0,  navne: "Anna Berg", gjort_op: 0 },
  "t-saeson": { titel: "Bestyrelsespost",     dato: "jun–dec",     enkeltdag: false, dages_varsel: -185, tilmeldte: 1, point_hver: 0, navne: "Bo Dahl", gjort_op: 0 },
  "t-tom":    { titel: "Ingen har taget den", dato: "Man 21. dec", enkeltdag: true,  dages_varsel: 6,  tilmeldte: 0, point_hver: 5,  navne: "", gjort_op: 0 },
  "t-gjort":  { titel: "Allerede gjort op",   dato: "Søn 14. dec", enkeltdag: true,  dages_varsel: -1, tilmeldte: 1, point_hver: 15, navne: "Bo Dahl", gjort_op: 1 },
};

const AFLYSTE = [
  { opgave_titel: "Kioskvagt om 5 dage", opgave_dato: "Lør 20. dec", point: 15, fulde_point: 30, dages_varsel: 5,  aflyst_at: "2026-12-15T10:00:00Z" },
  { opgave_titel: "Boldlanger",          opgave_dato: "Ons 3. dec",  point: 10, fulde_point: 20, dages_varsel: 1,  aflyst_at: "2026-12-02T10:00:00Z" },
];

const svar = (route, krop, status = 200) =>
  route.fulfill({ status, contentType: "application/json",
    headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" },
    body: JSON.stringify(krop) });

async function start(browser, { mig = FRIDA, rolle = "super_admin", aflyste = [] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const kald = [];
  const mine = profil(mig, mig === FRIDA ? "Frida Mand" : "Anna Berg", rolle);

  await ctx.route(`**/*${REF}.supabase.co/**`, async (route) => {
    const req = route.request(); const url = req.url(); const m = req.method();
    if (m === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });

    if (url.includes("/rpc/")) {
      let krop = null;
      try { krop = JSON.parse(req.postData() || "null"); } catch { /* ignoreres */ }
      const navn = url.split("/rpc/")[1].split("?")[0];
      kald.push({ navn, krop });
      if (navn === "my_profile")  return svar(route, mine);
      if (navn === "my_bidrag")   return svar(route, { bidrag: 85, fra_hjaelpere: 0, givet: 0, kun_hjaelper: false, er_hjaelper: false });
      if (navn === "mine_aflyste") return svar(route, aflyste);
      if (navn === "aflysning_forhaandsvisning") return svar(route, [FORHAAND[krop.p_task]]);
      if (navn === "admin_aflys_opgave") {
        const f = FORHAAND[krop.p_task];
        return svar(route, [{ ramte: Number(f.tilmeldte), point_hver: Number(f.tilmeldte) ? f.point_hver : 0, varsel: f.dages_varsel }]);
      }
      if (navn === "admin_pending_confirm" || navn === "admin_list_members") return svar(route, []);
      return svar(route, []);
    }
    if (url.includes("/rest/v1/tasks"))        return svar(route, OPGAVER);
    if (url.includes("/rest/v1/settings"))     return svar(route, [{ key: "point_goal", value: "200" }]);
    if (url.includes("/rest/v1/maanedens"))    return svar(route, []);
    if (url.includes("/rest/v1/task_claims"))  return svar(route, []);
    if (url.includes("/rest/v1/profiles"))     return svar(route, [mine]);
    return svar(route, []);
  });

  const page = await ctx.newPage();
  page.on("pageerror", (e) => { fejl++; console.log("  FEJL sidefejl:", e.message); });
  await page.addInitScript(([ref, id]) => {
    localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify({
      access_token: "stub.token.stub", token_type: "bearer", expires_in: 3600, expires_at: 4102444800,
      refresh_token: "r", user: { id, email: "x@rvk.dk", aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} },
    }));
  }, [REF, mig]);
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-fane="volleyball"]', { timeout: 15000 });
  return { ctx, page, kald };
}

const tekst = async (page) => (await page.locator("body").innerText()).toString();

async function iAdmin(browser) {
  const r = await start(browser, {});
  await r.page.locator('button:has-text("Profil")').last().click();
  await r.page.waitForTimeout(300);
  await r.page.locator('button:has-text("Åbn admin-panel")').click();
  await r.page.waitForTimeout(700);
  await r.page.locator('button:has-text("Opgaver")').first().click();
  await r.page.waitForTimeout(500);
  return r;
}

// Åbner ⋮-menuen på en BESTEMT tjans og trykker Aflys. Rækken findes på sit
// id og ikke på sin titel: listen sorteres efter dato, så titel-opslag ramte
// den forkerte række.
async function aabnAflys(page, id) {
  await page.locator(`[data-opgave="${id}"] button:has(svg.lucide-ellipsis-vertical), [data-opgave="${id}"] button:has(svg.lucide-more-vertical)`).first().click();
  await page.waitForTimeout(250);
  await page.locator('button:has-text("Aflys opgave")').first().click();
  await page.waitForTimeout(450);
}

const browser = await chromium.launch({ executablePath: findChromium() });

{
  console.log("\n== Admin: menupunktet ==");
  const { ctx, page } = await iAdmin(browser);
  await page.locator('[data-opgave="t-naer"] button:has(svg.lucide-ellipsis-vertical), [data-opgave="t-naer"] button:has(svg.lucide-more-vertical)').first().click();
  await page.waitForTimeout(250);
  const t = await tekst(page);
  tjek("Menuen siger \"Aflys opgave\"", t.includes("Aflys opgave"));
  tjek("Den siger ikke længere \"Slet opgave\"", !t.includes("Slet opgave"));
  await ctx.close();
}

{
  console.log("\n== Dialogen: kort varsel, godtgørelse ==");
  const { ctx, page, kald } = await iAdmin(browser);
  await aabnAflys(page, "t-naer");

  tjek("Dialogen åbner", await page.locator('[data-dialog="aflys"]').isVisible());
  tjek("Den spurgte databasen om netop den tjans",
       kald.some((k) => k.navn === "aflysning_forhaandsvisning" && k.krop?.p_task === "t-naer"),
       JSON.stringify(kald.filter((k) => k.navn === "aflysning_forhaandsvisning").map((k) => k.krop)));

  const t = await tekst(page);
  tjek("Titlen står i spørgsmålet", t.includes('Aflys "Kioskvagt om 5 dage"?'));
  tjek("Varslet står der", t.includes("Tjansen er om 5 dage"), t.match(/Tjansen er[^\n]*/)?.[0]);
  tjek("Antal og point står der", t.includes("3 medlemmer får 15 point hver"), t.match(/\d+ medlem[^\n]*/)?.[0]);
  tjek("Den siger at det er halvdelen", t.includes("Halvdelen af tjansens point"));
  tjek("Den siger at det tæller mod bidraget", t.includes("frivilligbidrag"));
  tjek("Navnene står der", t.includes("Anna Berg, Bo Dahl, Sanne Mor"));
  tjek("Den siger at de får besked og mail", t.includes("besked i appen og en mail"));
  tjek("Knappen hedder Aflys tjansen", await page.locator('button:has-text("Aflys tjansen")').isVisible());
  await ctx.close();
}

{
  console.log("\n== Dialogen: god varsel, ingen godtgørelse ==");
  const { ctx, page } = await iAdmin(browser);
  await aabnAflys(page, "t-fjern");
  const t = await tekst(page);
  tjek("Den siger at der ikke gives point", t.includes("får ingen point"));
  tjek("Den forklarer hvorfor", t.includes("mere end 14 dage"));
  tjek("Den lover ikke halvdelen", !t.includes("Halvdelen af tjansens point"));
  tjek("Ingen godtgørelses-kort", await page.locator('[data-godtgoer="ja"]').count() === 0);
  await ctx.close();
}

{
  console.log("\n== Dialogen: sæsonopgave ==");
  const { ctx, page } = await iAdmin(browser);
  await aabnAflys(page, "t-saeson");
  const t = await tekst(page);
  tjek("Den siger at den løber over flere måneder", t.includes("løber over flere måneder"));
  tjek("Den foreslår at gøre den op i stedet", t.includes("gøres op"));
  tjek("Ingen point", await page.locator('[data-godtgoer="nej"]').isVisible());
  await ctx.close();
}

{
  console.log("\n== Dialogen: ingen tilmeldte ==");
  const { ctx, page } = await iAdmin(browser);
  await aabnAflys(page, "t-tom");
  const t = await tekst(page);
  tjek("Den siger at ingen står tilmeldt", t.includes("Ingen står tilmeldt"));
  tjek("Den lover ikke point til nogen", !t.includes("point hver"));
  tjek("Den nævner ikke besked og mail", !t.includes("besked i appen og en mail"));
  await ctx.close();
}

{
  console.log("\n== Dialogen: tjansen er allerede gjort op ==");
  const { ctx, page } = await iAdmin(browser);
  await aabnAflys(page, "t-gjort");
  const t = await tekst(page);
  tjek("Den advarer om de opgjorte tjanser", t.includes("allerede gjort op"));
  tjek("Den siger at pointene trækkes tilbage", t.includes("trukket tilbage"));
  tjek("Den siger at en udført tjans ikke skal aflyses", t.includes("skal den ikke aflyses"));
  await ctx.close();
}

{
  console.log("\n== At aflyse ==");
  const { ctx, page, kald } = await iAdmin(browser);
  await aabnAflys(page, "t-naer");
  await page.locator('button:has-text("Aflys tjansen")').click();
  await page.waitForTimeout(700);

  const aflys = kald.find((k) => k.navn === "admin_aflys_opgave");
  tjek("Aflysningen blev sendt", !!aflys);
  tjek("Med den rigtige tjans", aflys?.krop?.p_task === "t-naer", JSON.stringify(aflys?.krop));
  const t = await tekst(page);
  tjek("Kvitteringen fortæller hvad der skete", t.includes("3 medlemmer har fået 15 point hver"), t.match(/er aflyst[^\n]*/)?.[0]);
  // Kvitteringen nævner selv tjansens navn, så titlen står stadig på skærmen.
  // Det, der skal være væk, er RÆKKEN i listen.
  tjek("Tjansen er væk fra listen", await page.locator('[data-opgave="t-naer"]').count() === 0);
  tjek("Dialogen er lukket", await page.locator('[data-dialog="aflys"]').count() === 0);
  await ctx.close();
}

{
  console.log("\n== Fortryd ==");
  const { ctx, page, kald } = await iAdmin(browser);
  await aabnAflys(page, "t-naer");
  await page.locator('button:has-text("Fortryd")').first().click();
  await page.waitForTimeout(300);
  tjek("Dialogen lukker", await page.locator('[data-dialog="aflys"]').count() === 0);
  tjek("Intet blev aflyst", !kald.some((k) => k.navn === "admin_aflys_opgave"));
  tjek("Tjansen står der endnu", (await tekst(page)).includes("Kioskvagt om 5 dage"));
  await ctx.close();
}

{
  console.log("\n== Medlemmets dashboard ==");
  const { ctx, page } = await start(browser, { mig: ANNA, rolle: "user", aflyste: AFLYSTE });
  await page.locator('button:has-text("Dashboard")').last().click();
  await page.waitForTimeout(400);
  const t = await tekst(page);

  tjek("Afsnittet står på dashboardet", await page.locator('[data-aflyste="1"]').isVisible());
  tjek("Summen står der", t.includes("+25 pt"), t.match(/\+\d+ pt/g)?.join(" "));
  tjek("Begge tjanser står der", t.includes("Kioskvagt om 5 dage") && t.includes("Boldlanger"));
  tjek("Varslet står på hver linje", t.includes("5 dage før") && t.includes("dagen før"));
  tjek("Den forklarer at det tæller mod bidraget", t.includes("tæller mod"));
  tjek("Den forklarer at det IKKE tæller på ranglisten", t.includes("ikke på ranglisten"));
  await ctx.close();
}

{
  console.log("\n== Medlem uden aflyste tjanser ==");
  const { ctx, page } = await start(browser, { mig: ANNA, rolle: "user", aflyste: [] });
  await page.locator('button:has-text("Dashboard")').last().click();
  await page.waitForTimeout(400);
  tjek("Intet afsnit, når der ikke er noget at vise", await page.locator('[data-aflyste="1"]').count() === 0);
  await ctx.close();
}

await browser.close();
console.log(`\n==== ${ok} ok, ${fejl} fejl ====`);
process.exit(fejl === 0 ? 0 : 1);
