"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { COMPANIES, READY_CHECKS } from "@/lib/companies";
import { inr } from "@/lib/engine";
import { PRODUCTS, WORKSPACES, isStandalone, validPick } from "@/lib/workspaces";
import { productPath, safeNext, wsOf } from "@/lib/routes";
import { LEGAL } from "@/lib/contact";
import { INTRO } from "@/lib/intro";
import Reach from "@/components/landing/Reach";
import "./login.css";

const AT_STAKE = inr(COMPANIES.reduce((t, c) => t + c.atStake, 0));
const ISSUES = COMPANIES.reduce((t, c) => t + c.findings, 0);

// A product chosen on the FlowIQ Agent page (/) arrives as ?product=<address name> (cfo, bi, dpdp ...), and a page
// opened while signed out as &next=<its address>. After sign-in the product is saved as the user's product, the same
// record the product switch writes, and that product (or the page) opens.
const productName = (k) => PRODUCTS[k].name;
function rememberProduct(userId, ws) {
  if (!ws || !userId) return;
  try {
    const key = `flowiq:workspace:${userId}`, was = JSON.parse(localStorage.getItem(key) || "null");
    const role = isStandalone(ws) ? null : was?.ws === ws && WORKSPACES[ws].roles.includes(was.role) ? was.role : WORKSPACES[ws].roles[0];
    localStorage.setItem(key, JSON.stringify({ ...(was || {}), ws, role }));
  } catch {}
}
// Where to go after sign-in: the page asked for, the product chosen, else the product used last, else the product switch.
function destination(userId, product, next) {
  if (product) return safeNext(next, product) || productPath(product);
  try { const was = JSON.parse(localStorage.getItem(`flowiq:workspace:${userId}`) || "null"); if (validPick(was)) return productPath(was.ws); } catch {}
  return "/products";
}

const PATHS = {
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18h2" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  building: <><path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V21M15 9h3.5A1.5 1.5 0 0 1 20 10.5V21M3 21h18M8.5 7h3M8.5 11h3M8.5 15h3" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  back: <path d="M19 12H5m6 6-6-6 6-6" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" /></>,
};
const Svg = ({ n, s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[n]}</svg>
);

