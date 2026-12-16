"use client";
// FlowIQ Privacy · DPDP execution. A product of its own inside the same frame as the others: same menu, cards, buttons and type.
// No roles for now: everyone who opens it sees and can do everything. The logic is in lib/dpdp/model.js; records stay in this browser.
import { Fragment, useEffect, useRef, useState } from "react";
import { Ic, Tip } from "../fx/ui";
import list from "@/lib/dpdp/companies.json";
import { NAV, apply, fresh, settle, shortName, summary, usable, daysLeft } from "@/lib/dpdp/model";
import { PAGES } from "./pages";
import "./dpdp.css";

const byKey = Object.fromEntries(list.map((o) => [o.key, o]));
const pageIn = () => { const h = typeof window === "undefined" ? [] : window.location.hash.slice(1).split("/"); return h[0] === "dpdp" && NAV.some((n) => n.id === h[1]) ? h[1] : "all"; };

export default function Dpdp({ user, demo, company, onCompany, onSwitch, onSignOut }) {
  const key = `flowiq:dpdp:${user.id}`;
  const [all, setAll] = useState(() => {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch {}
    return Object.fromEntries(list.map((o) => [o.key, usable(saved[o.key], o) ? settle(saved[o.key], o) : fresh(o)]));
  });
  const [page, setPage] = useState(pageIn);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const now = useRef(all), timers = useRef(new Set()), toastT = useRef(null);
  const co = byKey[company] ? company : list[0].key, o = byKey[co], s = all[co], n = summary(s);

  const save = (next) => { now.current = next; setAll(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {} };
  const say = (m) => { if (!m) return; setToast(m); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(""), 3800); };
  // Every step goes through here. A later reply is applied to the company it belongs to, even if another one is on screen by then.
  function run(a, k = co) {
    const r = apply(now.current[k], byKey[k], a);
    save({ ...now.current, [k]: r.s }); say(r.say);
    if (r.then) { const id = setTimeout(() => { timers.current.delete(id); run(r.then[0], k); }, r.then[1]); timers.current.add(id); }
  }
  useEffect(() => { const T = timers.current; return () => { T.forEach(clearTimeout); clearTimeout(toastT.current); }; }, []);
  useEffect(() => { const h = `#dpdp/${page}`; if (window.location.hash !== h) window.history.replaceState(null, "", h); }, [page]);
  useEffect(() => { const on = () => setPage(pageIn()); window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on); }, []);

  const go = (p) => { setMenu(false); setPage(p); window.scrollTo({ top: 0 }); };
  const openCo = (k) => { onCompany(k); go("home"); };
  const askTeam = () => say("Your FlowIQ team makes wording and template changes. Send them your request.");
  function reset() {
    if (!window.confirm(`Start the DPDP programme for ${o.name} again from its Tally data?`)) return;
    save({ ...now.current, [co]: fresh(o) }); say(`${shortName(o)} reset to its Tally data.`);
  }
  const here = NAV.find((x) => x.id === page), Page = PAGES[page];
  const count = { rights: n.open, consent: n.unsent, int: n.toConnect };
  const initials = (user.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className={`fx dp ${menu ? "nav-open" : ""}`}>
      {menu && <div className="ws-scrim" onClick={() => setMenu(false)} />}
      <aside className="fx-rail" aria-label="Navigation">
        <div className="fx-mark"><div><b>FlowIQ</b><small>Privacy · DPDP</small></div></div>
        <button className="ws-switch" onClick={onSwitch}><Ic n="layers" s={15} />Switch product</button>
        <nav className="fx-nav">
          {NAV.map((x, i) => (
            <Fragment key={x.id}>
              {x.group && x.group !== NAV[i - 1]?.group && <div className="fx-grpl">{x.group}</div>}
              <button className={`fx-tab ${count[x.id] ? "hot" : ""}`} aria-current={page === x.id ? "page" : undefined} onClick={() => go(x.id)}>
                <Ic n={x.icon} />{x.label}{count[x.id] ? <em className="num">{count[x.id]}</em> : null}
              </button>
            </Fragment>
          ))}
          <button className="fx-tab" onClick={reset}><Ic n="reset" />Reset to Tally</button>
        </nav>
        <div className="fx-foot">
          <div className="fx-user">
            <span className="av">{initials}</span>
            <div><b>{user.name}</b><span>FlowIQ Privacy</span></div>
            {!demo && <button className="fx-icon" title="Sign out" aria-label="Sign out" onClick={onSignOut}><Ic n="logout" /></button>}
          </div>
          <div className="fx-note"><b>Your own workspace.</b> WhatsApp {s.int.wa ? "connected" : "not connected"} · Zoho Sign {s.int.zs ? "connected" : "not connected"}</div>
        </div>
      </aside>

      <div className="fx-stage">
        <header className="fx-top"><div className="in">
          <button className="fx-icon ws-menu" onClick={() => setMenu(true)} aria-label="Open menu"><Ic n="list" s={18} /></button>
          <div className="fx-crumb"><h1>{here.label}</h1><span>{page === "all" ? "Portfolio" : o.name}</span></div>
          <span className="dp-days"><Ic n="clock" s={15} />{daysLeft()} days to 13 May 2027</span>
          {page !== "all" && (
            <select className="ws-co" value={co} onChange={(e) => onCompany(e.target.value)} aria-label="Company">
              {list.map((c) => <option key={c.key} value={c.key}>{shortName(c)}</option>)}
            </select>
          )}
          <button className="fx-btn pri sm" onClick={askTeam} aria-label="Ask the FlowIQ team"><Ic n="chat" s={15} /><span className="lbl">Ask the FlowIQ team</span></button>
        </div></header>
        <main className="fx-wrap">
          <Page key={co} o={o} s={s} n={n} run={run} go={go} openCo={openCo} askTeam={askTeam} all={all} list={list} />
          <p className="fx-legal">Built from Tally data of the four FlowIQ demonstration companies. Messages, signatures and requests are simulated. DPDP references are a working map for build and review, not legal advice.</p>
        </main>
      </div>
      <Tip />
      {toast && <div className="fx-toast" role="status">{toast}</div>}
    </div>
  );
}
