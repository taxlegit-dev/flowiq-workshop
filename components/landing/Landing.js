"use client";
// FlowIQ Agent landing page: what the agent does, the checks it runs, and each product with a direct way in.
// Product facts follow lib/workspaces.js and the product screens; planned pages are not listed as live.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WORKSPACES } from "@/lib/workspaces";
import { Ic } from "@/components/fx/ui";
import Preview, { Workflow } from "./Previews";

const login = (k) => `/?product=${k}`;
const money = (v) => (v >= 1e7 ? `₹${(v / 1e7).toFixed(2)} Cr` : v >= 1e5 ? `₹${(v / 1e5).toFixed(2)} L` : `₹${Math.round(v).toLocaleString("en-IN")}`);
const day = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const SEV = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };

const Arrow = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Tick = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>;

const STEPS = [
  { t: "Connect", h: "Reads the books you already keep",
    d: "FlowIQ reads Tally directly, along with the files that sit beside it: GSTR-2B from the GST portal, Amazon settlement reports, MyGate, gateway and bank statements for societies, and QuickBooks for US clients. It reads only. Nothing is written back to your books.",
    out: ["Tally ledgers, vouchers, registers", "GSTR-2B, bank, marketplace files", "QuickBooks for US clients"] },
  { t: "Fetch and analyse", h: "Every entry, not a sample",
    d: "The agent pulls the trial balance, sales and purchase registers, receipts, payments and masters, then runs each check against them. A finding keeps the vouchers it came from, so anyone can see why it was raised.",
    out: ["Full population of entries", "Each finding names its vouchers and amount", "Statements from the same trial balance"] },
  { t: "Sync daily", h: "Current every morning",
    d: "The books are read again every day. Balances, dues and findings stay current without anyone exporting a file, and sync status records what was read and when.",
    out: ["Daily refresh", "Sync status per source", "MIS report: daily, weekly, monthly"] },
  { t: "Review", h: "Performance and discrepancies, side by side",
    d: "Revenue, margins, cash and working capital sit next to what is wrong: duplicate bills, GST credit missing from 2B, customers past their credit limit, vendor bank changes. Each item shows the money at stake and the reason.",
    out: ["Financial health and profitability", "Discrepancies ranked by amount", "The analysis behind each one"] },
  { t: "Approve and act", h: "Nothing moves without a person",
    d: "Every finding carries one action: a customer reminder, a supplier query, a correction. An accountant prepares it, a finance manager approves it, and only then does it go out. Approved actions show their effect on cash and dues.",
    out: ["Maker and checker roles", "Sent only after approval", "Impact of each approved action"] },
];

const PRODUCTS = [
  { k: "bi", name: WORKSPACES.bi.name, line: "Analysis, insights and reporting on your own books.",
    lead: "Where revenue comes from, what it costs to earn, and where margin and cash are being lost, in dashboards you can open down to the entry.",
    caps: [["Performance", "revenue by month, growth, billing, returns and collections"], ["Profitability", "revenue to net profit; the P&L grouped by Tally group"], ["Costs and expenses", "where the money goes, head by head"], ["Management insights", "what crossed your watch levels, with evidence and action"]],
    who: "Owners, finance managers, accountants", cta: "Access dashboard" },
  { k: "dpdp", name: "DPDP Execution", line: "The DPDP Act, turned into a queue of work.",
    lead: "Every open obligation has an owner, a date, one button and a proof, so compliance is something you do each week rather than a policy on file.",
    caps: [["Do next", "notices, consent, rights requests and the breach drill, in due order"], ["29 documents", "pre-filled for customers, vendors, employees and your website"], ["Website check", "a page checked against DPDP duties, in the browser"], ["Tally scan", "personal data found from a Tally file that is never uploaded"]],
    who: "Owners, privacy contacts, compliance teams", cta: "Explore product" },
  { k: "aoa", name: WORKSPACES.aoa.name, line: "Dues, funds, vendors and utilities for housing societies.",
    lead: "The society's books checked every day, so the committee sees every rupee collected and spent, and residents get dues that are right the first time.",
    caps: [["Dues and collections", "ageing by flat, the reminder ladder, MyGate and bank matched to Tally"], ["Vendors and contracts", "payments, contract terms and manpower against what was billed"], ["Utilities", "electricity, DG and water, bill by bill"], ["Funds and investments", "reserve funds and deposits, with GST and TDS checks"]],
    who: "Committee, treasurer, society accountant", cta: "Explore product" },
  { k: "vcfo", name: "CFO Dashboard", line: "Financial intelligence for the person who signs off.",
    lead: "Profitability, liquidity and working capital in one view each morning, with the approvals waiting for you and a recommendation from every measure.",
    caps: [["Financial health", "profitability, liquidity, solvency, interest cover and risk indicators"], ["Working capital", "receivables, payables, inventory and the cash conversion cycle"], ["Margins", "gross profit and EBITDA margin, with the statements behind them"], ["Cash flow", "where cash comes from and goes, and what to do about it"]],
    who: "Owner or CFO, finance manager, accountant", cta: "Access dashboard" },
  { k: "cpa", name: WORKSPACES.cpa.name, line: "One practice, many client organisations.",
    lead: "Each client's books, statements and checks in one place, with maker and checker built in, so advice comes with the entries that support it.",
    caps: [["Client overview", "statements, cash flow and working capital per client"], ["My work", "prepared by accountants, approved by finance managers"], ["US client checks", "receivables, payables, sales tax, 1099s, inventory, close and fraud controls, from QuickBooks"], ["Reports", "client-ready, from the same figures"]],
    who: "Practice owners, reviewers, accountants", cta: "Explore product" },
  { k: "audit", name: WORKSPACES.audit.name, line: "Continuous assurance on the whole population.",
    lead: "Every automated check grouped by process, with the data sources and their sync history as evidence, read by auditors who cannot approve.",
    caps: [["Checks by process", "each check and its findings, process by process"], ["Evidence", "which sources were read and when they last synced"], ["Reports", "the same reports the business sees"], ["Read-only role", "auditors see everything and approve nothing"]],
    who: "Internal auditors, owners", cta: "Explore product" },
];

