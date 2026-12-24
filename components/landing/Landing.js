"use client";
// FlowIQ Agent landing page: what the agent does, the checks it runs, and each product with a direct way in.
// Product facts follow lib/workspaces.js and the product screens; planned pages are not listed as live.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WORKSPACES } from "@/lib/workspaces";
import { SLUG } from "@/lib/routes";
import { Ic } from "@/components/fx/ui";
import { COMPANY, LEGAL, PHONE, SOCIAL } from "@/lib/contact";
import Reach, { Glyph } from "./Reach";

const login = (k) => `/login?product=${SLUG[k]}`;
const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>;
const Mark = () => <i className="ag-mark"><img src="/agent/logo.webp" width="30" height="30" alt="" /></i>;
const Shot = ({ n, w, h, alt, eager }) => <img src={`/agent/${n}.webp`} width={w} height={h} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />;

const STEPS = [
  { t: "Connect", d: "Reads Tally directly, plus the files beside it. By default it only reads: nothing is written to Tally unless you turn that on for a company.", draw: "sources" },
  { t: "Analyse", d: "Runs every check on every entry, not a sample. Each finding names its party, its vouchers and the amount.", img: { n: "s-find", w: 1080, h: 500, alt: "Findings listed by amount, with the area each belongs to" } },
  { t: "Sync daily", d: "Reads the books again each day, so balances, dues and findings stay current without an export.", img: { n: "s-sync", w: 1048, h: 506, alt: "Sync status: 4,287 vouchers read, 54 issues found and waiting for approval" } },
  { t: "Review", d: "See profitability, liquidity and working capital next to the discrepancies that affect them.", img: { n: "s-review", w: 1080, h: 560, alt: "Financial health measures, each marked healthy, watch or for information" } },
  { t: "Approve", d: "An accountant prepares, a manager approves. You see the exact message before it goes. Nothing goes out without your yes.", tall: true, img: { n: "s-approve", w: 760, h: 760, alt: "One finding opened for approval, with the reason and its effect on the numbers" } },
  { t: "Send and follow up", d: "Once approved, FlowIQ sends it by email or WhatsApp. It reads replies to its emails, so a promise to pay or a dispute pauses the reminders. Each next reminder waits for your approval too.", draw: "follow" },
  { t: "Close", d: "An item closes only when Tally shows the receipt, reversal or credit note. Done means it's in your books.", draw: "close" },
];
// What happens after approval, drawn rather than shown as a screenshot. The party and figures are an example.
const Follow = () => (
  <div className="ag-flow">
    <div className="ag-msg">
      <div className="ag-msg-h"><Ic n="mail" s={18} /><b>To: Accounts, Sharma Traders</b><span className="ag-chip ok"><Ic n="check" s={14} />Approved · sent</span></div>
      <p>Invoice SI/2431 for ₹1,84,500 was due on 12 November. Could you let us know when it will be paid?</p>
    </div>
    <div className="ag-reply"><Ic n="chat" s={18} /><p>“We will pay by Friday, 19 December.”</p></div>
    <ul className="ag-after">
      <li><Ic n="clock" s={16} /><span>Promise to pay noted. Reminders paused until 20 December.</span></li>
      <li><Ic n="file" s={16} /><span>Next reminder drafted. It waits for your approval.</span></li>
    </ul>
    <small>Example</small>
  </div>
);
const TRAIL = [["Found", "Overdue 38 days"], ["Approved", "By the manager"], ["Sent", "Email, 10 Dec"], ["Reply", "Will pay by 19 Dec"], ["In Tally", "Receipt Rcpt/1187, 19 Dec"]];
const Closed = () => (
  <div className="ag-flow">
    <div className="ag-msg">
      <div className="ag-msg-h"><Ic n="coin" s={18} /><b>Overdue: Sharma Traders · ₹1,84,500</b><span className="ag-chip ok"><Ic n="checkc" s={14} />Closed</span></div>
      <ol className="ag-trail">{TRAIL.map(([h, d]) => <li key={h}><b>{h}</b><span>{d}</span></li>)}</ol>
    </div>
    <small>Example</small>
  </div>
);
const DRAW = { sources: () => <Sources />, follow: Follow, close: Closed };
// How the work differs from an AI chat tool and from reports and spreadsheets, and where the data goes. Only what the agent does today.
// The first row's FlowIQ text takes the number of checks.
const VS = [
  ["Finding problems", "Only what you ask about, in the files you paste in", "You read the reports and spot the issue yourself", (n) => `Runs ${n} checks on every entry, every day`],
  ["The amounts", "Worked out by the AI, so you check them", "Correct, but you work out what is wrong", "Rules calculate each amount; AI only reviews the finding"],
  ["Your rules", "Explained again in every chat", "The same view for every customer", "Credit periods and limits set for each company"],
  ["Following up", "Writes a draft; you send it and chase", "You write, send and chase", "Sends after your approval, then follows up"],
  ["Knowing it's done", "Forgotten when the chat ends", "Tracked by hand in a sheet", "Closes when Tally shows the receipt"],
  ["Your data", "Exported and uploaded by you", "Exported to spreadsheets", "Read from Tally on your computer; nothing to export"],
];
const DATA = [
  ["Installed on your computer", "A small Windows program reads TallyPrime and stores your data on your computer.", "db"],
  ["Encrypted working copy", "For each run, an encrypted copy goes to FlowIQ's engine to run the checks. The results come back to your computer, and we delete our copy.", "shield"],
  ["No figures in our database", "FlowIQ's own database holds no amounts or party names.", "table"],
  ["Not used to train AI", "Your data is not used to train AI.", "spark"],
  ["Only what you choose", "It reads only the folders you choose.", "layers"],
];
const FAQ = [
  ["Does FlowIQ change my Tally?", "Not by default. It only reads, unless you turn on entries for a company."],
  ["Who sends the messages?", "FlowIQ sends them, but only after you approve each one, including every follow-up."],
  ["Is my data used to train AI?", "No."],
  ["When is an issue marked done?", "When Tally shows the money: a receipt, reversal or credit note."],
];
const SOURCES = [["Tally", "Ledgers, vouchers and masters", "layers"], ["GSTR-2B", "Purchase credit from the GST portal", "file"], ["Bank and gateway", "Statements to match receipts", "wallet"], ["Amazon and MyGate", "Settlements and society collections", "receipt"], ["QuickBooks", "For clients in the US", "table"]];

