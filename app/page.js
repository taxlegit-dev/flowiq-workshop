"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { COMPANIES } from "@/lib/companies";
import { inr } from "@/lib/engine";
import "./login.css";

const AT_STAKE = inr(COMPANIES.reduce((t, c) => t + c.atStake, 0));
const ISSUES = COMPANIES.reduce((t, c) => t + c.findings, 0);
const USE_CASES = Math.max(...COMPANIES.map((c) => c.useCases));

const PATHS = {
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18h2" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  building: <><path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V21M15 9h3.5A1.5 1.5 0 0 1 20 10.5V21M3 21h18M8.5 7h3M8.5 11h3M8.5 15h3" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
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

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem("flowiq:user") || "null"); if (s?.token && s?.id) setSaved(s); } catch {}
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
      router.push("/dashboard");
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  const initials = saved?.name ? saved.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() : "";

  return (
    <main className="lg">
      <section className="lg-side" aria-label="About FlowIQ Automation">
        <div className="lg-logo"><i aria-hidden="true" />FlowIQ <small>Workshop</small></div>
        <div className="lg-copy">
          <h1>Welcome to FlowIQ Automation</h1>
          <p>Every rupee at risk, found and fixed in one click.</p>
        </div>
        <div className="lg-facts">
          <ul className="lg-stats">
            <li><b>{USE_CASES}</b><span>Use cases</span></li>
            <li><b>{COMPANIES.length}</b><span>Companies</span></li>
            <li><b>{ISSUES}</b><span>Issues found</span></li>
            <li><b title={AT_STAKE}>{AT_STAKE}</b><span>At stake</span></li>
          </ul>
          <ul className="lg-trust">
            <li><Svg n="check" />Every figure comes from the books</li>
            <li><Svg n="check" />Your sandbox lives in your own browser</li>
            <li><Svg n="check" />Nothing is sent without your approval</li>
          </ul>
        </div>
      </section>

      <section className="lg-main">
        <div className="lg-card">
          <div className="lg-head">
            <h2>Start your sandbox</h2>
            <p>Your own copy of a sample company&rsquo;s books.</p>
          </div>

          {saved && <>
            <button type="button" className="lg-back" onClick={() => router.push("/dashboard")}>
              <span className="av" aria-hidden="true">{initials || "·"}</span>
              <span><b>Continue as {saved.name}</b><span>Pick up where you left off</span></span>
              <Svg n="arrow" />
            </button>
            <div className="lg-or">or start a new sandbox</div>
          </>}

          <form className="lg-form" onSubmit={submit} aria-busy={busy}>
            <div className="lg-f"><label htmlFor="n">Full name</label>
              <div className="lg-in"><Svg n="user" /><input id="n" required value={f.name} onChange={set("name")} autoComplete="name" placeholder="Priya Sharma" /></div></div>
            <div className="lg-f"><label htmlFor="e">Email</label>
              <div className="lg-in"><Svg n="mail" /><input id="e" required type="email" value={f.email} onChange={set("email")} autoComplete="email" placeholder="you@company.com" /></div></div>
            <div className="lg-row">
              <div className="lg-f"><label htmlFor="m">Mobile</label>
                <div className="lg-in"><Svg n="phone" /><input id="m" required type="tel" inputMode="tel" value={f.mobile} onChange={set("mobile")} autoComplete="tel" placeholder="98765 43210" /></div></div>
              <div className="lg-f"><label htmlFor="c">Company <em>Optional</em></label>
                <div className="lg-in"><Svg n="building" /><input id="c" value={f.company} onChange={set("company")} autoComplete="organization" placeholder="Your firm" /></div></div>
            </div>
            <label className="lg-consent"><input type="checkbox" checked={f.consent} onChange={set("consent")} /> I agree to receive workshop emails from FlowIQ at this address.</label>
            {err && <div className="lg-err" role="alert"><Svg n="alert" s={16} />{err}</div>}
            <button className="lg-btn" disabled={busy}>
              {busy ? <><span className="lg-spin" aria-hidden="true" />Setting up…</> : <>Open my dashboard <Svg n="arrow" /></>}
            </button>
            <p className="lg-note">Takes a few seconds. No password needed.</p>
          </form>
        </div>
      </section>
    </main>
  );
}
