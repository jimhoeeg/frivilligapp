// ============ ADMIN-PANELET ============
//
// Hele admin-panelet ligger her i sin egen fil, fordi App.jsx henter den
// FØRST når nogen åbner panelet (React.lazy). Langt de fleste medlemmer
// åbner det aldrig, og før hentede de det alligevel — omkring 39 kB pakket,
// hver gang appen blev åbnet på en telefon i en hal.
//
// Det, både medlemmerne og admins bruger, ligger i shared.jsx.
import {
  useState, useEffect, useMemo, useCallback, useRef
} from "react";
import { supabase } from "./supabaseClient";
import {
  ListChecks, MapPin, Clock, Zap, ChevronRight, Check, X, Search, Flame,
  ArrowLeft, Info, Crown, Users, TrendingUp, Mail, Phone, Trash2,
  ChevronDown, Lock, Download, Save, CheckCircle2, Plus, MoreVertical,
  ShieldCheck, UserPlus, DollarSign, AlertTriangle, Activity, Pencil, Copy,
  UserCheck, UserX, ThumbsUp, BellRing, ChevronLeft, MessageSquare, FileText,
  Trophy, CalendarDays
} from "lucide-react";
import {
  logAction, theme, ScrollRow, IKON_KATALOG, ikonNavn, CategoryIcon,
  KATEGORI_IKON, foreslaaIkon, RoleBadge, parseTaskDate, CLAIM_STATE,
  ClaimStatusPill, MemberTasksModal, OPGAVE_TYPER, opgaveType, maanedNavn
} from "./shared.jsx";