const PRODUCTS = [
  { k: "bi", name: WORKSPACES.bi.name, lead: "See where revenue comes from, what it costs to earn, and where margin is slipping.",
    caps: [["Performance", "revenue, growth, returns and collections by month"], ["Profitability", "revenue to net profit, by Tally group"], ["Costs and expenses", "where the money goes, head by head"], ["Management insights", "what crossed your watch levels, and what to do"]],
    cta: "Access dashboard", img: { w: 1080, h: 620, alt: "Business Intelligence: revenue by month with growth and share of period" } },
  { k: "dpdp", name: "DPDP Execution", lead: "The DPDP Act as a list of work, each item with an owner, a date and a proof.",
    caps: [["Do next", "notices, consent, requests and the breach drill"], ["29 documents", "pre-filled for customers, vendors and employees"], ["Website check", "your pages against DPDP duties"], ["Tally scan", "finds personal data; the file is never uploaded"]],
    cta: "Explore product", img: { w: 1080, h: 800, alt: "DPDP Execution: the Do next list with owners and due dates" } },
  { k: "aoa", name: WORKSPACES.aoa.name, lead: "Society accounts the committee can follow and residents can trust.",
    caps: [["Dues and collections", "ageing by flat, with MyGate and bank matched"], ["Vendors and contracts", "manpower and AMC against what was billed"], ["Utilities", "electricity, DG and water, bill by bill"], ["Funds and investments", "sinking fund and fixed deposits"]],
    cta: "Explore product", img: { w: 1080, h: 760, alt: "AOA and RWA: the society's position with the points that need attention" } },
  { k: "vcfo", name: "CFO Dashboard", lead: "The whole financial position on one page, with the approvals that are waiting for you.",
    caps: [["Financial health", "profitability, liquidity, solvency and risk"], ["Working capital", "receivables, payables, stock and the cash cycle"], ["Margins", "gross, EBITDA and net, with the statements behind them"], ["Cash flow", "where cash came from and where it went"]],
    cta: "Access dashboard", img: { w: 1080, h: 760, alt: "CFO Dashboard: executive summary with revenue, profit, margin and cash" } },
  { k: "cpa", name: WORKSPACES.cpa.name, lead: "Every client's books, statements and checks, with maker and checker built in.",
    caps: [["Client overview", "statements, cash flow and working capital"], ["US client checks", "from sales tax and 1099s to fraud controls"], ["My work", "prepared by one person, approved by another"], ["Reports", "client-ready, from the same figures"]],
    cta: "Explore product", img: { w: 1080, h: 760, alt: "CPA and Advisory: a US client's overview against budget" } },
  { k: "audit", name: WORKSPACES.audit.name, lead: "Every check, its findings and its evidence, open to auditors who cannot approve.",
    caps: [["Checks by process", "each area with the money at stake"], ["Data sources", "what was read, and from where"], ["Sync status", "when it was read, and whether it tied out"], ["Read-only role", "auditors see everything and approve nothing"]],
    cta: "Explore product", img: { w: 1080, h: 800, alt: "Internal Audit: money at stake by area and approvals by severity" } },
];
// The same icons the product picker uses.
const ICON = { vcfo: "wallet", bi: "pulse", aoa: "building", cpa: "users", audit: "shield", dpdp: "checkc" };

