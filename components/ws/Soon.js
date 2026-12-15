"use client";
// A page that is in the plan but not built yet. It says so plainly and shows no figures.
import { Ic } from "../fx/ui";

export default function Soon({ item, onBack, backLabel }) {
  return (
    <section className="fx-card ws-soon">
      <span className="ws-ic"><Ic n={item.icon} s={22} /></span>
      <h2>{item.label} is coming next</h2>
      <p>{item.soon}</p>
      <button className="fx-btn" onClick={onBack}>Back to {backLabel}</button>
    </section>
  );
}
