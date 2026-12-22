"use client";
// The product screens: one component behind every product address (/cfo, /bi, /dpdp, /aoa, /cpa, /audit and their pages)
// and the product switch (/products). The address decides the product and the page; see lib/routes.js.
import dynamic from "next/dynamic";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AREAS, UC, compute, findingsOf, freshState, inr, projected, seedFull, seedMeta, selectCompany, LB } from "@/lib/engine";
import { DEFAULT_COMPANY, companyMeta, loadCompany, reportUrl } from "@/lib/companies";
import Hero from "@/components/fx/Hero";
import Hub from "@/components/fx/Hub";
import Board from "@/components/fx/Board";
import CaseFile from "@/components/fx/CaseFile";
import Palette from "@/components/fx/Palette";
import Area from "@/components/fx/Area";
import Impact from "@/components/fx/Impact";
import Exec from "@/components/fx/fin/Exec";
import Analytics from "@/components/fx/fin/Analytics";
import Health, { Insights } from "@/components/fx/fin/Health";
import { Reports, Settings, RC_TABS, ST_TABS } from "@/components/fx/fin/Centre";
import { downloadCSV } from "@/components/fx/fin/kit";
import { BIZ, FIN } from "@/lib/cfo";
import { DEFAULT_THRESHOLDS, exposure, finModel, fmtDate, insights, kpis, toCSV } from "@/lib/fin";
import { AREA_ICON, Ic, Tip, areaOf, hueOfArea } from "@/components/fx/ui";
import Launcher from "@/components/ws/Launcher";
import Soon from "@/components/ws/Soon";
import { PRODUCTS, ROLES, WORKSPACES, allowed, canApprove, isStandalone, itemFor, landingFor, navFor, ownClient, validPick } from "@/lib/workspaces";
import { loginFor, parsePage, parsePath, pathFor, productPath, roleFor } from "@/lib/routes";
import { goTo, useAddress } from "@/lib/useAddress";
import "./fx.css";
import "./ws.css";

const Dpdp = dynamic(() => import("@/components/dpdp/Home"), { ssr: false });   // loaded only when the product is opened; it offers the dashboard or a website check
const UsClient = dynamic(() => import("@/components/cpa/UsClient"), { ssr: false });   // CPA & Advisory only: a client with US books and its own pages

const days = (n) => `${Number(n).toFixed(1)} days`;
const MAX_EMAILS = 15;

