"use client";
// The first screen of DPDP Execution, at /dpdp: the dashboard (/dpdp/dashboard and its pages) or a check of the
// user's own website (/dpdp/readiness). Addresses come from lib/routes.js; Back and Forward move between them.
import { useEffect, useState } from "react";
import { Ic } from "../fx/ui";
import { NAV } from "@/lib/dpdp/model";
import { DPDP_SITE, dpdpMode, dpdpPath, parsePath } from "@/lib/routes";
import { goTo } from "@/lib/useAddress";
import Dpdp from "./Dpdp";
import Site from "./Site";
import "./site.css";

const ADDR = { choose: "/dpdp", board: dpdpPath(NAV, "all"), site: DPDP_SITE };
const modeAt = (p) => { const at = parsePath(p); return at?.ws === "dpdp" ? dpdpMode(NAV, at.segs)?.mode || null : null; };

export default function DpdpHome(props) {
  const [mode, setMode] = useState(() => (typeof window === "undefined" ? null : modeAt(window.location.pathname)) || "choose");
  useEffect(() => {
    const on = () => { const m = modeAt(window.location.pathname); if (m) setMode(m); };
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  const first = props.user?.name && props.user.name !== "Demo" ? props.user.name.split(" ")[0] : "";
  const go = (m) => { goTo(ADDR[m]); setMode(m); window.scrollTo({ top: 0 }); };
  if (mode === "board") return <Dpdp {...props} />;
  if (mode === "site") return <Site {...props} onBack={() => go("choose")} />;
  return (
    <div className="fx dp ws-launch dpw-choose">
      <section className="ws-hero">
        <div className="ws-logo">FlowIQ</div>
        <div>
          <h1>DPDP Execution</h1>
          <p>Run your DPDP Act work in one place, or check your own website against it.</p>
        </div>
        <ul><li>Every item has an owner, a date and a proof</li><li>A checklist made from your own web pages</li><li>Download it as a PDF and share it</li></ul>
      </section>
      <section className="ws-pick">
        <div><h2>{first ? `Welcome, ${first}. ` : ""}What would you like to open?</h2></div>
        <div className="dpw-two">
          <button className="dpw-opt" onClick={() => go("board")}>
            <span className="ws-ic"><Ic n="checkc" s={20} /></span><b>DPDP Dashboard</b>
            <span>Notices, consent, requests, breach drill and proof, with the sample companies.</span>
            <em>Open dashboard<Ic n="right" s={16} /></em>
          </button>
          <button className="dpw-opt" onClick={() => go("site")}>
            <span className="ws-ic"><Ic n="search" s={20} /></span><b>Website DPDP Readiness Assessment</b>
            <span>Enter your website address and get a DPDP checklist made for it, as a PDF.</span>
            <em>Check my website<Ic n="right" s={16} /></em>
          </button>
        </div>
        <button className="fx-btn dpw-back" onClick={props.onSwitch}><Ic n="layers" s={15} />Switch product</button>
      </section>
    </div>
  );
}
