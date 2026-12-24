"use client";
// FlowIQ Privacy · DPDP execution. A product of its own inside the same frame as the others: same menu, cards, buttons and type.
// No roles for now: everyone who opens it sees and can do everything. Rules are in lib/dpdp/; records stay in this browser.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Ic, Tip } from "../fx/ui";
import samples from "@/lib/dpdp/companies.json";
import { NAV, apply, canReset, daysLeft, fresh, merge, plainName, queue, settle, shortName, summary, usable } from "@/lib/dpdp/model";
import { PAGES } from "./pages";
import { findings, labelOf, statusOf } from "@/lib/dpdp/findings";
import { PANELS } from "./panels";
import { saveText } from "./kit";
import { dpdpMode, dpdpPage, dpdpPath, parsePath } from "@/lib/routes";
import { useAddress } from "@/lib/useAddress";
import "./dpdp.css";

// The page an address names: /dpdp/dashboard is All companies, /dpdp/do-next, /dpdp/people-and-data ... (lib/routes.js).
const pageAt = (p) => { const r = parsePath(p); return r?.ws === "dpdp" ? dpdpPage(NAV, r.segs) : null; };
const pageIn = () => (typeof window === "undefined" ? null : pageAt(window.location.pathname)) || "all";
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const MAX_EMAILS = 15;

