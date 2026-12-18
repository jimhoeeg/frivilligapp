// Kort røgtjek: at de to foregående funktioner stadig står, efter at
// dashboardet og admin-listen er rørt.
import { chromium } from "playwright";
import { findChromium } from "./hjaelp.mjs";
const REF="mohrmjirotuabsjppank", BASE="http://127.0.0.1:4192";
let ok=0, fejl=0;
const tjek=(n,b,e="")=>{ if(b){ok++;console.log("  ok   "+n);} else {fejl++;console.log("  FEJL "+n+(e?" — "+e:""));} };
const ME="11111111-1111-1111-1111-111111111111";
const P={id:ME,name:"Anna Berg",email:"a@rvk.dk",phone:"",team:"Damer 2",initials:"AB",role:"user",points:60,tasks_done:2,avatar_url:null,approved:true,admin_requested:false,email_reminders:true};
const HAEDRING={maaned:"2026-11-01",user_id:ME,navn_dengang:"Anna Berg",begrundelse:"Tog tre vagter",valgt_af:ME,valgt_at:"2026-12-01T10:00:00Z"};
const OPG=[
 {id:"v1",title:"Sekretærbord",category:"Kampafvikling & Sekretærbord",icon:"scorecard",date:"Lør 20. dec",date_full:"2026-12-20",duration_type:"single",time:"16:00",location:"Arena",points:30,difficulty:"Let",urgent:false,spots_total:2,spots_left:2,event_navn:null},
 {id:"s1",title:"Bestyrelsespost",category:"Klubadministration",icon:"board",date:"jun–dec",date_full:"2026-06-13",duration_type:"half_season",time:"–",location:"Klubhuset",points:150,difficulty:"Hård",urgent:false,spots_total:5,spots_left:2,event_navn:null},
 {id:"e1",title:"Kiosk ved FairPlay Cup",category:"Stævneplanlægning og Afholdelse",icon:"kiosk",date:"Lør 6. feb",date_full:"2027-02-06",duration_type:"single",time:"10:00",location:"Arena",points:30,difficulty:"Let",urgent:false,spots_total:4,spots_left:4,event_navn:"FairPlay Cup"}];
const svar=(r,k)=>r.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*","access-control-expose-headers":"content-range"},body:JSON.stringify(k)});
const b=await chromium.launch({executablePath: findChromium()});
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route(`**/*${REF}.supabase.co/**`,async(r)=>{
  const u=r.request().url();
  if(r.request().method()==="OPTIONS") return r.fulfill({status:204,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}});
  if(u.includes("/rpc/my_profile")) return svar(r,P);
  if(u.includes("/rpc/my_bidrag")) return svar(r,{bidrag:60,fra_hjaelpere:0,givet:0,kun_hjaelper:false,er_hjaelper:false});
  if(u.includes("/rpc/mine_aflyste")) return svar(r,[]);
  if(u.includes("/rest/v1/maanedens_frivillige")) return svar(r,[HAEDRING]);
  if(u.includes("/rest/v1/tasks")) return svar(r,OPG);
  if(u.includes("/rest/v1/profiles")) return svar(r,[P]);
  if(u.includes("/rest/v1/settings")) return svar(r,[{key:"point_goal",value:"200"}]);
  return svar(r,[]);
});
const page=await ctx.newPage();
page.on("pageerror",(e)=>{fejl++;console.log("  FEJL sidefejl: "+e.message);});
await page.addInitScript(([ref,id])=>{localStorage.setItem(`sb-${ref}-auth-token`,JSON.stringify({access_token:"s",token_type:"bearer",expires_in:3600,expires_at:4102444800,refresh_token:"r",user:{id,email:"a@rvk.dk",aud:"authenticated",role:"authenticated",app_metadata:{},user_metadata:{}}}));},[REF,ME]);
await page.goto(BASE,{waitUntil:"domcontentloaded"});
await page.waitForSelector('[data-fane="volleyball"]',{timeout:15000});
const t=async()=>(await page.locator("body").innerText()).toString();
console.log("\n== Opgavetyperne ==");
tjek("De tre faner står der", await page.locator('[data-fane="volleyball"]').isVisible() && await page.locator('[data-fane="saeson"]').isVisible() && await page.locator('[data-fane="event"]').isVisible());
tjek("Volleyball viser kun enkeltdags-tjansen", (await t()).includes("Sekretærbord") && !(await t()).includes("Bestyrelsespost"));
await page.locator('[data-fane="event"]').click(); await page.waitForTimeout(250);
tjek("Events samler cuppen", await page.locator('[data-event="FairPlay Cup"]').isVisible());
await page.locator('[data-fane="saeson"]').click(); await page.waitForTimeout(250);
tjek("Sæsonfanen viser bestyrelsesposten", (await t()).includes("Bestyrelsespost"));
console.log("\n== Månedens frivillige ==");
await page.locator('button:has-text("Rangliste")').last().click(); await page.waitForTimeout(400);
tjek("Kortet står på ranglisten", await page.locator(`[data-maanedens="${ME}"]`).isVisible());
tjek("Kronen sidder på rækken", await page.locator(`[data-krone="${ME}"]`).isVisible());
await page.locator('button:has-text("Dashboard")').last().click(); await page.waitForTimeout(400);
tjek("Den hædrede får det at vide", await page.locator('[data-maanedens-mig="1"]').isVisible());
tjek("Intet aflyst-afsnit uden godtgørelser", await page.locator('[data-aflyste="1"]').count()===0);
await b.close();
console.log(`\n==== ${ok} ok, ${fejl} fejl ====`);
process.exit(fejl?1:0);