// The same icons the product picker uses.
const ICON = { vcfo: "wallet", bi: "pulse", aoa: "building", cpa: "users", audit: "shield", dpdp: "checkc" };

// The step nearest the middle of the screen is the one being read.
function useActiveStep(count) {
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number(e.target.dataset.i)); }), { rootMargin: "-40% 0px -55% 0px" });
    refs.current.slice(0, count).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);
  return [active, refs];
}

function Queue({ s }) {
  const [done, setDone] = useState({});
  const total = s.queue.reduce((t, f) => t + f.raw, 0), ok = s.queue.filter((f) => done[f.id]).reduce((t, f) => t + f.raw, 0);
  return (
    <figure className="ag-q">
      <figcaption className="ag-q-head">
        <div><b>{s.name}</b><span>Sample company · today&rsquo;s queue</span></div>
        <div className="ag-q-src"><span>Tally read {day(s.asOf)}</span><span>{Number(s.vouchers).toLocaleString("en-IN")} vouchers</span></div>
      </figcaption>
      <ol className="ag-q-list">
        {s.queue.map((f) => (
          <li key={f.id} className={done[f.id] ? "done" : ""}>
            <span className={`ag-sev ${f.severity}`}>{SEV[f.severity]}</span>
            <div className="ag-q-main"><b>{f.party}</b><span>{f.why}</span></div>
            <div className="ag-q-amt">{f.amount}</div>
            <button className="ag-q-act" onClick={() => setDone({ ...done, [f.id]: !done[f.id] })} aria-pressed={!!done[f.id]}>
              {done[f.id] ? <><Tick />Approved</> : f.action.replace(/ \(internal\)$/, "")}
            </button>
          </li>
        ))}
      </ol>
      <div className="ag-q-foot" aria-live="polite">
        <span>{ok ? <><b>{money(ok)}</b> approved of {money(total)}</> : "Approve an action to see it counted."}</span>
        {ok > 0 && <button onClick={() => setDone({})}>Reset</button>}
      </div>
    </figure>
  );
}