// WhatsApp click-to-chat to the attendee's own number: opens WhatsApp with the message typed in.
function waLink(mobile, f) {
  let n = String(mobile || "").replace(/\D/g, "");
  if (n.length === 10) n = "91" + n;            // Indian mobile without country code
  if (n.length === 11 && n.startsWith("0")) n = "91" + n.slice(1);
  if (n.length < 11) return null;
  const head = `[FlowIQ test] In live use this goes to ${f.party}.\n\n`;
  const text = (head + (f.subject ? `*${f.subject}*\n\n` : "") + (f.body || f.action)).slice(0, 1800);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
const post = (url, body) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Request failed"); return j; });

// The saved product and role, with the role last used in each product.
const pickKey = (id) => `flowiq:workspace:${id}`;
function savePick(id, pk) {
  try { const was = JSON.parse(localStorage.getItem(pickKey(id)) || "null"); localStorage.setItem(pickKey(id), JSON.stringify({ ...pk, roles: { ...(was?.roles || {}), ...(pk.role ? { [pk.ws]: pk.role } : {}) } })); } catch {}
}

export default function Workspace() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [state, setState] = useState(null);
  const [tab, setTab] = useState("UC1");     // use case for "Approve all"
  const [view, setView] = useState("exec");
  const [sec, setSec] = useState("");          // section inside a view (analytics tab, report tab, settings tab, insight id)
  const [period, setPeriod] = useState("ytd"); // financial pages: year to date or one month
  const [cfg, setCfgS] = useState(DEFAULT_THRESHOLDS);
  const [pick, setPick] = useState(undefined); // product and role: undefined = reading, null = not chosen yet
  const [choosing, setChoosing] = useState(false);
  const [menu, setMenu] = useState(false);     // sidebar on a small screen
  const [areaUc, setAreaUc] = useState(null);
  const [seg, setSeg] = useState("todo");      // Action Hub: needs approval / approved / all
  const [hubUc, setHubUc] = useState(null);    // Action Hub filter: one check
  const [kp, setKp] = useState(false);         // search palette
  const [open, setOpen] = useState(null);      // finding being approved
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState("");
  const [flash, setFlash] = useState({});
  const [co, setCo] = useState(null);        // company on screen (key from lib/companies)
  const [books, setBooks] = useState(null);  // ledger-level figures for the company on screen
  const [area, setArea] = useState(null);    // Action Hub area, for companies running more than nine use cases
  const [dlOpen, setDlOpen] = useState(false);
  const [emails, setEmails] = useState(0);
  const [bizMetric, setBizMetric] = useState("");  // impact page opened on one outcome (from a signal)
  const demo = user?.token === "demo";

  const moving = useRef(false);               // a product is being opened: its page is not settled yet
  const last = useRef(null);                   // address before the product switch opened, for Cancel

  // ---- who is this? (saved session from the sign-in page, or ?demo=1). Signed out: sign in, then come back here.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") return setUser({ token: "demo", id: "demo", name: "Demo", email: "" });
    try {
      const s = JSON.parse(localStorage.getItem("flowiq:user") || "null");
      if (s?.token && s?.id) setUser(s); else router.replace(loginFor(window.location.pathname));
    } catch { router.replace(loginFor(window.location.pathname)); }
  }, [router]);

  // ---- each user has an independent copy of EACH company, kept only in their browser under user ID + company.
  // (Vardhan keeps the original key so earlier workshop sessions carry on.)
  const stateKey = (k) => (k === DEFAULT_COMPANY ? `flowiq:state:${user.id}` : `flowiq:state:${user.id}:${k}`);
  const readState = (k) => {
    try { const s = JSON.parse(localStorage.getItem(stateKey(k))); if (s?.approved) return { ...s, co: k }; } catch {}
    return { ...freshState(), co: k };
  };
  const firstTab = () => {
    const withItems = Object.keys(UC).find((u) => seedFull.findings.some((f) => f.uc === u));
    return withItems || Object.keys(UC)[0];
  };
  // Put a menu item on screen.
  function openItem(n) {
    setMenu(false); setHubUc(null);
    if (!n) return;
    if (n.soon) { setView("soon"); setSec(n.id); setArea(null); }
    else if (n.area) { setView("area"); setArea(n.area); setAreaUc(null); setSec(""); }
    else { setView(n.go[0]); setSec(n.go[1] || ""); setArea(null); }
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }
  // Open a product as a role. The company stays if the product covers it.
  // keep: the address is already this product's (Back or Forward), so do not add a new one.
  function openWorkspace(ws, role, keep) {
    const pk = { ws, role };
    savePick(user.id, pk);
    if (!keep) goTo(productPath(ws));
    moving.current = true;
    setPick(pk); setChoosing(false); setOpen(null);
    switchCompany(PRODUCTS[ws].cos.includes(co) ? co : PRODUCTS[ws].cos[0], { ...pk, deep: true });
  }
  // The product switch, at /products. Cancel goes back to the page that was open.
  function openLauncher() {
    setMenu(false);
    last.current = window.location.pathname;
    goTo("/products");
    setChoosing(true);
  }
  function closeLauncher() {
    const to = last.current && parsePath(last.current)?.ws === pick?.ws ? last.current : productPath(pick.ws);
    goTo(to); setChoosing(false);
    if (!own && !isStandalone(pick.ws)) placeAt(pick, parsePath(to).segs);
  }
  // Show the page an address names, if this role may open it; otherwise the role's landing page.
  function placeAt(pk, segs) {
    const nav = navFor(pk.ws, pk.role), land = landingFor(pk.ws, pk.role), st = parsePage(pk.ws, segs);
    if (!st || st.land) return openItem(land);
    const known = st.view !== "area" || (AREAS || []).some((a) => a[0] === st.area);
    if (!known || !allowed(nav, pk.role, st.view, st.sec, st.view === "area" ? st.area : null)) { openItem(land); say(`${ROLES[pk.role].name} cannot open that page.`); return; }
    setView(st.view); setSec(st.view === "area" ? "" : st.sec); setArea(st.view === "area" ? st.area : null); setAreaUc(null); setHubUc(null);
    window.scrollTo({ top: 0 });
  }
  async function switchCompany(k, first) {
    if (ownClient(k)) {   // brings its own pages and data: the Tally engine keeps the company it already has
      setOpen(null); setDlOpen(false); setToast(""); setMenu(false); setCo(k);
      moving.current = false;
      try { localStorage.setItem(`flowiq:company:${user.id}`, k); } catch {}
      return;
    }
    const { key: kk, data, books: bk } = await loadCompany(k);
    selectCompany(data);
    const t = firstTab();
    setTab(t); setArea(null); setHubUc(null);
    setOpen(null); setDlOpen(false); setToast(""); setFlash({});
    setState(readState(kk)); setCo(kk); setBooks(bk); setPeriod("ytd");
    const pk = first || pick;
    if (pk && !isStandalone(pk.ws)) {
      const nav = navFor(pk.ws, pk.role), land = landingFor(pk.ws, pk.role);
      const at = first && first.deep ? parsePath(window.location.pathname) : null;
      if (at?.ws === pk.ws) placeAt(pk, at.segs);
      else if (first) openItem(land);
      else if (view === "area") { const it = itemFor(nav, view, sec, area); if (it?.area) setArea(it.area); else openItem(it || land); }
    }
    moving.current = false;
    try { localStorage.setItem(`flowiq:company:${user.id}`, kk); } catch {}
  }
  useEffect(() => {
    if (!user) return;
    let k = DEFAULT_COMPANY, w = null;
    try { k = localStorage.getItem(`flowiq:company:${user.id}`) || DEFAULT_COMPANY; } catch {}
    let was = null;
    try { was = JSON.parse(localStorage.getItem(pickKey(user.id)) || "null"); if (validPick(was)) w = { ws: was.ws, role: was.role }; } catch {}
    // The address decides the product: /bi opens Business Intelligence whatever was used last; /products opens the switch.
    const at = parsePath(window.location.pathname);
    if (at?.ws) { w = { ws: at.ws, role: roleFor(at.ws, was) }; savePick(user.id, w); }
    else if (at?.products) setChoosing(true);
    if (w && !PRODUCTS[w.ws].cos.includes(k)) k = PRODUCTS[w.ws].cos[0];
    if (!w && ownClient(k)) k = DEFAULT_COMPANY;
    setPick(w);
    try { setEmails(Number(localStorage.getItem(`flowiq:emails:${user.id}`)) || 0); } catch {}
    try { const c = JSON.parse(localStorage.getItem(`flowiq:fincfg:${user.id}`) || "null"); if (c) setCfgS({ ...DEFAULT_THRESHOLDS, ...c }); } catch {}
    switchCompany(k, w && { ...w, deep: true });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  // Save only to the company the state belongs to, so switching never mixes records.
  useEffect(() => { if (user && state?.co) try { localStorage.setItem(stateKey(state.co), JSON.stringify(state)); } catch {} }, [user, state]); // eslint-disable-line react-hooks/exhaustive-deps

  // A test copy of one message to the signed-in user's own address.
  async function testMail(f) {
    if (demo) return "Demo mode: emails are switched off.";
    if (emails >= MAX_EMAILS) return `You have used all ${MAX_EMAILS} emails for this workshop.`;
    try {
      await post("/api/email", { token: user.token, kind: "test", message: { party: f.party, subject: f.subject || f.action, body: f.body } });
      const n = emails + 1; setEmails(n); try { localStorage.setItem(`flowiq:emails:${user.id}`, String(n)); } catch {}
      return `Test copy sent to ${user.email}.`;
    } catch (e) { return e.message; }
  }
  const signOut = () => { localStorage.removeItem("flowiq:user"); router.replace("/"); };   // back to the Agent page
  const toastTimer = useRef(null);
  const say = (m) => { setToast(m); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 4200); };

  const base = useMemo(() => state && compute({ ...state, approved: {} }), [state]);
  const now = useMemo(() => state && compute(state), [state]);
  const list = useMemo(() => state && findingsOf(state), [state]);
  const proj = useMemo(() => state && projected(state), [state]);
  const M = useMemo(() => (co && state?.co === co ? finModel(seedFull) : null), [co, state?.co]); // eslint-disable-line react-hooks/exhaustive-deps
  const own = ownClient(co);
  // The address of the page on screen (Tally products; CPA's own client and DPDP keep their own), and Back / Forward.
  const settled = !own && state && state.co === co && pick && !choosing && !isStandalone(pick.ws) && !moving.current;
  const path = settled ? pathFor(pick.ws, navFor(pick.ws, pick.role), landingFor(pick.ws, pick.role), view, sec, area) : null;
  const readPick = () => { try { return JSON.parse(localStorage.getItem(pickKey(user.id)) || "null"); } catch { return null; } };
  useAddress(path, (p) => {
    const at = parsePath(p);
    if (!at || !user || pick === undefined) return;
    if (at.products) { if (!choosing) { last.current = null; setChoosing(true); } return; }
    if (!pick || at.ws !== pick.ws) return openWorkspace(at.ws, roleFor(at.ws, readPick()), true);
    setChoosing(false); setOpen(null);
    if (own || isStandalone(pick.ws)) return;
    placeAt(pick, at.segs);
  });
  useEffect(() => { if (pick !== undefined) document.title = choosing || !pick ? "Choose a product · FlowIQ" : `${PRODUCTS[pick.ws].name} · FlowIQ`; }, [pick, choosing]);

  if (own && pick) {
    if (choosing) return <Launcher current={pick} userName={user.name} onOpen={(w, r) => openWorkspace(w, r)} onClose={closeLauncher} />;
    if (pick.ws === own.ws) return <UsClient key={`${co}:${pick.role}`} co={co} user={user} demo={demo} role={pick.role} emails={emails} maxEmails={MAX_EMAILS} waLink={waLink} onTestMail={testMail} onCompany={(k) => switchCompany(k, pick)} onSwitch={openLauncher} onSignOut={signOut} />;
  }

  if (!state || !now || state.co !== co || !M || pick === undefined) return null;
  if (!pick || choosing) return <Launcher current={pick} userName={user.name} onOpen={(w, r) => openWorkspace(w, r)} onClose={closeLauncher} />;
  if (isStandalone(pick.ws)) return <Dpdp user={user} demo={demo} company={co} onCompany={(k) => switchCompany(k)} onSwitch={openLauncher} onSignOut={signOut} />;

  const W = WORKSPACES[pick.ws], role = pick.role, nav = navFor(pick.ws, role), here = itemFor(nav, view, sec, area);
  const may = canApprove(role);
  const denied = () => say(`${ROLES[role].name} cannot open that page.`);
  const noApprove = () => say(`${ROLES[role].name} cannot approve. An owner or finance manager approves.`);

  const K = now.kpi, B = base.kpi;
  const tiles = [
    { k: "atStake", l: "At stake", v: inr(K.atStake), d: K.atStake - B.atStake, good: -1, sub0: `${K.total - K.done} open items` },
    { k: "cash", l: "Cash & bank", v: inr(K.cash), d: K.cash - B.cash, good: 1 },
    { k: "dso", l: "DSO", v: days(K.dso), d: K.dso - B.dso, good: -1, fmt: (x) => `${x > 0 ? "+" : "−"}${Math.abs(x).toFixed(1)} days` },
    { k: "overdue", l: LB("overdue", "Overdue from customers"), v: inr(K.overdue), d: K.overdue - B.overdue, good: -1 },
    { k: "value", l: "Saved & risk stopped", v: inr(K.value), d: K.value - B.value, good: 1 },
    { k: "done", l: "Actions approved", v: `${K.done} / ${K.total}`, d: 0, sub: K.done ? `${inr(B.atStake - K.atStake)} actioned` : "Waiting for you" },
  ];

  function applyApproval(ids, verb) {
    const before = compute(state).kpi;
    const approved = { ...state.approved };
    const stamp = new Date().toISOString();
    ids.forEach((id) => { approved[id] = stamp; });
    const next = { ...state, approved };
    const after = compute(next).kpi;
    setState(next);
    const changed = {};
    for (const k of ["atStake", "cash", "receivables", "dso", "overdue", "value", "done"]) if (Math.abs(after[k] - before[k]) > 0.01) changed[k] = 1;
    setFlash(changed); setTimeout(() => setFlash({}), 1600);
    const parts = [];
    if (after.cash > before.cash) parts.push(`Cash +${inr(after.cash - before.cash)}`);
    if (after.dso < before.dso - 0.05) parts.push(`DSO ${before.dso.toFixed(1)} → ${after.dso.toFixed(1)}`);
    if (after.value > before.value) parts.push(`Saved/stopped +${inr(after.value - before.value)}`);
    say(`${verb}. ${parts.join(" · ") || "Recorded."}`);
  }

  async function approve(f, sendTest, sendWa) {
    if (!may) return noApprove();
    if (sendWa) { const l = waLink(user.mobile, f); if (l) window.open(l, "_blank", "noopener"); }
    applyApproval([f.id], `Approved: ${f.action} · ${f.party}`);
    setOpen(null);
    if (sendTest) {
      if (demo) return say("Demo mode: emails are switched off.");
      try {
        if (emails >= MAX_EMAILS) return say(`You have used all ${MAX_EMAILS} emails for this workshop.`);
        await post("/api/email", { token: user.token, kind: "test", message: { party: f.party, subject: f.subject || f.action, body: f.body } });
        const n = emails + 1; setEmails(n); try { localStorage.setItem(`flowiq:emails:${user.id}`, String(n)); } catch {}
        say(`Test copy sent to ${user.email}.`);
      } catch (e) { say(e.message); }
    }
  }

  function approveAll() {
    if (!may) return noApprove();
    const u = hubUc || tab;
    const ids = list.filter((f) => f.uc === u && !state.approved[f.id]).map((f) => f.id);
    if (!ids.length) return;
    applyApproval(ids, `Approved ${ids.length} × ${UC[u].short}`);
  }

  function undo(f) {
    if (!may) return noApprove();
    const approved = { ...state.approved }; delete approved[f.id];
    if (open?.id === f.id) setOpen(null);
    setState({ ...state, approved });
    say(`Undone: ${f.party}`);
  }

  function editAmount(f, v) {
    const n = Math.max(0, Number(String(v).replace(/[^\d.]/g, "")) || 0);
    setState({ ...state, edits: { ...state.edits, [f.id]: { amount: n } } });
  }

  function reset() {
    if (!window.confirm("Reset the dashboard to the figures from the last Tally sync?")) return;
    setState({ ...freshState(), co }); say(`${seedMeta.company} reset to the last Tally sync.`);
  }


  // Open the Action Hub (optionally filtered) and bring the list into view, below the green band.
  const goHub = (s, a, u) => {
    if (!allowed(nav, role, "hub", "", null)) return denied();
    setView("hub"); if (s) setSeg(s); setArea(a ?? null); setHubUc(u ?? null); if (u) setTab(u);
    if (typeof window === "undefined") return;
    const filtered = !!(a || u || (s && s !== "todo"));
    setTimeout(() => {
      const el = document.querySelector(".fx-hub");
      if (filtered && el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 76), behavior: "smooth" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }, 30);
  };
  const goArea = (id, u) => { if (!allowed(nav, role, "area", "", id)) return denied(); setView("area"); setArea(id); setAreaUc(u ?? null); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); };
  const goView = (v) => { if (!allowed(nav, role, v, "", null)) return denied(); setView(v); setSec(""); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); };
  const pickUc = (uc) => goHub("todo", areaOf(uc), uc);
  const goBiz = (m) => { setBizMetric(m || ""); goView("impact"); };
  const live = () => ({ F: FIN(co, state, now, base, books), Bz: BIZ(state, list), company: seedMeta.company, co });
  const onHeroGo = (k) => { if (k === "overview" || k === "impact") { goView(k); return; } goHub(k); };
  const downloads = companyMeta(co).downloads;
  const setCfg = (c) => { setCfgS(c); try { localStorage.setItem(`flowiq:fincfg:${user.id}`, JSON.stringify(c)); } catch {} say("Watch levels saved."); };
  const open0 = list.filter((f) => !state.approved[f.id]);
  const hubInfo = { open: open0.length, atStake: open0.reduce((s, f) => s + (Number(f.amount) || 0), 0) };
  const cards = kpis(M, period);
  const ins = insights(M, cfg, hubInfo);
  const exp = exposure(seedFull.findings, state.approved, areaOf, seedFull.outcomes);
  const created = Object.fromEntries((state.extra || []).map((f) => [f.insight, 1]));
  const sync = seedFull.sync;
  // Go anywhere: views and their sections. "hub" takes an optional check (UC) to filter on.
  const go = (v, s) => {
    if (v === "hub") return s ? goHub("todo", areaOf(s), s) : goHub("todo");
    if (v === "area") return goArea(s);
    const to = s || (v === "fa" ? "revenue" : v === "reports" ? "statements" : v === "settings" ? "sources" : "");
    if (!allowed(nav, role, v, v === "insights" ? "" : to, null)) return denied();
    setView(v); setSec(to);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    if (v === "insights" && s) setTimeout(() => document.getElementById(`in-${s}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };
  function createAction(x) {
    const f = {
      id: `FIN-${x.id}-${Date.now().toString(36)}`, insight: x.id, uc: "FIN", party: x.fn, title: x.title, severity: x.level === "act" ? "high" : "medium",
      type: "fin_review", action: `Management review: ${x.title}`, label: "Management review (internal)", kind: "protect", amount: 0,
      why: `${x.evidence} ${x.cause}`, subject: `Review needed: ${x.title} (${seedMeta.company})`,
      body: `Hi,\n\nFlowIQ flagged this from the books (${x.compare}):\n\n${x.evidence}\n\nLikely cause: ${x.cause}\n${x.impact != null ? `Amount involved: ${inr(x.impact)}\n` : ""}\nRecommended: ${x.action}\n\nSource: ${x.refs.join(", ")}.\n\nPlease review and record your decision.\n\nFlowIQ`,
      owner: x.fn, root: x.cause, rule: `insight:${x.id}`, refs: x.refs.join("; "), sla: 7, checks: [{ check: "Figures quoted", result: x.evidence, source: x.refs.join(", ") }],
      review: "Raised by you from Management insights", evidence: { label: "", found: {}, missing: [] }, after: `Sent to ${x.fn} for a decision`, closure: "The decision is recorded",
      automation: `Needs a person to finish (${x.fn})`, followup: 7, party_msg: false, expected: 0, metric: "risk_prevented",
    };
    setState({ ...state, extra: [...(state.extra || []), f] });
    say(`Action created in the Action Hub: ${x.title}. It waits for your approval.`);
  }
  function exportExec() {
    const rows = [["Measure", "Value", "Compared with", "Previous", "Change", "As at / period"], ...cards.map((c) => [c.label, c.value == null ? "not available" : c.unit === "%" ? c.value.toFixed(2) + "%" : Math.round(c.value), c.prevLabel || "", c.prev == null ? "" : c.unit === "%" ? c.prev.toFixed(2) + "%" : Math.round(c.prev), c.change == null ? "" : c.unit === "%" ? c.change.toFixed(2) : Math.round(c.change), c.asAt || (period === "ytd" ? `${M.from} to ${M.to}` : period)])];
    downloadCSV(`${seedMeta.company.replace(/\W+/g, "_")}_executive_${period}.csv`, toCSV(rows));
  }
  const initials = (user.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const openN = K.total - K.done;
  const TITLES = { exec: "Executive overview", fa: { revenue: "Revenue analytics", profit: "Profitability analysis", expense: "Cost and expense analysis", cash: "Cash flow and forecasting", wc: "Working capital intelligence" }[sec || "revenue"], health: "Financial health", insights: "Management insights",
    reports: (RC_TABS.find((t) => t[0] === sec) || RC_TABS[0])[1], settings: (ST_TABS.find((t) => t[0] === sec) || ST_TABS[0])[1], overview: "Financial overview" };
  const SUBS = { exec: "CFO view from the books", fa: "from the trial balance rebuilt from Tally", health: "diagnostics with their formulas", insights: "findings from the figures, with evidence",
    reports: "report library", settings: "settings", overview: here?.go?.[1] === "checks" ? "what FlowIQ found, by process" : "where the money stands, and what needs attention" };
  const fin = ["exec", "fa", "health", "insights", "reports", "settings"].includes(view);
  const sections = nav.map((n) => ({ id: `nav:${n.id}`, label: n.label, icon: n.icon }))
    .concat(allowed(nav, role, "area", "", "-") ? (AREAS || []).map(([id, label]) => ({ id: "area:" + id, label, icon: AREA_ICON[id] || "grid" })) : []);
  const onSection = (x) => (x.id.startsWith("nav:") ? openItem(nav.find((n) => n.id === x.id.slice(4))) : goArea(x.id.slice(5)));
  const title = here && !(view === "area" && here.area !== area) && !(view === "hub" && (area || hubUc)) && view !== "reports" ? here.label : TITLES[view] ? TITLES[view] : view === "overview" ? "Overview" : view === "impact" ? "Impact report" : view === "area" ? (AREAS || []).find((a) => a[0] === area)?.[1] : hubUc ? UC[hubUc]?.name : area ? (AREAS || []).find((a) => a[0] === area)?.[1] : "Action Hub";


  return (
    <div className={`fx ${menu ? "nav-open" : ""}`}>
      {menu && <div className="ws-scrim" onClick={() => setMenu(false)} />}
      <aside className="fx-rail" aria-label="Navigation">
        <div className="fx-mark"><div><b>FlowIQ</b><small>{W.name}</small></div></div>
        <button className="ws-switch" onClick={openLauncher}><Ic n="layers" s={15} />Switch product or role</button>
        <nav className="fx-nav">
          {nav.map((n, i) => {
            const count = n.go?.[0] === "hub" ? openN : n.area ? list.filter((f) => areaOf(f.uc) === n.area && !state.approved[f.id]).length : n.go?.[0] === "insights" ? ins.length : 0;
            return (
              <Fragment key={n.id}>
                {n.group && n.group !== nav[i - 1]?.group && <div className="fx-grpl">{n.group}</div>}
                <button className={`fx-tab ${n.go?.[0] === "hub" && openN ? "hot" : ""} ${n.soon ? "soon" : ""}`} aria-current={here?.id === n.id ? "page" : undefined} onClick={() => openItem(n)}>
                  <Ic n={n.icon} />{n.label}{n.soon ? <em>Soon</em> : count ? <em className="num">{count}</em> : null}
                </button>
              </Fragment>
            );
          })}
          {role === "owner" && <>
            <button className="fx-tab" onClick={() => { setMenu(false); setEditing(true); }}><Ic n="sliders" />Edit numbers</button>
            <button className="fx-tab" onClick={reset}><Ic n="reset" />Reset to Tally</button>
          </>}
        </nav>
        <div className="fx-foot">
          <div className="fx-user">
            <span className="av">{initials}</span>
            <div><b>{user.name}</b><span>{ROLES[role].name}</span></div>
            {!demo && <button className="fx-icon" title="Sign out" aria-label="Sign out" onClick={signOut}><Ic n="logout" /></button>}
          </div>
          <div className="fx-note"><b>Live from Tally.</b> Your own workspace. Emails go only to your address{!demo && emails ? ` (${emails}/${MAX_EMAILS} used)` : ""}.</div>
        </div>
      </aside>

      <div className="fx-stage">
        <header className="fx-top"><div className="in">
          <button className="fx-icon ws-menu" onClick={() => setMenu(true)} aria-label="Open menu"><Ic n="list" s={18} /></button>
          <div className="fx-crumb"><h1>{title}</h1><span>{seedMeta.company} · {view === "soon" ? W.name : SUBS[view] ? SUBS[view] : view === "overview" ? "where the money stands" : view === "impact" ? "what the actions achieved" : view === "area" ? "each check: results, forecast and the actions" : "decisions, approvals and their effect"}</span></div>
          {W.cos.length > 1 ? (
            <select className="ws-co" value={co} onChange={(e) => switchCompany(e.target.value)} aria-label={W.coLabel || "Company"}>
              {W.cos.map((k) => <option key={k} value={k}>{companyMeta(k).name}</option>)}
            </select>
          ) : null}
          <button className="fx-kbtn" onClick={() => setKp(true)} aria-label="Search (Ctrl+K)"><Ic n="search" /><span className="lbl">Search parties, findings…</span><kbd>Ctrl K</kbd></button>
          <div className="fx-menu">
            <button className="fx-btn pri sm" onClick={() => setDlOpen(!dlOpen)} aria-expanded={dlOpen}><Ic n="download" s={15} /><span className="lbl">Download reports</span></button>
            {dlOpen && (
              <div className="fx-pop" role="menu">
                {[...new Set(downloads.map((d) => d.group))].map((g) => (
                  <div key={g}>
                    <div className="h">{g}</div>
                    {downloads.filter((d) => d.group === g).map((d) => (
                      <a key={d.id} href={reportUrl(co, d.filename)} download={d.filename} onClick={() => setDlOpen(false)}>{d.title.replace(/^.* - /, "")}<span>{d.covers}</span></a>
                    ))}
                  </div>
                ))}
                <div className="note">Built by FlowIQ from {seedMeta.company}'s books (Tally, read-only).</div>
              </div>
            )}
          </div>
        </div></header>

        <main className="fx-wrap">
          {view === "hub" && <Hero state={state} now={now} base={base} proj={proj} flash={flash} showFlow={view === "hub"} onGo={onHeroGo} scope={view === "hub" ? { area, uc: hubUc } : {}} />}
          {view === "soon" && here ? (
            <Soon item={here} onBack={() => openItem(landingFor(pick.ws, role))} backLabel={landingFor(pick.ws, role).label} />
          ) : view === "exec" ? (
            <Exec M={M} period={period} setPeriod={setPeriod} cards={cards} ins={ins} exp={exp} go={go} sync={sync} onExport={exportExec}
              labels={{ overdue: LB("dues_by_age", "Customer dues by days overdue") }} />
          ) : view === "fa" ? (
            <Analytics M={M} tab={sec || "revenue"} setTab={(t) => go("fa", t)} period={period} setPeriod={setPeriod} sync={sync} onExport={exportExec} go={go}
              labels={{ dues: LB("dues_by_age", "Customer dues by days overdue") }} />
          ) : view === "health" ? (
            <Health M={M} T={cfg} period={period} setPeriod={setPeriod} sync={sync} go={go} ins={ins} />
          ) : view === "insights" ? (
            <Insights M={M} ins={ins} focus={sec} go={go} onCreate={createAction} created={created} period={period} setPeriod={setPeriod} sync={sync} />
          ) : view === "reports" ? (
            <Reports live={live} say={say} M={M} tab={sec || "statements"} setTab={(t) => go("reports", t)} co={co} downloads={downloads} go={go} findings={list} approved={state.approved} ins={ins} company={seedMeta.company.replace(/\W+/g, "_")} />
          ) : view === "settings" ? (
            <Settings M={M} tab={sec || "sources"} setTab={(t) => go("settings", t)} sync={sync} user={user} cfg={cfg} setCfg={setCfg} demo={demo} onSignOut={signOut} />
          ) : view === "hub" ? (
            <Hub state={state} list={list} now={now} seg={seg} setSeg={setSeg} area={area} setArea={setArea} uc={hubUc} setUc={(u) => { setHubUc(u); if (u) setTab(u); }}
              onOpen={(f) => setOpen(f)} onEdit={editAmount} onUndo={undo} onApproveAll={approveAll} mayApprove={may} />
          ) : view === "area" ? (
            <Area key={area} state={state} list={list} now={now} base={base} area={area} uc={areaUc} setUc={setAreaUc} onHub={(u) => goHub("todo", areaOf(u), u)} />
          ) : view === "impact" ? (
            <Impact key={`${co}:${bizMetric}`} books={books} metric0={bizMetric} say={say} state={state} now={now} base={base} proj={proj} list={list} co={co} downloads={downloads} emails={emails} onOpen={(f) => setOpen(f)} />
          ) : (
            <Board books={books} checks={here?.go?.[1] === "checks"} co={co} list={list} onBiz={goBiz} say={say} state={state} now={now} base={base} proj={proj} onOpen={(f) => setOpen(f)} onEdit={editAmount} onUndo={undo}
              onPickArea={(id) => goArea(id)} onPickUc={pickUc} onSeeAll={() => goHub("todo")} />
          )}
          <p className="fx-legal">Live data from Tally through FlowIQ Automation. Emails go only to your own address{user.email ? ` (${user.email})` : ""}.</p>
        </main>
      </div>

      {open && <CaseFile key={open.id} f={list.find((x) => x.id === open.id) || open} state={state} onClose={() => setOpen(null)} onApprove={approve} onUndo={undo} mayApprove={may} demo={demo} waOk={!demo && !!waLink(user.mobile, open)} email={user.email} />}
      {editing && <EditDrawer state={state} setState={setState} onClose={() => setEditing(false)} />}
      <Palette open={kp} setOpen={setKp} sections={sections} findings={list} state={state} onSection={onSection} onFinding={(f) => setOpen(f)} />
      <Tip />
      {toast && <div className="fx-toast" role="status">{toast}</div>}
    </div>
  );
}

function EditDrawer({ state, setState, onClose }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const n = (v) => Math.max(0, Number(String(v).replace(/[^\d.]/g, "")) || 0);
  const setIn = (k) => (e) => setState({ ...state, inputs: { ...state.inputs, [k]: n(e.target.value) } });
  const setAge = (i) => (e) => setState({ ...state, ageing: state.ageing.map((b, j) => (j === i ? { ...b, amount: n(e.target.value) } : b)) });
  const fmt = (v) => Number(v).toLocaleString("en-IN");
  const F = ({ label, value, on, key }) => (
    <label className="fx-f" key={key || label}><span>{label}</span><input className="num" value={fmt(value)} onChange={on} /></label>
  );
  return (
    <>
      <div className="fx-scrim" onClick={onClose} />
      <aside className="fx-drawer fx-edit" aria-label="Edit numbers">
        <div className="fx-cf-top">
          <div className="fx-cf-band" style={{ gridTemplateColumns: "minmax(0,1fr)" }}><div><span className="area">Every change updates the dashboard instantly</span><h2>Edit numbers</h2></div></div>
          <button className="fx-x" onClick={onClose} aria-label="Close"><Ic n="x" s={16} /></button>
        </div>
        <div className="fx-cf-body">
          <h3>Position</h3>
          {F({ label: "Cash & bank (₹)", value: state.inputs.cash, on: setIn("cash") })}
          {F({ label: "Receivables (₹)", value: state.inputs.receivables, on: setIn("receivables") })}
          {F({ label: "Net sales, last 90 days (₹)", value: state.inputs.netSales90, on: setIn("netSales90") })}
          {F({ label: "Interest rate on early / late payments (%)", value: state.inputs.interestRate, on: setIn("interestRate") })}
          <h3>{LB("dues_by_age", "Customer dues by days overdue")}</h3>
          {state.ageing.map((b, i) => F({ label: b.bucket, value: b.amount, on: setAge(i), key: b.bucket }))}
        </div>
        <div className="fx-dact"><button className="fx-btn pri" onClick={onClose}>Done</button></div>
      </aside>
    </>
  );
}