const AdminInput = ({ label, type = "text", placeholder, icon, textarea, value, onChange }) => (
  <div>
    {label && <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">{label}</label>}
    <div className="relative">
      {icon && <div className="absolute left-3 top-3 text-stone-400 pointer-events-none">{icon}</div>}
      {textarea
        ? <textarea rows={3} placeholder={placeholder} value={value} onChange={onChange} className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 focus:bg-white outline-none resize-none" />
        : <input type={type} placeholder={placeholder} value={value} onChange={onChange} className={`w-full ${icon ? "pl-10" : "pl-3"} pr-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 focus:bg-white outline-none`} />
      }
    </div>
  </div>
);

const MenuButton = ({ icon, label, danger, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-2 px-3 py-2 text-[12px] font-medium hover:bg-stone-50 text-left ${danger ? "text-pink-700" : "text-stone-700"}`}>
    {icon}{label}
  </button>
);

// ---- ADMIN SHELL ----
const AdminDashboard = ({ currentUser, onBack, tasks, setTasks, onPointsChanged }) => {
  const [section, setSection] = useState("overview");
  const [pendingCount, setPendingCount] = useState(0);
  const [approvalCount, setApprovalCount] = useState(0);
  const [openSignups, setOpenSignups] = useState(null);
  const currentUserRole = currentUser?.role;
  const isSuperAdmin = currentUserRole === "super_admin";

  // Tællere på fanerne, så ingen glemmer at gøre tjanserne op — eller at
  // godkende et nyt medlem. Godkendelses-tallet stod hårdkodet til 0, så et
  // medlem kunne melde sig og vente i dagevis uden at nogen så det.
  const refreshPending = async () => {
    const [bekraeft, medlemmer] = await Promise.all([
      supabase.rpc("admin_pending_confirmations"),
      supabase.rpc("admin_list_members"),
    ]);
    setPendingCount((bekraeft.data || []).reduce((n, r) => n + r.pending, 0));
    setApprovalCount((medlemmer.data || []).filter((m) => !m.approved).length);
  };

  // Dataindlæsning ved visning. Reglen advarer mod setState i en effect,
  // men her sker det først efter et svar fra serveren — det er netop det,
  // effects er til: at synkronisere med noget uden for React.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refreshPending(); }, [section]);

  const sections = [
    { id: "overview",  label: "Oversigt",      icon: Activity,    superOnly: false },
    { id: "confirm",   label: "Bekræft",       icon: CheckCircle2, superOnly: false, badge: pendingCount },
    { id: "approvals", label: "Godkendelser",   icon: UserCheck,   superOnly: false, badge: approvalCount },
    { id: "tasks",     label: "Opgaver",        icon: ListChecks,  superOnly: false },
    { id: "templates", label: "Skabeloner",     icon: Copy,        superOnly: false },
    { id: "members",   label: "Medlemmer",      icon: Users,       superOnly: false },
    { id: "teams",     label: "Hold",           icon: Users,       superOnly: true  },
    { id: "roles",     label: "Roller",         icon: ShieldCheck, superOnly: true  },
    { id: "settings",  label: "Indstillinger",  icon: DollarSign,  superOnly: true  },
    { id: "audit",     label: "Audit log",      icon: FileText,    superOnly: true  },
  ];

  return (
    <div className="pb-24 bg-stone-50 min-h-screen">
      {/* Header */}
      <div className="px-5 pt-12 pb-5 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${theme.greenDark} 0%, ${theme.greenMid} 60%, ${theme.purple} 100%)` }}>
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full blur-3xl" style={{ background: theme.pink }} />
        </div>
        <div className="relative">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-white/90 text-[12px] mb-3"><ArrowLeft className="w-4 h-4" />Tilbage til appen</button>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-[11px] uppercase tracking-widest font-bold text-emerald-200">Admin-panel</div>
              <h1 className="text-2xl font-bold mt-0.5">Kontrolcenter</h1>
            </div>
            <RoleBadge role={currentUserRole} large />
          </div>
          {/* Section tabs */}
          <ScrollRow className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 scrollbar-hide">
            {sections.map((s) => {
              const Icon = s.icon;
              const disabled = s.superOnly && !isSuperAdmin;
              const active = section === s.id;
              return (
                <button key={s.id} disabled={disabled} data-active={active} onClick={() => !disabled && setSection(s.id)}
                  className={`shrink-0 relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all ${active ? "bg-white text-emerald-900 shadow-md" : disabled ? "bg-white/5 text-white/30 border border-white/10 cursor-not-allowed" : "bg-white/10 text-white border border-white/20 hover:bg-white/20"}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {s.label}
                  {s.badge > 0 && <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black text-white" style={{ background: `linear-gradient(135deg, ${theme.pink}, ${theme.purple})` }}>{s.badge}</span>}
                  {disabled && <Lock className="w-3 h-3 opacity-60" />}
                </button>
              );
            })}
          </ScrollRow>
        </div>
      </div>

      <div className="px-5 mt-5">
        {section === "overview"  && <AdminOverview tasks={tasks} currentUser={currentUser} />}
        {section === "confirm"   && <AdminConfirmations currentUser={currentUser} onOpenTask={(id) => { setOpenSignups(id); setSection("tasks"); }} />}
        {section === "approvals" && <AdminApprovals onChanged={refreshPending} />}
        {section === "tasks"     && <AdminTasks tasks={tasks} setTasks={setTasks} currentUser={currentUser} openSignups={openSignups} onSignupsOpened={() => setOpenSignups(null)} onConfirmed={() => { refreshPending(); onPointsChanged?.(); }} />}
        {section === "templates" && <AdminSkabeloner currentUser={currentUser} />}
        {section === "members"   && <AdminMembers currentUserRole={currentUserRole} currentUser={currentUser} />}
        {section === "teams"     && isSuperAdmin && <AdminTeams />}
        {section === "roles"     && isSuperAdmin && <AdminRoles currentUser={currentUser} />}
        {section === "settings"  && isSuperAdmin && <AdminSettings currentUser={currentUser} />}
        {section === "audit"     && isSuperAdmin && <AdminAuditLog />}
      </div>
    </div>
  );
};

// ---- OVERSIGT ----
const AdminOverview = ({ tasks, currentUser }) => {
  const [stats, setStats] = useState({ total: 0, goalReached: 0, behind: 0, avg: 0, hjaelpere: 0 });
  const [goal, setGoal] = useState(100);
  const [contribution, setContribution] = useState(0);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    // Målet og bidraget står i indstillingerne. Tallene var hårdkodet til 100
    // og 50 her, så ændrede en super admin halvsmålet, sagde denne skærm
    // stadig "≥100 pt" — og bidragslisten ville have udpeget de forkerte.
    //
    // Og det er BIDRAGSTALLET, der gøres op — ikke ranglistens. Læses points
    // i stedet, står en mor, hvis far har taget alle tjanserne, som bagud og
    // får en regning, klubben aldrig mente at sende. Hjælperne selv er ikke
    // med i opgørelsen: de er ikke medlemmer og betaler ikke bidrag.
    Promise.all([
      supabase.rpc("admin_list_members"),
      supabase.from("settings").select("key,value"),
    ]).then(([{ data }, { data: cfg }]) => {
      const map = Object.fromEntries((cfg || []).map((r) => [r.key, r.value]));
      const g = parseInt(map.point_goal) || 100;
      setGoal(g);
      setContribution(parseInt(map.contribution_kr) || 0);
      if (data && data.length > 0) {
        // Forælderen ER medlem og skal med i opgørelsen — med det, hun har
        // tilbage, efter det hun har givet videre. Kun den rene hjælper er ude.
        const hjaelpere = data.filter((m) => m.kun_hjaelper).length;
        const rows  = data.filter((m) => !m.kun_hjaelper);
        const total = rows.length;
        if (total === 0) { setStats({ total: 0, goalReached: 0, behind: 0, avg: 0, hjaelpere }); return; }
        const pt = (m) => m.bidrag ?? m.points ?? 0;
        const goalReached = rows.filter((m) => pt(m) >= g).length;
        const behind = rows.filter((m) => pt(m) < g / 2).length;
        const avg = Math.round(rows.reduce((s, m) => s + pt(m), 0) / total);
        setStats({ total, goalReached, behind, avg, hjaelpere });
      }
    });
  }, []);

  const exportContributions = async () => {
    setExporting(true);
    try {
      const { data, error } = await supabase.rpc("admin_list_members");
      if (error) throw error;
      // Hjælpere står ikke på listen. De er ikke medlemmer, de skal ikke
      // betale — og deres point er allerede talt med hos den, de hjalp.
      const rows = (data || [])
        .filter((m) => !m.kun_hjaelper)
        .map((m) => ({ ...m, pt: m.bidrag ?? m.points ?? 0 }))
        .sort((a, b) => b.pt - a.pt || a.name.localeCompare(b.name, "da"))
        .map((m) => [
          m.name, m.team, m.pt, m.fra_hjaelpere ?? 0, m.givet_videre ?? 0,
          m.hjaelper_for || "", goal,
          m.pt >= goal ? "Nået målet" : m.pt >= goal / 2 ? "På vej" : "Bagud",
          m.pt >= goal ? 0 : contribution,
        ]);
      if (!rows.length) { setExporting(false); return; }
      downloadCSV(
        `rvk-bidragsliste-${today()}.csv`,
        toCSV(["Navn", "Hold", "Bidragspoint", "Heraf fra hjaelpere", "Givet videre",
               "Kobling til", "Maal", "Status", "Bidrag (kr)"], rows)
      );
      const skyldige = rows.filter((r) => r[8] > 0).length;
      await logAction("settings",
        `Eksporterede bidragsliste (${rows.length} medlemmer, ${skyldige} under målet)`, currentUser);
    } finally {
      setExporting(false);
    }
  };

  const openSpots = tasks.reduce((s, t) => s + t.spotsLeft, 0);

  return (
    <div className="space-y-5">

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Aktive medlemmer", value: stats.total,            icon: <Users className="w-4 h-4" />,        accent: "#ECFDF5", color: theme.greenDark },
          { label: "Nået halvsmål",     value: `${stats.goalReached}/${stats.total}`, icon: <CheckCircle2 className="w-4 h-4" />, accent: "#FCE7F3", color: "#BE185D" },
          { label: "Gns. point",       value: `${stats.avg} pt`,     icon: <TrendingUp className="w-4 h-4" />,   accent: "#EDE9FE", color: theme.purpleDark },
          { label: "Ledige pladser",   value: openSpots,             icon: <ListChecks className="w-4 h-4" />,  accent: "#ECFDF5", color: theme.greenDark },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2.5" style={{ background: s.accent, color: s.color }}>{s.icon}</div>
            <div className="text-2xl font-black text-stone-900">{s.value}</div>
            <div className="text-[11px] text-stone-500 font-medium mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <AdminMaanedens currentUser={currentUser} />

      {/* Frivillighedsbidrag */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div><div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Frivillighedsbidrag</div><div className="font-bold text-stone-900 mt-0.5">Sæsonens status</div></div>
          <AlertTriangle className="w-5 h-5 text-pink-500" />
        </div>
        {[
          { label: `🎉 Nået halvsmål (≥${goal} pt)`,                      count: stats.goalReached,                              color: theme.greenMid },
          { label: `🟣 På vej (${goal / 2}–${goal - 1} pt)`,               count: stats.total - stats.goalReached - stats.behind,  color: theme.purple },
          { label: `⚠️ Bagud (under ${goal / 2} pt)`,                      count: stats.behind,                                   color: theme.pink },
        ].map((row, i) => {
          const pct = stats.total > 0 ? Math.round((row.count / stats.total) * 100) : 0;
          return (
            <div key={i} className="mb-2.5">
              <div className="flex justify-between text-[12px] mb-1"><span className="text-stone-700">{row.label}</span><span className="font-bold">{row.count}</span></div>
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: row.color }} /></div>
            </div>
          );
        })}
        <button
          onClick={exportContributions}
          disabled={exporting || stats.total === 0}
          className="w-full mt-3 py-2.5 rounded-xl text-[12px] font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
          style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}
        >
          <Download className="w-3.5 h-3.5" />
          {exporting ? "Henter..." : "Eksportér bidragsliste"}
        </button>
        {contribution > 0 && (
          <p className="text-[11px] text-stone-400 mt-2 leading-snug">
            Listen viser hvert medlems bidragspoint mod målet på {goal} pt, og hvem der efter den
            opgørelse skal betale {contribution} kr. Point fra hjælpere er lagt til hos medlemmet.
          </p>
        )}
        {stats.hjaelpere > 0 && (
          <p className="text-[11px] text-stone-400 mt-1.5 leading-snug">
            {stats.hjaelpere} ren{stats.hjaelpere > 1 ? "e" : ""} hjælper{stats.hjaelpere > 1 ? "e" : ""} er
            ikke med i opgørelsen — de spiller ikke selv og betaler ikke bidrag. Deres point er talt
            med hos dem, de hjælper. Forældre, der selv spiller, står på listen med det, de har tilbage.
          </p>
        )}
      </div>

      {/* Seneste audit */}
      <AuditPreview />
    </div>
  );
};

const AuditPreview = () => {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(3).then(({ data }) => {
      if (data) setLogs(data);
    });
  }, []);
  if (logs.length === 0) return null;
  return (
    <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm">
      <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-3">Seneste aktivitet</div>
      <div className="space-y-2.5">
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 items-start">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: theme.greenPale, color: theme.greenDark }}><Activity className="w-4 h-4" /></div>
            <div><div className="text-[13px] text-stone-900">{log.action}</div><div className="text-[11px] text-stone-500 mt-0.5">{log.actor_name} · {new Date(log.created_at).toLocaleDateString("da-DK")}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---- MÅNEDENS FRIVILLIGE ----
//
// Systemet peger, bestyrelsen vælger. Listen er sorteret efter point, men det
// er en LISTE og ikke en rangering af, hvem der fortjener det — derfor står
// antallet af tjanser lige ved siden af. To tjanser til 10 point er to gange
// at møde op, og det kan tallene ikke se forskel på. Mennesket kan.
const foersteIMaaneden = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const somISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

const AdminMaanedens = ({ currentUser }) => {
  // Standard er måneden, der lige er slut. Man hædrer en måned, der er færdig.
  const [maaned, setMaaned] = useState(() => {
    const n = new Date();
    return foersteIMaaneden(new Date(n.getFullYear(), n.getMonth() - 1, 1));
  });
  const [kandidater, setKandidater] = useState(null);
  const [valgt, setValgt]           = useState(null);
  const [vaelger, setVaelger]       = useState(null);   // kandidaten man er ved at hædre
  const [begrundelse, setBegrundelse] = useState("");
  const [gemmer, setGemmer]         = useState(false);
  const [fejl, setFejl]             = useState(null);
  const [besked, setBesked]         = useState(null);

  const iso = somISO(maaned);
  const denneMaaned = somISO(foersteIMaaneden(new Date()));
  const kanFrem = iso < denneMaaned;

  const hent = useCallback(() => {
    setKandidater(null); setFejl(null);
    Promise.all([
      supabase.rpc("maanedens_kandidater", { p_maaned: iso }),
      supabase.from("maanedens_frivillige").select("*").eq("maaned", iso).maybeSingle(),
    ]).then(([k, v]) => {
      if (k.error) { setFejl("Kunne ikke hente kandidaterne: " + k.error.message); setKandidater([]); }
      else setKandidater(k.data || []);
      setValgt(v.data || null);
    });
  }, [iso]);

  // Skifter man måned, skal listen tømmes med det samme — ellers står den
  // forrige måneds kandidater og ser ud som om de hører til den nye. Reglen
  // advarer mod setState i en effect; her er det netop meningen.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { hent(); }, [hent]);

  const haedre = async () => {
    if (!vaelger) return;
    setGemmer(true); setFejl(null);
    const { error } = await supabase.rpc("admin_vaelg_maanedens", {
      p_maaned: iso, p_user: vaelger.user_id, p_begrundelse: begrundelse.trim() || null,
    });
    setGemmer(false);
    if (error) { setFejl("Kunne ikke gemme valget: " + error.message); return; }
    await logAction("member", `Valgte ${vaelger.navn} som månedens frivillige for ${maanedNavn(iso)}`, currentUser);
    setVaelger(null); setBegrundelse("");
    setBesked(`${vaelger.navn.split(" ")[0]} har fået besked og en mail`);
    hent();
  };

  const fjern = async () => {
    setGemmer(true); setFejl(null);
    const { error } = await supabase.rpc("admin_fjern_maanedens", { p_maaned: iso });
    setGemmer(false);
    if (error) { setFejl("Kunne ikke fjerne valget: " + error.message); return; }
    setBesked("Hædringen er fjernet fra appen");
    hent();
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm" data-kort="maanedens">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Månedens frivillige</div>
          <div className="font-bold text-stone-900 mt-0.5 capitalize">{maanedNavn(iso)}</div>
        </div>
        <div className="flex gap-1">
          <button data-maaned="forrige" onClick={() => setMaaned((m) => foersteIMaaneden(new Date(m.getFullYear(), m.getMonth() - 1, 1)))}
            className="p-2 rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200"><ChevronLeft className="w-4 h-4" /></button>
          <button data-maaned="naeste" disabled={!kanFrem}
            onClick={() => kanFrem && setMaaned((m) => foersteIMaaneden(new Date(m.getFullYear(), m.getMonth() + 1, 1)))}
            className="p-2 rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>

      {besked && (
        <div className="mb-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12px] text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />{besked}
        </div>
      )}
      {fejl && (
        <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-[12px] text-red-900">{fejl}</div>
      )}

      {/* Er der valgt, er DET svaret. Kandidatlisten er så kun til at vælge om. */}
      {valgt && (
        <div className="rounded-xl p-3.5 text-white mb-3" style={{ background: `linear-gradient(135deg, #F59E0B, ${theme.pink})` }} data-valgt={valgt.user_id || ""}>
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4" />
            <span className="text-[10px] uppercase tracking-widest font-bold text-white/90">Hædret</span>
          </div>
          <div className="text-[17px] font-black mt-0.5">{valgt.navn_dengang}</div>
          {valgt.begrundelse && <p className="text-[12px] text-white/90 mt-1 leading-snug">{valgt.begrundelse}</p>}
          <div className="text-[10px] text-white/70 mt-2">
            Valgt {new Date(valgt.valgt_at).toLocaleDateString("da-DK")}
          </div>
          <button onClick={fjern} disabled={gemmer}
            className="mt-2.5 px-3 py-1.5 rounded-lg bg-white/20 border border-white/25 text-[11px] font-bold disabled:opacity-50">
            Fjern hædringen
          </button>
        </div>
      )}

      {kandidater === null ? (
        <div className="text-[12px] text-stone-400 py-3">Henter...</div>
      ) : kandidater.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-200 p-4 text-center">
          <p className="text-[13px] text-stone-500">Ingen gjorde tjanser i {maanedNavn(iso)}.</p>
          <p className="text-[11px] text-stone-400 mt-1 leading-relaxed">
            Kun tjanser, der er gjort op, tæller. Sæsonroller holdes ude — de løber over mange måneder.
          </p>
        </div>
      ) : (
        <>
          <div className="text-[11px] text-stone-500 mb-2 leading-relaxed">
            {valgt ? "Vælg en anden, hvis I har skiftet mening:" : "Sorteret efter point, men listen er ikke en rangering — se også antallet af tjanser."}
          </div>
          <div className="space-y-1.5">
            {kandidater.map((k) => (
              <div key={k.user_id} data-kandidat={k.user_id}
                className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-stone-900 flex items-center gap-1.5">
                    <span className="truncate">{k.navn}</span>
                    {k.kun_hjaelper && (
                      <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Hjælper</span>
                    )}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    {k.tjanser} {k.tjanser === 1 ? "tjans" : "tjanser"} · {k.point} point
                    {k.team ? ` · ${k.team}` : ""}
                    {k.sidst_valgt && (
                      <span className="text-amber-700"> · hædret {maanedNavn(k.sidst_valgt)}</span>
                    )}
                  </div>
                </div>
                <button onClick={() => { setVaelger(k); setBegrundelse(""); setBesked(null); }}
                  className="shrink-0 px-3 py-1.5 rounded-lg text-white text-[11px] font-bold shadow-sm"
                  style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
                  Vælg
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Begrundelsen. Den er ikke pynt: uden den er hædringen et navn i en
          kasse, og med den er det klubben, der siger hvorfor. */}
      {vaelger && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setVaelger(null)}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-[15px] font-bold text-stone-900">Hædre {vaelger.navn}?</div>
            <div className="text-[12px] text-stone-500 mt-0.5 mb-3">
              {maanedNavn(iso)} · {vaelger.tjanser} {vaelger.tjanser === 1 ? "tjans" : "tjanser"} · {vaelger.point} point
            </div>
            <AdminInput label="Hvorfor? (vises for alle)" textarea value={begrundelse}
              onChange={(e) => setBegrundelse(e.target.value)}
              placeholder="F.eks. Tog to sekretærbordsvagter på to uger — og sprang til dagen før den ene." />
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">
              <p className="text-[11px] text-amber-900 leading-relaxed">
                {vaelger.navn.split(" ")[0]} får besked i appen <strong>og en mail</strong>, så snart I trykker.
                Vælger I om bagefter, kan den mail ikke kaldes tilbage.
              </p>
            </div>
            {fejl && <p className="text-[12px] text-red-700 mt-2">{fejl}</p>}
            <div className="flex gap-2 mt-4">
              <button onClick={() => setVaelger(null)} className="flex-1 py-3 rounded-xl bg-stone-100 text-stone-700 font-semibold text-[13px]">Fortryd</button>
              <button onClick={haedre} disabled={gemmer}
                className="flex-[2] py-3 rounded-xl text-white font-bold text-[13px] shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: `linear-gradient(135deg, #F59E0B, ${theme.pink})` }}>
                <Trophy className="w-4 h-4" />{gemmer ? "Gemmer..." : "Hædre"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---- GODKENDELSER ----
const AdminApprovals = ({ onChanged }) => {
  const [pending, setPending] = useState([]);
  const [done, setDone]       = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason]    = useState("");
  const [approvalError, setApprovalError] = useState(null);
  // Hjælperkoblingen laves i SAMME handling som godkendelsen. Ellers bliver
  // det et andet sted, en anden dag — og indtil da tæller forælderens tjanser
  // for forælderen selv, hvilket er præcis det, ingen ville have.
  const [medlemmer, setMedlemmer] = useState([]);
  const [valgte, setValgte]       = useState({});
  // Slags pr. ansøger. En helt ny konto har ingen point, så begge er mulige —
  // og forskellen afgør, om personen selv kommer på bidragslisten.
  const [slags, setSlags]         = useState({});
  // Koblingen vises kun, hvor den hører hjemme: hos den, der SELV har sagt
  // ved oprettelsen, at hun hjælper et medlem — eller hvor admin bevidst
  // åbner den. For et almindeligt betalende medlem er spørgsmålet ikke
  // bare unødvendigt, det er en anledning til at trykke forkert.
  const [aabnet, setAabnet]       = useState({});

  const load = async () => {
    // Kontaktoplysninger hentes gennem admin_list_members(), fordi selve
    // tabellen ikke længere udleverer e-mail og telefon til klienten.
    const { data, error } = await supabase.rpc("admin_list_members");
    if (error) { setApprovalError(`Kunne ikke hente medlemmer: ${error.message}`); return; }
    setPending((data || []).filter((m) => !m.approved).map((m) => ({
      id: m.id, name: m.name, initials: m.initials || "?",
      email: m.email || "–", phone: m.phone || "–", team: m.team || "–",
      appliedOn: new Date(m.created_at).toLocaleDateString("da-DK"), motivation: "", referredBy: null,
      helperRequest: m.helper_request || "",
    })));
    // Man kan kun hjælpe et godkendt medlem, der ikke selv er hjælper —
    // samme regel som databasen håndhæver. Listen viser kun det mulige.
    setMedlemmer((data || [])
      .filter((m) => m.approved && !m.kun_hjaelper)
      .map((m) => ({ id: m.id, name: m.name, team: m.team || "" })));
  };

  const vaelg = (ansoegerId, medlemId) => {
    setValgte((v) => {
      const nu = v[ansoegerId] || [];
      return { ...v, [ansoegerId]: nu.includes(medlemId)
        ? nu.filter((x) => x !== medlemId)
        : [...nu, medlemId] };
    });
  };

  // Dataindlæsning ved visning. Reglen advarer mod setState i en effect,
  // men her sker det først efter et svar fra serveren — det er netop det,
  // effects er til: at synkronisere med noget uden for React.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  const approve = async (a) => {
    const { error } = await supabase.rpc("admin_set_approval", { p_user: a.id, p_approved: true });
    if (error) { setApprovalError(`Kunne ikke godkende: ${error.message}`); return; }

    // Godkendelsen er i hus. Koblingerne kommer bagefter — går én af dem galt,
    // skal det siges tydeligt, men medlemmet bliver ikke sat tilbage: det er
    // lettere at koble om end at godkende forfra.
    const kobl = valgte[a.id] || [];
    const fejl = [];
    for (const medlemId of kobl) {
      const { error: e } = await supabase.rpc("admin_set_helper", {
        p_helper: a.id, p_member: medlemId, p_on: true, p_kind: slags[a.id] || "helper",
      });
      if (e) fejl.push(`${medlemmer.find((m) => m.id === medlemId)?.name || "medlem"}: ${e.message}`);
    }

    setPending((p) => p.filter((x) => x.id !== a.id));
    setDone((d) => [{ ...a, action: "approved", koblet: kobl.length - fejl.length }, ...d]);
    setExpanded(null);
    setValgte((v) => { const n = { ...v }; delete n[a.id]; return n; });
    setSlags((v) => { const n = { ...v }; delete n[a.id]; return n; });
    setAabnet((v) => { const n = { ...v }; delete n[a.id]; return n; });
    setApprovalError(fejl.length ? `Godkendt, men koblingen fejlede — ${fejl.join(" · ")}` : null);
    onChanged?.();
  };

  const reject  = async (a) => {
    // Afvisning sletter både profilen og selve login'et, så personen ikke
    // efterlades med en konto uden profil.
    const { data, error } = await supabase.functions.invoke("delete-member", {
      body: { user_id: a.id, reason: reason || "Afvist ved godkendelse" },
    });
    if (error || data?.error) {
      setApprovalError(
        `Kunne ikke afvise: ${data?.error || error.message}. ` +
        "Er delete-member-funktionen rullet ud? (supabase functions deploy delete-member)"
      );
      return;
    }
    setPending((p) => p.filter((x) => x.id !== a.id));
    setDone((d) => [{ ...a, action: "rejected", reason }, ...d]);
    setRejecting(null); setReason("");
    setApprovalError(null);
    onChanged?.();
  };

  return (
    <div className="space-y-4">
      <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 flex gap-2.5">
        <Info className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-violet-900 leading-relaxed">Nye medlemmer kan logge ind, men kan først tage tjanser når du godkender dem. Godkendte medlemmer får en besked i appen med det samme. Afviser du, slettes profilen og login'et helt.</p>
      </div>

      {approvalError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-900">{approvalError}</p>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Afventer ({pending.length})</div>
        {/* "Godkend alle" kobler ikke nogen — den godkender. Har nogen krydset
            af, at de hjælper et medlem, ryger de igennem uden kobling, og så
            tæller deres tjanser for dem selv. Det skal stå her, ikke opdages
            i marts. Koblingen kan stadig laves bagefter under Medlemmer. */}
        {pending.length > 1 && (
          <div className="text-right">
            <button onClick={() => { pending.forEach(approve); }} className="text-[11px] font-bold text-emerald-700">Godkend alle</button>
            {pending.some((a) => a.helperRequest) && (
              <div className="text-[10px] text-amber-700 leading-tight mt-0.5 max-w-[190px]">
                {pending.filter((a) => a.helperRequest).length} har skrevet, at de hjælper et medlem —
                de bliver ikke koblet af "Godkend alle".
              </div>
            )}
          </div>
        )}
      </div>

      {pending.length === 0 ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center"><CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" /><p className="text-[13px] font-semibold text-emerald-900">Alle ansøgninger behandlet!</p></div>
      ) : (
        pending.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
            <button onClick={() => setExpanded(expanded === a.id ? null : a.id)} className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-stone-50">
              <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>{a.initials}</div>
              <div className="flex-1 min-w-0"><div className="font-bold text-[14px] text-stone-900">{a.name}</div><div className="text-[11px] text-stone-500">{a.team} · {a.appliedOn}</div></div>
              <ChevronDown className={`w-4 h-4 text-stone-400 transition-transform ${expanded === a.id ? "rotate-180" : ""}`} />
            </button>
            {expanded === a.id && (
              <div className="px-4 pb-4 border-t border-stone-100 bg-stone-50/50 pt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white border border-stone-200 rounded-xl p-2"><div className="text-[9px] uppercase tracking-wider font-bold text-stone-400 flex items-center gap-1 mb-0.5"><Mail className="w-3 h-3" />E-mail</div><div className="text-[11px] font-semibold text-stone-700 truncate">{a.email}</div></div>
                  <div className="bg-white border border-stone-200 rounded-xl p-2"><div className="text-[9px] uppercase tracking-wider font-bold text-stone-400 flex items-center gap-1 mb-0.5"><Phone className="w-3 h-3" />Telefon</div><div className="text-[11px] font-semibold text-stone-700">{a.phone}</div></div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-2.5 text-[12px] text-stone-700">"{a.motivation}"</div>
                {a.referredBy && <div className="flex items-center gap-2 text-[12px] text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2"><ThumbsUp className="w-3.5 h-3.5 shrink-0" />Anbefalet af <strong>{a.referredBy}</strong></div>}

                {/* ----------------------------------------------------------
                    HJÆLPER ELLER FORÆLDER?

                    De fleste, der opretter sig, er almindelige medlemmer:
                    de spiller selv og betaler frivilligbidrag. For dem er
                    koblingen ikke bare overflødig — den er et sted at
                    trykke forkert, og et forkert tryk flytter, hvem der
                    slipper for at betale.

                    Derfor vises den kun til den, der SELV har krydset af
                    ved oprettelsen, at hun hjælper et medlem. Er der ingen
                    afkrydsning, står der én stille linje i stedet, som
                    admin kan åbne, hvis personen har glemt det.
                    ---------------------------------------------------------- */}
                {(a.helperRequest || aabnet[a.id]) ? (
                  <div className={`rounded-xl p-3 border ${a.helperRequest ? "bg-amber-50 border-amber-200" : "bg-white border-stone-200"}`}>
                    {a.helperRequest ? (
                      <div className="text-[12px] text-amber-900 leading-relaxed mb-2">
                        <strong>Har selv krydset af, at hun ikke spiller selv.</strong><br />
                        Hjælper for: <span className="font-semibold">«{a.helperRequest}»</span>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="text-[12px] text-stone-600 leading-relaxed">
                          <strong className="text-stone-800">Kobl som hjælper eller forælder.</strong> Kun
                          hvis personen tager tjanser, der skal tælle for et andet medlem.
                        </div>
                        <button type="button"
                          onClick={() => { setAabnet((v) => ({ ...v, [a.id]: false }));
                                           setValgte((v) => ({ ...v, [a.id]: [] })); }}
                          className="shrink-0 p-1 rounded-lg text-stone-400 hover:bg-stone-100">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <SlagsValg vaerdi={slags[a.id] || "helper"}
                               onVaelg={(v) => setSlags((s2) => ({ ...s2, [a.id]: v }))} />

                    {medlemmer.length === 0 ? (
                      <p className="text-[11px] text-stone-500">Der er endnu ingen godkendte medlemmer at koble til.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {medlemmer.map((m) => {
                          const valgt = (valgte[a.id] || []).includes(m.id);
                          return (
                            <button key={m.id} type="button" onClick={() => vaelg(a.id, m.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${valgt ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-stone-600 border-stone-200"}`}>
                              {m.name}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {(valgte[a.id] || []).length > 0 && (
                      <p className="text-[11px] text-emerald-800 mt-2 leading-relaxed">
                        Bliver {(slags[a.id] || "helper") === "parent" ? "forælder" : "hjælper"} for{" "}
                        {(valgte[a.id] || []).length} medlem
                        {(valgte[a.id] || []).length > 1 ? "mer" : ""}. Personen kommer med på ranglisten
                        med sine egne point — men de point, der gives videre, tæller mod
                        frivilligbidraget hos medlemmet i stedet.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-[11px] text-stone-400 leading-relaxed">
                    Almindeligt medlem — spiller selv og er med i frivilligbidraget.{" "}
                    <button type="button" onClick={() => setAabnet((v) => ({ ...v, [a.id]: true }))}
                      className="font-semibold text-stone-500 underline underline-offset-2 hover:text-stone-700">
                      Er det en hjælper eller forælder?
                    </button>
                  </div>
                )}

                {rejecting === a.id ? (
                  <div className="bg-pink-50 border border-pink-200 rounded-xl p-3 space-y-2">
                    <label className="text-[11px] font-bold text-pink-900 uppercase tracking-wider block">Begrundelse</label>
                    <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Fx: Hold-tilknytning kunne ikke verificeres…" className="w-full bg-white border border-pink-200 rounded-lg px-2.5 py-1.5 text-[12px] outline-none resize-none focus:border-pink-400" />
                    <div className="flex gap-2">
                      <button onClick={() => setRejecting(null)} className="flex-1 py-2 rounded-lg bg-white border border-stone-200 text-[12px] font-semibold">Fortryd</button>
                      <button onClick={() => reject(a)} disabled={!reason.trim()} className="flex-1 py-2 rounded-lg bg-pink-600 text-white text-[12px] font-bold disabled:opacity-50">Bekræft afvisning</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => setRejecting(a.id)} className="flex-1 py-2.5 rounded-xl bg-white border border-stone-200 text-[13px] font-semibold text-stone-700 flex items-center justify-center gap-1.5"><UserX className="w-3.5 h-3.5" />Afvis</button>
                    <button onClick={() => approve(a)} className="flex-[2] py-2.5 rounded-xl text-white text-[13px] font-bold shadow-md flex items-center justify-center gap-1.5 active:scale-[0.98]" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}><UserCheck className="w-3.5 h-3.5" />Godkend</button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))
      )}

      {done.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {done.map((p) => (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${p.action === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-pink-100 text-pink-700"}`}>
                {p.action === "approved" ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold text-stone-900">{p.name}</div><div className="text-[11px] text-stone-500">{p.action === "approved" ? "Godkendt" : "Afvist"}{p.koblet > 0 ? ` · koblet som hjælper` : ""} · Lige nu</div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---- SKABELONER ----
//
// Listen klubben bygger opgaver ud fra. Den lå før halvt i koden og halvt i
// databasen; nu ligger den ét sted, og alt i den kan rettes.
//
// Det vigtige at sige højt i skærmbilledet: at rette en skabelon ændrer IKKE
// opgaver, der allerede er oprettet fra den. En skabelon er et udgangspunkt,
// ikke en forbindelse. Står det ikke der, retter man en formulering og tror,
// at næste uges kioskvagt også blev rettet.
const TOM_SKABELON = {
  id: null, category: "", title: "", points: 10, difficulty: "Let",
  spots_total: 2, duration_type: "single", time: "", location: "",
  icon: "setup", description: "",
};

const AdminSkabeloner = ({ currentUser }) => {
  const [alle, setAlle]       = useState(null);
  const [kat, setKat]         = useState("Alle");
  const [soeg, setSoeg]       = useState("");
  const [redigerer, setRed]   = useState(null);   // hele skabelonen, eller TOM_SKABELON
  const [gemmer, setGemmer]   = useState(false);
  const [fejl, setFejl]       = useState(null);
  const [besked, setBesked]   = useState(null);
  const [gendanner, setGendanner] = useState(false);
  const [sletter, setSletter] = useState(null);

  // Kvitteringer forsvinder af sig selv efter et stykke tid. Gør man to ting
  // hurtigt efter hinanden, nåede den FØRSTE nedtælling at slette den ANDEN
  // besked — og så stod man med en knap, der lod som om den ikke gjorde
  // noget. Timeren skal derfor kunne afbrydes.
  const beskedTimer = useRef(null);
  const visBesked = useCallback((tekst, ms = 4000) => {
    if (beskedTimer.current) clearTimeout(beskedTimer.current);
    setBesked(tekst);
    beskedTimer.current = setTimeout(() => setBesked(null), ms);
  }, []);
  useEffect(() => () => { if (beskedTimer.current) clearTimeout(beskedTimer.current); }, []);

  const kategorier = Object.keys(KATEGORI_IKON);

  const hent = useCallback(() => {
    supabase.from("task_templates").select("*").order("category").order("title")
      .then(({ data, error }) => {
        if (error) { setFejl(`Kunne ikke hente skabelonerne: ${error.message}`); setAlle([]); return; }
        setAlle(data || []);
      });
  }, []);
  useEffect(hent, [hent]);

  const vist = (alle || []).filter((t) => {
    if (kat !== "Alle" && t.category !== kat) return false;
    if (soeg && !`${t.title} ${t.description || ""}`.toLowerCase().includes(soeg.toLowerCase())) return false;
    return true;
  });

  const gem = async () => {
    const t = redigerer;
    if (!t.title.trim() || !t.category) return;
    setGemmer(true); setFejl(null);

    const felter = {
      category: t.category, title: t.title.trim(), points: parseInt(t.points) || 10,
      difficulty: t.difficulty, spots_total: parseInt(t.spots_total) || 2,
      duration_type: t.duration_type || "single",
      time: t.time || null, location: t.location || null,
      icon: t.icon || foreslaaIkon(t.title, t.category),
      description: t.description || null,
    };

    const { error } = t.id
      ? await supabase.from("task_templates").update(felter).eq("id", t.id)
      : await supabase.from("task_templates").insert({ ...felter, created_by: currentUser?.id || null });
    setGemmer(false);

    if (error) {
      const dublet = /duplicate key|unique/i.test(error.message || "");
      setFejl(dublet
        ? `Der findes allerede en skabelon, der hedder "${t.title.trim()}" i ${t.category}.`
        : `Kunne ikke gemme: ${error.message}`);
      return;
    }
    logAction("settings", t.id ? `Rettede skabelonen "${felter.title}"` : `Oprettede skabelonen "${felter.title}"`, currentUser);
    setRed(null);
    hent();
    visBesked(t.id ? "Skabelonen er rettet" : "Skabelonen er oprettet");
  };

  const slet = async (t) => {
    const { error } = await supabase.from("task_templates").delete().eq("id", t.id);
    if (error) { setFejl(`Kunne ikke slette: ${error.message}`); return; }
    logAction("settings", `Slettede skabelonen "${t.title}"`, currentUser);
    setSletter(null); setRed(null); hent();
  };

  const gendan = async () => {
    setGendanner(true); setFejl(null);
    const { data, error } = await supabase.rpc("seed_task_templates");
    setGendanner(false);
    if (error) { setFejl(`Kunne ikke hente forslagene: ${error.message}`); return; }
    hent();
    visBesked(data > 0
      ? `${data} af appens forslag er lagt ind igen`
      : "Alle appens forslag er der i forvejen — intet blev ændret", 5000);
    if (data > 0) logAction("settings", `Hentede ${data} af appens skabeloner tilbage`, currentUser);
  };

  // ---------------------------------------------------------- REDIGERING ---
  if (redigerer) {
    const t = redigerer;
    const saet = (felt, vaerdi) => setRed((r) => ({ ...r, [felt]: vaerdi }));
    return (
      <div className="space-y-3">
        <button onClick={() => { setRed(null); setFejl(null); }} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-stone-600">
          <ArrowLeft className="w-4 h-4" />Tilbage til skabelonerne
        </button>

        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 space-y-3">
          <div className="text-[15px] font-bold text-stone-900">
            {t.id ? "Ret skabelon" : "Ny skabelon"}
          </div>

          <AdminInput label="Titel" value={t.title} onChange={(e) => saet("title", e.target.value)}
            placeholder="F.eks. Kioskvagt til alm. hjemmekamp" />

          <div>
            <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Kategori</label>
            <select value={t.category} onChange={(e) => saet("category", e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none">
              <option value="">Vælg kategori...</option>
              {kategorier.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <AdminInput label="Point" type="number" value={t.points} onChange={(e) => saet("points", e.target.value)} />
            <div>
              <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Sværhed</label>
              <select value={t.difficulty} onChange={(e) => saet("difficulty", e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none">
                {["Let","Medium","Hård"].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <AdminInput label="Pladser" type="number" value={t.spots_total} onChange={(e) => saet("spots_total", e.target.value)} />
            <div>
              <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Varighed</label>
              <select value={t.duration_type || "single"} onChange={(e) => saet("duration_type", e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none">
                {DURATION_OPTIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </select>
            </div>
          </div>

          <AdminInput label="Tidsrum (valgfrit)" value={t.time || ""} onChange={(e) => saet("time", e.target.value)} placeholder="F.eks. 16:30-21:00" />
          <AdminInput label="Sted (valgfrit)" value={t.location || ""} onChange={(e) => saet("location", e.target.value)} placeholder="F.eks. Randers Hallen" />
          <AdminInput label="Vejledning (ét trin pr. linje)" textarea value={t.description || ""} onChange={(e) => saet("description", e.target.value)}
            placeholder={"Mød op 15 min. før...\nTjek udstyret...\nRyd op efter dig..."} />

          <div className="bg-stone-50 border border-stone-200 rounded-xl p-3">
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Skabelonen er et udgangspunkt for nye opgaver. At rette den ændrer
              <strong className="text-stone-800"> ikke</strong> opgaver, der allerede er oprettet.
            </p>
          </div>

          {fejl && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-[12px] text-red-800">{fejl}</p>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            {t.id && (
              <button onClick={() => setSletter(t)} className="px-3 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => { setRed(null); setFejl(null); }} className="flex-1 py-3 rounded-xl bg-stone-100 text-stone-700 font-semibold text-[13px]">
              Fortryd
            </button>
            <button onClick={gem} disabled={!t.title.trim() || !t.category || gemmer}
              className="flex-[2] py-3 rounded-xl text-white font-bold text-[13px] shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
              <Save className="w-4 h-4" />{gemmer ? "Gemmer..." : t.id ? "Gem ændringer" : "Opret skabelon"}
            </button>
          </div>
        </div>

        {sletter && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setSletter(null)}>
            <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="text-[15px] font-bold text-stone-900 mb-1">Slet skabelonen?</div>
              <p className="text-[13px] text-stone-500 leading-relaxed mb-4">
                <strong className="text-stone-800">{sletter.title}</strong> forsvinder fra listen.
                Opgaver, der er oprettet fra den, bliver hvor de er. Er det en af appens egne,
                kan den hentes tilbage med "Gendan appens forslag".
              </p>
              <div className="flex gap-2">
                <button onClick={() => setSletter(null)} className="flex-1 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-[13px] font-semibold">Fortryd</button>
                <button onClick={() => slet(sletter)} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-[13px] font-bold">Slet</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------- LISTEN ---
  return (
    <div className="space-y-3">
      <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 flex gap-2.5">
        <Info className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-violet-900 leading-relaxed">
          Skabeloner er de opgaver, I bygger nye tjanser ud fra — titel, point, pladser og
          vejledning, så I slipper for at skrive det samme igen. At rette en skabelon ændrer
          ikke opgaver, der allerede er oprettet.
        </p>
      </div>

      {besked && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <p className="text-[12px] text-emerald-800 font-semibold">{besked}</p>
        </div>
      )}
      {fejl && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <p className="text-[12px] text-red-800">{fejl}</p>
        </div>
      )}

      <button onClick={() => { setRed({ ...TOM_SKABELON, category: kat === "Alle" ? kategorier[0] : kat }); setFejl(null); }}
        className="w-full py-3 rounded-xl text-white font-bold text-[13px] shadow-lg flex items-center justify-center gap-2"
        style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
        <Plus className="w-4 h-4" />Ny skabelon
      </button>

      <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-2.5 border border-stone-200 shadow-sm">
        <Search className="w-4 h-4 text-stone-400" />
        <input value={soeg} onChange={(e) => setSoeg(e.target.value)} placeholder="Søg i skabeloner..." className="flex-1 bg-transparent outline-none text-sm" />
      </div>

      <ScrollRow className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 scrollbar-hide">
        {["Alle", ...kategorier].map((k) => (
          <button key={k} onClick={() => setKat(k)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap ${kat === k ? "text-white" : "bg-white text-stone-700 border border-stone-200"}`}
            style={kat === k ? { background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` } : {}}>
            {k}
          </button>
        ))}
      </ScrollRow>

      {alle === null ? (
        <p className="text-[12px] text-stone-400 px-1">Henter skabeloner…</p>
      ) : vist.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-200 p-6 text-center">
          <p className="text-[13px] text-stone-500">
            {soeg ? "Ingen skabeloner passer på søgningen." : "Ingen skabeloner her endnu."}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {vist.map((t) => (
            <button key={t.id} onClick={() => { setRed({ ...t }); setFejl(null); }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-stone-50 active:bg-stone-100 text-left">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
                <CategoryIcon type={t.icon} className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[13px] text-stone-900 leading-snug">{t.title}</div>
                <div className="text-[11px] text-stone-500 truncate">
                  {t.category}
                  {t.updated_at && <> · rettet {new Date(t.updated_at).toLocaleDateString("da-DK")}</>}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[13px] font-black text-emerald-700">{t.points} pt</div>
                <div className="text-[10px] text-stone-400">{t.difficulty}</div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4">
        <div className="text-[13px] font-bold text-stone-900 mb-1">Gendan appens forslag</div>
        <p className="text-[12px] text-stone-500 leading-relaxed mb-3">
          Lægger de 40 skabeloner ind, appen kom med. Den henter kun dem, der mangler —
          jeres egne rettelser og jeres egne skabeloner bliver ikke rørt.
        </p>
        <button onClick={gendan} disabled={gendanner}
          className="w-full py-2.5 rounded-xl border border-stone-200 text-stone-700 font-semibold text-[13px] hover:bg-stone-50 disabled:opacity-50">
          {gendanner ? "Henter..." : "Hent appens forslag"}
        </button>
      </div>
    </div>
  );
};

// ---- OPGAVETILMELDTE ----
const AdminTaskSignups = ({ task, onClose, setTasks, currentUser, onConfirmed }) => {
  const [signups,      setSignups]      = useState([]);
  const [allMembers,   setAllMembers]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [assignSearch, setAssignSearch] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState(null);
  const [spotsLeft,    setSpotsLeft]    = useState(task.spotsLeft ?? 0);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [{ data: claims }, { data: members }] = await Promise.all([
        supabase.rpc("admin_task_signups", { p_task: task.id }),
        supabase.from("profiles").select("id, name, role").order("name"),
      ]);
      setSignups(claims || []);
      setAllMembers(members || []);
      setLoading(false);
    })();
  }, [task.id]);

  const signedUpIds = new Set(signups.map((s) => s.user_id));

  // Bekræftelse af gennemførte tjanser. Point tilføjes først her.
  const setStatus = async (userId, status) => {
    setSaving(true); setError(null);
    const { error: err } = await supabase.rpc("admin_set_claim_status", {
      p_task: task.id, p_user: userId, p_status: status,
    });
    setSaving(false);
    if (err) { setError("Kunne ikke gemme: " + err.message); return; }
    setSignups((prev) => prev.map((s) => s.user_id === userId ? { ...s, status } : s));
    const who = signups.find((s) => s.user_id === userId)?.name || "medlem";
    logAction("task", status === "completed"
      ? `Bekræftede ${who} som gennemført på "${task.title}"`
      : status === "no_show"
        ? `Registrerede ${who} som udeblevet fra "${task.title}"`
        : `Genåbnede bekræftelsen for ${who} på "${task.title}"`, currentUser);
  };

  const confirmAll = async () => {
    setSaving(true); setError(null);
    const { error: err } = await supabase.rpc("admin_confirm_task", { p_task: task.id, p_status: "completed" });
    setSaving(false);
    if (err) { setError("Kunne ikke bekræfte: " + err.message); return; }
    setSignups((prev) => prev.map((s) => s.status === "signed_up" ? { ...s, status: "completed" } : s));
    onConfirmed?.();
    logAction("task", `Bekræftede alle tilmeldte på "${task.title}"`, currentUser);
  };

  const awaiting = signups.filter((s) => s.status === "signed_up").length;

  // Point og ledige pladser reguleres af databasen, ikke her. Tidligere lagde
  // admin-panelet selv point til OVENI databasens egen optælling, så en
  // tildelt opgave gav dobbelt point i forhold til en, medlemmet selv tog.
  const syncSpots = async () => {
    const { data } = await supabase.from("tasks").select("spots_left").eq("id", task.id).single();
    if (data) {
      setSpotsLeft(data.spots_left);
      setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, spotsLeft: data.spots_left } : t));
    }
  };

  // Raekken kommer fra admin_task_signups(), og dér heder medlemmets id
  // user_id — ikke id. Stod der profile.id, blev der sendt
  // "user_id=eq.undefined" til databasen, som svarede 400, og tilmeldingen
  // blev aldrig fjernet. Begge navne tages nu, saa det ogsaa virker for en
  // raekke, der kommer et andet sted fra.
  const removeSignup = async (rad) => {
    const medlemId = rad?.user_id ?? rad?.id;
    if (!medlemId) {
      // Et id, der ikke findes, maa sige det HER. Sendes det videre, bliver
      // det til en 400 fra databasen, og fejlteksten fortaeller ingenting om,
      // hvad der egentlig manglede.
      setError("Kunne ikke fjerne tilmelding: medlemmet mangler et id. Luk og aabn opgaven igen.");
      return;
    }

    setSaving(true); setError(null);
    const { error: e1 } = await supabase.from("task_claims")
      .delete().eq("task_id", task.id).eq("user_id", medlemId);
    if (e1) { setError("Kunne ikke fjerne tilmelding: " + e1.message); setSaving(false); return; }

    await syncSpots();
    setSignups((prev) => prev.filter((s) => s.user_id !== medlemId));
    setConfirmRemove(null); setSaving(false);
    onConfirmed?.();
    logAction("task", `Fjernede ${rad.name} fra "${task.title}"`, currentUser);
  };

  const assignMember = async (member) => {
    setSaving(true); setError(null);
    const { error: e1 } = await supabase.from("task_claims").insert({ task_id: task.id, user_id: member.id });
    if (e1) {
      const msg = /fuldt besat/i.test(e1.message || "")
        ? "Opgaven er allerede fuldt besat"
        : /ikke godkendt/i.test(e1.message || "")
          ? `${member.name} er ikke godkendt endnu`
          : "Kunne ikke tildele: " + e1.message;
      setError(msg); setSaving(false); await syncSpots(); return;
    }

    await syncSpots();
    setSignups((prev) => [...prev, { user_id: member.id, name: member.name, role: member.role,
                                     team: member.team || "", status: "signed_up",
                                     admin_note: null, confirmed_at: null }]);
    setAssignSearch(""); setSaving(false);
    logAction("task", `Tildelte "${task.title}" til ${member.name}`, currentUser);
  };

  const filteredMembers = allMembers.filter(
    (m) => !signedUpIds.has(m.id) && (m.name || "").toLowerCase().includes(assignSearch.toLowerCase())
  );

  const canAssign = spotsLeft > 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={onClose} className="p-1.5 hover:bg-stone-100 rounded-lg"><ArrowLeft className="w-4 h-4 text-stone-500" /></button>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[14px] text-stone-900 truncate">{task.title}</div>
          <div className="text-[11px] text-stone-500">{task.date} · {spotsLeft}/{task.spotsTotal} ledige pladser</div>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-[13px] text-red-700">{error}</div>}

      {/* Tilmeldte */}
      <div>
        <div className="flex items-center justify-between mb-2 gap-2">
          <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">
            Tilmeldte ({signups.length})
          </div>
          {awaiting > 0 && (
            <button disabled={saving} onClick={confirmAll}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white disabled:opacity-50 active:scale-95"
              style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
              <CheckCircle2 className="w-3.5 h-3.5" />{awaiting === 1 ? "Markér gennemført" : `Alle ${awaiting} gennemførte`}
            </button>
          )}
        </div>
        {loading ? (
          <div className="text-center py-6 text-stone-400 text-sm">Indlæser...</div>
        ) : signups.length === 0 ? (
          <div className="bg-stone-50 rounded-xl p-4 text-center text-[13px] text-stone-400">Ingen tilmeldte endnu</div>
        ) : (
          <div className="space-y-2">
            {signups.map((s) => {
              const st = s.status || "signed_up";
              return (
                <div key={s.user_id} className="bg-white border border-stone-100 rounded-xl p-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
                      {(s.name || "?")[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-[13px] text-stone-900 truncate">{s.name}</div>
                      <div className="text-[11px] text-stone-400 truncate">{s.team || s.role}</div>
                    </div>
                    <ClaimStatusPill status={st} />
                  </div>

                  <div className="flex gap-1.5 mt-2.5">
                    {st === "signed_up" ? (
                      <>
                        <button disabled={saving} onClick={() => setStatus(s.user_id, "completed")}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[12px] font-bold text-white disabled:opacity-50 active:scale-95"
                          style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
                          <Check className="w-3.5 h-3.5" />Gennemført (+{task.points})
                        </button>
                        <button disabled={saving} onClick={() => setStatus(s.user_id, "no_show")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 disabled:opacity-50 active:scale-95">
                          <UserX className="w-3.5 h-3.5" />Udeblev
                        </button>
                      </>
                    ) : (
                      <button disabled={saving} onClick={() => setStatus(s.user_id, "signed_up")}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[12px] font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 disabled:opacity-50 active:scale-95">
                        <ArrowLeft className="w-3.5 h-3.5" />Fortryd
                      </button>
                    )}
                    <button disabled={saving} onClick={() => setConfirmRemove(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-50 active:scale-95">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tildel */}
      <div>
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">
          Tildel opgave til medlem
        </div>
        {!canAssign && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[12px] text-amber-700 mb-2 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />Alle pladser er optaget — tildel alligevel ved at søge nedenfor
          </div>
        )}
        <div className="relative mb-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 text-[13px] bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-300"
            placeholder="Søg efter medlem..."
            value={assignSearch}
            onChange={(e) => setAssignSearch(e.target.value)}
          />
        </div>
        {assignSearch.length > 0 && (
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {filteredMembers.length === 0 ? (
              <div className="text-center py-3 text-[12px] text-stone-400">Ingen match</div>
            ) : filteredMembers.map((m) => (
              <button
                key={m.id}
                disabled={saving}
                onClick={() => assignMember(m)}
                className="w-full flex items-center gap-3 bg-white border border-stone-100 rounded-xl p-3 shadow-sm hover:border-emerald-300 hover:bg-emerald-50 active:scale-[0.98] text-left"
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
                  {(m.name || "?")[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[13px] text-stone-900">{m.name}</div>
                  <div className="text-[11px] text-stone-400">{m.role}</div>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                  <UserPlus className="w-3 h-3" />Tildel
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bekræft fjern */}
      {confirmRemove && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setConfirmRemove(null)}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-[15px] font-bold text-stone-900 mb-1">Fjern tilmelding?</div>
            <p className="text-[13px] text-stone-500 mb-4">
              <strong>{confirmRemove.name}</strong> fjernes fra opgaven, og pladsen bliver fri igen.
              {confirmRemove.status === "completed"
                ? <> Tjansen er bekræftet, så de <strong>{task.points} point</strong> trækkes tilbage.</>
                : <> Tjansen er ikke bekræftet, så der er ingen point at trække tilbage.</>}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmRemove(null)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-[13px] font-semibold text-stone-600">Annuller</button>
              <button
                disabled={saving}
                onClick={() => removeSignup(confirmRemove)}
                className="flex-1 py-2.5 rounded-xl text-[13px] font-bold text-white bg-red-500 hover:bg-red-600 active:scale-[0.98]"
              >
                {saving ? "Gemmer..." : "Fjern"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---- OPGAVESTYRING ----
// ---- BEKRÆFT GENNEMFØRTE TJANSER ----
// Point gives først her. Listen viser de opgaver, hvor nogen stadig afventer
// at blive gjort op — overståede først, for det er dem der haster.
const AdminConfirmations = ({ currentUser, onOpenTask }) => {
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy]       = useState(null);
  const [error, setError]     = useState(null);
  const [auto, setAuto]       = useState(null);

  const load = async () => {
    setLoading(true);
    const [{ data, error: err }, { data: preview }] = await Promise.all([
      supabase.rpc("admin_pending_confirmations"),
      supabase.rpc("auto_confirm_preview"),
    ]);
    setLoading(false);
    if (err) { setError("Kunne ikke hente listen: " + err.message); return; }
    setError(null);
    setRows(data || []);
    setAuto(preview?.[0] || null);
  };

  // Dataindlæsning ved visning. Reglen advarer mod setState i en effect,
  // men her sker det først efter et svar fra serveren — det er netop det,
  // effects er til: at synkronisere med noget uden for React.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  const autoDays = auto?.days_setting || 0;

  const confirmAll = async (row) => {
    setBusy(row.task_id); setError(null);
    const { error: err } = await supabase.rpc("admin_confirm_task", { p_task: row.task_id, p_status: "completed" });
    setBusy(null);
    if (err) { setError("Kunne ikke bekræfte: " + err.message); return; }
    setRows((prev) => prev.filter((r) => r.task_id !== row.task_id));
    logAction("task", `Bekræftede alle ${row.pending} tilmeldte på "${row.title}"`, currentUser);
  };

  // Overståede opgaver øverst, ellers kronologisk. Samme datoforståelse som
  // opgavefeedet, så en dato skrevet "4. okt" også sorteres rigtigt.
  const sorted = useMemo(() => {
    const today = new Date();
    const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return [...rows]
      .map((r) => {
        const d = parseTaskDate({ date: r.task_date, dateFull: r.date_full });
        // Automatikken regner kun på datoer den kan læse med sikkerhed.
        const iso = /^\d{4}-\d{2}-\d{2}/.test(r.date_full || "");
        // parseTaskDate lander kl. 12, så begge sider skal skæres ned til
        // ren dato — ellers bliver nedtællingen én dag forkert.
        const dMid = d ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : null;
        const daysLeft = (iso && autoDays > 0 && dMid)
          ? autoDays - Math.round((cutoff - dMid) / 86400000)
          : null;
        return { ...r, when: d, isPast: d ? d < cutoff : false, autoIn: daysLeft, manualOnly: autoDays > 0 && !iso };
      })
      .sort((a, b) => {
        if (a.isPast !== b.isPast) return a.isPast ? -1 : 1;
        if (!a.when && !b.when) return 0;
        if (!a.when) return 1;
        if (!b.when) return -1;
        return a.isPast ? b.when - a.when : a.when - b.when;
      });
  }, [rows, autoDays]);

  const overdue = sorted.filter((r) => r.isPast);
  const upcoming = sorted.filter((r) => !r.isPast);
  const totalPending = rows.reduce((n, r) => n + r.pending, 0);

  const Row = ({ r }) => (
    <div className="bg-white border border-stone-100 rounded-xl p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: r.isPast ? `linear-gradient(135deg, ${theme.pink}, ${theme.purple})` : `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
          <CategoryIcon type={r.icon} className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[13px] text-stone-900 truncate">{r.title}</div>
          <div className="text-[11px] text-stone-500 flex items-center gap-1.5 flex-wrap mt-0.5">
            <span>{r.task_date}</span>
            {r.task_time && <><span>·</span><span>{r.task_time}</span></>}
            {r.location && <><span>·</span><span className="truncate">{r.location}</span></>}
          </div>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-[10px] font-semibold">
              <Clock className="w-2.5 h-2.5" />{r.pending} afventer
            </span>
            {r.completed > 0 && <span className="text-[10px] text-emerald-700 font-semibold">{r.completed} godkendt</span>}
            {r.no_show > 0 && <span className="text-[10px] text-stone-400 font-semibold">{r.no_show} udeblev</span>}
            <span className="text-[10px] text-stone-400">· {r.points} pt pr. person</span>
          </div>
          {autoDays > 0 && (
            <div className="text-[10px] mt-1.5">
              {r.manualOnly ? (
                <span className="inline-flex items-center gap-1 text-stone-500">
                  <AlertTriangle className="w-2.5 h-2.5" />Datoen kan ikke læses automatisk — skal gøres op i hånden
                </span>
              ) : r.autoIn != null && r.autoIn <= 0 ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Clock className="w-2.5 h-2.5" />Godkendes automatisk ved næste kørsel
                </span>
              ) : r.autoIn != null ? (
                <span className="inline-flex items-center gap-1 text-stone-500">
                  <Clock className="w-2.5 h-2.5" />Godkendes automatisk om {r.autoIn} {r.autoIn === 1 ? "dag" : "dage"}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 mt-2.5">
        <button disabled={busy === r.task_id} onClick={() => confirmAll(r)}
          className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[12px] font-bold text-white disabled:opacity-50 active:scale-95"
          style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
          <CheckCircle2 className="w-3.5 h-3.5" />
          {busy === r.task_id ? "Gemmer..." : r.pending === 1 ? "Markér gennemført" : `Alle ${r.pending} gennemførte`}
        </button>
        <button onClick={() => onOpenTask(r.task_id)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 active:scale-95">
          Enkeltvis<ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 flex gap-2.5">
        <Info className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-violet-900 leading-relaxed">
          Medlemmer får først deres point, når tjansen er bekræftet som gennemført.
          Mødte alle op, kan du godkende hele opgaven med ét tryk.
          {autoDays > 0
            ? <> Det, du ikke når, godkendes automatisk {autoDays} dage efter opgavens sidste dag — så her skal du kun røre det, der <strong>ikke</strong> gik som planlagt.</>
            : <> Automatisk godkendelse er slået fra, så alt skal gøres op her.</>}
        </p>
      </div>

      {autoDays > 0 && auto?.unparseable > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-900 leading-relaxed">
            <strong>{auto.unparseable}</strong> {auto.unparseable === 1 ? "tilmelding" : "tilmeldinger"} hører til opgaver uden en
            entydig slutdato. Dem rører automatikken ikke — de skal godkendes her.
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <p className="text-[12px] text-red-900 flex-1">{error}</p>
          <button onClick={() => setError(null)} className="text-red-400"><X className="w-4 h-4" /></button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-stone-400 text-sm">Indlæser...</div>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-200 p-8 text-center">
          <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-300" />
          <p className="text-[13px] text-stone-600 font-semibold">Alt er gjort op</p>
          <p className="text-[12px] text-stone-400 mt-1">Der er ingen tjanser, der venter på bekræftelse.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <div className="text-[12px] text-stone-500">
              <strong className="text-stone-800">{totalPending}</strong> tilmeldinger på <strong className="text-stone-800">{rows.length}</strong> opgaver afventer
            </div>
            <button onClick={load} className="text-[11px] text-stone-400 underline hover:text-stone-600">Opdatér</button>
          </div>

          {overdue.length > 0 && (
            <div>
              <div className="text-[11px] uppercase tracking-widest font-bold text-pink-700 mb-2">
                Overstået ({overdue.length})
              </div>
              <div className="space-y-2">{overdue.map((r) => <Row key={r.task_id} r={r} />)}</div>
            </div>
          )}

          {upcoming.length > 0 && (
            <div>
              <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">
                Endnu ikke afholdt ({upcoming.length})
              </div>
              <div className="space-y-2">{upcoming.map((r) => <Row key={r.task_id} r={r} />)}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const SORTERINGER = [
  { id: "dato",     label: "Dato" },
  { id: "mangler",  label: "Mangler folk" },
  { id: "point",    label: "Point" },
  { id: "titel",    label: "Titel" },
  { id: "oprettet", label: "Oprettet" },
];

const AdminTasks = ({ tasks, setTasks, currentUser, openSignups, onSignupsOpened, onConfirmed }) => {
  const [showNew, setShowNew]       = useState(false);
  const [editTask, setEditTask]     = useState(null);
  const [menuOpen, setMenuOpen]     = useState(null);
  const [sortering, setSortering]   = useState("dato");
  // Samme tredeling som medlemmerne ser. Admin har brug for "Alle" oveni:
  // det er stadig dér, man leder efter en enkelt tjans.
  const [typeFilter, setTypeFilter] = useState("alle");

  // Eventnavnene, der allerede er i brug, plus FairPlay Cup, som klubben har
  // besluttet. Rullelisten i opgaveformularen bygger på den, så ingen skriver
  // cuppens navn forskelligt to steder.
  const kendteEvents = useMemo(() => {
    const navne = new Set(["FairPlay Cup"]);
    tasks.forEach((t) => { if (t.eventNavn) navne.add(t.eventNavn); });
    return Array.from(navne).sort((a, b) => a.localeCompare(b, "da"));
  }, [tasks]);

  // Listen laa foer i den raekkefoelge, opgaverne var OPRETTET i. Det siger
  // ingenting om, hvad der er naeste gang nogen skal moede op. Standarden er
  // nu udfoerelsesdato, med de naermeste oeverst.
  //
  // tasks er props — kopiér foer sortering, ellers aendres foraelderens array.
  const sorterede = useMemo(() => {
    const kopi = typeFilter === "alle"
      ? [...tasks]
      : tasks.filter((t) => opgaveType(t) === typeFilter);
    const efterDato = (a, b) => {
      const ad = parseTaskDate(a), bd = parseTaskDate(b);
      if (!ad && !bd) return 0;
      if (!ad) return 1;            // opgaver uden laesbar dato nederst
      if (!bd) return -1;
      return ad - bd;
    };
    switch (sortering) {
      case "mangler":
        // Dem der mangler flest folk foerst – det er dem, der haster.
        return kopi.sort((a, b) => (b.spotsLeft - a.spotsLeft) || efterDato(a, b));
      case "point":
        return kopi.sort((a, b) => (b.points - a.points) || efterDato(a, b));
      case "titel":
        return kopi.sort((a, b) => a.title.localeCompare(b.title, "da"));
      case "oprettet":
        return kopi;                // rækkefølgen fra serveren er created_at
      default:
        return kopi.sort(efterDato);
    }
  }, [tasks, sortering, typeFilter]);

  const antalPrType = useMemo(() => {
    const n2 = { alle: tasks.length, volleyball: 0, saeson: 0, event: 0 };
    tasks.forEach((t) => { n2[opgaveType(t)] = (n2[opgaveType(t)] || 0) + 1; });
    return n2;
  }, [tasks]);

  // Tallene bag den valgte type. Når cuppen skal fyldes, er det ubesatte
  // pladser, man kigger efter — ikke antallet af tjanser.
  const opsummering = useMemo(() => {
    const pladser = sorterede.reduce((n2, t) => n2 + (t.spotsTotal ?? 0), 0);
    const ledige  = sorterede.reduce((n2, t) => n2 + (t.spotsLeft ?? 0), 0);
    const point   = sorterede.reduce((n2, t) => n2 + (t.points ?? 0), 0);
    return { tjanser: sorterede.length, pladser, ledige, besat: pladser - ledige, point };
  }, [sorterede]);
  // Kommer man hertil fra bekræftelseslisten, åbnes den valgte opgave direkte.
  // Komponenten monteres på ny, hver gang man skifter til Opgaver-fanen, så
  // prop'en kan læses i en initializer — det er hverken nødvendigt eller
  // korrekt at kopiere den ind med en effect.
  const [signupsTaskId, setSignupsTaskId] = useState(openSignups || null);
  const signupsTask = signupsTaskId ? tasks.find((t) => t.id === signupsTaskId) : null;
  const closeSignups = () => { setSignupsTaskId(null); onSignupsOpened?.(); };
  const [saveError, setSaveError]     = useState(null);
  // Aflysningen: hvilken tjans, og hvad det vil koste. Forhåndsvisningen
  // kommer fra databasen og ikke fra en udregning her — så kan skærmen ikke
  // love noget andet, end der sker.
  const [aflyser, setAflyser]         = useState(null);
  const [aflysning, setAflysning]     = useState(null);
  const [aflyserNu, setAflyserNu]     = useState(false);
  const [aflysBesked, setAflysBesked] = useState(null);

  // Åbner dialogen og henter, hvad en aflysning vil gøre ved de tilmeldte.
  const startAflysning = async (t) => {
    setMenuOpen(null);
    setAflyser(t);
    setAflysning(null);
    setSaveError(null);
    const { data, error } = await supabase.rpc("aflysning_forhaandsvisning", { p_task: t.id });
    if (error) { setSaveError("Kunne ikke hente aflysningen: " + error.message); setAflyser(null); return; }
    setAflysning(data?.[0] || null);
  };

  const aflysTjansen = async () => {
    if (!aflyser) return;
    setAflyserNu(true);
    const titel = aflyser.title;
    const { data, error } = await supabase.rpc("admin_aflys_opgave", { p_task: aflyser.id });
    setAflyserNu(false);
    if (error) { setSaveError("Kunne ikke aflyse tjansen: " + error.message); return; }

    const svar = data?.[0] || {};
    setTasks((prev) => prev.filter((x) => x.id !== aflyser.id));
    setAflyser(null);
    setAflysning(null);
    setAflysBesked(
      (svar.ramte || 0) === 0
        ? `"${titel}" er aflyst. Ingen stod tilmeldt.`
        : svar.point_hver > 0
          ? `"${titel}" er aflyst. ${svar.ramte} ${svar.ramte === 1 ? "medlem har" : "medlemmer har"} fået ${svar.point_hver} point hver.`
          : `"${titel}" er aflyst. ${svar.ramte} ${svar.ramte === 1 ? "medlem" : "medlemmer"} har fået besked.`
    );
    logAction("task", `Aflyste "${titel}" – ${svar.ramte || 0} tilmeldte, ${svar.point_hver || 0} point hver`, currentUser);
  };

  const duplicateTask = async (t) => {
    const copy = { ...t, id: undefined, title: `${t.title} (kopi)`, spotsLeft: t.spotsTotal };
    setMenuOpen(null);
    const { data } = await supabase.from("tasks").insert({
      title: copy.title, category: copy.category, icon: copy.icon, date: copy.date,
      date_full: copy.dateFull, date_end: copy.dateEnd || null, duration_type: copy.durationType || "single",
      time: copy.time, location: copy.location, event_navn: copy.eventNavn || null,
      points: copy.points, difficulty: copy.difficulty, urgent: copy.urgent,
      spots_total: copy.spotsTotal, spots_left: copy.spotsTotal,
    }).select().single();
    if (data) {
      setTasks((prev) => [...prev, { ...copy, id: data.id }]);
    }
  };

  const saveTask = async (data) => {
    const steps = data.description.split("\n").filter(Boolean);
    if (editTask) {
      // Ledige pladser må IKKE nulstilles ved redigering – så ville en rettet
      // titel få opgaven til at se fri ud, selvom folk allerede stod på den.
      // Ændrer admin antal pladser, flyttes det ledige antal med forskellen.
      const newTotal  = parseInt(data.spots);
      const oldTotal  = editTask.spotsTotal ?? newTotal;
      const taken     = Math.max(0, oldTotal - (editTask.spotsLeft ?? oldTotal));
      const newLeft   = Math.max(0, newTotal - taken);

      const { error: updErr } = await supabase.from("tasks").update({
        title: data.title, category: data.category, icon: data.icon, date: data.date,
        date_full: data.dateFull, date_end: data.dateEnd || null, duration_type: data.durationType || "single",
        time: data.time, location: data.location, event_navn: data.eventNavn || null,
        points: parseInt(data.points), difficulty: data.difficulty, urgent: data.urgent,
        spots_total: newTotal, spots_left: newLeft,
      }).eq("id", editTask.id);

      if (updErr) { setSaveError("Kunne ikke gemme opgaven: " + updErr.message); return; }

      await supabase.from("task_steps").delete().eq("task_id", editTask.id);
      if (steps.length > 0) {
        await supabase.from("task_steps").insert(steps.map((text, i) => ({ task_id: editTask.id, step_order: i + 1, text })));
      }
      setTasks((prev) => prev.map((t) => t.id === editTask.id
        ? { ...t, ...data, description: steps, spotsLeft: newLeft, spotsTotal: newTotal }
        : t));
      logAction("task", `Redigerede opgave: "${data.title}"`, currentUser);
    } else {
      const { data: row, error: insErr } = await supabase.from("tasks").insert({
        title: data.title, category: data.category, icon: data.icon, date: data.date,
        date_full: data.dateFull, date_end: data.dateEnd || null, duration_type: data.durationType || "single",
        time: data.time, location: data.location, event_navn: data.eventNavn || null,
        points: parseInt(data.points), difficulty: data.difficulty, urgent: data.urgent,
        spots_total: parseInt(data.spots), spots_left: parseInt(data.spots),
      }).select().single();
      if (insErr) { setSaveError("Kunne ikke oprette opgaven: " + insErr.message); return; }
      if (row && steps.length > 0) {
        await supabase.from("task_steps").insert(steps.map((text, i) => ({ task_id: row.id, step_order: i + 1, text })));
      }
      if (row) {
        setTasks((prev) => [...prev, { id: row.id, ...data, description: steps, spotsLeft: parseInt(data.spots), spotsTotal: parseInt(data.spots) }]);
        logAction("task", `Oprettede opgave: "${data.title}" (${data.points} pt)`, currentUser);
      }
    }
    setSaveError(null);
    setShowNew(false); setEditTask(null);
  };

  if (signupsTask) {
    return <AdminTaskSignups task={signupsTask} onClose={closeSignups} setTasks={setTasks} currentUser={currentUser} onConfirmed={onConfirmed} />;
  }


  return (
    <div className="space-y-4">
      <button onClick={() => setShowNew(true)} className="w-full py-2.5 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98]" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
        <Plus className="w-4 h-4" />Opret ny opgave
      </button>

      {/* Samme tredeling som medlemmerne ser, med "Alle" oveni. Det er også
          herfra FairPlay Cup-oversigten åbnes: vælg Events. */}
      <ScrollRow className="flex gap-1.5 overflow-x-auto -mx-5 px-5 pb-1 scrollbar-hide">
        <span className="shrink-0 self-center text-[11px] font-semibold text-stone-400 pr-1">Vis:</span>
        {[{ id: "alle", label: "Alle" }, ...OPGAVE_TYPER].map((v) => (
          <button key={v.id} data-type={v.id} data-active={typeFilter === v.id} onClick={() => setTypeFilter(v.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap inline-flex items-center gap-1 ${
              typeFilter === v.id ? "text-white shadow-sm" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}
            style={typeFilter === v.id
              ? { background: v.id === "event" ? `linear-gradient(135deg, #F59E0B, ${theme.pink})` : `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }
              : {}}>
            {v.id === "event" && <Trophy className="w-3 h-3" />}
            {v.id === "saeson" && <CalendarDays className="w-3 h-3" />}
            {v.label}
            <span className={typeFilter === v.id ? "text-white/70" : "text-stone-400"}>{antalPrType[v.id] || 0}</span>
          </button>
        ))}
      </ScrollRow>

      {/* Oversigten over den valgte type. Til cuppen er det tallet "ubesatte"
          hele øvelsen går på: det er dem, der skal findes folk til. */}
      {typeFilter !== "alle" && (
        <div className="rounded-2xl p-4 text-white shadow-md" style={{ background: typeFilter === "event" ? `linear-gradient(135deg, #F59E0B, ${theme.pink})` : `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
          <div className="flex items-center gap-2">
            {typeFilter === "event" ? <Trophy className="w-4 h-4" /> : <CalendarDays className="w-4 h-4" />}
            <div className="font-bold text-[14px]">
              {OPGAVE_TYPER.find((f) => f.id === typeFilter)?.label}
              {typeFilter === "event" && kendteEvents.length > 0 && sorterede.length > 0 && (
                <span className="font-normal text-white/80"> · {Array.from(new Set(sorterede.map((t) => t.eventNavn).filter(Boolean))).join(", ")}</span>
              )}
            </div>
          </div>
          {sorterede.length === 0 ? (
            <p className="text-[12px] text-white/90 mt-2 leading-relaxed">
              {typeFilter === "event"
                ? "Ingen tjanser er sat på et event endnu. Opret dem som normalt, og vælg FairPlay Cup i feltet ”Event”."
                : "Ingen sæsonopgaver lige nu."}
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {[
                { tal: opsummering.tjanser, tekst: "tjanser" },
                { tal: `${opsummering.besat}/${opsummering.pladser}`, tekst: "pladser" },
                { tal: opsummering.ledige, tekst: "ubesatte" },
                { tal: opsummering.point, tekst: "point" },
              ].map((k) => (
                <div key={k.tekst} className="bg-white/15 rounded-xl px-2 py-1.5 border border-white/10">
                  <div className="text-[15px] font-black leading-none">{k.tal}</div>
                  <div className="text-[10px] text-white/80 mt-1">{k.tekst}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ScrollRow className="flex gap-1.5 overflow-x-auto -mx-5 px-5 pb-1 scrollbar-hide">
        <span className="shrink-0 self-center text-[11px] font-semibold text-stone-400 pr-1">Sortér:</span>
        {SORTERINGER.map((v) => (
          <button key={v.id} data-active={sortering === v.id} onClick={() => setSortering(v.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${
              sortering === v.id ? "text-white shadow-sm" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}
            style={sortering === v.id ? { background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` } : {}}>
            {v.label}
          </button>
        ))}
      </ScrollRow>

      {saveError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <p className="text-[12px] text-red-900 flex-1">{saveError}</p>
          <button onClick={() => setSaveError(null)} className="text-red-400"><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="space-y-2.5">
        {sorterede.map((t) => {
          const filled = t.spotsTotal - t.spotsLeft;
          const pct    = Math.round((filled / t.spotsTotal) * 100);
          return (
            <div key={t.id} data-opgave={t.id} className="bg-white rounded-xl p-3.5 border border-stone-100 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}><CategoryIcon type={t.icon} className="w-5 h-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[14px] text-stone-900">{t.title}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{t.date} · {t.time}</span>
                        {t.eventNavn && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                            <Trophy className="w-2.5 h-2.5" />{t.eventNavn}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="relative">
                      <button onClick={() => setMenuOpen(menuOpen === t.id ? null : t.id)} className="p-1 hover:bg-stone-100 rounded-lg"><MoreVertical className="w-4 h-4 text-stone-500" /></button>
                      {menuOpen === t.id && (
                        <div className="absolute top-full right-0 mt-1 bg-white rounded-xl shadow-xl border border-stone-100 py-1 w-44 z-30">
                          <MenuButton icon={<Users className="w-3.5 h-3.5" />} label="Tilmeldte" onClick={() => { setSignupsTaskId(t.id); setMenuOpen(null); }} />
                          <div className="h-px bg-stone-100 my-1" />
                          <MenuButton icon={<Pencil className="w-3.5 h-3.5" />} label="Rediger" onClick={() => { setEditTask(t); setMenuOpen(null); }} />
                          <MenuButton icon={<Copy className="w-3.5 h-3.5" />} label="Duplikér" onClick={() => duplicateTask(t)} />
                          <div className="h-px bg-stone-100 my-1" />
                          <MenuButton icon={<Trash2 className="w-3.5 h-3.5" />} label="Aflys opgave" danger onClick={() => startAflysning(t)} />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? `linear-gradient(90deg, ${theme.greenMid}, ${theme.greenLight})` : `linear-gradient(90deg, ${theme.purple}, ${theme.pink})` }} /></div>
                    <span className="text-[10px] font-bold text-stone-600">{filled}/{t.spotsTotal}</span>
                    <span className="px-1.5 py-0.5 rounded-md text-white text-[10px] font-black" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>+{t.points}</span>
                    <button
                      onClick={() => setSignupsTaskId(t.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 active:scale-95"
                    >
                      <Users className="w-3 h-3" />{filled}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Kvitteringen for en aflysning. Den skal sige, hvad der FAKTISK skete —
          hvor mange der fik point — og ikke bare "slettet". */}
      {aflysBesked && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-[12px] text-emerald-900 flex-1">{aflysBesked}</p>
          <button onClick={() => setAflysBesked(null)} className="text-emerald-500"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* AFLYSNINGEN. Hele pointen med dialogen er, at konsekvensen står på
          skærmen, før nogen trykker: hvor mange der rammes, hvor kort varsel
          det er, og hvad det koster i point. */}
      {aflyser && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => { setAflyser(null); setAflysning(null); }}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()} data-dialog="aflys">
            <div className="text-[15px] font-bold text-stone-900">Aflys "{aflyser.title}"?</div>

            {!aflysning ? (
              <p className="text-[12px] text-stone-500 mt-2">Henter...</p>
            ) : (
              <>
                <div className="text-[12px] text-stone-500 mt-0.5">
                  {aflysning.dages_varsel === null ? "Datoen kan ikke læses"
                    : aflysning.dages_varsel > 1   ? `Tjansen er om ${aflysning.dages_varsel} dage`
                    : aflysning.dages_varsel === 1 ? "Tjansen er i morgen"
                    : aflysning.dages_varsel === 0 ? "Tjansen er i dag"
                    : `Tjansen var for ${Math.abs(aflysning.dages_varsel)} ${Math.abs(aflysning.dages_varsel) === 1 ? "dag" : "dage"} siden`}
                  {" · "}{aflysning.dato}
                </div>

                {Number(aflysning.tilmeldte) === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-stone-200 p-3">
                    <p className="text-[12px] text-stone-600">Ingen står tilmeldt. Tjansen forsvinder uden at nogen får besked.</p>
                  </div>
                ) : aflysning.point_hver > 0 ? (
                  <div className="mt-3 rounded-xl p-3 text-white" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }} data-godtgoer="ja">
                    <div className="text-[13px] font-bold">
                      {aflysning.tilmeldte} {Number(aflysning.tilmeldte) === 1 ? "medlem" : "medlemmer"} får {aflysning.point_hver} point hver
                    </div>
                    <p className="text-[11px] text-white/90 mt-1 leading-relaxed">
                      Halvdelen af tjansens point, fordi der aflyses med kort varsel. De tæller med mod deres frivilligbidrag.
                    </p>
                    <p className="text-[11px] text-white/80 mt-1.5">{aflysning.navne}</p>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3" data-godtgoer="nej">
                    <div className="text-[13px] font-bold text-stone-800">
                      {aflysning.tilmeldte} {Number(aflysning.tilmeldte) === 1 ? "medlem" : "medlemmer"} får ingen point
                    </div>
                    <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                      {!aflysning.enkeltdag
                        ? "Opgaven løber over flere måneder. Den bør gøres op frem for at blive aflyst — ellers mister den, der har passet den, sit arbejde."
                        : aflysning.dages_varsel === null
                          ? "Datoen kan ikke læses, så varslet kan ikke regnes ud."
                          : "Der er mere end 14 dage til, så de kan nå at tage en anden tjans i stedet."}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-1.5">{aflysning.navne}</p>
                  </div>
                )}

                {Number(aflysning.gjort_op) > 0 && (
                  <div className="mt-2 rounded-xl bg-red-50 border border-red-200 p-3 flex gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-red-900 leading-relaxed">
                      <strong>{aflysning.gjort_op} {Number(aflysning.gjort_op) === 1 ? "tjans er" : "tjanser er"} allerede gjort op.</strong> Aflyser
                      du, bliver de point trukket tilbage. Er tjansen udført, skal den ikke aflyses.
                    </p>
                  </div>
                )}

                {Number(aflysning.tilmeldte) > 0 && (
                  <p className="text-[11px] text-stone-500 mt-2.5">De får besked i appen og en mail.</p>
                )}
              </>
            )}

            <div className="flex gap-2 mt-4">
              <button onClick={() => { setAflyser(null); setAflysning(null); }} className="flex-1 py-3 rounded-xl bg-stone-100 text-stone-700 font-semibold text-[13px]">Fortryd</button>
              <button onClick={aflysTjansen} disabled={aflyserNu || !aflysning}
                className="flex-[2] py-3 rounded-xl bg-red-600 text-white font-bold text-[13px] shadow-lg disabled:opacity-50 flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" />{aflyserNu ? "Aflyser..." : "Aflys tjansen"}
              </button>
            </div>
          </div>
        </div>
      )}

      {(showNew || editTask) && <TaskFormModal task={editTask} onClose={() => { setShowNew(false); setEditTask(null); }} onSave={saveTask} currentUser={currentUser} events={kendteEvents} />}
    </div>
  );
};

// ---- DATO-VÆLGER TIL OPGAVEFORMULAR ----
const DA_MONTHS_SHORT = ["jan","feb","mar","apr","maj","jun","jul","aug","sep","okt","nov","dec"];
const DA_MONTHS_LONG  = ["Januar","Februar","Marts","April","Maj","Juni","Juli","August","September","Oktober","November","December"];
const DA_DAYS_SHORT   = ["Man","Tir","Ons","Tor","Fre","Lør","Søn"];
const DA_WEEKDAY      = ["søn","man","tir","ons","tor","fre","lør"];

const formatDateDanish = (d) => {
  const day  = DA_WEEKDAY[d.getDay()];
  const date = d.getDate();
  const mon  = DA_MONTHS_SHORT[d.getMonth()];
  return `${day.charAt(0).toUpperCase() + day.slice(1)} ${date}. ${mon}`;
};

// En dato som ÅÅÅÅ-MM-DD, laest af de LOKALE felter.
//
// Det fristende ".toISOString().slice(0, 10)" er forkert her: new Date(år,
// måned, dag) er lokal midnat, og toISOString regner om til UTC. I dansk
// sommertid er 5. oktober kl. 00:00 lig 4. oktober kl. 22:00 UTC — så
// kalenderen gemte dagen FØR den, man trykkede på, og man skulle vælge en
// dag for sent for at ramme rigtigt.
const isoLokal = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const TaskDatePicker = ({ value, onChange }) => {
  const today = new Date();
  const [current, setCurrent] = useState(() => {
    if (value) { const d = new Date(value); return new Date(d.getFullYear(), d.getMonth()); }
    return new Date(today.getFullYear(), today.getMonth());
  });

  const year  = current.getFullYear();
  const month = current.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month + 1, 0);
  const startPad = (firstDay.getDay() + 6) % 7;

  const days = [];
  for (let i = startPad - 1; i >= 0; i--) days.push({ d: new Date(year, month, -i), cur: false });
  for (let i = 1; i <= lastDay.getDate(); i++) days.push({ d: new Date(year, month, i), cur: true });
  const rem = 7 - (days.length % 7);
  if (rem < 7) for (let i = 1; i <= rem; i++) days.push({ d: new Date(year, month + 1, i), cur: false });

  const selectedISO = value || "";
  const todayISO    = isoLokal(today);

  const pick = (d) => {
    const iso = isoLokal(d);
    onChange(iso, formatDateDanish(d));
  };

  return (
    <div>
      <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-2">Dato</label>
      <div className="bg-stone-50 border border-stone-200 rounded-xl overflow-hidden">
        {/* Month navigation */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-stone-200">
          <button type="button" onClick={() => setCurrent(new Date(year, month - 1))} className="p-1.5 rounded-lg hover:bg-stone-200 transition-colors"><ChevronLeft className="w-4 h-4 text-stone-600" /></button>
          <span className="text-[13px] font-bold text-stone-800">{DA_MONTHS_LONG[month]} {year}</span>
          <button type="button" onClick={() => setCurrent(new Date(year, month + 1))} className="p-1.5 rounded-lg hover:bg-stone-200 transition-colors"><ChevronRight className="w-4 h-4 text-stone-600" /></button>
        </div>
        {/* Day headers */}
        <div className="grid grid-cols-7 px-2 pt-2 pb-1">
          {DA_DAYS_SHORT.map((d) => (
            <div key={d} className="text-center text-[10px] font-bold text-stone-400 pb-1">{d}</div>
          ))}
        </div>
        {/* Day grid */}
        <div className="grid grid-cols-7 px-2 pb-2 gap-y-0.5">
          {days.map(({ d, cur }, i) => {
            const iso      = isoLokal(d);
            const selected = iso === selectedISO;
            const isToday  = iso === todayISO;
            const past     = iso < todayISO;
            return (
              <button
                key={i} type="button"
                onClick={() => cur && !past && pick(d)}
                disabled={!cur || past}
                className={`h-8 w-full rounded-lg text-[12px] font-semibold transition-all
                  ${selected ? "text-white shadow-sm" : ""}
                  ${!selected && cur && !past ? "hover:bg-emerald-100 hover:text-emerald-800" : ""}
                  ${!cur || past ? "opacity-30 cursor-default" : ""}
                  ${isToday && !selected ? "ring-1 ring-emerald-400 text-emerald-700" : ""}
                  ${!selected ? "text-stone-800" : ""}
                `}
                style={selected ? { background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` } : {}}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
      {selectedISO && (
        <div className="flex items-center justify-between mt-1.5 px-1">
          <span className="text-[12px] text-emerald-700 font-semibold">{formatDateDanish(new Date(selectedISO + "T12:00:00"))}</span>
          <button type="button" onClick={() => onChange("", "")} className="text-[11px] text-stone-400 hover:text-stone-600">Ryd</button>
        </div>
      )}
    </div>
  );
};

// ============ FORESLAAET POINTTAL ============
//
// Tallene er ikke fundet paa. De er laest ud af klubbens egne 40 skabeloner,
// saa et forslag ligner det, klubben allerede har besluttet:
//
//   Let      10-50 pt   (median 20)  - en enkelt vagt
//   Medium   30-100 pt  (median 80)  - 30 for en kraevende enkeltvagt,
//                                      80-100 for en saesonrolle
//   Hård    150-200 pt  (median 150) - seks af syv saesonroller staar paa 150
//
// Varigheden er den staerkeste faktor, ikke svaerhedsgraden alene: "Formand
// for festudvalget (Sæson)" og "Materialeansvarlig (Sæson)" er begge Hård og
// begge 75, mens "Dømme kampe" er Medium og 15. Derfor en tabel frem for en
// formel — den rammer de tal, klubben faktisk bruger.
//
// Det er et FORSLAG. Skriver en admin selv et tal, roerer appen det ikke igen.
// 29. september 2026: klubben fordoblede alle pointtal for at gøre det mere
// attraktivt at være frivillig. Forslaget skal følge med — ellers foreslår
// appen 15 til en ny tjans, mens den tilsvarende gamle står på 30, og admin
// retter det samme tal i hånden hver eneste gang.
const POINT_FORSLAG = {
  Let:    { single: 20, week: 30, month: 40, half_season:  60, year:  80 },
  Medium: { single: 30, week: 50, month: 80, half_season: 100, year: 100 },
  "Hård": { single: 50, week: 80, month: 120, half_season: 150, year: 150 },
};

const foreslaaPoint = (difficulty, durationType) =>
  POINT_FORSLAG[difficulty]?.[durationType] ?? POINT_FORSLAG[difficulty]?.single ?? 10;

const DURATION_OPTIONS = [
  { id: "single",      label: "Enkelt dag",   desc: "Én bestemt dato" },
  { id: "week",        label: "En uge",       desc: "7 dage fra startdato" },
  { id: "month",       label: "En måned",     desc: "Hele startmåneden" },
  { id: "half_season", label: "Halvt sæson",  desc: "6 måneder fra startdato" },
  { id: "year",        label: "Helt år",      desc: "12 måneder (sæson)" },
];

const computeDateDisplay = (startISO, durationType) => {
  if (!startISO) return { date: "", dateEnd: "" };
  const s = new Date(startISO + "T12:00:00");
  switch (durationType) {
    case "week": {
      const e = new Date(s); e.setDate(e.getDate() + 6);
      return { date: `${formatDateDanish(s)} – ${formatDateDanish(e)}`, dateEnd: e.toISOString().slice(0, 10) };
    }
    case "month":
      return { date: `${DA_MONTHS_LONG[s.getMonth()]} ${s.getFullYear()}`, dateEnd: "" };
    case "half_season": {
      const e = new Date(s); e.setMonth(e.getMonth() + 6);
      return {
        date: `${DA_MONTHS_SHORT[s.getMonth()]}. ${s.getFullYear()} – ${DA_MONTHS_SHORT[e.getMonth()]}. ${e.getFullYear()}`,
        dateEnd: e.toISOString().slice(0, 10),
      };
    }
    case "year": {
      const e = new Date(s); e.setFullYear(e.getFullYear() + 1);
      return { date: `Sæson ${s.getFullYear()}/${String(e.getFullYear()).slice(2)}`, dateEnd: e.toISOString().slice(0, 10) };
    }
    default:
      return { date: formatDateDanish(s), dateEnd: "" };
  }
};


// De 40 skabeloner, der stod her, ligger nu i databasen (task_templates).
// De blev flyttet, fordi halvdelen af listen lå det forkerte sted: klubben
// kunne rette sine egne, men ikke appens — og efter et halvt års brug ved
// klubben bedre end koden, hvad der står i deres kioskvagt.
//
// Originalerne findes stadig, i seed_task_templates(). "Gendan appens
// forslag" under Admin → Skabeloner henter dem tilbage; den lægger kun det
// ind, der mangler, og rører ikke det, klubben selv har rettet.

const TaskFormModal = ({ task, onClose, onSave, currentUser, events = [] }) => {
  const isNew = !task;
  const [step, setStep]             = useState(isNew ? "pick" : "form");
  const [tplCat, setTplCat]         = useState(Object.keys(KATEGORI_IKON)[0]);
  const [title, setTitle]           = useState(task?.title || "");
  const [category, setCategory]     = useState(task?.category || "Kampafvikling & Sekretærbord");
  const [icon, setIcon]             = useState(task?.icon || "whistle");
  // Har admin selv valgt et ikon? Samme regel som for pointtallet: en opgave,
  // der redigeres, har allerede et valgt ikon, og det roerer appen ikke.
  const [ikonRoert, setIkonRoert]   = useState(!!task);
  const [ikonAabent, setIkonAabent] = useState(false);
  const [date, setDate]             = useState(task?.date || "");
  const [dateISO, setDateISO]       = useState(task?.dateFull || "");
  const [durationType, setDuration] = useState(task?.durationType || "single");
  const [dateEnd, setDateEnd]       = useState(task?.dateEnd || "");
  const [time, setTime]             = useState(task?.time || "");
  const [location, setLocation]     = useState(task?.location || "");
  const [points, setPoints]     = useState(task?.points || 15);
  // Har admin selv skrevet et tal? Saa holder appen fingrene fra det.
  // En opgave, der redigeres, taeller som "roert": tallet er allerede valgt.
  const [pointRoert, setPointRoert] = useState(!!task);
  const [spots, setSpots]       = useState(task?.spotsTotal || 2);
  const [difficulty, setDiff]   = useState(task?.difficulty || "Let");
  const [urgent, setUrgent]     = useState(task?.urgent || false);
  const [description, setDesc]  = useState(task?.description?.join("\n") || "");
  // Hvilket event tjansen hører til. Tom = almindelig tjans. Navnet vælges
  // fra en liste over dem, der allerede findes, så "FairPlay Cup" og
  // "FairPlay Cup " ikke bliver to events, ingen kan se forskel på.
  const [eventNavn, setEventNavn] = useState(task?.eventNavn || "");
  const [nytEvent, setNytEvent]   = useState(false);

  // Ændrer en admin pointtallet på en opgave, hvor folk allerede står
  // tilmeldt, følger deres point med. Det skal man kunne se FØR man gemmer.
  const [claimCounts, setClaimCounts] = useState(null);
  useEffect(() => {
    if (isNew || !task?.id) return;
    let ignore = false;
    supabase.rpc("task_claim_counts", { p_task: task.id }).then(({ data }) => {
      if (!ignore && data?.[0]) setClaimCounts(data[0]);
    });
    return () => { ignore = true; };
  }, [isNew, task?.id]);

  // Foreslaaet tal ud fra svaerhedsgrad og varighed.
  const forslag = foreslaaPoint(difficulty, durationType);

  // Det tal, formularen arbejder med. Har admin ikke selv skrevet noget, ER
  // det forslaget — det gemmes ikke i state og synkroniseres ikke i en
  // effect, men udledes. Saa kan de to vaerdier aldrig komme ud af trit, og
  // vi undgaar en kaskade af renders.
  const visPoints = pointRoert ? points : forslag;

  // Ikonet udledes af titlen paa samme maade — ikke gemt i state, saa de to
  // aldrig kan komme ud af trit.
  const visIkon = ikonRoert ? icon : foreslaaIkon(title, category);

  const forslagAfviger = pointRoert && parseInt(visPoints) !== forslag;

  const pointsChanged = !isNew && parseInt(visPoints) !== (task?.points ?? null);
  const affected      = (claimCounts?.signed_up || 0) + (claimCounts?.completed || 0);

  // Hvilken skabelon opgaven kom fra. Uden den kan "Opdatér skabelonen" ikke
  // vide, hvad den skal opdatere — og en titelændring ville stille og roligt
  // lave en ny skabelon ved siden af den gamle.
  const [fraTpl, setFraTpl] = useState(null);

  const applyTemplate = (tpl, catLabel, ekstra) => {
    setFraTpl(ekstra?.id ? { id: ekstra.id, title: tpl.title, category: catLabel } : null);
    setTitle(tpl.title); setCategory(catLabel);
    // Klubbens egne skabeloner husker det ikon, admin valgte. Appens egne
    // forslag har ikke noget eget ikon — der er titlen bedre end kategorien.
    if (ekstra?.icon) { setIcon(ekstra.icon); setIkonRoert(true); }
    else { setIkonRoert(false); }
    setPoints(tpl.points); setDiff(tpl.difficulty); setDesc(tpl.description);
    // Skabelonens pointtal er et bevidst valg – det maa forslaget ikke
    // skrive hen over, naar svaerhedsgraden saettes lige ovenfor.
    setPointRoert(true);
    // Klubbens egne skabeloner husker ogsaa pladser, tidsrum og sted — det er
    // netop dét, der goer dem bedre end appens generiske forslag. Datoen
    // huskes med vilje IKKE: den er ny hver gang.
    if (ekstra) {
      if (ekstra.spots)        setSpots(ekstra.spots);
      if (ekstra.time)         setTime(ekstra.time);
      if (ekstra.location)     setLocation(ekstra.location);
      if (ekstra.durationType) setDuration(ekstra.durationType);
    }
    setStep("form");
  };

  // Kategorierne og deres reserveikon staar ét sted nu: KATEGORI_IKON.
  const categories = Object.keys(KATEGORI_IKON);

  const handleSave = () => {
    if (!title.trim() || !dateISO) return;
    onSave({ title, category, icon: visIkon, date, dateFull: dateISO, dateEnd, durationType, time, location, points: parseInt(visPoints), spots: parseInt(spots), difficulty, urgent, description, eventNavn: eventNavn.trim() });
  };

  // Skabelonerne. Alle ligger i databasen nu — både dem appen kom med og dem,
  // klubben selv har bygget. Der er ikke længere to slags.
  const [egne, setEgne] = useState([]);
  const [gemmerTpl, setGemmerTpl] = useState(false);
  const [tplBesked, setTplBesked] = useState(null);

  const hentEgne = useCallback(() => {
    supabase.from("task_templates").select("*").order("title").then(({ data }) => setEgne(data || []));
  }, []);
  useEffect(hentEgne, [hentEgne]);

  // Felterne, en skabelon husker. Dato og tidspunkt for DAGEN er netop det,
  // den ikke skal huske — den er ny hver gang.
  const tplFelter = () => ({
    category, title: title.trim(), points: parseInt(visPoints) || 10,
    difficulty, spots_total: parseInt(spots) || 2, duration_type: durationType,
    time: time || null, location: location || null, icon: visIkon,
    description: description || null,
  });

  // Kom opgaven fra en skabelon, og hedder den stadig det samme? Så er
  // "opdatér" det, man mener. Er titlen ændret, er det tvetydigt — og dér
  // skal appen spørge i stedet for at gætte: gemmer den bare, står der
  // pludselig to skabeloner, og ingen opdager det før næste sæson.
  const tplUaendretTitel = fraTpl && fraTpl.title === title.trim() && fraTpl.category === category;
  const tplTitelAendret  = fraTpl && !tplUaendretTitel;

  const skrivSkabelon = async (maade) => {
    if (!title.trim()) return;
    setGemmerTpl(true);
    setTplBesked(null);

    let error;
    if (maade === "opdater" && fraTpl) {
      ({ error } = await supabase.from("task_templates").update(tplFelter()).eq("id", fraTpl.id));
    } else {
      ({ error } = await supabase.from("task_templates")
        .upsert({ ...tplFelter(), created_by: currentUser?.id || null },
                { onConflict: "category,title" }));
    }
    setGemmerTpl(false);

    if (error) {
      // Den unikke nøgle på kategori+titel er den hyppigste grund, og
      // "duplicate key value violates unique constraint" siger ingenting
      // til en, der bare ville rette en stavefejl.
      const dublet = /duplicate key|unique/i.test(error.message || "");
      setTplBesked({ type: "fejl", text: dublet
        ? `Der findes allerede en skabelon, der hedder "${title.trim()}" i ${category}.`
        : `Kunne ikke gemme skabelonen: ${error.message}` });
      return;
    }

    if (maade === "opdater") {
      setFraTpl((f) => f && { ...f, title: title.trim(), category });
      setTplBesked({ type: "ok", text: `Skabelonen er opdateret` });
    } else {
      setTplBesked({ type: "ok", text: `Gemt som skabelon under "${category}"` });
    }
    hentEgne();
    setTimeout(() => setTplBesked(null), 4000);
  };

  const egneIKategori = egne.filter((t) => t.category === tplCat);

  if (step === "pick") {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
        <div className="bg-white rounded-t-3xl w-full max-w-md max-h-[92vh] flex flex-col animate-slideup" onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-stone-100 px-5 pt-3 pb-3 flex items-center justify-between z-10 shrink-0">
            <div className="w-12 h-1 bg-stone-200 rounded-full absolute top-2 left-1/2 -translate-x-1/2" />
            <h3 className="text-lg font-bold mt-2">Vælg skabelon</h3>
            <button onClick={onClose} className="p-1.5 hover:bg-stone-100 rounded-lg mt-2"><X className="w-5 h-5" /></button>
          </div>
          {/* Category tabs */}
          <ScrollRow wrapperClassName="shrink-0" className="flex gap-2 overflow-x-auto px-4 py-3 scrollbar-hide border-b border-stone-100">
            {Object.keys(KATEGORI_IKON).map((label) => (
              <button key={label} onClick={() => setTplCat(label)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${tplCat === label ? "text-white" : "bg-stone-100 text-stone-700"}`}
                style={tplCat === label ? { background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` } : {}}>
                {label}
              </button>
            ))}
          </ScrollRow>
          {/* Skabelonerne i den valgte kategori. Én liste — der er ikke
              længere forskel på "appens" og "klubbens". */}
          <div className="overflow-y-auto flex-1 p-4 space-y-2 pb-24">
            {egneIKategori.length === 0 ? (
              <div className="bg-white border border-dashed border-stone-200 rounded-xl p-5 text-center">
                <p className="text-[13px] text-stone-500 leading-snug">
                  Ingen skabeloner i <strong className="text-stone-700">{tplCat}</strong> endnu.
                </p>
                <p className="text-[11px] text-stone-400 mt-1">
                  Byg opgaven nedenfor, og gem den som skabelon — eller hent appens forslag
                  tilbage under <strong>Admin → Skabeloner</strong>.
                </p>
              </div>
            ) : egneIKategori.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => applyTemplate(
                  { title: tpl.title, points: tpl.points, difficulty: tpl.difficulty, description: tpl.description || "" },
                  tpl.category,
                  { id: tpl.id, spots: tpl.spots_total, time: tpl.time, location: tpl.location, durationType: tpl.duration_type, icon: tpl.icon }
                )}
                className="w-full text-left bg-stone-50 hover:bg-emerald-50 border border-stone-200 hover:border-emerald-300 rounded-xl px-4 py-3 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[13px] text-stone-900 leading-snug">{tpl.title}</span>
                  <span className="shrink-0 text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full whitespace-nowrap">{tpl.points} pt</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded ${tpl.difficulty === "Hård" ? "bg-pink-100 text-pink-700" : tpl.difficulty === "Medium" ? "bg-violet-100 text-violet-700" : "bg-stone-200 text-stone-600"}`}>{tpl.difficulty}</span>
                  {tpl.updated_at && (
                    <span className="text-[10px] text-stone-400">rettet af klubben</span>
                  )}
                </div>
              </button>
            ))}
          </div>
          {/* Footer: start from scratch */}
          <div className="sticky bottom-0 bg-white border-t border-stone-100 p-4 shrink-0">
            <button onClick={() => setStep("form")} className="w-full py-3 rounded-xl border border-stone-200 text-stone-700 font-semibold text-[14px] hover:bg-stone-50">
              Start fra bunden (ingen skabelon)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-t-3xl w-full max-w-md max-h-[92vh] overflow-y-auto animate-slideup" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-stone-100 px-5 pt-3 pb-3 flex items-center justify-between z-10">
          <div className="w-12 h-1 bg-stone-200 rounded-full absolute top-2 left-1/2 -translate-x-1/2" />
          <div className="flex items-center gap-2 mt-2">
            {isNew && <button onClick={() => setStep("pick")} className="p-1.5 hover:bg-stone-100 rounded-lg"><ChevronLeft className="w-5 h-5" /></button>}
            <h3 className="text-lg font-bold">{task ? "Rediger opgave" : "Ny opgave"}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-stone-100 rounded-lg mt-2"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4 pb-28">
          <AdminInput label="Titel" placeholder="F.eks. Dommerbord – U15 kamp" value={title} onChange={(e) => setTitle(e.target.value)} />

          {/* Kategori + ikon */}
          <div>
            <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-2">Kategori og ikon</label>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <select value={category} onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-3 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none appearance-none pr-8">
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              </div>
              {/* Ikonet foelger titlen af sig selv. Knappen er der for de
                  gange, hvor appen gaetter forkert — ikke som en pligt. */}
              <button
                type="button"
                onClick={() => setIkonAabent((v) => !v)}
                aria-label={`Ikon: ${ikonNavn(visIkon)}. Tryk for at vælge et andet`}
                className={`shrink-0 w-[52px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${ikonAabent ? "border-violet-400 bg-violet-50 text-violet-700" : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300"}`}
              >
                <CategoryIcon type={visIkon} className="w-5 h-5" />
                <span className="text-[8px] font-bold uppercase tracking-wide">Ikon</span>
              </button>
            </div>

            {!ikonAabent && (
              <p className="text-[11px] text-stone-400 mt-1.5 px-1">
                {ikonRoert
                  ? <>Ikon: <strong className="text-stone-600">{ikonNavn(visIkon)}</strong>. Tryk på det for at skifte.</>
                  : <>Appen vælger <strong className="text-stone-600">{ikonNavn(visIkon)}</strong> ud fra titlen. Tryk på ikonet for at vælge selv.</>}
              </p>
            )}

            {ikonAabent && (
              <div className="mt-2 border border-stone-200 rounded-xl p-3 bg-stone-50/60 max-h-64 overflow-y-auto">
                {!ikonRoert && (
                  <p className="text-[10px] text-stone-400 mb-2">
                    Appen har valgt <strong className="text-stone-600">{ikonNavn(visIkon)}</strong> ud fra titlen.
                  </p>
                )}
                {IKON_KATALOG.map((g) => (
                  <div key={g.gruppe} className="mb-3 last:mb-0">
                    <div className="text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-1.5">{g.gruppe}</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {g.ikoner.map((ik) => {
                        const valgt = ik.id === visIkon;
                        return (
                          <button
                            key={ik.id}
                            type="button"
                            onClick={() => { setIcon(ik.id); setIkonRoert(true); setIkonAabent(false); }}
                            className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg border transition-all ${valgt ? "border-violet-400 bg-violet-50 text-violet-700" : "border-transparent bg-white text-stone-600 hover:border-stone-200"}`}
                          >
                            <CategoryIcon type={ik.id} className="w-5 h-5" />
                            <span className="text-[9px] font-semibold leading-tight text-center">{ik.navn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {ikonRoert && (
                  <button
                    type="button"
                    onClick={() => { setIkonRoert(false); setIkonAabent(false); }}
                    className="w-full text-[11px] font-semibold text-stone-500 hover:text-stone-800 py-2"
                  >
                    Lad appen vælge ud fra titlen
                  </button>
                )}
              </div>
            )}
          </div>

          <TaskDatePicker value={dateISO} onChange={(iso) => {
            setDateISO(iso);
            const { date: d, dateEnd: de } = computeDateDisplay(iso, durationType);
            setDate(d); setDateEnd(de);
          }} />

          {/* Varighed */}
          {dateISO && (
            <div>
              <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-2">Varighed</label>
              <div className="grid grid-cols-2 gap-2">
                {DURATION_OPTIONS.map((opt) => (
                  <button key={opt.id} type="button"
                    onClick={() => {
                      setDuration(opt.id);
                      const { date: d, dateEnd: de } = computeDateDisplay(dateISO, opt.id);
                      setDate(d); setDateEnd(de);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all ${durationType === opt.id ? "border-violet-400 bg-violet-50" : "border-stone-200 bg-stone-50 hover:border-stone-300"}`}>
                    <div className={`text-[12px] font-bold ${durationType === opt.id ? "text-violet-700" : "text-stone-800"}`}>{opt.label}</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
              {date && <p className="text-[11px] text-emerald-700 font-semibold mt-2 px-1">{date}</p>}
            </div>
          )}

          {/* Event. Står lige efter varigheden, fordi de to svarer på det
              samme spørgsmål: hvor hører tjansen hjemme? */}
          <div>
            <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Event (valgfrit)</label>
            {nytEvent ? (
              <div className="flex gap-2">
                <input autoFocus value={eventNavn} onChange={(e) => setEventNavn(e.target.value)}
                  placeholder="F.eks. Volleyball Camp 2027"
                  className="flex-1 px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none" />
                <button type="button" onClick={() => { setNytEvent(false); setEventNavn(""); }}
                  className="px-3 py-2.5 rounded-xl bg-stone-100 text-stone-600 text-[12px] font-semibold">Fortryd</button>
              </div>
            ) : (
              <select value={eventNavn} data-felt="event"
                onChange={(e) => {
                  if (e.target.value === "__nyt__") { setNytEvent(true); setEventNavn(""); }
                  else setEventNavn(e.target.value);
                }}
                className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none">
                <option value="">Ingen – almindelig tjans</option>
                {events.map((navn) => <option key={navn} value={navn}>{navn}</option>)}
                <option value="__nyt__">+ Nyt event…</option>
              </select>
            )}
            <p className="text-[11px] text-stone-500 mt-1.5 leading-relaxed">
              Sættes der et event på, flytter tjansen til <strong className="text-stone-700">Events</strong>-fanen hos medlemmerne — også hvis den løber hele sæsonen.
              Almindelige kampe og stævner skal <strong className="text-stone-700">ikke</strong> have et event; de hører under Volleyball.
            </p>
          </div>

          {durationType === "single" && <AdminInput label="Tidsrum" placeholder="10:00 – 12:00" value={time} onChange={(e) => setTime(e.target.value)} />}

          <AdminInput label="Lokation" placeholder="Bane 1, Arena Randers" icon={<MapPin className="w-4 h-4" />} value={location} onChange={(e) => setLocation(e.target.value)} />

          <div className="grid grid-cols-2 gap-3">
            <AdminInput label="Point" type="number" placeholder="15" icon={<Zap className="w-4 h-4" />} value={visPoints}
              onChange={(e) => { setPointRoert(true); setPoints(e.target.value); }} />
            <AdminInput label="Pladser" type="number" placeholder="2" icon={<Users className="w-4 h-4" />} value={spots} onChange={(e) => setSpots(e.target.value)} />
          </div>

          {/* Forslaget. Uden om vejen: har admin ikke roert tallet, staar det
              allerede paa forslaget, og saa er der ikke noget at sige. Har de
              skrevet noget andet, faar de forslaget at se — men vi retter
              ikke i deres tal uden at spoerge. */}
          {!pointRoert ? (
            <p className="text-[11px] text-stone-400 -mt-1 leading-relaxed">
              Foreslået ud fra <strong>{difficulty.toLowerCase()}</strong> og{" "}
              <strong>{(DURATION_OPTIONS.find((d) => d.id === durationType)?.label || "enkelt dag").toLowerCase()}</strong>.
              Skriv et andet tal, hvis opgaven fortjener det.
            </p>
          ) : forslagAfviger ? (
            <button
              type="button"
              onClick={() => setPoints(forslag)}
              className="w-full -mt-1 text-left bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-xl px-3 py-2 flex items-center gap-2"
            >
              <Zap className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span className="text-[11px] text-stone-600 flex-1">
                Klubben plejer at give <strong className="text-stone-900">{forslag} point</strong> for{" "}
                {difficulty.toLowerCase()} · {(DURATION_OPTIONS.find((d) => d.id === durationType)?.label || "enkelt dag").toLowerCase()}
              </span>
              <span className="text-[11px] font-bold text-emerald-700 shrink-0">Brug</span>
            </button>
          ) : null}

          {pointsChanged && affected > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-900 leading-relaxed">
                <strong>{affected}</strong> {affected === 1 ? "person står" : "personer står"} allerede på opgaven.
                Ændrer du pointtallet fra {task.points} til {parseInt(visPoints) || 0}, følger deres point med
                {claimCounts.completed > 0 && <> — og {claimCounts.completed === 1 ? "den ene, der allerede er godkendt, får" : `de ${claimCounts.completed} der allerede er godkendt, får`} summen justeret og besked om det</>}.
              </p>
            </div>
          )}

          {/* Sværhedsgrad */}
          <div>
            <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Sværhedsgrad</label>
            <div className="flex gap-2">
              {["Let","Medium","Hård"].map((d) => (
                <button key={d} onClick={() => setDiff(d)} className={`flex-1 py-2 rounded-lg text-[12px] font-semibold transition-all border ${difficulty === d ? "border-violet-400 bg-violet-50 text-violet-700" : "border-stone-200 text-stone-600 hover:border-stone-300"}`}>{d}</button>
              ))}
            </div>
          </div>

          {/* Haster toggle */}
          <div className="flex items-center justify-between bg-pink-50 border border-pink-200 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2"><Flame className="w-4 h-4 text-pink-600" /><div><div className="text-[13px] font-bold text-pink-900">Haster-opgave</div><div className="text-[11px] text-pink-700">Vises med rød markering</div></div></div>
            <button onClick={() => setUrgent(!urgent)} className={`w-11 h-6 rounded-full relative transition-colors ${urgent ? "" : "bg-stone-300"}`} style={urgent ? { background: `linear-gradient(90deg, ${theme.pink}, ${theme.purple})` } : {}}>
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${urgent ? "translate-x-5" : "translate-x-0.5"}`} />
            </button>
          </div>

          <AdminInput label="Vejledning (ét trin pr. linje)" placeholder={"Mød op 15 min før...\nTjek udstyr...\nAflever skema..."} textarea value={description} onChange={(e) => setDesc(e.target.value)} />
        </div>

        <div className="sticky bottom-0 bg-white border-t border-stone-100 p-4 space-y-2">
          {tplBesked && (
            <div className={`rounded-xl px-3 py-2 text-[12px] font-semibold ${
              tplBesked.type === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                      : "bg-red-50 text-red-800 border border-red-200"}`}>
              {tplBesked.text}
            </div>
          )}

          {/* Skabelonen. Kræver kun en titel — dato og tidspunkt er netop
              det, en skabelon IKKE skal huske.

              Tre tilstande, fordi der er tre forskellige hensigter:
              opdatér den, jeg kom fra · gem en ny · omdøb (og så skal man
              vælge, for ellers ender man med to). */}
          {tplTitelAendret ? (
            <div className="border border-amber-200 bg-amber-50 rounded-xl p-3 space-y-2">
              <p className="text-[12px] text-amber-900 leading-relaxed">
                Du har ændret titlen. Skal <strong>«{fraTpl.title}»</strong> rettes,
                eller skal det være en ny skabelon ved siden af?
              </p>
              <div className="flex gap-2">
                <button onClick={() => skrivSkabelon("opdater")} disabled={gemmerTpl}
                  className="flex-1 py-2 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-[12px] disabled:opacity-50">
                  Ret den gamle
                </button>
                <button onClick={() => skrivSkabelon("ny")} disabled={gemmerTpl}
                  className="flex-1 py-2 rounded-lg bg-white border border-stone-200 text-stone-700 font-bold text-[12px] disabled:opacity-50">
                  Gem som ny
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => skrivSkabelon(tplUaendretTitel ? "opdater" : "ny")}
              disabled={!title.trim() || gemmerTpl}
              className={`w-full py-2.5 rounded-xl border font-semibold text-[13px] flex items-center justify-center gap-2 disabled:opacity-50 ${tplUaendretTitel ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-stone-200 text-stone-700 hover:bg-stone-50"}`}
            >
              <Copy className={`w-4 h-4 ${tplUaendretTitel ? "text-emerald-600" : "text-stone-500"}`} />
              {gemmerTpl ? "Gemmer..."
                : tplUaendretTitel ? "Opdatér skabelonen"
                : `Gem som skabelon i "${category}"`}
            </button>
          )}

          {tplUaendretTitel && (
            <p className="text-[11px] text-stone-400 leading-relaxed -mt-1">
              Ændrer kun skabelonen til næste gang. Opgaver, der allerede er oprettet fra
              den, står som de står.
            </p>
          )}

          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-stone-100 text-stone-700 font-semibold">Annullér</button>
            <button onClick={handleSave} disabled={!title.trim() || !dateISO} className="flex-[2] py-3 rounded-xl text-white font-bold shadow-lg disabled:opacity-50 flex items-center justify-center gap-2" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
              <Save className="w-4 h-4" />{task ? "Gem ændringer" : "Opret opgave"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---- MEDLEMMER ----
// ---- HJÆLPER-KOBLING ----
//
// En hjælper er en forælder, en kæreste, en nabo: nogen der tager tjanser for
// et medlem. Pointene flytter IKKE. De bliver liggende hos hjælperen på
// ranglisten — men tæller mod frivilligbidraget hos medlemmet.
//
// Databasen har reglerne, og de er hårde: kun admins kobler, en konto med
// point kan ikke gøres til hjælper, og der er ingen kæder. Skærmen her siger
// dem højt FØR man trykker, så man ikke render ind i en fejlbesked.
// ---- HJÆLPER ELLER FORÆLDER? ----
//
// To slags kobling, fordi de betyder to forskellige ting for regningen:
//
//   Hjælper   spiller ikke selv. Har intet mål. Står IKKE på bidragslisten.
//   Forælder  er medlem med sit eget mål, og giver noget af det videre.
//
// Databasen kan ikke se forskel — et barn er blot et andet medlem — så det
// er et menneske, der siger det. Valget står FØR medlemsknapperne, fordi det
// afgør, hvad koblingen betyder.
const SlagsValg = ({ vaerdi, onVaelg, point = 0 }) => (
  <div className="mb-3">
    <div className="flex gap-1.5">
      {[["helper", "Hjælper", "spiller ikke selv"],
        ["parent", "Forælder", "spiller også selv"]].map(([id, navn, under]) => (
        <button key={id} type="button" onClick={() => onVaelg(id)}
          className={`flex-1 px-2.5 py-2 rounded-xl border text-left transition-all ${vaerdi === id ? "bg-emerald-50 border-emerald-400" : "bg-white border-stone-200"}`}>
          <div className={`text-[12px] font-bold ${vaerdi === id ? "text-emerald-800" : "text-stone-700"}`}>{navn}</div>
          <div className="text-[10px] text-stone-500 leading-tight">{under}</div>
        </button>
      ))}
    </div>
    <p className="text-[11px] text-stone-500 mt-1.5 leading-relaxed">
      {vaerdi === "parent"
        ? "Beholder sit eget mål og står på bidragslisten. Det, der gives videre, tæller ikke længere hos hende selv."
        : point > 0
          ? "En ren hjælper må ikke have egne point — og denne konto har nogle."
          : "Har intet mål og står ikke på bidragslisten. Alle point tæller hos den, hun hjælper."}
    </p>
  </div>
);

const HjaelperModal = ({ target, alle, currentUser, onClose, onChanged }) => {
  const [koblet, setKoblet]   = useState([]);
  const [busy, setBusy]       = useState(null);
  const [error, setError]     = useState(null);
  const [indlaest, setIndlaest] = useState(false);
  // Hvilken slags kobling? Forskellen kan ikke regnes ud — et barn er blot et
  // andet medlem — så det er admin, der ved, om kontoen også spiller selv.
  // Har personen point, er svaret allerede givet: så ER hun medlem.
  const [slags, setSlags] = useState(
    target.erForaelder || (!target.erHjaelper && (target.points || 0) > 0) ? "parent" : "helper");

  useEffect(() => {
    supabase.from("helper_links").select("member_id, kind").eq("helper_id", target.id).then(({ data, error: e }) => {
      if (e) setError(`Kunne ikke hente koblinger: ${e.message}`);
      setKoblet((data || []).map((r) => r.member_id));
      setIndlaest(true);
    });
  }, [target.id]);

  // En REN hjælper skal være uden point: kan man ikke blive hjælper efter at
  // have tjent point, kan man heller ikke begynde at sende dem videre som
  // hjælper. En forælder ER medlem og har naturligvis point — det er hele
  // grunden til, at hun har noget at give videre.
  const harPoint = slags === "helper" && !target.erHjaelper && (target.points || 0) > 0;

  // Man kan godt give videre til et medlem, der SELV er forælder — mormor til
  // mor til barn. Kun den rene hjælper kan ikke modtage: hun har intet mål.
  const muligeMedlemmer = alle.filter((m) =>
    m.id !== target.id && m.approved && !m.kunHjaelper);

  const slaaTil = async (medlem, til) => {
    setBusy(medlem.id); setError(null);
    const { error: e } = await supabase.rpc("admin_set_helper", {
      p_helper: target.id, p_member: medlem.id, p_on: til, p_kind: slags,
    });
    setBusy(null);
    if (e) { setError(e.message); return; }
    setKoblet((k) => til ? [...k, medlem.id] : k.filter((x) => x !== medlem.id));
    const ord = slags === "parent" ? "forælder" : "hjælper";
    logAction("member",
      til ? `Koblede ${target.name} som ${ord} for ${medlem.name}`
          : `Fjernede ${target.name} som ${ord} for ${medlem.name}`, currentUser);
    onChanged?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-8" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-4">
          <div className="text-[15px] font-bold text-stone-900">Hjælper-kobling</div>
          <p className="text-[13px] text-stone-500 mt-0.5 mb-3">
            <span className="font-semibold text-stone-800">{target.name}</span> tager tjanser for …
          </p>

          {target.helperRequest && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3">
              <div className="text-[12px] text-amber-900 leading-relaxed">
                Har selv skrevet ved oprettelsen: <strong>«{target.helperRequest}»</strong>
              </div>
            </div>
          )}

          <SlagsValg vaerdi={slags} onVaelg={setSlags} point={target.points || 0} />

          {harPoint ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-[12px] text-red-900 leading-relaxed">
                <strong>{target.name} har allerede optjent {target.points} point som medlem</strong> og kan
                derfor ikke kobles som <em>ren hjælper</em>. Spiller personen selv, så vælg
                <strong> Forælder</strong> ovenfor — så beholder hun sit eget mål og giver kun noget
                af sine point videre.
              </p>
            </div>
          ) : !indlaest ? (
            <p className="text-[12px] text-stone-400">Henter…</p>
          ) : muligeMedlemmer.length === 0 ? (
            <p className="text-[12px] text-stone-500">Der er ingen godkendte medlemmer at koble til.</p>
          ) : (
            <div className="space-y-1.5">
              {muligeMedlemmer.map((m) => {
                const til = koblet.includes(m.id);
                return (
                  <button key={m.id} onClick={() => slaaTil(m, !til)} disabled={busy === m.id}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all disabled:opacity-50 ${til ? "bg-emerald-50 border-emerald-300" : "bg-white border-stone-200"}`}>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-stone-900 truncate">{m.name}</div>
                      <div className="text-[11px] text-stone-500 truncate">{m.team || "uden hold"} · {m.bidrag} bidragspoint</div>
                    </div>
                    <span className={`shrink-0 text-[11px] font-bold ${til ? "text-emerald-700" : "text-stone-400"}`}>
                      {busy === m.id ? "…" : til ? "Koblet ✓" : "Kobl"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
              <p className="text-[12px] text-red-800">{error}</p>
            </div>
          )}

          <p className="text-[11px] text-stone-400 mt-3 leading-relaxed">
            Begge slags beholder deres egne point på ranglisten. Tjanserne tæller mod
            frivilligbidraget hos det medlem, der vælges ved hver tjans — og kun dér, så
            de samme point kan ikke dække to mål. Fjernes koblingen, bliver de point, der
            allerede er givet, hvor de er.
          </p>

          <button onClick={onClose} className="w-full mt-4 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-[13px] font-bold">
            Luk
          </button>
        </div>
      </div>
    </div>
  );
};

const AdminMembers = ({ currentUserRole, currentUser }) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [menuOpen, setMenuOpen] = useState(null);
  const [allMembers, setAllMembers] = useState([]);
  const [memberTasksTarget, setMemberTasksTarget] = useState(null);
  const [hjaelperTarget, setHjaelperTarget] = useState(null);
  const isSuperAdmin = currentUserRole === "super_admin";

  // Delete flow
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteStep, setDeleteStep] = useState(1);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const openDelete = (member) => { setDeleteTarget(member); setDeleteStep(1); setDeleteReason(""); setDeleteError(null); setMenuOpen(null); };
  const closeDelete = () => { if (deleting) return; setDeleteTarget(null); setDeleteReason(""); setDeleteError(null); };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true); setDeleteError(null);

    // Sletter BÅDE profilen og login'et. Før blev kun profilrækken fjernet,
    // så e-mailen blev liggende i Supabase Auth, og personen kunne hverken
    // bruge appen eller oprette sig igen.
    const { data, error } = await supabase.functions.invoke("delete-member", {
      body: { user_id: deleteTarget.id, reason: deleteReason },
    });
    setDeleting(false);

    if (error || data?.error) {
      setDeleteError(
        (data?.error || error.message) +
        " – er delete-member-funktionen rullet ud? (supabase functions deploy delete-member)"
      );
      return;
    }

    setAllMembers((prev) => prev.filter((m) => m.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  // Promote flow
  const [promoteTarget, setPromoteTarget] = useState(null);
  const [promoting, setPromoting] = useState(false);
  const [promoteError, setPromoteError] = useState(null);

  const openPromote = (member) => { setPromoteTarget(member); setMenuOpen(null); };
  const closePromote = () => { if (promoting) return; setPromoteTarget(null); };

  const confirmPromote = async () => {
    if (!promoteTarget) return;
    setPromoting(true); setPromoteError(null);
    const { error: err } = await supabase.rpc("admin_set_role", { p_user: promoteTarget.id, p_role: "admin" });
    setPromoting(false);
    if (err) { setPromoteError(err.message); return; }
    logAction("role_change", `Gav ${promoteTarget.name} admin-rolle`, currentUser);
    setAllMembers((prev) => prev.map((m) => m.id === promoteTarget.id ? { ...m, role: "admin" } : m));
    setPromoteTarget(null);
  };

  // Bonus/deduct points flow
  const [bonusTarget, setBonusTarget]   = useState(null);
  const [bonusMode,   setBonusMode]     = useState("add"); // "add" | "deduct"
  const [bonusPoints, setBonusPoints]   = useState("");
  const [bonusReason, setBonusReason]   = useState("");
  const [bonusSaving, setBonusSaving]   = useState(false);
  const [bonusError,  setBonusError]    = useState(null);

  const openBonus  = (m, mode = "add") => { setBonusTarget(m); setBonusMode(mode); setBonusPoints(""); setBonusReason(""); setBonusError(null); setMenuOpen(null); };
  const closeBonus = () => { if (bonusSaving) return; setBonusTarget(null); };

  const confirmBonus = async () => {
    const pts = parseInt(bonusPoints);
    if (!bonusTarget || isNaN(pts) || pts <= 0) return;
    setBonusSaving(true); setBonusError(null);
    // Bonuspoint holdes adskilt fra opgavepoint i databasen, så regnskabet
    // kan genberegnes fra tilmeldingerne uden at bonusser går tabt.
    const { data: newTotal, error: err } = await supabase.rpc("admin_adjust_points", {
      p_user: bonusTarget.id,
      p_delta: bonusMode === "add" ? pts : -pts,
    });
    setBonusSaving(false);
    if (err) { setBonusError("Fejl: " + err.message); return; }
    const actionText = bonusMode === "add"
      ? `Tildelte ${pts} bonuspoint til ${bonusTarget.name} – årsag: ${bonusReason}`
      : `Fratrakte ${pts} point fra ${bonusTarget.name} – årsag: ${bonusReason}`;
    logAction("member", actionText, currentUser);
    setAllMembers((prev) => prev.map((m) => m.id === bonusTarget.id ? { ...m, points: newTotal } : m));
    setBonusTarget(null);
  };

  // Målet stod hårdkodet til 100 her, mens klubben kører 200. Nu læses det,
  // og det er bidragstallet, der måles — ikke ranglistens point.
  const [goal, setGoal] = useState(200);

  const hentMedlemmer = () => {
    supabase.rpc("admin_list_members").then(({ data }) => {
      if (data && data.length > 0) {
        setAllMembers(data.map((p) => ({
          id: p.id, name: p.name, email: p.email || "",
          initials: p.initials || p.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase(),
          team: p.team || "", points: p.points || 0, tasksDone: p.tasks_done || 0, role: p.role,
          bidrag: p.bidrag ?? p.points ?? 0,
          fraHjaelpere: p.fra_hjaelpere ?? 0,
          erHjaelper: p.er_hjaelper === true,
          // Den rene hjælper har intet mål. Forælderen har — og giver videre.
          kunHjaelper: p.kun_hjaelper === true,
          erForaelder: p.er_hjaelper === true && p.kun_hjaelper !== true,
          givetVidere: p.givet_videre ?? 0,
          hjaelperFor: p.hjaelper_for || "",
          helperRequest: p.helper_request || "",
          approved: p.approved,
        })));
      }
    });
  };

  useEffect(() => {
    hentMedlemmer();
    supabase.from("settings").select("key,value").then(({ data }) => {
      const g = parseInt((data || []).find((r) => r.key === "point_goal")?.value, 10);
      if (Number.isFinite(g) && g > 0) setGoal(g);
    });
     
  }, []);

  const filtered = allMembers.filter((m) => {
    if (query && !m.name.toLowerCase().includes(query.toLowerCase())) return false;
    // Hjælpere har ikke noget mål og hører hverken under "bagud" eller "nået".
    // Kun den RENE hjælper er uden mål. En forælder er et medlem som alle
    // andre og skal med, når man leder efter dem, der er bagud.
    if (filter === "helpers" && !m.erHjaelper) return false;
    if (filter === "behind"  && (m.kunHjaelper || m.bidrag >= goal / 2)) return false;
    if (filter === "reached" && (m.kunHjaelper || m.bidrag < goal))      return false;
    return true;
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-2.5 border border-stone-200 shadow-sm">
        <Search className="w-4 h-4 text-stone-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Søg medlem..." className="flex-1 bg-transparent outline-none text-sm" />
      </div>
      <ScrollRow className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 scrollbar-hide">
        {[["all","Alle"],["reached","Nået mål"],["behind","Bagud"],["helpers","Hjælpere"]].map(([id,label]) => (
          <button key={id} onClick={() => setFilter(id)} className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${filter === id ? "text-white" : "bg-white text-stone-700 border border-stone-200"}`} style={filter === id ? { background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` } : {}}>{label}</button>
        ))}
      </ScrollRow>
      <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm">
        {filtered.map((m) => {
          const reached = !m.kunHjaelper && m.bidrag >= goal;
          const behind  = !m.kunHjaelper && m.bidrag < goal / 2;
          return (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3 relative">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>{m.initials}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <div className="font-semibold text-[14px] text-stone-900 truncate">{m.name}</div>
                  <RoleBadge role={m.role} />
                  {m.kunHjaelper && (
                    <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Hjælper</span>
                  )}
                  {m.erForaelder && (
                    <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">Forælder</span>
                  )}
                  {!m.erHjaelper && m.helperRequest && (
                    <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Ønsker kobling</span>
                  )}
                </div>
                <div className="text-[11px] text-stone-500 truncate">
                  {m.kunHjaelper
                    ? `Hjælper for ${m.hjaelperFor} · ${m.tasksDone} opgaver`
                    : m.erForaelder
                      ? `${m.team ? `${m.team} · ` : ""}giver ${m.givetVidere} pt videre til ${m.hjaelperFor}`
                      : `${m.team ? `${m.team} · ` : ""}${m.tasksDone} opgaver${m.fraHjaelpere > 0 ? ` · +${m.fraHjaelpere} pt fra hjælper` : ""}`}
                </div>
              </div>
              {m.kunHjaelper ? (
                <div className="text-[14px] font-black mr-1 text-stone-500 text-right">{m.points}<div className="text-[9px] text-stone-400 uppercase font-bold">egne pt</div></div>
              ) : (
                <div className={`text-[14px] font-black mr-1 ${reached ? "text-emerald-600" : behind ? "text-pink-600" : "text-stone-900"}`}>{m.bidrag}<div className="text-[9px] text-stone-400 uppercase font-bold">/ {goal}</div></div>
              )}
              <div className="relative">
                <button onClick={() => setMenuOpen(menuOpen === m.id ? null : m.id)} className="p-1 hover:bg-stone-100 rounded-lg"><MoreVertical className="w-4 h-4 text-stone-500" /></button>
                {menuOpen === m.id && (
                  <div className="absolute top-full right-0 mt-0 bg-white rounded-xl shadow-xl border border-stone-100 py-1 w-48 z-30">
                    <MenuButton icon={<ListChecks className="w-3.5 h-3.5" />} label="Se opgaver" onClick={() => { setMemberTasksTarget(m); setMenuOpen(null); }} />
                    <MenuButton icon={<Mail className="w-3.5 h-3.5" />} label="Send besked" onClick={() => { setMenuOpen(null); if (m.email) window.location.href = `mailto:${m.email}?subject=RVK Frivillig`; }} />
                    <MenuButton icon={<Plus className="w-3.5 h-3.5" />} label="Tildel ekstra point" onClick={() => openBonus(m, "add")} />
                    <MenuButton icon={<X className="w-3.5 h-3.5" />} label="Fratræk point" onClick={() => openBonus(m, "deduct")} />
                    <div className="h-px bg-stone-100 my-1" />
                    <MenuButton icon={<Users className="w-3.5 h-3.5" />} label={m.erHjaelper ? "Ret kobling" : "Hjælper eller forælder"} onClick={() => { setHjaelperTarget(m); setMenuOpen(null); }} />
                    {isSuperAdmin && m.role === "user" && <><div className="h-px bg-stone-100 my-1" /><MenuButton icon={<ShieldCheck className="w-3.5 h-3.5" />} label="Gør til Admin" onClick={() => openPromote(m)} /></>}
                    {isSuperAdmin && <><div className="h-px bg-stone-100 my-1" /><MenuButton icon={<Trash2 className="w-3.5 h-3.5" />} label="Slet (GDPR)" danger onClick={() => openDelete(m)} /></>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bonus points modal */}
      {bonusTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-8" onClick={closeBonus}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 pt-6 pb-4">
              {/* Add/Deduct toggle */}
              <div className="flex bg-stone-100 rounded-xl p-1 mb-4">
                <button onClick={() => setBonusMode("add")} className={`flex-1 py-1.5 rounded-lg text-[13px] font-bold transition-all flex items-center justify-center gap-1.5 ${bonusMode === "add" ? "bg-white shadow text-emerald-700" : "text-stone-500"}`}>
                  <Plus className="w-3.5 h-3.5" />Tildel
                </button>
                <button onClick={() => setBonusMode("deduct")} className={`flex-1 py-1.5 rounded-lg text-[13px] font-bold transition-all flex items-center justify-center gap-1.5 ${bonusMode === "deduct" ? "bg-white shadow text-red-600" : "text-stone-500"}`}>
                  <X className="w-3.5 h-3.5" />Fratræk
                </button>
              </div>

              <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${bonusMode === "add" ? "bg-emerald-100" : "bg-red-100"}`}>
                <Zap className={`w-6 h-6 ${bonusMode === "add" ? "text-emerald-600" : "text-red-500"}`} />
              </div>
              <h3 className="font-bold text-[16px] text-stone-900 mb-1 text-center">
                {bonusMode === "add" ? "Tildel ekstra point" : "Fratræk point"}
              </h3>
              <p className="text-[13px] text-stone-500 mb-4 text-center">
                {bonusMode === "add" ? "Til" : "Fra"} <span className="font-semibold text-stone-800">{bonusTarget.name}</span> (har {bonusTarget.points || 0} pt)
                {bonusMode === "deduct" && parseInt(bonusPoints) > 0 && (
                  <span className="block text-red-500 font-semibold mt-0.5">
                    → vil have {Math.max(0, (bonusTarget.points || 0) - parseInt(bonusPoints))} pt tilbage
                  </span>
                )}
              </p>
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">
                    {bonusMode === "add" ? "Antal bonuspoint" : "Antal point der fratrækkes"}
                  </label>
                  <input type="number" min="1" value={bonusPoints} onChange={(e) => setBonusPoints(e.target.value)}
                    placeholder="F.eks. 10" className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Årsag (påkrævet)</label>
                  <input value={bonusReason} onChange={(e) => setBonusReason(e.target.value)}
                    placeholder="F.eks. Ekstra hjælp til stævne" className="w-full px-3 py-2.5 text-sm bg-stone-50 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none" />
                </div>
                {bonusError && <p className="text-[12px] text-red-600">{bonusError}</p>}
              </div>
            </div>
            <div className="px-5 pb-5 flex gap-2">
              <button onClick={closeBonus} disabled={bonusSaving} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-[14px] font-semibold text-stone-700 disabled:opacity-50">Annuller</button>
              <button onClick={confirmBonus} disabled={bonusSaving || !bonusPoints || !bonusReason.trim()} className="flex-1 py-2.5 rounded-xl text-white text-[14px] font-semibold disabled:opacity-40" style={{ background: bonusMode === "add" ? `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` : "linear-gradient(135deg, #ef4444, #dc2626)" }}>
                {bonusSaving ? "Gemmer…" : bonusMode === "add" ? "Tildel point" : "Fratræk point"}
              </button>
            </div>
          </div>
        </div>
      )}

      {memberTasksTarget && <MemberTasksModal member={memberTasksTarget} onClose={() => setMemberTasksTarget(null)} />}

      {hjaelperTarget && (
        <HjaelperModal
          target={hjaelperTarget}
          alle={allMembers}
          currentUser={currentUser}
          onClose={() => setHjaelperTarget(null)}
          onChanged={hentMedlemmer}
        />
      )}

      {/* Promote to admin modal */}
      {promoteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-8" onClick={closePromote}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 pt-6 pb-4 text-center">
              <div className="w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center mx-auto mb-3"><ShieldCheck className="w-6 h-6 text-violet-600" /></div>
              <h3 className="font-bold text-[16px] text-stone-900 mb-1">Gør til Admin?</h3>
              <p className="text-[13px] text-stone-500"><span className="font-semibold text-stone-800">{promoteTarget.name}</span> får adgang til admin-panelet og kan oprette/slette opgaver og godkende medlemmer.</p>
              {promoteError && <p className="text-[12px] text-red-600 mt-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{promoteError}</p>}
            </div>
            <div className="px-5 pb-5 flex gap-2">
              <button onClick={closePromote} disabled={promoting} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-[14px] font-semibold text-stone-700 disabled:opacity-50">Annuller</button>
              <button onClick={confirmPromote} disabled={promoting} className="flex-1 py-2.5 rounded-xl text-white text-[14px] font-semibold disabled:opacity-50" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
                {promoting ? "Gemmer…" : "Giv admin-adgang"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-8" onClick={closeDelete}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {deleteStep === 1 ? (
              <>
                <div className="px-5 pt-6 pb-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3"><Trash2 className="w-6 h-6 text-red-600" /></div>
                  <h3 className="font-bold text-[16px] text-stone-900 mb-1">Slet medlem?</h3>
                  <p className="text-[13px] text-stone-500">Du er ved at slette <span className="font-semibold text-stone-800">{deleteTarget.name}</span> permanent. Både profil, login, tilmeldinger og beskeder fjernes (GDPR).</p>
                </div>
                <div className="px-5 pb-5 flex gap-2">
                  <button onClick={closeDelete} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-[14px] font-semibold text-stone-700">Annuller</button>
                  <button onClick={() => setDeleteStep(2)} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-[14px] font-semibold">Ja, fortsæt</button>
                </div>
              </>
            ) : (
              <>
                <div className="px-5 pt-6 pb-4">
                  <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3"><Trash2 className="w-6 h-6 text-red-600" /></div>
                  <h3 className="font-bold text-[16px] text-stone-900 mb-1 text-center">Bekræft sletning</h3>
                  <p className="text-[13px] text-stone-500 mb-4 text-center">Angiv årsag til sletning af <span className="font-semibold text-stone-800">{deleteTarget.name}</span>. Dette kan ikke fortrydes.</p>
                  <textarea
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="Årsag til sletning (påkrævet)..."
                    rows={3}
                    className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-[13px] outline-none focus:ring-2 focus:ring-red-300 resize-none"
                  />
                  {deleteError && <p className="text-[12px] text-red-600 mt-1">{deleteError}</p>}
                </div>
                <div className="px-5 pb-5 flex gap-2">
                  <button onClick={closeDelete} disabled={deleting} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-[14px] font-semibold text-stone-700 disabled:opacity-50">Annuller</button>
                  <button onClick={confirmDelete} disabled={deleting || deleteReason.trim().length < 5} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-[14px] font-semibold disabled:opacity-40">
                    {deleting ? "Sletter…" : "Slet permanent"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ---- HOLD (kun Super Admin) ----
const AdminTeams = () => {
  const [teams, setTeams] = useState([]);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  const reload = () => {
    supabase.from("teams").select("*").order("name").then(({ data }) => {
      if (data) setTeams(data);
    });
  };

  useEffect(() => { reload(); }, []);

  const addTeam = async () => {
    const name = newName.trim();
    if (!name) return;
    setAdding(true);
    setError(null);
    const { error: err } = await supabase.from("teams").insert({ name });
    setAdding(false);
    if (err) { setError("Kunne ikke tilføje: " + err.message); return; }
    setNewName("");
    reload();
  };

  const saveEdit = async (id, oldName) => {
    const name = editValue.trim();
    if (!name || name === oldName) { setEditing(null); return; }
    const { error: err } = await supabase.from("teams").update({ name }).eq("id", id);
    if (err) { setError("Kunne ikke omdøbe: " + err.message); return; }
    await supabase.from("profiles").update({ team: name }).eq("team", oldName);
    setEditing(null);
    reload();
  };

  const deleteTeam = async (id) => {
    if (!confirm("Er du sikker? Hold kan ikke gendannes.")) return;
    const { error: err } = await supabase.from("teams").delete().eq("id", id);
    if (err) { setError("Kunne ikke slette: " + err.message); return; }
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[14px]">Administrér hold</div>
            <p className="text-[12px] text-white/90 mt-0.5 leading-relaxed">Tilføj nye hold eller omdøb eksisterende. Ændringer reflekteres automatisk på alle medlemmer.</p>
          </div>
        </div>
      </div>

      {/* Tilføj nyt hold */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm">
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">Tilføj nyt hold</div>
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => { setNewName(e.target.value); setError(null); }}
            onKeyDown={(e) => e.key === "Enter" && addTeam()}
            placeholder="F.eks. Damer 4"
            className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
          />
          <button onClick={addTeam} disabled={!newName.trim() || adding} className="px-4 py-2.5 rounded-xl text-white text-sm font-bold disabled:opacity-50 flex items-center gap-1.5" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
            {adding ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus className="w-4 h-4" />}Tilføj
          </button>
        </div>
        {error && <p className="text-[12px] text-pink-600 mt-2 font-medium">{error}</p>}
      </div>

      {/* Liste over hold */}
      <div>
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">Alle hold ({teams.length})</div>
        <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {teams.length === 0 ? (
            <div className="px-4 py-8 text-center text-stone-400 text-sm">Ingen hold endnu</div>
          ) : teams.map((t) => (
            <div key={t.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
                <Users className="w-4 h-4" />
              </div>
              {editing === t.id ? (
                <>
                  <input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveEdit(t.id, t.name)}
                    autoFocus
                    className="flex-1 bg-stone-50 border border-emerald-300 rounded-lg px-2 py-1 text-sm outline-none"
                  />
                  <button onClick={() => saveEdit(t.id, t.name)} className="text-[11px] font-bold text-white px-2.5 py-1 rounded-lg" style={{ background: theme.greenMid }}>Gem</button>
                  <button onClick={() => setEditing(null)} className="text-[11px] font-bold text-stone-600 px-2 py-1">Fortryd</button>
                </>
              ) : (
                <>
                  <div className="flex-1 font-semibold text-[14px] text-stone-900">{t.name}</div>
                  <button onClick={() => { setEditing(t.id); setEditValue(t.name); }} className="p-1.5 hover:bg-stone-100 rounded-lg">
                    <Pencil className="w-4 h-4 text-stone-500" />
                  </button>
                  <button onClick={() => deleteTeam(t.id)} className="p-1.5 hover:bg-pink-50 rounded-lg">
                    <Trash2 className="w-4 h-4 text-pink-500" />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ---- ROLLER (kun Super Admin) ----
const AdminRoles = ({ currentUser }) => {
  const [members, setMembers] = useState([]);
  const [roleError, setRoleError] = useState(null);

  const reload = () => {
    supabase.rpc("admin_list_members").then(({ data }) => {
      if (data && data.length > 0) {
        setMembers(data.map((p) => ({
          id: p.id, name: p.name,
          initials: p.initials || p.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase(),
          team: p.team || "", role: p.role, email: p.email,
          adminRequested: p.admin_requested, adminRequestedAt: p.admin_requested_at,
        })));
      }
    });
  };

  useEffect(() => { reload(); }, []);

  const superAdmins = members.filter((m) => m.role === "super_admin");
  const admins      = members.filter((m) => m.role === "admin");
  const users       = members.filter((m) => m.role === "user" && !m.adminRequested);
  const pending     = members.filter((m) => m.role === "user" && m.adminRequested);

  // Rolleændringer går gennem admin_set_role(), der både tjekker at kalderen
  // er super admin, og at klubben aldrig ender uden én.
  const promote = async (id, role) => {
    const target = members.find((m) => m.id === id);
    const { error } = await supabase.rpc("admin_set_role", { p_user: id, p_role: role });
    if (error) { setRoleError(`Kunne ikke tildele rolle: ${error.message}`); return; }
    setMembers((prev) => prev.map((m) => m.id === id ? { ...m, role, adminRequested: false } : m));
    logAction("role_change", `Gav ${target?.name} rollen "${role}"`, currentUser);
    setRoleError(null);
  };
  const demote = async (id) => {
    const target = members.find((m) => m.id === id);
    const { error } = await supabase.rpc("admin_set_role", { p_user: id, p_role: "user" });
    if (error) { setRoleError(`Kunne ikke fjerne rolle: ${error.message}`); return; }
    setMembers((prev) => prev.map((m) => m.id === id ? { ...m, role: "user" } : m));
    logAction("role_change", `Fjernede admin-rolle fra ${target?.name}`, currentUser);
    setRoleError(null);
  };
  const rejectRequest = async (id) => {
    const target = members.find((m) => m.id === id);
    const { error } = await supabase.rpc("admin_dismiss_request", { p_user: id });
    if (error) { setRoleError(`Fejl: ${error.message}`); return; }
    setMembers((prev) => prev.map((m) => m.id === id ? { ...m, adminRequested: false } : m));
    logAction("role_change", `Afslog admin-anmodning fra ${target?.name}`, currentUser);
    setRoleError(null);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
        <div className="flex items-start gap-3">
          <Crown className="w-5 h-5 shrink-0 mt-0.5" fill="white" />
          <div><div className="font-bold text-[14px]">Du er Super Admin</div><p className="text-[12px] text-white/90 mt-0.5 leading-relaxed">Udnæv og fjern Admins. Alle ændringer logges permanent i audit-loggen.</p></div>
        </div>
      </div>

      {roleError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-[12px] text-red-900 font-semibold">{roleError}</p>
            <p className="text-[11px] text-red-700 mt-0.5">Kør <strong>supabase_profiles_rls.sql</strong> i Supabase SQL Editor for at give admins rettigheder til at ændre profiler.</p>
          </div>
        </div>
      )}

      {/* Pending admin requests */}
      {pending.length > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest font-bold text-pink-600 mb-2 flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5" />
            Anmodninger om admin ({pending.length})
          </div>
          <div className="bg-white rounded-2xl border-2 border-pink-200 divide-y divide-stone-100 shadow-sm overflow-hidden">
            {pending.map((m) => (
              <div key={m.id} className="px-4 py-3">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>{m.initials}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[14px] text-stone-900">{m.name}</div>
                    <div className="text-[11px] text-stone-500">{m.team} · {m.email}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => promote(m.id, "admin")} className="flex-1 text-[12px] font-bold text-white py-2 rounded-lg" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>
                    ✓ Godkend
                  </button>
                  <button onClick={() => rejectRequest(m.id)} className="flex-1 text-[12px] font-bold text-pink-600 bg-pink-50 border border-pink-200 py-2 rounded-lg">
                    ✗ Afvis
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Super Admins */}
      <div>
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">Super Admins ({superAdmins.length})</div>
        <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {superAdmins.map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>{m.initials}</div>
              <div className="flex-1 min-w-0"><div className="font-semibold text-[14px] text-stone-900">{m.name}</div><div className="text-[11px] text-stone-500">Siden {m.roleSince}</div></div>
              <RoleBadge role="super_admin" />
              {superAdmins.length > 1 && !m.isCurrentUser && <button onClick={() => demote(m.id)} className="text-[11px] text-pink-600 font-semibold px-2 py-1 rounded-lg hover:bg-pink-50 ml-1">Fjern</button>}
            </div>
          ))}
        </div>
      </div>

      {/* Admins */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Admins ({admins.length})</div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {admins.map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>{m.initials}</div>
              <div className="flex-1 min-w-0"><div className="font-semibold text-[14px] text-stone-900">{m.name}</div><div className="text-[11px] text-stone-500">Siden {m.roleSince || "—"}</div></div>
              <RoleBadge role="admin" />
              <button onClick={() => demote(m.id)} className="text-[11px] text-pink-600 font-semibold px-2 py-1 rounded-lg hover:bg-pink-50 ml-1">Fjern</button>
            </div>
          ))}
        </div>
      </div>

      {/* Promover admin til super admin */}
      {admins.length > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">Gør Admin til Super Admin</div>
          <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
            {admins.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>{m.initials}</div>
                <div className="flex-1 min-w-0"><div className="font-semibold text-[14px] text-stone-900 truncate">{m.name}</div><div className="text-[11px] text-stone-500">{m.team}</div></div>
                <button onClick={() => promote(m.id, "super_admin")} className="text-[11px] font-bold text-white px-3 py-1.5 rounded-lg shrink-0" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>👑 Gør til Super Admin</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Promover bruger direkte */}
      <div>
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">Direkte promovering</div>
        <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {users.slice(0, 10).map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>{m.initials}</div>
              <div className="flex-1 min-w-0"><div className="font-semibold text-[14px] text-stone-900 truncate">{m.name}</div><div className="text-[11px] text-stone-500">{m.team}</div></div>
              <button onClick={() => promote(m.id, "admin")} className="text-[11px] font-bold text-white px-3 py-1.5 rounded-lg shrink-0" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>Gør til Admin</button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-stone-100 rounded-xl p-3 text-[11px] text-stone-600 space-y-1 leading-relaxed">
        <div className="font-bold text-stone-700 flex items-center gap-1 mb-1"><Info className="w-3.5 h-3.5" />Best practices</div>
        <div>• Minimum 2 Super Admins – forhindrer lockout</div>
        <div>• Bootstrap-admin tildeles automatisk via e-mail: <code className="bg-white px-1 rounded text-[10px]">formand@randersVK.dk</code></div>
        <div>• Alle rolle-ændringer gemmes permanent i audit-loggen</div>
        <div>• Admin-rollen bør fornys hvert år ved generalforsamling</div>
      </div>
    </div>
  );
};

// ---- CSV ----
//
// To ting går galt, hvis man skriver CSV naivt til danske brugere:
//
//   1. Åbner man en UTF-8-fil i Excel uden BOM, bliver æ, ø og å til volapyk.
//      De tre bytes forrest fortæller Excel, hvad den har med at gøre.
//   2. Dansk Excel bruger semikolon som listeseparator, ikke komma. Med komma
//      lander hele rækken i én kolonne, og så er filen ubrugelig uden
//      importguiden.
//
// Derfor: semikolon og BOM. Filen åbner korrekt ved dobbeltklik i dansk
// Excel, Numbers og Google Sheets.
const csvCell = (v) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "ja" : "nej";
  const s = String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCSV = (headers, rows) =>
  [headers.map(csvCell).join(";"), ...rows.map((r) => r.map(csvCell).join(";"))].join("\r\n");

const downloadCSV = (filename, csv) => {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Uden revoke bliver filen liggende i hukommelsen, til fanen lukkes.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const today = () => isoLokal(new Date());

// ---- EKSPORT AF KLUBDATA ----
//
// Kun super admins. Filerne indeholder medlemmernes kontaktoplysninger, så
// hver eksport skrives i audit-loggen: hvem hentede hvad, og hvornår.
const ExportItem = ({ id, busy, done, title, desc, onClick }) => (
  <button
    onClick={onClick}
    disabled={busy !== null}
    className="w-full flex items-center justify-between px-4 py-3 bg-stone-50 hover:bg-stone-100 rounded-xl text-left disabled:opacity-50"
  >
    <div className="min-w-0 pr-3">
      <div className="text-[13px] font-semibold text-stone-800">{title}</div>
      <div className="text-[11px] text-stone-500 leading-snug">{desc}</div>
    </div>
    {busy === id
      ? <div className="w-4 h-4 border-2 border-stone-300 border-t-stone-600 rounded-full animate-spin shrink-0" />
      : done.includes(id)
        ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        : <Download className="w-4 h-4 text-stone-500 shrink-0" />}
  </button>
);

const ExportModal = ({ currentUser, onClose }) => {
  const [busy, setBusy]   = useState(null);
  const [error, setError] = useState(null);
  const [done, setDone]   = useState([]);

  const run = async (key, label, build) => {
    setBusy(key);
    setError(null);
    try {
      const { filename, headers, rows } = await build();
      if (!rows.length) { setError(`Der er ingen ${label.toLowerCase()} at eksportere endnu.`); return; }
      downloadCSV(filename, toCSV(headers, rows));
      await logAction("settings", `Eksporterede ${label.toLowerCase()} (${rows.length} rækker)`, currentUser);
      setDone((d) => [...d, key]);
    } catch (e) {
      setError(e.message || "Kunne ikke hente data");
    } finally {
      setBusy(null);
    }
  };

  const exportMembers = () => run("members", "Medlemsliste", async () => {
    const { data, error: e } = await supabase.rpc("admin_list_members");
    if (e) throw e;
    return {
      filename: `rvk-medlemmer-${today()}.csv`,
      headers: ["Navn", "Hold", "Rolle", "Egne point", "Bidragspoint", "Heraf fra hjaelpere",
                "Givet videre", "Kobling", "Kobling til", "Tjanser", "Godkendt", "E-mail", "Telefon", "Oprettet"],
      rows: (data || []).map((m) => [
        m.name, m.team, m.role, m.points, m.bidrag ?? m.points, m.fra_hjaelpere ?? 0,
        m.givet_videre ?? 0,
        m.kun_hjaelper ? "hjaelper" : m.er_hjaelper ? "foraelder" : "",
        m.hjaelper_for || "",
        m.tasks_done, m.approved,
        m.email, m.phone, (m.created_at || "").slice(0, 10),
      ]),
    };
  });

  const exportTasks = () => run("tasks", "Opgaveliste", async () => {
    const { data, error: e } = await supabase
      .from("tasks")
      .select("title,category,date,date_full,date_end,time,location,points,difficulty,spots_total,spots_left,duration_type")
      .order("date_full", { ascending: true });
    if (e) throw e;
    return {
      filename: `rvk-opgaver-${today()}.csv`,
      headers: ["Titel", "Kategori", "Dato", "Startdato", "Slutdato", "Tidsrum", "Sted", "Point", "Sværhed", "Pladser", "Ledige", "Varighed"],
      rows: (data || []).map((t) => [
        t.title, t.category, t.date, t.date_full, t.date_end, t.time, t.location,
        t.points, t.difficulty, t.spots_total, t.spots_left, t.duration_type,
      ]),
    };
  });

  const exportClaims = () => run("claims", "Tilmeldinger", async () => {
    // Navnene på modtagerne hentes ved siden af og slås op. Det er billigere
    // end at gætte på, hvad fremmednøglen hedder i PostgREST — og listen skal
    // vi alligevel have, når en tjans kan tælle for en anden end den tilmeldte.
    const [{ data, error: e }, { data: folk }] = await Promise.all([
      supabase
        .from("task_claims")
        .select("status,points_awarded,claimed_at,confirmed_at,admin_note,credited_to,tasks(title,date,date_full,points),profiles(name,team)")
        .order("claimed_at", { ascending: false }),
      supabase.rpc("admin_list_members"),
    ]);
    if (e) throw e;
    const navn = new Map((folk || []).map((m) => [m.id, m.name]));
    return {
      filename: `rvk-tilmeldinger-${today()}.csv`,
      headers: ["Opgave", "Dato", "Navn", "Hold", "Taeller for", "Tilstand", "Point", "Tilmeldt", "Bekræftet", "Bemærkning"],
      rows: (data || []).map((c) => [
        c.tasks?.title, c.tasks?.date, c.profiles?.name, c.profiles?.team,
        c.credited_to ? (navn.get(c.credited_to) || "ukendt") : (c.profiles?.name || ""),
        CLAIM_STATE[c.status]?.label || c.status,
        c.status === "completed" ? c.points_awarded : 0,
        (c.claimed_at || "").slice(0, 10),
        (c.confirmed_at || "").slice(0, 10),
        c.admin_note,
      ]),
    };
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="text-[15px] font-bold text-stone-900 mb-0.5">Eksportér klubdata</div>
        <p className="text-[13px] text-stone-500 mb-4 leading-relaxed">
          Filerne åbner direkte i Excel og Numbers.
        </p>

        <div className="space-y-2">
          <ExportItem id="members" busy={busy} done={done} title="Medlemsliste"
                desc="Navn, hold, point, tjanser — og kontaktoplysninger"
                onClick={exportMembers} />
          <ExportItem id="tasks" busy={busy} done={done} title="Opgaveliste"
                desc="Alle opgaver med datoer, point og pladser"
                onClick={exportTasks} />
          <ExportItem id="claims" busy={busy} done={done} title="Tilmeldinger"
                desc="Hvem stod på hvad, og hvordan det blev gjort op"
                onClick={exportClaims} />
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-4">
          <div className="text-[12px] font-bold text-amber-900 mb-0.5">Medlemslisten er personoplysninger</div>
          <p className="text-[12px] text-amber-800 leading-relaxed">
            Den indeholder e-mail og telefon. Gem den ikke i en delt mappe, og slet den når du er
            færdig. Hver eksport skrives i audit-loggen med dit navn.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
            <p className="text-[12px] text-red-800">{error}</p>
          </div>
        )}

        <button onClick={onClose} className="w-full mt-4 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-[13px] font-bold">
          Luk
        </button>
      </div>
    </div>
  );
};

// ---- NULSTIL SÆSON ----
//
// Knappen sletter hele klubbens pointregnskab. Den skal derfor være svær at
// trykke på ved et uheld, og let at forstå før man gør det. Fire spærringer:
//
//   1. Tallene hentes fra databasen, når dialogen åbnes — ikke fra hvad
//      browseren tilfældigvis havde liggende. Man ser det, der faktisk sker.
//   2. Sæsonen skal have et navn, så arkivet kan findes igen bagefter.
//   3. Man skal skrive NULSTIL i hånden. Ingen "er du sikker?"-knap, man kan
//      nå at trykke på to gange.
//   4. Databasen kræver det samme ord igen. Selv et forkert kald mod API'et
//      uden om appen gør ingenting.
const SeasonResetModal = ({ currentUser, defaultLabel, onClose, onDone }) => {
  const [preview, setPreview] = useState(null);
  const [label, setLabel]     = useState(defaultLabel || "");
  const [typed, setTyped]     = useState("");
  const [busy, setBusy]       = useState(false);
  const [error, setError]     = useState(null);
  const [result, setResult]   = useState(null);

  useEffect(() => {
    supabase.rpc("admin_season_reset_preview").then(({ data, error: e }) => {
      if (e) { setError(e.message); return; }
      setPreview(data?.[0] || null);
    });
  }, []);

  const armed = typed === "NULSTIL" && label.trim().length > 0 && !busy;

  const run = async () => {
    if (!armed) return;
    setBusy(true);
    setError(null);
    const { data, error: e } = await supabase.rpc("admin_reset_season", {
      p_confirm: "NULSTIL",
      p_label: label.trim(),
    });
    setBusy(false);
    if (e) { setError(e.message); return; }
    setResult(data?.[0] || null);
    logAction("settings", `Nulstillede sæsonen "${label.trim()}"`, currentUser);
  };

  if (result) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <div className="text-[15px] font-bold text-stone-900">Sæsonen er nulstillet</div>
          </div>
          <p className="text-[13px] text-stone-600 leading-relaxed mb-4">
            <strong>{result.archived_members}</strong> medlemmers stilling er gemt i arkivet under
            {" "}<strong>{label.trim()}</strong>. {result.deleted_claims} tilmeldinger er slettet,
            {" "}{result.freed_tasks} opgaver har fået pladserne fri igen
            {result.closed_swaps > 0 && <>, og {result.closed_swaps} åbne byttetilbud er lukket</>}.
            Alle er nu på 0 point, og de har fået besked om hvorfor.
          </p>
          <button onClick={onDone} className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-[13px] font-bold">
            Luk
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle className="w-5 h-5 text-pink-500 shrink-0" />
          <div className="text-[15px] font-bold text-stone-900">Nulstil sæsonen</div>
        </div>
        <p className="text-[13px] text-stone-500 mb-4 leading-relaxed">
          Alle medlemmer startes forfra på 0 point. Det kan ikke fortrydes.
        </p>

        {!preview && !error && (
          <div className="text-[13px] text-stone-400 py-6 text-center">Henter tallene...</div>
        )}

        {preview && (
          <>
            <div className="bg-stone-50 rounded-xl p-3.5 space-y-2 mb-4">
              <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Det her sker</div>
              <Row label="Medlemmer der nulstilles" value={preview.members} />
              <Row label="Point der slettes" value={`${preview.total_points} pt`} />
              <Row label="Tilmeldinger der slettes" value={preview.claims_total} />
              {preview.open_swaps > 0 && <Row label="Åbne byttetilbud der lukkes" value={preview.open_swaps} />}
            </div>

            {preview.claims_pending > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                <div className="text-[12px] font-bold text-amber-900 mb-0.5">
                  {preview.claims_pending} {preview.claims_pending === 1 ? "tjans er" : "tjanser er"} ikke gjort op endnu
                </div>
                <p className="text-[12px] text-amber-800 leading-relaxed">
                  De giver 0 point, som det står nu. Er de gennemført, så bekræft dem under
                  {" "}<strong>Bekræft</strong> først — ellers mister de frivillige pointene.
                </p>
              </div>
            )}

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-4">
              <div className="text-[12px] font-bold text-emerald-900 mb-0.5">Stillingen gemmes</div>
              <p className="text-[12px] text-emerald-800 leading-relaxed">
                Hvert medlems point, bonuspoint og antal tjanser arkiveres, før de nulstilles.
                Så kan I stadig svare på, hvem der nåede målet, hvis nogen spørger til bidraget.
              </p>
            </div>

            <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">
              Navn på sæsonen der afsluttes
            </label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="fx 2025/2026"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-[14px] mb-4 focus:outline-none focus:border-stone-400"
            />

            <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">
              Skriv <span className="font-mono text-pink-600">NULSTIL</span> for at bekræfte
            </label>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="NULSTIL"
              autoComplete="off"
              spellCheck={false}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-[14px] font-mono tracking-widest mb-4 focus:outline-none focus:border-pink-400"
            />
          </>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
            <p className="text-[12px] text-red-800">{error}</p>
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-[13px] font-semibold text-stone-600">
            Annuller
          </button>
          <button
            onClick={run}
            disabled={!armed}
            className="flex-1 py-2.5 rounded-xl text-[13px] font-bold text-white bg-pink-600 hover:bg-pink-700 active:scale-[0.98] disabled:bg-stone-200 disabled:text-stone-400 disabled:active:scale-100"
          >
            {busy ? "Nulstiller..." : "Nulstil sæsonen"}
          </button>
        </div>
      </div>
    </div>
  );
};

const Row = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-[13px] text-stone-600">{label}</span>
    <span className="text-[13px] font-bold text-stone-900">{value}</span>
  </div>
);

// ---- ET ARKIVERET SÆSONRESULTAT ----
const SeasonArchiveModal = ({ label, onClose }) => {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    supabase.rpc("admin_season_rows", { p_label: label }).then(({ data }) => setRows(data || []));
  }, [label]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-0.5">
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-stone-900">Sæson {label}</div>
            <p className="text-[12px] text-stone-500 mb-3">Stillingen som den så ud, da sæsonen blev gjort op.</p>
          </div>
          <button
            onClick={() => {
              if (!rows?.length) return;
              downloadCSV(
                `rvk-saeson-${label.replace(/[^\w-]+/g, "-")}.csv`,
                toCSV(
                  ["Navn", "Hold", "Point", "Bonuspoint", "Tjanser", "Maal", "Naaede maalet"],
                  rows.map((r) => [
                    r.name, r.team, r.points, r.bonus_points, r.tasks_done,
                    r.point_goal, r.point_goal != null ? r.points >= r.point_goal : "",
                  ])
                )
              );
            }}
            disabled={!rows?.length}
            title="Hent som CSV"
            className="shrink-0 p-2 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-stone-600" />
          </button>
        </div>

        <div className="overflow-y-auto -mx-1 px-1">
          {rows === null && <div className="text-[13px] text-stone-400 py-6 text-center">Henter...</div>}
          {rows?.length === 0 && <div className="text-[13px] text-stone-400 py-6 text-center">Ingen rækker.</div>}
          {rows?.map((r, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-stone-100 last:border-0">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-stone-800 truncate">{r.name}</div>
                <div className="text-[11px] text-stone-500">
                  {r.team || "uden hold"} · {r.tasks_done} {r.tasks_done === 1 ? "tjans" : "tjanser"}
                  {r.bonus_points !== 0 && <> · {r.bonus_points > 0 ? "+" : ""}{r.bonus_points} bonus</>}
                </div>
              </div>
              <div className="text-right shrink-0 pl-3">
                <div className="text-[14px] font-bold text-stone-900">{r.points} pt</div>
                {r.point_goal != null && (
                  <div className={`text-[10px] font-semibold ${r.points >= r.point_goal ? "text-emerald-600" : "text-stone-400"}`}>
                    {r.points >= r.point_goal ? "nåede målet" : `mål ${r.point_goal}`}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <button onClick={onClose} className="w-full mt-4 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-[13px] font-bold shrink-0">
          Luk
        </button>
      </div>
    </div>
  );
};

// ---- INDSTILLINGER (kun Super Admin) ----
const AdminSettings = ({ currentUser }) => {
  const [pointGoal, setPointGoal]     = useState("200");
  const [contribution, setContrib]    = useState("400");
  const [seasonStart, setStart]       = useState("2026-08-01");
  const [seasonEnd, setEnd]           = useState("2027-06-30");
  const [note, setNote]               = useState("");
  const [autoDays, setAutoDays]       = useState("7");
  const [saved, setSaved]             = useState(false);
  const [saving, setSaving]           = useState(false);
  const [showReset, setShowReset]     = useState(false);
  const [showExport, setShowExport]   = useState(false);
  const [seasons, setSeasons]         = useState([]);
  const [openSeason, setOpenSeason]   = useState(null);

  // Foreslået navn til arkivet, fx "2025/2026". Bygges af sæsonperioden, så
  // admin ikke selv skal finde på noget under en handling der ikke kan fortrydes.
  const seasonLabel = useMemo(() => {
    const y1 = (seasonStart || "").slice(0, 4);
    const y2 = (seasonEnd   || "").slice(0, 4);
    if (y1 && y2) return y1 === y2 ? y1 : `${y1}/${y2}`;
    return String(new Date().getFullYear());
  }, [seasonStart, seasonEnd]);

  const loadSeasons = () => {
    supabase.rpc("admin_season_list").then(({ data }) => setSeasons(data || []));
  };
  useEffect(loadSeasons, []);

  useEffect(() => {
    supabase.from("settings").select("key,value").then(({ data }) => {
      if (!data) return;
      const map = Object.fromEntries(data.map((s) => [s.key, s.value]));
      if (map.point_goal)     setPointGoal(map.point_goal);
      if (map.contribution_kr) setContrib(map.contribution_kr);
      if (map.season_start)   setStart(map.season_start);
      if (map.season_end)     setEnd(map.season_end);
      if (map.auto_confirm_days != null) setAutoDays(map.auto_confirm_days);
      if (map.contribution_note != null) setNote(map.contribution_note);
    });
  }, []);

  const save = async () => {
    setSaving(true);
    await supabase.from("settings").upsert([
      { key: "point_goal",      value: pointGoal },
      { key: "contribution_kr", value: contribution },
      { key: "season_start",    value: seasonStart },
      { key: "season_end",      value: seasonEnd },
      { key: "auto_confirm_days", value: String(parseInt(autoDays) || 0) },
      { key: "contribution_note", value: note },
    ], { onConflict: "key" });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    logAction("settings", `Opdaterede indstillinger: mål=${pointGoal} pt, bidrag=${contribution} kr, automatisk bekræftelse=${parseInt(autoDays) || 0} dage`, currentUser);
  };

  return (
    <div className="space-y-4">
      {saved && <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2.5"><CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /><p className="text-[13px] text-emerald-900 font-semibold">Indstillinger gemt!</p></div>}

      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-4">
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Pointsystem</div>
        <AdminInput label="Point for at slippe for bidraget" type="number" placeholder="200" icon={<Zap className="w-4 h-4" />} value={pointGoal} onChange={(e) => setPointGoal(e.target.value)} />
        <p className="text-[11px] text-stone-400 -mt-2 leading-relaxed">
          Dét, medlemmet skal nå inden næste opgørelse. Tallet er også målet på
          dashboardet — der er ikke længere to forskellige tal. Point nulstilles
          kun, når en super admin kører en sæsonnulstilling.
        </p>
        <AdminInput label="Frivillighedsbidrag (kr)" type="number" placeholder="400" icon={<DollarSign className="w-4 h-4" />} value={contribution} onChange={(e) => setContrib(e.target.value)} />
        <p className="text-[11px] text-stone-400 -mt-2">Betales af alle under {pointGoal || 200} point ved opgørelsen.</p>
        <AdminInput label="Besked til medlemmerne om opgørelsen" textarea placeholder="Fx: Efteråret er gratis i år. Der gøres op til foråret — 200 point i alt." value={note} onChange={(e) => setNote(e.target.value)} />
        <p className="text-[11px] text-stone-400 -mt-2 leading-relaxed">
          Står under pointbjælken på medlemmets dashboard. Lad feltet stå tomt,
          hvis der ikke er noget at sige.
        </p>
        <div>
          <label className="text-[11px] font-semibold text-stone-600 uppercase tracking-wider block mb-1.5">Sæsonperiode</label>
          <div className="grid grid-cols-2 gap-2">
            <AdminInput type="date" value={seasonStart} onChange={(e) => setStart(e.target.value)} />
            <AdminInput type="date" value={seasonEnd} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <div className="pt-3 border-t border-stone-100">
          <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-3">Automatisk bekræftelse</div>
          <AdminInput label="Godkend automatisk efter (dage)" type="number" placeholder="7" icon={<Clock className="w-4 h-4" />} value={autoDays} onChange={(e) => setAutoDays(e.target.value)} />
          <p className="text-[11px] text-stone-400 mt-1.5 leading-relaxed">
            {parseInt(autoDays) > 0 ? (
              <>Tjanser der stadig afventer {parseInt(autoDays)} dage efter opgavens sidste dag, godkendes af sig selv. Har du markeret nogen som udeblevet, bliver det stående. Skriv 0 for at slå fra.</>
            ) : (
              <>Slået fra — alle tjanser skal gøres op i hånden under Bekræft.</>
            )}
          </p>
        </div>

        <button onClick={save} disabled={saving} className="w-full py-2.5 rounded-xl text-white font-bold text-[13px] flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: `linear-gradient(135deg, ${theme.purple}, ${theme.pink})` }}>
          {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Gemmer...</> : <><Save className="w-4 h-4" />Gem indstillinger</>}
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-3">
        <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500">Klubdata</div>

        <button
          onClick={() => setShowExport(true)}
          className="w-full flex items-center justify-between px-4 py-3 bg-stone-50 hover:bg-stone-100 rounded-xl text-left"
        >
          <span className="text-[13px] font-semibold">Eksportér klubdata (CSV)</span>
          <Download className="w-4 h-4 text-stone-500" />
        </button>

        <button
          onClick={() => setShowReset(true)}
          className="w-full flex items-center justify-between px-4 py-3 bg-pink-50 hover:bg-pink-100 rounded-xl text-left"
        >
          <span className="text-[13px] font-semibold text-pink-700">Nulstil ny sæson (slet alle point)</span>
          <AlertTriangle className="w-4 h-4 text-pink-500" />
        </button>

        {/* Arkivet. Et arkiv ingen kan se, er ikke et arkiv. */}
        {seasons.length > 0 && (
          <div className="pt-2 border-t border-stone-100">
            <div className="text-[11px] uppercase tracking-widest font-bold text-stone-500 mb-2">Tidligere sæsoner</div>
            <div className="space-y-1.5">
              {seasons.map((s) => (
                <button
                  key={s.season_label}
                  onClick={() => setOpenSeason(s.season_label)}
                  className="w-full flex items-center justify-between px-3 py-2.5 bg-stone-50 hover:bg-stone-100 rounded-xl text-left"
                >
                  <div>
                    <div className="text-[13px] font-semibold text-stone-800">{s.season_label}</div>
                    <div className="text-[11px] text-stone-500">
                      {s.members} medlemmer · {s.total_points} point i alt · {s.reached_goal} nåede målet
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {showReset && (
        <SeasonResetModal
          currentUser={currentUser}
          defaultLabel={seasonLabel}
          onClose={() => setShowReset(false)}
          onDone={() => { setShowReset(false); loadSeasons(); }}
        />
      )}
      {showExport && <ExportModal currentUser={currentUser} onClose={() => setShowExport(false)} />}
      {openSeason && <SeasonArchiveModal label={openSeason} onClose={() => setOpenSeason(null)} />}
    </div>
  );
};

// ---- AUDIT LOG (kun Super Admin) ----
const AdminAuditLog = () => {
  const [logs, setLogs] = useState([]);
  const [errors, setErrors] = useState([]);
  const [view, setView] = useState("actions");

  useEffect(() => {
    supabase.from("audit_log").select("*").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setLogs(data);
    });
    supabase.from("client_errors")
      .select("*, profiles(name)")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => { if (data) setErrors(data); });
  }, []);

  if (view === "errors") {
    return (
      <div className="space-y-3">
        <div className="flex gap-1.5">
          <button onClick={() => setView("actions")} className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-stone-100 text-stone-600">Handlinger</button>
          <button className="px-3 py-1.5 rounded-lg text-[12px] font-bold text-white" style={{ background: `linear-gradient(135deg, ${theme.pink}, ${theme.purple})` }}>Fejl & beskeder ({errors.length})</button>
        </div>

        <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 flex gap-2.5">
          <Info className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-violet-900 leading-relaxed">
            To slags linjer: uventede fejl fra medlemmernes telefoner, som før endte i browserens
            konsol hvor ingen så dem — og beskeder, medlemmerne selv har skrevet via
            <strong> Noget der driller?</strong> på profilskærmen. Samme fejl hos mange på én gang
            betyder som regel, at noget er gået i stykker for alle. Alt ældre end 90 dage slettes.
          </p>
        </div>

        {errors.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-stone-200 p-8 text-center">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-300" />
            <p className="text-[13px] text-stone-600 font-semibold">Ingen fejl registreret</p>
          </div>
        ) : (
          <div className="space-y-2">
            {errors.map((e) => (
              <div key={e.id} className="bg-white rounded-xl border border-stone-100 shadow-sm p-3">
                <div className="flex items-start gap-2.5">
                  {/* En besked skrevet af et menneske skal ikke ligne et nedbrud.
                      Under en prøvekørsel er det de fleste af linjerne her. */}
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    e.source === "feedback" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                    {e.source === "feedback"
                      ? <MessageSquare className="w-3.5 h-3.5" />
                      : <AlertTriangle className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    {e.source === "feedback" && (
                      <div className="text-[10px] uppercase tracking-widest font-bold text-emerald-700 mb-0.5">
                        Besked fra medlem
                      </div>
                    )}
                    <div className="text-[12px] font-semibold text-stone-900 break-words">{e.message}</div>
                    <div className="text-[11px] text-stone-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{e.profiles?.name || "ukendt medlem"}</span>
                      <span>·</span>
                      <span>{new Date(e.created_at).toLocaleString("da-DK")}</span>
                      {e.source && e.source !== "feedback" && <><span>·</span><span className="mono">{e.source}</span></>}
                    </div>
                    {e.stack && (
                      <details className="mt-1.5">
                        <summary className="text-[11px] text-stone-400 cursor-pointer">Vis detaljer</summary>
                        <pre className="text-[10px] text-stone-500 mt-1 whitespace-pre-wrap break-words max-h-40 overflow-y-auto bg-stone-50 rounded-lg p-2">{e.stack}</pre>
                      </details>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
  <div className="space-y-3">
    <div className="flex gap-1.5">
      <button className="px-3 py-1.5 rounded-lg text-[12px] font-bold text-white" style={{ background: `linear-gradient(135deg, ${theme.greenDark}, ${theme.greenMid})` }}>Handlinger</button>
      <button onClick={() => setView("errors")} className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 ${errors.length > 0 ? "bg-red-50 text-red-700" : "bg-stone-100 text-stone-600"}`}>
        Fejl{errors.length > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center">{errors.length}</span>}
      </button>
    </div>

    <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 flex gap-2.5">
      <Info className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
      <p className="text-[11px] text-violet-900">Alle ændringer foretaget af Admins logges her. Loggen kan ikke slettes og opbevares i 5 år.</p>
    </div>
    {logs.length === 0 ? (
      <div className="text-center py-8 text-stone-400 text-sm">Ingen aktivitet endnu</div>
    ) : (
    <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100 shadow-sm overflow-hidden">
      {logs.map((log) => (
        <div key={log.id} className="flex gap-3 items-start px-4 py-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: theme.greenPale, color: theme.greenDark }}>
            {log.type === "role_change" && <ShieldCheck className="w-4 h-4" />}
            {log.type === "task"        && <ListChecks className="w-4 h-4" />}
            {log.type === "member"      && <UserPlus className="w-4 h-4" />}
            {log.type === "settings"    && <DollarSign className="w-4 h-4" />}
            {!["role_change","task","member","settings"].includes(log.type) && <Activity className="w-4 h-4" />}
          </div>
          <div><div className="text-[13px] text-stone-900">{log.action}</div><div className="text-[11px] text-stone-500 mt-0.5">{log.actor_name} · {new Date(log.created_at).toLocaleDateString("da-DK")}</div></div>
        </div>
      ))}
    </div>
    )}
  </div>
  );
};

export default AdminDashboard;
