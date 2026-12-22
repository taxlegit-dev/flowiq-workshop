"use client";
// A US client inside CPA & Advisory: the product's own menu, header and styles around the client's pages.
// State is kept in the browser per user and client, like every other company.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import D from "@/lib/us/alderbrook.json";
import { effect, findings, freshUs, mdy, reports, short } from "@/lib/us/model";
import { ROLES, WORKSPACES, canApprove, itemFor, navForClient, ownAllowed, ownClient } from "@/lib/workspaces";
import { companyMeta } from "@/lib/companies";
import { parsePage, parsePath, pathFor } from "@/lib/routes";
import { useAddress } from "@/lib/useAddress";
import Soon from "../ws/Soon";
import { Ic, Tip, initials } from "../fx/ui";
import { downloadCSV } from "../fx/fin/kit";
import { Cash, Overview, REPORT_TABS, Reports, Sources, WorkingCapital } from "./Books";
import { Area, Band, CaseFile, Hub, Impact } from "./Actions";
import { hue, toCsv } from "./parts";

const VIEWS = { exec: [""], hub: [""], fa: ["cash", "wc"], reports: REPORT_TABS.map((t) => t[0]), area: D.areas.map((a) => a[0]), impact: [""], settings: ["sources"] };
const SUB = { exec: "the books at a glance", hub: "decisions, approvals and their effect", fa: "from the QuickBooks ledger", reports: "report library", area: "each check, its findings and records", impact: "what the approved actions are worth", settings: "what was read and what ran" };