const Sources = () => (
  <div className="ag-src">
    <ul>{SOURCES.map(([n, d, ic]) => <li key={n}><Ic n={ic} s={20} /><div><b>{n}</b><span>{d}</span></div></li>)}</ul>
    <div className="ag-src-hub"><Mark /><b>FlowIQ Agent</b><span>Reads only</span></div>
  </div>
);

// The five steps. They move on by themselves while on screen, until someone picks one.
function How() {
  const [at, setAt] = useState(0), [auto, setAuto] = useState(false), box = useRef(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => setAuto((a) => (a === "off" ? a : e.isIntersecting)), { threshold: 0.4 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (auto !== true) return;
    const t = setTimeout(() => setAt((i) => (i + 1) % STEPS.length), 6000);
    return () => clearTimeout(t);
  }, [auto, at]);
  return (
    <div className="ag-how-in" ref={box}>
      <ol className="ag-steps">
        {STEPS.map((s, i) => (
          <li key={s.t} className={i === at ? "on" : ""}>
            <button aria-expanded={i === at} aria-controls="ag-stage" onClick={() => { setAt(i); setAuto("off"); }}>{s.t}</button>
            <div className="ag-step-d"><p>{s.d}</p></div>
            {i === at && auto === true && <i className="ag-run" aria-hidden="true" />}
          </li>
        ))}
      </ol>
      <div className="ag-stage" id="ag-stage">
        {STEPS.map((s, i) => <div key={s.t} className={`ag-pic${i === at ? " on" : ""}${s.tall ? " tall" : ""}${s.img ? "" : " draw"}`} aria-hidden={i !== at}>{s.img ? <Shot {...s.img} /> : DRAW[s.draw]()}</div>)}
      </div>
    </div>
  );
}

// The hero's short version of the steps: from reading Tally to the closed item.
const LOOP = [["Reads Tally daily", "sync"], ["Finds issues", "alert"], ["Sends reminders you approve", "mail"], ["Closes when Tally confirms", "checkc"]];

const NAV = [["top", "Home"], ["how", "How it works"], ["checks", "Use cases"], ["products", "Products"]];
// The section under the middle of the screen, for the highlighted menu item.
function useSection() {
  const [here, setHere] = useState("top");
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setHere(e.target.id); }), { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return here;
}