export default function Dpdp({ user, demo, company, onCompany, onSwitch, onSignOut }) {
  const K = `flowiq:dpdp2:${user.id}`;
  const [own, setOwn] = useState(() => { const o = read(`${K}:file`); return o?.own && Array.isArray(o.people) && Array.isArray(o.groups) ? o : null; });
  const list = useMemo(() => (own ? [own, ...samples] : samples), [own]), byKey = useRef({}); byKey.current = Object.fromEntries(list.map((o) => [o.key, o]));
  const [all, setAll] = useState(() => { const saved = read(K) || {}; return Object.fromEntries((own ? [own, ...samples] : samples).map((o) => [o.key, usable(saved[o.key], o) ? settle(saved[o.key], o) : fresh(o)])); });
  const [pickOwn, setPickOwn] = useState(() => !!own && read(`${K}:co`) === "own");
  const [page, setPage] = useState(pageIn), [panel, setPanel] = useState(null), [menu, setMenu] = useState(false), [toast, setToast] = useState(""), [full, setFull] = useState(false), [focus, setFocus] = useState(""), [arm, setArm] = useState("");
  const now = useRef(all), timers = useRef(new Set()), toastT = useRef(null);
  const co = pickOwn && own ? "own" : byKey.current[company] ? company : samples[0].key, o = byKey.current[co], s = all[co], n = summary(s);

  const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const save = (next) => { now.current = next; setAll(next); setFull(!store(K, next)); };
  const say = (m) => { if (!m) return; setToast(m); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(""), 4200); };
  // Every step goes through here. A later reply is applied to the company it belongs to, even if another one is on screen by then.
  function run(a, k = co) {
    const c = byKey.current[k], r = now.current[k]; if (!c || !r) return null;
    const x = apply(r, c, { by: user.name, ...a }); save({ ...now.current, [k]: x.s }); say(x.say);
    if (x.then) { const id = setTimeout(() => { timers.current.delete(id); run(x.then[0], k); }, x.then[1]); timers.current.add(id); }
    return x;
  }
  const stop = () => { timers.current.forEach(clearTimeout); timers.current.clear(); };
  useEffect(() => () => { stop(); clearTimeout(toastT.current); }, []);
  useAddress(dpdpPath(NAV, page), (p) => {
    const at = parsePath(p);
    if (at?.ws !== "dpdp") return;
    const m = dpdpMode(NAV, at.segs);
    if (!m) return false;
    if (m.mode !== "board") return;   // the two options or the readiness check: components/dpdp/Home.js shows them
    const id = m.page;
    setMenu(false); setPanel(null); setFocus(""); setArm(""); setPage(id);
  });

  const go = (p, doc = "") => { setMenu(false); setFocus(doc); setArm(""); setPanel(null); setPage(p); window.scrollTo({ top: 0 }); };
  const act = (p) => (p.go ? go(p.go, p.doc) : setPanel(p));
  const choose = (k) => { setPanel(null); setPickOwn(k === "own"); store(`${K}:co`, k); if (k !== "own") onCompany(k); };
  const openCo = (k) => { choose(k); go("next"); };
  function onImport(c) {
    const old = own && now.current.own; let msg;
    if (old) { const m = merge(old, c); c = { ...c }; save({ ...now.current, own: m.s }); msg = `Scan updated: ${m.added} added, ${m.gone} no longer in the file`; }
    else { save({ ...now.current, own: fresh(c) }); msg = `${c.people.length} people found. Your programme is ready.`; }
    byKey.current = { ...byKey.current, own: c }; setOwn(c); if (!store(`${K}:file`, c)) setFull(true); setPickOwn(true); store(`${K}:co`, "own"); go("next"); say(msg);
  }
  function reset() { if (!window.confirm(`Clear all work for ${o.name} and start again from the scan?`)) return; stop(); save({ ...now.current, [co]: fresh(o) }); say("Started again from the scan."); }
  function forget() { if (!window.confirm(`Delete ${o.name} and all its work from this browser? This cannot be undone. Download a backup first if you may need it.`)) return; stop(); const { own: _, ...rest } = now.current; setPickOwn(false); setOwn(null); store(`${K}:file`, null); store(`${K}:co`, null); save(rest); go("all"); say("Deleted from this browser."); }
  const backup = () => saveText(`FlowIQ_Privacy_${plainName(o).replace(/[^A-Za-z0-9]+/g, "_")}_backup.json`, JSON.stringify({ app: "flowiq-privacy", v: 2, key: co, company: o.own ? o : undefined, record: s }), "application/json");
  async function restore(file) {
    let b; try { b = JSON.parse(await file.text()); } catch { return say("This is not a FlowIQ Privacy backup."); }
    if (b?.app !== "flowiq-privacy" || b.key !== co) return say(b?.app === "flowiq-privacy" ? "This backup belongs to another company. Open that company first." : "This is not a FlowIQ Privacy backup.");
    const c = o.own && b.company?.own && Array.isArray(b.company.people) ? b.company : o; if (!usable(b.record, c)) return say("This backup is damaged or from an older version.");
    if (!window.confirm("Replace the work on screen with this backup?")) return; stop();
    if (o.own) { byKey.current = { ...byKey.current, own: c }; setOwn(c); store(`${K}:file`, c); } save({ ...now.current, [co]: settle(b.record, c) }); say("Backup restored.");
  }
  async function testMail(message) {
    const k = `flowiq:emails:${user.id}`, used = Number(read(k)) || 0; if (used >= MAX_EMAILS) return say(`You have used all ${MAX_EMAILS} test emails.`);
    say("Sending…");
    try { const r = await fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: user.token, kind: "test", message }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Could not send"); store(k, used + 1); say(`Test sent to ${user.email}`); } catch (e) { say(e.message); }
  }
  const here = NAV.find((x) => x.id === page), Page = PAGES[page], Work = panel && PANELS[panel.p], q = useMemo(() => queue(s, o), [s, o]);
  const fv = useMemo(() => findings(s, o).filter((f) => statusOf(f) !== "Dismissed" && labelOf(f) === "Verified").length, [s, o]);
  const count = { next: q.filter((x) => x.in <= 7).length, findings: fv, requests: n.open, messages: n.failed, breach: s.breach && !s.breach.closed ? 1 : 0, site: s.scans[0]?.checks.filter((c) => c.st === "fail").length };
  const resetPage = () => { if (arm !== page) { setArm(page); setTimeout(() => setArm(""), 4000); return; } setArm(""); stop(); run({ t: "reset", page }); save({ ...now.current, [co]: settle(now.current[co], o) }); };
  const initials = (user.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const x = { o, s, n, run, go, act, open: setPanel, close: () => setPanel(null), say, user, demo, testMail };

  return (
    <div className={`fx dp ${menu ? "nav-open" : ""} ${Work ? "has-panel" : ""}`}>
      {menu && <div className="ws-scrim" onClick={() => setMenu(false)} />}
      <aside className="fx-rail" aria-label="Navigation">
        <div className="fx-mark"><div><b>FlowIQ</b><small>DPDP Execution</small></div></div>
        <button className="ws-switch" onClick={onSwitch}><Ic n="layers" s={15} />Switch product</button>
        <nav className="fx-nav">
          {NAV.map((x, i) => (
            <Fragment key={x.id}>
              {x.group && x.group !== NAV[i - 1]?.group && <div className="fx-grpl">{x.group}</div>}
              <button className={`fx-tab ${count[x.id] ? "hot" : ""}`} aria-current={page === x.id ? "page" : undefined} onClick={() => go(x.id)}><Ic n={x.icon} />{x.label}{count[x.id] ? <em className="num">{count[x.id]}</em> : null}</button>
            </Fragment>
          ))}
        </nav>
        <div className="fx-foot">
          <div className="fx-user"><span className="av">{initials}</span><div><b>{user.name}</b><span>DPDP Execution</span></div>{!demo && <button className="fx-icon" title="Sign out" aria-label="Sign out" onClick={onSignOut}><Ic n="logout" /></button>}</div>
          <div className="fx-note"><b>Saved in this browser.</b> Back up in Settings before you change device.</div>
        </div>
      </aside>

      <div className="fx-stage">
        <header className="fx-top"><div className="in">
          <button className="fx-icon ws-menu" onClick={() => setMenu(true)} aria-label="Open menu"><Ic n="list" s={18} /></button>
          <div className="fx-crumb"><h1>{here.label}</h1><span>{page === "all" ? "DPDP Execution" : o.own ? o.name : `${o.name} · sample`}</span></div>
          {page !== "all" && <select className="ws-co" value={co} onChange={(e) => choose(e.target.value)} aria-label="Company">{list.map((c) => <option key={c.key} value={c.key}>{shortName(c)}</option>)}</select>}
          {page !== "all" && <button className="fx-btn sm dp-inc" onClick={() => (s.breach && !s.breach.closed ? go("breach") : setPanel({ p: "incident", mode: "real" }))} aria-label="Report an incident"><Ic n="alert" s={15} /><span className="lbl">Report incident</span></button>}
          <button className="fx-btn sm dp-scan" onClick={() => setPanel({ p: "import" })} aria-label="Scan a Tally file"><Ic n="sync" s={15} /><span className="lbl">Scan Tally file</span></button>
        </div></header>
        <main className="fx-wrap">
          {full && <div className="dp-warn"><Ic n="alert" /><span><b>This browser could not save your work.</b> Its storage is full or blocked. Download a backup in Settings now.</span></div>}
          <Page key={co} {...x} focus={focus} openCo={openCo} all={all} list={list} backup={backup} restore={restore} reset={reset} forget={forget} />
          {canReset(s, page) && <div className="dp-rstrow dp-noprint"><span>{s.own ? "Goes back to what your file showed." : "Puts this page back to how the sample started."}</span><button className={`fx-btn sm ${arm === page ? "dp-red" : ""}`} onClick={resetPage}><Ic n="reset" s={14} />{arm === page ? "Press again to reset" : "Reset this page"}</button></div>}
          <p className="fx-legal">{o.own && page !== "all" ? "Your own file. Nothing is simulated: you send each message and attach each signed copy." : `${daysLeft()} days to 13 May 2027. Sample companies use made-up books; their messages, signatures and requests are simulated.`} Legal references are a working guide, not legal advice.</p>
        </main>
      </div>
      {Work && <Work key={JSON.stringify(panel)} {...panel} {...x} o={panel.p === "import" ? own : o} onImport={onImport} />}
      <Tip />
      {toast && <div className="fx-toast" role="status">{toast}</div>}
    </div>
  );
}
