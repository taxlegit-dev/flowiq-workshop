"use client";
// Choose a product and, where the product has roles, a role. Shown on the first visit and from "Switch product".
import { useState } from "react";
import { PRODUCTS, ROLES, isStandalone } from "@/lib/workspaces";
import { companyMeta } from "@/lib/companies";
import { Ic } from "../fx/ui";

const ICON = { vcfo: "wallet", bi: "pulse", aoa: "building", cpa: "users", audit: "shield", dpdp: "checkc" };

export default function Launcher({ current, userName, onOpen, onClose }) {
  const [ws, setWs] = useState(current?.ws || "vcfo");
  const [role, setRole] = useState(current?.role || PRODUCTS[current?.ws]?.roles?.[0] || "owner");
  const W = PRODUCTS[ws], noRoles = isStandalone(ws);
  const pick = (k) => { setWs(k); if (!isStandalone(k) && !PRODUCTS[k].roles.includes(role)) setRole(PRODUCTS[k].roles[0]); };
  return (
    <div className="fx ws-launch">
      <section className="ws-hero">
        <div className="ws-logo">FlowIQ</div>
        <div>
          <h1>Your finance team&rsquo;s private workspace</h1>
          <p>Connects to Tally, finds what needs attention, and acts only when you approve.</p>
        </div>
        <ul><li>Every figure comes from the books</li><li>Each role sees only the pages it needs</li><li>Nothing is sent without approval</li></ul>
      </section>
      <section className="ws-pick">
        <div><h2>{userName && userName !== "Demo" ? `Welcome, ${userName.split(" ")[0]}. ` : ""}Choose a product</h2></div>
        <div className="ws-grid" role="group" aria-label="Product">
          {Object.entries(PRODUCTS).map(([k, w]) => (
            <button key={k} className="ws-card" aria-pressed={ws === k} onClick={() => pick(k)}>
              <span className="ws-ic"><Ic n={ICON[k]} s={18} /></span><b>{w.name}</b><span>{w.line}</span>
              <small>{w.cos.length === 1 ? companyMeta(w.cos[0]).name : `${w.cos.length} ${k === "cpa" ? "clients" : k === "audit" ? "entities" : "companies"}`}</small>
            </button>
          ))}
        </div>
        {!noRoles && <div>
          <h3>Open as</h3>
          <div className="ws-roles" role="group" aria-label="Role">
            {W.roles.map((r) => <button key={r} aria-pressed={role === r} onClick={() => setRole(r)}>{ROLES[r].name}</button>)}
          </div>
          <p className="fx-hint">{ROLES[role].can}.</p>
        </div>}
        <div className="ws-go">
          <button className="fx-btn pri" onClick={() => onOpen(ws, noRoles ? null : role)}>Open {W.name}</button>
          {current && <button className="fx-btn" onClick={onClose}>Cancel</button>}
        </div>
      </section>
    </div>
  );
}