export default function Landing({ data }) {
  const [set, setSet] = useState(0);
  const [area, setArea] = useState(1);
  const [prod, setProd] = useState(PRODUCTS[0].k);
  const [menu, setMenu] = useState(false);
  const here = useSection();
  const total = data.sets.reduce((t, s) => t + s.count, 0);
  const S = data.sets[set], A = S.areas[Math.min(area, S.areas.length - 1)];
  const close = () => setMenu(false);

  return (
    <div className="ag">
      <header className="ag-top">
        <div className="ag-wrap ag-top-in">
          <a href="#top" className="ag-logo"><Mark />FLOWIQ</a>
          <nav className={`ag-nav${menu ? " open" : ""}`} aria-label="Sections">
            {NAV.map(([id, label]) => <a key={id} href={`#${id}`} className={here === id ? "on" : ""} aria-current={here === id ? "true" : undefined} onClick={close}>{label}</a>)}
            <Link href="/login" className="ag-nav-in" onClick={close}>Log in</Link>
          </nav>
          <Link href="/login" className="ag-login">Log in</Link>
          <a href="#products" className="ag-btn sm">Explore Products<Arrow/></a>
          <button className="ag-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}><span /><span /></button>
        </div>
      </header>

      <main>
        <section className="ag-hero" id="top">
          <img className="ag-hero-bg" src="/agent/bg.webp" alt="" width={1376} height={768} fetchPriority="high" />
          <div className="ag-hero-in">
            <span className="ag-badge"><Ic n="spark" s={17} />FlowIQ Agent for Tally</span>
            <h1>Find the leaks in your books <em>before your auditor does.</em></h1>
            <p>{total} checks on your Tally books, every day. Nothing goes out without your yes.</p>
            <ol className="ag-loop" aria-label="What the agent does">{LOOP.map(([t, ic]) => <li key={t}><Ic n={ic} s={18} />{t}</li>)}</ol>
            <div className="ag-cta"><a href="#products" className="ag-btn">Choose a product <Arrow /></a><a href="#how" className="ag-link">See how it works <Arrow /></a></div>
          </div>
        </section>

        <div className="ag-tick" aria-hidden="true"><div>{[0, 1].map((k) => <ul key={k}>{data.sets.flatMap((x) => x.areas).map((a) => <li key={a.id + a.label}>{a.label}</li>)}</ul>)}</div></div>

        <section className="ag-show">
          <div className="ag-wrap ag-show-in">
            <p>In the books of {data.stats.companies} sample companies, the agent found <b>{data.stats.issues} issues</b> worth <b>{data.stats.atStake}</b>: overdue bills, duplicate bills from vendors, missing GST credit, credit limits crossed.</p>
            <div className="ag-show-shot"><Shot n="hero" w={1360} h={860} eager alt="The FlowIQ dashboard for a sample company: ₹5.48 crore at stake across 54 open issues, from Tally sync to approval" /></div>
          </div>
        </section>

        <section className="ag-how" id="how">
          <div className="ag-wrap">
            <h2>The agent does the checking. <em>Your team makes the call.</em></h2>
            <How />
          </div>
        </section>

        <section className="ag-why" id="why">
          <div className="ag-wrap">
            <h2>Not another chatbot. <em>Not another report.</em></h2>
            <p className="ag-why-p">An AI chat tool answers questions. Reports show balances. FlowIQ does the checking and the chasing, and you make the call.</p>
            <div className="ag-vs" role="table" aria-label="FlowIQ compared with AI chat tools and with reports and spreadsheets">
              <div className="ag-vs-h" role="row"><span role="columnheader" /><span role="columnheader"><Ic n="chat" s={18} />AI chat tools</span><span role="columnheader"><Ic n="table" s={18} />Reports and spreadsheets</span><span role="columnheader" className="us"><Mark />FlowIQ</span></div>
              {VS.map(([h, ai, rep, us]) => (
                <div className="ag-vs-r" role="row" key={h}>
                  <b role="rowheader">{h}</b>
                  <span role="cell" data-k="AI chat tools">{ai}</span>
                  <span role="cell" data-k="Reports and spreadsheets">{rep}</span>
                  <span role="cell" className="us"><Ic n="checkc" s={18} />{typeof us === "function" ? us(total) : us}</span>
                </div>
              ))}
            </div>
            <p className="ag-why-end">No exports, no spreadsheets, no chasing by hand. <b>You approve; FlowIQ does the rest.</b></p>
          </div>
        </section>

        <section className="ag-checks" id="checks">
          <div className="ag-wrap">
            <div className="ag-checks-head">
              <h2>{total} checks, <em>ready on day one.</em></h2>
              <div className="ag-seg" role="group" aria-label="Type of organisation">
                {data.sets.map((s, i) => <button key={s.id} aria-pressed={set === i} onClick={() => { setSet(i); setArea(0); }}>{s.label} <span>{s.count}</span></button>)}
              </div>
            </div>
            <div className="ag-areas" role="group" aria-label="Area">
              {S.areas.map((a, i) => <button key={a.id} aria-pressed={A.id === a.id} onClick={() => setArea(i)}>{a.label} <span>{a.checks.length}</span></button>)}
            </div>
            <dl className="ag-list" key={`${S.id}-${A.id}`}>
              {A.checks.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.how}</dd></div>)}
            </dl>
          </div>
        </section>

        <section className="ag-data" id="data">
          <div className="ag-wrap">
            <h2>Where your data goes, <em>step by step.</em></h2>
            <ul className="ag-cards five">{DATA.map(([h, d, ic]) => <li key={h}><Ic n={ic} s={22} /><h3>{h}</h3><p>{d}</p></li>)}</ul>
          </div>
        </section>

        <section className="ag-prods" id="products">
          <div className="ag-wrap">
            <div className="ag-prods-head">
              <h2>Pick the product <em>your team needs.</em></h2>
              <p>The agent works underneath. Each product puts what it finds in front of a different team. Sign in and you land straight on its dashboard.</p>
            </div>
            <div className="ag-tabs" role="group" aria-label="Product">
              {PRODUCTS.map((p) => <button key={p.k} aria-pressed={prod === p.k} aria-controls={`p-${p.k}`} onClick={() => setProd(p.k)}><Ic n={ICON[p.k]} s={18} />{p.name}</button>)}
            </div>
            <div className="ag-panel">
              {PRODUCTS.map((p) => (
                <article key={p.k} id={`p-${p.k}`} className={`ag-prod ag-${p.k}`} hidden={prod !== p.k}>
                  <div className="ag-prod-copy">
                    <h3><Ic n={ICON[p.k]} s={26} />{p.name}</h3>
                    <p>{p.lead}</p>
                    <ul>{p.caps.map(([h, d]) => <li key={h}><b>{h === "US client checks" ? `${data.usChecks} US client checks` : h}</b><span>{d}</span></li>)}</ul>
                    <Link href={login(p.k)} className="ag-btn">{p.cta} <Arrow /></Link>
                  </div>
                  <div className="ag-prod-shot"><Shot n={p.k} {...p.img} /></div>
                </article>
              ))}
            </div>
            {/* <p className="ag-note">Screens show the sample companies that come with each product.</p> */}
          </div>
        </section>

        <section className="ag-faq">
          <div className="ag-wrap ag-faq-in">
            <h2>Questions <em>people ask first.</em></h2>
            <div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
          </div>
        </section>

        <section className="ag-end">
          <div className="ag-wrap ag-end-in">
            <div><h2>Start with <em>your own team.</em></h2><p className="ag-end-p">You say yes. FlowIQ does the rest of the chasing.</p></div>
            <ul>{PRODUCTS.map((p) => <li key={p.k}><Link href={login(p.k)}><Ic n={ICON[p.k]} s={22} /><span>{p.name}</span><Arrow /></Link></li>)}</ul>
          </div>
        </section>
      </main>

      <footer className="ag-foot">
        <div className="ag-wrap ag-foot-in">
          <div className="ag-foot-brand">
            <span className="ag-logo"><Mark />FLOWIQ</span>
            <p>Reads your books. Acts only when you approve.</p>
          </div>
          {[["Legal", LEGAL]].map(([h, links]) => (
            <nav key={h} aria-label={h}><h3>{h}</h3><ul>{links.map(([l, u]) => <li key={l}>{u.startsWith("/") ? <Link href={u}>{l}</Link> : <a href={u} target="_blank" rel="noopener">{l}</a>}</li>)}</ul></nav>
          ))}
          <div><h3>Social</h3><ul className="ag-soc">{SOCIAL.map(([l, u, n]) => <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" aria-label={`FlowIQ on ${l}`} title={l}><Glyph n={n} /></a></li>)}</ul></div>
        </div>
        <div className="ag-wrap ag-foot-low">
          <span>Call or WhatsApp <a href={PHONE.tel}>{PHONE.label}</a></span>
          <Link href="/login">Sign in</Link>
        </div>
      </footer>
      <Reach />
    </div>
  );
}