export default function Landing({ data }) {
  const [set, setSet] = useState(0);
  const [area, setArea] = useState(0);
  const [menu, setMenu] = useState(false);
  const [active, stepRefs] = useActiveStep(STEPS.length);
  const total = data.sets.reduce((t, s) => t + s.count, 0);
  const S = data.sets[set], A = S.areas[Math.min(area, S.areas.length - 1)];
  const close = () => setMenu(false);

  return (
    <div className="ag">
      <header className="ag-top">
        <div className="ag-wrap ag-top-in">
          <a href="#top" className="ag-logo"><i aria-hidden="true"><b /><b /><b /></i>FlowIQ</a>
          <nav className={`ag-nav${menu ? " open" : ""}`} aria-label="Sections">
            <a href="#how" onClick={close}>How it works</a>
            <a href="#checks" onClick={close}>Use cases</a>
            <a href="#products" onClick={close}>Products</a>
            <Link href="/" onClick={close}>Sign in</Link>
          </nav>
          <a href="#products" className="ag-btn sm">Get access</a>
          <button className="ag-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}><span /><span /></button>
        </div>
      </header>

      <main id="top">
        {/* ===== opening ===== */}
        <section className="ag-hero">
          <div className="ag-wrap ag-hero-in">
            <div className="ag-hero-copy">
              <p className="ag-label">FlowIQ Agent · for Tally</p>
              <h1>Your books, checked every morning. You approve what happens next.</h1>
              <p className="ag-lede">FlowIQ reads every ledger and voucher in Tally, runs {total} checks across receivables, payables, GST, procurement and close, and puts each problem in front of the right person with the amount at stake and one action to fix it.</p>
              <div className="ag-hero-cta">
                <a href="#products" className="ag-btn">Choose a product <Arrow /></a>
                <a href="#how" className="ag-link">How the agent works</a>
              </div>
              <dl className="ag-facts">
                <div><dt>Checks</dt><dd>{total}</dd></div>
                <div><dt>Issues found</dt><dd>{data.stats.issues}</dd></div>
                <div><dt>At stake</dt><dd>{data.stats.atStake}</dd></div>
              </dl>
              <p className="ag-note">Issues and amount across the {data.stats.companies} sample companies.</p>
            </div>
            <Queue s={data.sample} />
          </div>
        </section>

        {/* ===== the agent ===== */}
        <section className="ag-how" id="how">
          <div className="ag-wrap ag-how-head">
            <p className="ag-label inv">01 · The agent</p>
            <h2>From Tally to a decision, every day.</h2>
            <Workflow total={total} />
          </div>
          <div className="ag-wrap ag-split">
            <div className="ag-split-l">
              <h3>Step by step</h3>
              <p>Four of the five steps run on their own. Your team steps in for the last one, and only there.</p>
              <ol className="ag-mini" aria-hidden="true">{STEPS.map((s, i) => <li key={s.t} className={active === i ? "on" : ""}>{s.t}</li>)}</ol>
            </div>
            <ol className="ag-steps">
              {STEPS.map((s, i) => (
                <li key={s.t} ref={(el) => (stepRefs.current[i] = el)} data-i={i} className={active === i ? "on" : ""}>
                  <span className="ag-step-n">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3><small>{s.t}</small>{s.h}</h3>
                    <p>{s.d}</p>
                    <ul>{s.out.map((o) => <li key={o}>{o}</li>)}</ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ===== checks ===== */}
        <section className="ag-checks" id="checks">
          <div className="ag-wrap">
            <div className="ag-checks-head">
              <div>
                <p className="ag-label">02 · Use cases</p>
                <h2><span className="ag-big">{total}</span> checks, ready on day one.</h2>
              </div>
              <p>Each check reads the books, finds the entries that need attention and proposes the action. Choose an area to see exactly what it looks for.</p>
            </div>
            <div className="ag-tabs" role="group" aria-label="Type of organisation">
              {data.sets.map((s, i) => <button key={s.id} aria-pressed={set === i} onClick={() => { setSet(i); setArea(0); }}>{s.label}<span>{s.count}</span></button>)}
            </div>
            <div className="ag-idx">
              <ul className="ag-areas" aria-label="Area">
                {S.areas.map((a, i) => (
                  <li key={a.id}><button aria-pressed={A.id === a.id} onClick={() => setArea(i)}><span>{a.label}</span><em>{a.checks.length}</em></button></li>
                ))}
              </ul>
              <dl className="ag-list" key={`${S.id}-${A.id}`}>
                {A.checks.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.how}</dd></div>)}
              </dl>
            </div>
          </div>
        </section>

        {/* ===== products ===== */}
        <section className="ag-prods" id="products">
          <div className="ag-wrap">
            <div className="ag-prods-head">
              <p className="ag-label">03 · The products</p>
              <h2>The same agent, shaped for each team.</h2>
              <p>Every product opens on the pages that team works in. Pick one, sign in, and you land on its dashboard.</p>
            </div>
            <div className="ag-plist">
              {PRODUCTS.map((p) => (
                <article key={p.k} id={`p-${p.k}`} className="ag-prod">
                  <div className="ag-prod-copy">
                    <span className="ag-prod-ic"><Ic n={ICON[p.k]} s={20} /></span>
                    <h3>{p.name}</h3>
                    <p className="ag-prod-line">{p.line}</p>
                    <p className="ag-prod-lead">{p.lead}</p>
                    <ul>{p.caps.map(([h, d]) => <li key={h}><b>{h === "US client checks" ? `${data.usChecks} US client checks` : h}</b> {d}</li>)}</ul>
                    <Link href={login(p.k)} className="ag-btn">{p.cta} <Arrow /></Link>
                  </div>
                  <div className="ag-prod-side">
                    <Preview k={p.k} d={data.previews[p.k]} />
                    <dl>
                      <div><dt>For</dt><dd>{p.who}</dd></div>
                      <div><dt>Sample data</dt><dd>{data.samples[p.k].join(", ")}</dd></div>
                    </dl>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ag-end">
          <div className="ag-wrap ag-end-in">
            <h2>Start with the team that feels it first.</h2>
            <ul>{PRODUCTS.map((p) => <li key={p.k}><Link href={login(p.k)}><span>{p.name}</span><Arrow /></Link></li>)}</ul>
          </div>
        </section>
      </main>

      <footer className="ag-foot">
        <div className="ag-wrap ag-foot-in">
          <span className="ag-logo sm"><i aria-hidden="true"><b /><b /><b /></i>FlowIQ</span>
          <span>Reads your books. Acts only when you approve.</span>
          <Link href="/">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
