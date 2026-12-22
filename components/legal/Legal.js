// One FlowIQ policy page (/privacy, /terms, /refund): the text from lib/legal.js in the Agent page's light theme,
// with a link home, links between the three policies, and the Call and WhatsApp buttons.
import Link from "next/link";
import { POLICIES, UPDATED } from "@/lib/legal";
import { LEGAL, PHONE } from "@/lib/contact";
import Reach from "@/components/landing/Reach";
import "./legal.css";

// "Emailing **support@taxlegit.com** with ..." -> bold where the original is bold.
const rich = (t) => String(t).split("**").map((s, i) => (i % 2 ? <strong key={i}>{s}</strong> : s));
const block = ([kind, v], key) =>
  kind === "h3" ? <h3 key={key}>{v}</h3>
    : kind === "ul" ? <ul key={key}>{v.map((it, i) => <li key={i}>{Array.isArray(it) ? <>{it[0] && <><strong>{it[0]}</strong> </>}{rich(it[1])}</> : rich(it)}</li>)}</ul>
      : <p key={key}>{rich(v)}</p>;

export const policyMeta = (k) => ({ title: `${POLICIES[k].title} · FlowIQ`, description: POLICIES[k].description });

export default function Legal({ k }) {
  const P = POLICIES[k];
  return (
    <div className="lgl">
      <header className="lgl-top">
        <div className="lgl-wrap lgl-top-in">
          <Link href="/" className="lgl-logo"><i><img src="/agent/logo.webp" width="30" height="30" alt="" /></i>FLOWIQ</Link>
          <Link href="/" className="lgl-home">Back to home</Link>
        </div>
      </header>
      <main className="lgl-wrap lgl-main">
        <span className="lgl-eyebrow">LEGAL</span>
        <h1>{P.title}</h1>
        <p className="lgl-meta">Last updated: {P.updated || UPDATED}</p>
        <p className="lgl-intro">{P.intro}</p>
        {P.clauses.map((c) => (
          <section key={c.h} className="lgl-clause">
            <h2>{c.h}</h2>
            {c.body.map(block)}
          </section>
        ))}
      </main>
      <footer className="lgl-foot">
        <div className="lgl-wrap lgl-foot-in">
          <nav aria-label="Policies">{LEGAL.map(([l, u]) => <Link key={u} href={u} aria-current={u === `/${k}` ? "page" : undefined}>{l}</Link>)}</nav>
          <span>Call or WhatsApp <a href={PHONE.tel}>{PHONE.label}</a></span>
        </div>
      </footer>
      <Reach />
    </div>
  );
}
