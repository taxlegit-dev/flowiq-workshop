"use client";
// FlowIQ Agent landing page: what the agent does, the checks it runs, and each product with a direct way in.
// Product facts follow lib/workspaces.js and the product screens; planned pages are not listed as live.
import { useEffect, useState } from "react";
import Link from "next/link";
import { WORKSPACES, STANDALONE } from "@/lib/workspaces";

const P = {
  plug: "M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4",
  db: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  sync: "M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  check: "M20 6 9 17l-5-5",
  checkc: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  pulse: "M3 12h4l3-8 4 16 3-8h4",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  building: "M5 21V4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V21M15 9h3.5A1.5 1.5 0 0 1 20 10.5V21M3 21h18M8.5 7h3M8.5 11h3M8.5 15h3",
  wallet: "M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14h.01",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5M16 3.5a4 4 0 0 1 0 7.5M18 15.5c2 .7 3.4 2.6 4 5.5",
  layers: "M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
};
const Ic = ({ n, s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
);
const login = (k) => `/?product=${k}`;

// ---- the agent, step by step
const STEPS = [
  { k: "connect", icon: "plug", t: "Connect", h: "Connects to the books you already keep",
    d: "FlowIQ reads Tally directly, and the files that sit next to it: GSTR-2B from the GST portal, Amazon settlement reports, MyGate, gateway and bank statements for societies, and QuickBooks for US clients. It only reads; nothing is written back to your books.",
    pts: ["Tally ledgers, vouchers and registers", "GSTR-2B, bank and marketplace files", "QuickBooks for US practice clients"] },
  { k: "fetch", icon: "db", t: "Fetch and analyse", h: "Every ledger, voucher and register, checked line by line",
    d: "Once connected, the agent pulls the trial balance, sales and purchase registers, receipts, payments and masters, and runs each check against them. Every finding keeps the records it came from.",
    pts: ["Checks run on the full books, not samples", "Each finding names the entries and the amount", "Statements built from the same trial balance"] },
  { k: "sync", icon: "sync", t: "Sync daily", h: "Fresh every morning, without anyone exporting a file",
    d: "The books are read again every day, so balances, dues and findings stay current. Sync status shows what was read and when, and the MIS report is ready daily, weekly and monthly.",
    pts: ["Daily refresh of balances and findings", "Sync status for every source", "MIS reports: daily, weekly, monthly"] },
  { k: "review", icon: "search", t: "Review", h: "Performance and discrepancies in one place",
    d: "Revenue, margins, cash and working capital sit beside the discrepancies: duplicate bills, GST credit gaps, overdue customers, vendor bank changes and more. Each item shows what is at stake and why it was flagged.",
    pts: ["Performance, profitability and financial health", "Discrepancies ranked by money at stake", "The analysis behind every finding"] },
  { k: "act", icon: "checkc", t: "Approve and act", h: "You decide; FlowIQ does the follow-through",
    d: "Each finding carries one action: a customer reminder, a supplier query, a correction. A maker prepares it, a checker approves it, and only then does anything go out. Approved actions show their effect on cash and dues.",
    pts: ["Maker and checker roles", "Nothing is sent without approval", "Impact of every approved action"] },
];

// ---- products, in the order they are presented
const PRODUCTS = [
  { k: "bi", icon: "pulse", hue: "#2563EB", name: WORKSPACES.bi.name, tag: "Analysis, insights and reporting",
    lead: "Interactive dashboards on your own books: where revenue comes from, what it costs to earn, and where margin and cash are being lost.",
    caps: [["Performance", "Revenue by month, growth and contribution, billing, returns and collections"], ["Profitability", "Revenue to net profit, and the profit and loss grouped by Tally group"], ["Costs and expenses", "Where the money goes, head by head"], ["Management insights", "What crossed your watch levels, with the evidence and the action"]],
    value: "Decisions made on figures taken straight from the books, with the analysis behind every number one click away.",
    who: "Owners, finance managers and accountants", cta: "Access dashboard" },
  { k: "dpdp", icon: "shield", hue: "#0F9FB3", name: STANDALONE.dpdp.name, tag: "DPDP compliance, executed",
    lead: "Turns the Digital Personal Data Protection Act into a queue of work: every open item has an owner, a date, one button and a proof.",
    caps: [["Do next queue", "Notices, consent, rights requests and the breach drill, in the order they are due"], ["29 ready DPDP documents", "Pre-filled from your company details, for customers, vendors, employees and your website"], ["Website check", "Checks a web page against DPDP duties, in the browser"], ["Tally scan and evidence", "Finds personal data from a Tally file read in the browser, never uploaded; every step leaves evidence"]],
    value: "A record of what was done, by whom and when: the proof you need when a regulator or customer asks.",
    who: "Owners, privacy contacts and compliance teams", cta: "Explore product" },
  { k: "aoa", icon: "building", hue: "#1A9E6E", name: WORKSPACES.aoa.name, tag: "For housing societies and RWAs",
    lead: "Dues, funds, vendors and utilities for a housing society, checked against the society's own books every day.",
    caps: [["Dues and collections", "Dues by flat with ageing, the reminder ladder, and MyGate, gateway and bank matched to Tally"], ["Vendors, contracts and manpower", "Payments, contract terms and staffing checked against what was billed"], ["Utilities", "Electricity, DG and water, bill by bill"], ["Funds and investments", "Reserve funds and deposits, with GST and TDS checks"]],
    value: "Committee members see every rupee collected and spent, and residents get dues that are right the first time.",
    who: "Committee, treasurer and society accountant", cta: "Explore product" },
  { k: "vcfo", icon: "wallet", hue: "#7A5AF0", name: "CFO Dashboard", alias: WORKSPACES.vcfo.name, tag: "Financial intelligence for the CFO",
    lead: "The finance picture a CFO checks every morning: profitability, liquidity, working capital and the approvals waiting for you.",
    caps: [["Financial health", "Profitability, liquidity, solvency and interest cover, cash-flow sustainability and risk indicators"], ["Working capital", "Receivables, payables and inventory, with the cash conversion cycle"], ["Margins and profit", "Gross profit and EBITDA margins, and the financial statements behind them"], ["Cash flow and recommendations", "Where cash comes from and goes, and a recommendation from each measure"]],
    value: "One view from gross margin to cash in the bank, with every recommendation traced to a measure in the books.",
    who: "Owner / CFO, finance manager and accountant", cta: "Access dashboard" },
  { k: "cpa", icon: "users", hue: "#F08C2E", name: WORKSPACES.cpa.name, tag: "One practice, many clients",
    lead: "Run a practice across many client organisations: each client's books, statements and checks, with maker and checker built in.",
    caps: [["Client overview", "Each client's books at a glance, with financial statements, cash flow and working capital"], ["My work", "Items prepared by accountants and approved by finance managers"], ["US client checks", "Receivables, payables, sales tax, purchasing, 1099s, inventory, close and fraud controls, read from QuickBooks"], ["Reports and downloads", "Client-ready reports from the same figures"]],
    value: "Advisory built on the client's actual ledgers, so every recommendation comes with the entries that support it.",
    who: "Practice owners, reviewers and accountants", cta: "Explore product" },
  { k: "audit", icon: "layers", hue: "#D6402B", name: WORKSPACES.audit.name, tag: "Checks, evidence and control testing",
    lead: "For the internal auditor: every automated check by process, with the data sources and sync status as evidence.",
    caps: [["Checks by process", "Every check grouped by process, with its findings"], ["Evidence", "Which data sources were read and when they last synced"], ["Reports", "The same reports the business sees"], ["Read-only role", "Auditors read checks and evidence and cannot approve"]],
    value: "Continuous assurance on the whole population of entries, instead of a sample once a year.",
    who: "Internal auditors and owners", cta: "Explore product" },
];

function useInView() {
  useEffect(() => {
    const els = document.querySelectorAll(".ag-rv");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

// A small picture of the product: its own menu, as the dashboard shows it, beside placeholder cards.
function Preview({ p }) {
  const nav = p.k === "dpdp"
    ? ["Do next", "People & data", "Messages", "Documents", "Website check", "Requests", "Breach room"]
    : WORKSPACES[p.k].nav.filter((n) => !n.soon).map((n) => n.label).slice(0, 7);
  return (
    <div className="ag-pv" aria-hidden="true" style={{ "--hue": p.hue }}>
      <div className="ag-pv-bar"><i /><i /><i /><span>flowiq · {p.alias || p.name}</span></div>
      <div className="ag-pv-body">
        <div className="ag-pv-rail">
          <b><em />FlowIQ</b>
          {nav.map((l, i) => <span key={l} className={i === 0 ? "on" : ""}>{l}</span>)}
        </div>
        <div className="ag-pv-main">
          <div className="ag-pv-kpis">{[0, 1, 2].map((i) => <div key={i}><s /><b /></div>)}</div>
          <div className="ag-pv-chart">{[38, 52, 46, 64, 58, 72, 66, 80, 74, 88].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
          <div className="ag-pv-rows">{[0, 1, 2].map((i) => <div key={i}><em /><s /><b /></div>)}</div>
        </div>
      </div>
    </div>
  );
}

export default function Landing({ data }) {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [set, setSet] = useState(0);
  const [area, setArea] = useState(0);
  const [menu, setMenu] = useState(false);
  useInView();

  useEffect(() => {
    if (!auto || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 5200);
    return () => clearInterval(t);
  }, [auto]);

  const total = data.sets.reduce((t, s) => t + s.count, 0);
  const S = data.sets[set], A = S.areas[Math.min(area, S.areas.length - 1)];
  const st = STEPS[step];
  const pick = (i) => { setStep(i); setAuto(false); };
  const products = PRODUCTS.map((p) => ({ ...p, caps: p.caps.map(([h, d]) => [h === "US client checks" ? `${data.usChecks} checks for US clients` : h, d]) }));

  return (
    <div className="ag">
      {/* ===== header ===== */}
      <header className="ag-top">
        <div className="ag-wrap ag-top-in">
          <a href="#top" className="ag-logo"><i aria-hidden="true" />FlowIQ <small>Agent</small></a>
          <nav className={`ag-nav${menu ? " open" : ""}`} aria-label="Sections">
            <a href="#how" onClick={() => setMenu(false)}>How it works</a>
            <a href="#usecases" onClick={() => setMenu(false)}>Use cases</a>
            <a href="#products" onClick={() => setMenu(false)}>Products</a>
            <Link href="/" className="ag-nav-sign" onClick={() => setMenu(false)}>Sign in</Link>
          </nav>
          <a href="#products" className="ag-btn sm">Get access</a>
          <button className="ag-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}><Ic n={menu ? "close" : "menu"} s={20} /></button>
        </div>
      </header>

      {/* ===== hero ===== */}
      <section className="ag-hero" id="top">
        <div className="ag-wrap ag-hero-in">
          <div className="ag-hero-copy">
            <span className="ag-eyebrow"><i />FlowIQ Agent for Tally</span>
            <h1>An agent that checks your books every day, and acts when you approve.</h1>
            <p>FlowIQ connects to Tally, reads every ledger and voucher, runs {total} business checks, and puts what needs attention in front of the right person, with the amount at stake and one action to fix it.</p>
            <div className="ag-hero-cta">
              <a href="#products" className="ag-btn">Explore products <Ic n="arrow" /></a>
              <a href="#how" className="ag-btn ghost">See how it works</a>
            </div>
            <ul className="ag-hero-stats">
              <li><b>{total}</b><span>use cases</span></li>
              <li><b>{PRODUCTS.length}</b><span>products</span></li>
              <li><b>Daily</b><span>sync with Tally</span></li>
            </ul>
          </div>
          <div className="ag-hero-art" aria-hidden="true">
            <div className="ag-flow">
              <div className="ag-src">
                {["Tally", "GSTR-2B", "Bank", "Amazon"].map((s) => <span key={s}><Ic n="db" s={14} />{s}</span>)}
              </div>
              <div className="ag-core"><span><Ic n="spark" s={22} /></span><b>FlowIQ Agent</b><small>reads · checks · syncs daily</small></div>
              <div className="ag-card">
                <div className="ag-card-h"><b>Across {data.stats.companies} sample companies</b><em>Sample data</em></div>
                <div className="ag-card-k"><div><b>{data.stats.issues}</b><span>Issues found</span></div><div><b className="gold">{data.stats.atStake}</b><span>At stake</span></div></div>
                {data.sets[0].areas.slice(0, 3).map((a) => (
                  <div key={a.id} className="ag-card-r"><i /><span>{a.checks[0].name}</span><em>{a.label}</em></div>
                ))}
                <div className="ag-card-btn">Approve fix <Ic n="check" s={14} /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== how the agent works ===== */}
      <section className="ag-how" id="how">
        <div className="ag-wrap">
          <div className="ag-head ag-rv light">
            <span className="ag-kicker">The Agent</span>
            <h2>From Tally to a decision, every day</h2>
            <p>Five steps run on their own. Your team only steps in for the last one.</p>
          </div>
          <div className="ag-steps ag-rv" role="tablist" aria-label="How the agent works">
            {STEPS.map((s, i) => (
              <button key={s.k} role="tab" id={`tab-${s.k}`} aria-selected={step === i} aria-controls="ag-step-panel" className={`ag-step${step === i ? " on" : ""}${i < step ? " done" : ""}`} onClick={() => pick(i)}>
                <span className="ag-step-ic"><Ic n={s.icon} s={20} /></span>
                <span className="ag-step-n">0{i + 1}</span>
                <b>{s.t}</b>
                {step === i && auto && <span className="ag-step-bar" key={`b${i}`} />}
              </button>
            ))}
          </div>
          <div className="ag-panel ag-rv" id="ag-step-panel" role="tabpanel" aria-labelledby={`tab-${st.k}`} key={st.k}>
            <div>
              <span className="ag-panel-n">Step {step + 1} of {STEPS.length}</span>
              <h3>{st.h}</h3>
              <p>{st.d}</p>
            </div>
            <ul>{st.pts.map((x) => <li key={x}><Ic n="checkc" s={18} />{x}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* ===== use cases ===== */}
      <section className="ag-uc" id="usecases">
        <div className="ag-wrap">
          <div className="ag-head ag-rv">
            <span className="ag-kicker">Use cases</span>
            <h2>{total} use cases, ready on day one</h2>
            <p>Each check reads the books, finds the entries that need attention and proposes the action. Pick an area to see what it covers.</p>
          </div>
          <div className="ag-uc-box ag-rv">
            <div className="ag-seg" role="group" aria-label="Type of organisation">
              {data.sets.map((s, i) => <button key={s.id} aria-pressed={set === i} onClick={() => { setSet(i); setArea(0); }}>{s.label} <em>{s.count}</em></button>)}
            </div>
            <div className="ag-uc-grid">
              <div className="ag-areas" role="group" aria-label="Area">
                {S.areas.map((a, i) => (
                  <button key={a.id} aria-pressed={A.id === a.id} onClick={() => setArea(i)}>
                    <span>{a.label}</span><em>{a.checks.length}</em>
                  </button>
                ))}
              </div>
              <div className="ag-checks" key={`${S.id}-${A.id}`}>
                <h3>{A.label} <span>{A.checks.length} check{A.checks.length === 1 ? "" : "s"}</span></h3>
                <ul>{A.checks.map((c) => <li key={c.name}><Ic n="check" s={16} /><div><b>{c.name}</b><span>{c.how}</span></div></li>)}</ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== products ===== */}
      <section className="ag-prods" id="products">
        <div className="ag-wrap">
          <div className="ag-head ag-rv">
            <span className="ag-kicker">Products</span>
            <h2>One agent, a product for every team</h2>
            <p>Each product opens on the pages that team needs. Choose one to sign in and go straight to its dashboard.</p>
          </div>
          <nav className="ag-ptabs" aria-label="Products">
            {products.map((p) => <a key={p.k} href={`#p-${p.k}`} style={{ "--hue": p.hue }}><Ic n={p.icon} s={16} />{p.name.replace("FlowIQ Privacy – ", "")}</a>)}
          </nav>
          <div className="ag-plist">
            {products.map((p, i) => (
              <article key={p.k} id={`p-${p.k}`} className={`ag-prod ag-rv${i % 2 ? " flip" : ""}`} style={{ "--hue": p.hue }}>
                <div className="ag-prod-copy">
                  <span className="ag-prod-tag"><span className="ag-prod-ic"><Ic n={p.icon} s={18} /></span>{p.tag}</span>
                  <h3>{p.name}{p.alias && <small> · {p.alias}</small>}</h3>
                  <p className="ag-prod-lead">{p.lead}</p>
                  <ul className="ag-caps">{p.caps.map(([h, d]) => <li key={h}><b>{h}</b><span>{d}</span></li>)}</ul>
                  <div className="ag-value"><Ic n="bolt" s={16} /><span>{p.value}</span></div>
                  <div className="ag-prod-foot">
                    <Link href={login(p.k)} className="ag-btn">{p.cta} <Ic n="arrow" /></Link>
                    <span>For {p.who.toLowerCase()}</span>
                  </div>
                </div>
                <Preview p={p} />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===== closing ===== */}
      <section className="ag-end">
        <div className="ag-wrap ag-end-in ag-rv">
          <div>
            <h2>See it on a sample company&rsquo;s books</h2>
            <p>Sign in once and open any product. Each person gets their own copy, kept in their own browser.</p>
          </div>
          <div className="ag-end-cta">
            <a href="#products" className="ag-btn light">Choose a product <Ic n="arrow" /></a>
          </div>
        </div>
      </section>
      <footer className="ag-foot"><div className="ag-wrap"><span className="ag-logo sm"><i aria-hidden="true" />FlowIQ</span><span>Reads your books. Acts only when you approve.</span></div></footer>
    </div>
  );
}