export default function Welcome() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", mobile: "", email: "", company: "", consent: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(null);
  const [product, setProduct] = useState(null);
  const [next, setNext] = useState(null);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem("flowiq:user") || "null"); if (s?.token && s?.id) setSaved(s); } catch {}
    const q = new URLSearchParams(window.location.search), k = wsOf(q.get("product"));
    if (k) { setProduct(k); setNext(q.get("next")); }
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not register.");
      localStorage.setItem("flowiq:user", JSON.stringify(j));
      rememberProduct(j.id, product);
      router.push(destination(j.id, product, next));
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  const pname = product ? productName(product) : "";
  const intro = product ? INTRO[product] : null;
  const initials = saved?.name ? saved.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() : "";

  return (
    <main className="lg-root">
      <section className={`lg-side${intro ? " lg-side-p" : ""}`} aria-label={intro ? `About ${pname}` : "About FlowIQ Automation"}>
        <img className="lg-art" src="/agent/bg.webp" alt="" width={1376} height={768} />
        <div className="lg-logo"><i><img src="/agent/logo.webp" width={30} height={30} alt="" /></i>FLOWIQ <small>Client access</small></div>
        {intro ? <>
          {/* A product: what it is, a look at its dashboard and four of its pages. */}
          <div className="lg-copy">
            <span className="lg-eyebrow">{pname}</span>
            <h1>{intro.h} <em>{intro.em}</em></h1>
            <p>{intro.p}</p>
          </div>
          <figure className="lg-shot"><img src={`/agent/${product}.webp`} width={intro.shot.w} height={intro.shot.h} alt={intro.shot.alt} fetchPriority="high" /></figure>
          <div className="lg-inside">
            <span className="lg-k">Inside the dashboard</span>
            <ul>{intro.inside.map(([h, d]) => <li key={h}><b>{h}</b><span>{d}</span></li>)}</ul>
            <p className="lg-ok"><Svg n="check" s={16} />Nothing changes or goes out without your approval</p>
          </div>
        </> : <>
          <div className="lg-copy">
            <h1>Find the leaks in your books <em>before your auditor does.</em></h1>
            <p>FlowIQ checks your Tally books, shows exactly where money is at risk, and lets you approve each fix in a single click.</p>
          </div>
          <div className="lg-facts">
            <ul className="lg-stats">
              <li><b>{READY_CHECKS}</b><span>Ready-made checks</span></li>
              <li><b>{COMPANIES.length}</b><span>Companies analysed</span></li>
              <li><b>{ISSUES}</b><span>Red flags caught</span></li>
              <li><b title={AT_STAKE}>{AT_STAKE}</b><span>Flagged for review</span></li>
            </ul>
            <ul className="lg-trust">
              {["Checks across sales, purchases and payments", "Every flagged entry shown with the amount involved", "You approve each fix; nothing changes without you"].map((t) => <li key={t}><Svg n="check" />{t}</li>)}
            </ul>
          </div>
        </>}
      </section>

      <section className="lg-main">
        <div className="lg-card">
          {product && <div className="lg-prod">
            <a href="/#products" className="lg-prod-back"><Svg n="back" s={16} />All products</a>
            <span className="lg-prod-pill">{pname}</span>
          </div>}
          <div className="lg-head">
            <h2>{product ? `Get access to ${pname}` : "Get your FlowIQ access"}</h2>
            <p>Tell us a little about you and we&rsquo;ll open {product ? `${pname} for you` : "your FlowIQ workspace"} right away.</p>
          </div>

          {saved && <>
            <button type="button" className="lg-back" onClick={() => { rememberProduct(saved.id, product); router.push(destination(saved.id, product, next)); }}>
              <span className="av" aria-hidden="true">{initials || "·"}</span>
              <span><b>Continue as {saved.name}</b><span>{product ? `Already have access? Open ${pname}` : "Already have access? Pick up where you left off"}</span></span>
              <Svg n="arrow" />
            </button>
            <div className="lg-or">or get access with new details</div>
          </>}

          <form className="lg-form" onSubmit={submit} aria-busy={busy}>
            <div className="lg-f"><label htmlFor="n">Name</label>
              <div className="lg-in"><Svg n="user" /><input id="n" required value={f.name} onChange={set("name")} autoComplete="name" placeholder="Your full name" /></div></div>
            <div className="lg-f"><label htmlFor="e">Email</label>
              <div className="lg-in"><Svg n="mail" /><input id="e" required type="email" value={f.email} onChange={set("email")} autoComplete="email" placeholder="you@company.com" /></div></div>
            <div className="lg-row">
              <div className="lg-f"><label htmlFor="m">Mobile</label>
                <div className="lg-in"><Svg n="phone" /><input id="m" required type="tel" inputMode="tel" value={f.mobile} onChange={set("mobile")} autoComplete="tel" placeholder="10-digit mobile" /></div></div>
              <div className="lg-f"><label htmlFor="c">Company <em>Optional</em></label>
                <div className="lg-in"><Svg n="building" /><input id="c" value={f.company} onChange={set("company")} autoComplete="organization" placeholder="Where you work" /></div></div>
            </div>
            <label className="lg-consent"><input type="checkbox" checked={f.consent} onChange={set("consent")} /> Send me product updates and follow-ups from FlowIQ on this email.</label>
            {err && <div className="lg-err" role="alert"><Svg n="alert" s={16} />{err}</div>}
            <button className="lg-btn" disabled={busy}>
              {busy ? <><span className="lg-spin" aria-hidden="true" />Opening your workspace…</> : <>{product ? `Open ${pname}` : "Open my FlowIQ workspace"} <Svg n="arrow" /></>}
            </button>
            <p className="lg-note">Takes a few seconds. No password needed.</p>
          </form>
          <nav className="lg-legal" aria-label="Policies">{LEGAL.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noopener">{l}</a>)}</nav>
        </div>
      </section>
      <Reach />
    </main>
  );
}