export default function UsClient({ co, user, demo, role, emails, maxEmails, waLink, onTestMail, onCompany, onSwitch, onSignOut }) {
  const W = WORKSPACES[ownClient(co).ws], nav = navForClient(co, role), may = canApprove(role), key = `flowiq:state:${user.id}:${co}`;
  const [state, setState] = useState(() => { try { const s = JSON.parse(localStorage.getItem(key)); if (s?.approved && s?.edits) return s; } catch {} return freshUs(); });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} }, [key, state]);
  const can = (v, s = "") => !!VIEWS[v]?.includes(s) && ownAllowed(nav, role, v, s);
  const home = nav.find((n) => n.id === W.land);
  // The page an address names (/cpa/receivables, /cpa/client-overview ...), if this role may open it.
  const ws = ownClient(co).ws;
  const fromPath = (p) => {
    const r = parsePath(p), st = r?.ws === ws ? parsePage(ws, r.segs) : null;
    if (!st) return null;
    if (st.land) return ["hub", ""];
    if (st.view === "soon") return nav.some((n) => n.soon && n.id === st.sec) ? ["soon", st.sec] : null;
    const v = st.view, s = v === "area" ? st.area : st.sec;
    return can(v, s) ? [v, s] : null;
  };
  const [at, setAt] = useState(() => fromPath(window.location.pathname) || ["hub", ""]);
  const [view, sec] = at;
  const [period, setPeriod] = useState("ytd"), [seg, setSeg] = useState("todo"), [area, setArea] = useState(null), [uc, setUc] = useState(null);
  const [openF, setOpenF] = useState(null), [menu, setMenu] = useState(false), [dl, setDl] = useState(false), [kp, setKp] = useState(false), [toast, setToast] = useState(""), timer = useRef(null);
  const say = (m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 4200); };
  const L = useMemo(() => findings(D, state), [state]), E = effect(D, L, state), list = reports(D, L, state).filter((r) => r[4].includes(ROLES[role].code));

  const show = (v, s = "") => { setAt([v, s]); setMenu(false); window.scrollTo({ top: 0 }); };
  const go = (v, s = "") => { if (!can(v, s)) return say(`${ROLES[role].name} cannot open that page.`); if (v === "hub") { setSeg("todo"); setArea(null); setUc(null); } show(v, s); };
  const toHub = (a, u) => { setSeg("todo"); setArea(a); setUc(u || null); show("hub"); };
  const item = (n) => (n.soon ? show("soon", n.id) : n.area ? go("area", n.area) : go(n.go[0], n.go[1]));
  useAddress(pathFor(ws, nav, home, view, view === "area" ? "" : sec, view === "area" ? sec : null), (p) => {
    if (parsePath(p)?.ws !== ws) return;
    const a = fromPath(p);
    if (!a) return false;
    setOpenF(null); setMenu(false); setAt(a);
  });
  useEffect(() => { const f = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setKp((x) => !x); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);

  function mark(ids, label) {
    if (!may) return say(`${ROLES[role].name} cannot approve. An owner or finance manager approves.`);
    const t = new Date().toISOString(), next = { ...state, approved: { ...state.approved, ...Object.fromEntries(ids.map((i) => [i, t])) } }, n = effect(D, L, next);
    setState(next); setOpenF(null);
    say(`${label}. ${[n.cash > E.cash + 1 && `Cash +${short(n.cash - E.cash)}`, n.value > E.value + 1 && `Value +${short(n.value - E.value)}`].filter(Boolean).join(" · ") || "Recorded."}`);
    return true;
  }
  async function approve(f, mail, wa) {
    if (wa) { const l = waLink(user.mobile, f); if (l) window.open(l, "_blank", "noopener"); }
    if (mark([f.id], `Approved: ${f.act} · ${f.party}`) && mail) say(await onTestMail(f));
  }
  const undo = (f) => { if (!may) return; const approved = { ...state.approved }; delete approved[f.id]; setState({ ...state, approved }); setOpenF(null); say(`Undone: ${f.party}`); };
  const edit = (f, v) => setState({ ...state, edits: { ...state.edits, [f.id]: { amount: Number(String(v).replace(/[^\d]/g, "")) || 0 } } });
  const reset = () => { if (window.confirm("Reset this client to the figures from QuickBooks?")) { setState(freshUs()); say(`${D.name} reset.`); } };

  const here = view === "area" ? nav.find((n) => n.area === sec) : itemFor(nav, view, sec, null), openN = E.total - E.done;
  const title = view === "reports" ? REPORT_TABS.find((t) => t[0] === sec)[1] : view === "area" ? D.areas.find((a) => a[0] === sec)[1] : here?.label || "Client";
  const save = (r) => { downloadCSV(`${D.name.replace(/\W+/g, "_")}_${r[0]}_${D.asOf.replace(/-/g, "")}.csv`, toCsv(r[3])); setDl(false); };
  return (
    <div className={`fx ${menu ? "nav-open" : ""}`}>
      {menu && <div className="ws-scrim" onClick={() => setMenu(false)} />}
      <aside className="fx-rail" aria-label="Navigation">
        <div className="fx-mark"><div><b>FlowIQ</b><small>{W.name}</small></div></div>
        <button className="ws-switch" onClick={onSwitch}><Ic n="layers" s={15} />Switch product or role</button>
        <nav className="fx-nav">
          {nav.map((n, i) => { const c = n.go?.[0] === "hub" ? openN : n.area ? L.filter((f) => f.area === n.area && !state.approved[f.id]).length : 0; return (
            <Fragment key={n.id}>{n.group && n.group !== nav[i - 1]?.group && <div className="fx-grpl">{n.group}</div>}
              <button className={`fx-tab ${n.go?.[0] === "hub" && openN ? "hot" : ""} ${n.soon ? "soon" : ""}`} aria-current={here?.id === n.id ? "page" : undefined} onClick={() => item(n)}><Ic n={n.icon} />{n.label}{n.soon ? <em>Soon</em> : c ? <em className="num">{c}</em> : null}</button></Fragment>); })}
          {role === "owner" && <button className="fx-tab" onClick={reset}><Ic n="reset" />Reset to QuickBooks</button>}
        </nav>
        <div className="fx-foot">
          <div className="fx-user"><span className="av">{(user.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span><div><b>{user.name}</b><span>{ROLES[role].name}</span></div>{!demo && <button className="fx-icon" title="Sign out" aria-label="Sign out" onClick={onSignOut}><Ic n="logout" /></button>}</div>
          <div className="fx-note"><b>QuickBooks, read-only.</b> Your own workspace. Emails go only to your address{!demo && emails ? ` (${emails}/${maxEmails} used)` : ""}.</div>
        </div>
      </aside>
      <div className="fx-stage">
        <header className="fx-top"><div className="in">
          <button className="fx-icon ws-menu" onClick={() => setMenu(true)} aria-label="Open menu"><Ic n="list" s={18} /></button>
          <div className="fx-crumb"><h1>{title}</h1><span>{D.company} · {SUB[view] || W.name}</span></div>
          {W.cos.length > 1 && <select className="ws-co" value={co} onChange={(e) => onCompany(e.target.value)} aria-label={W.coLabel}>{W.cos.map((k) => <option key={k} value={k}>{companyMeta(k).name}</option>)}</select>}
          <button className="fx-kbtn" onClick={() => setKp(true)} aria-label="Search (Ctrl+K)"><Ic n="search" /><span className="lbl">Search parties, findings…</span><kbd>Ctrl K</kbd></button>
          <div className="fx-menu"><button className="fx-btn pri sm" onClick={() => setDl(!dl)} aria-expanded={dl}><Ic n="download" s={15} /><span className="lbl">Download reports</span></button>
            {dl && <div className="fx-pop" role="menu"><div className="h">Reports (CSV)</div>{list.map((r) => <a key={r[0]} href="#" onClick={(e) => { e.preventDefault(); save(r); }}>{r[1]}<span>{r[2]}</span></a>)}<div className="note">Built by FlowIQ from {D.company}&apos;s books (QuickBooks, read-only).</div></div>}</div>
        </div></header>
        <main className="fx-wrap">
          {view === "hub" ? <><Band D={D} L={L} state={state} area={area} areas={D.areas} onSeg={setSeg} onImpact={() => go("impact")} /><Hub {...{ D, L, state, seg, setSeg, area, setArea, uc, setUc, may }} onOpen={setOpenF} onEdit={edit} onUndo={undo} onApproveAll={(u) => { const ids = L.filter((f) => f.uc === u && !state.approved[f.id]).map((f) => f.id); mark(ids, `Approved ${ids.length} × ${D.checks[u].n}`); }} /></>
            : view === "exec" ? <Overview {...{ D, L, state, period, setPeriod, go }} />
              : view === "fa" ? (sec === "cash" ? <Cash D={D} /> : <WorkingCapital D={D} go={go} />)
                : view === "reports" ? <Reports {...{ D, period, setPeriod, list }} tab={sec} setTab={(t) => go("reports", t)} full={may} />
                  : view === "area" ? <Area key={sec} D={D} L={L} state={state} area={sec} onHub={toHub} onOpen={setOpenF} />
                    : view === "impact" ? <Impact D={D} L={L} state={state} onOpen={setOpenF} />
                      : view === "settings" ? <Sources D={D} L={L} />
                        : <Soon item={nav.find((n) => n.id === sec)} onBack={() => go("hub")} backLabel={home.label} />}
          <p className="fx-legal">Demonstration company dataset. Books from QuickBooks in US dollars, {mdy(D.from)} to {mdy(D.asOf)}. Proposals are for the CPA to review; nothing is posted from here.</p>
        </main>
      </div>
      {kp && <Find L={L} state={state} nav={nav.filter((n) => !n.soon)} onClose={() => setKp(false)} onItem={item} onOpen={setOpenF} />}
      {openF && <CaseFile key={openF.id} D={D} L={L} f={L.find((x) => x.id === openF.id)} state={state} may={may} demo={demo} email={user.email} waOk={!!waLink(user.mobile, openF)} onClose={() => setOpenF(null)} onApprove={approve} onUndo={undo} />}
      {toast && <div className="fx-toast" role="status"><Ic n="checkc" s={16} />{toast}</div>}
      <Tip />
    </div>
  );
}

function Find({ L, state, nav, onClose, onItem, onOpen }) {
  const [q, setQ] = useState(""), [i, setI] = useState(0), s = q.trim().toLowerCase();
  const A = nav.filter((n) => !s || n.label.toLowerCase().includes(s)).slice(0, s ? 6 : 4), F = L.filter((f) => !s || `${f.party} ${f.check} ${f.title} ${f.docs.join(" ")}`.toLowerCase().includes(s)).slice(0, 40), all = [...A, ...F];
  const pick = (x) => { if (!x) return; onClose(); x.uc ? onOpen(x) : onItem(x); };
  const key = (e) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(all.length - 1, i + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, i - 1)); } else if (e.key === "Enter") { e.preventDefault(); pick(all[i]); } };
  const it = (x, k) => <button key={x.id} className="it" aria-selected={k === i} onMouseEnter={() => setI(k)} onClick={() => pick(x)}>{x.uc ? <span className="av" style={{ background: hue(x.area) }}>{initials(x.party)}</span> : <span className="av s"><Ic n={x.icon} s={14} /></span>}<span><b>{x.uc ? x.party : x.label}</b><small>{x.uc ? `${x.check} · ${x.title}${state.approved[x.id] ? " · approved" : ""}` : "Go to"}</small></span>{x.uc && !x.plan && <em>{short(x.amount)}</em>}</button>;
  return (
    <><div className="fx-scrim" style={{ zIndex: 39 }} onClick={onClose} /><div className="fx-kpal" role="dialog" aria-label="Search">
      <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={key} placeholder="Search parties, findings, documents or pages…" autoComplete="off" />
      <div className="res">{A.length > 0 && <div className="grp">Pages</div>}{A.map(it)}{F.length > 0 && <div className="grp">Findings and actions</div>}{F.map((f, k) => it(f, k + A.length))}{!all.length && <div className="grp">No matches</div>}</div>
      <div className="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
    </div></>
  );
}
