// FlowIQ Agent landing page. Figures are read from the same data the dashboard uses, on the server,
// so only the numbers, names and check descriptions reach the browser.
import catalogue from "@/lib/companies/catalogue.json";
import society from "@/lib/companies/aravali.json";
import us from "@/lib/us/alderbrook.json";
import seed from "@/lib/seed.json";
import { COMPANIES, companyMeta } from "@/lib/companies";
import { PRODUCTS } from "@/lib/workspaces";
import { inr } from "@/lib/engine";
import Landing from "@/components/landing/Landing";
import "./landing.css";

export const metadata = {
  title: "FlowIQ Agent · Every check on your books, every day",
  description: "FlowIQ connects to Tally, reads your books every day, finds what needs attention and acts only when you approve.",
};

const group = (ucs, areas) => areas
  .map(([id, label]) => ({ id, label, checks: ucs.filter((u) => u.area === id).map((u) => ({ name: u.short || u.name, how: u.method })) }))
  .filter((a) => a.checks.length);

// The largest finding for a few checks in the sample company's queue, exactly as the dashboard holds them.
function queue() {
  return ["UC1", "UC2", "UC6", "UC4"].map((uc) => {
    const f = seed.findings.filter((x) => x.uc === uc).sort((a, b) => b.amount - a.amount)[0];
    return f && { id: f.id, uc, party: f.party, action: f.label, why: f.why, amount: inr(f.amount), raw: f.amount, severity: f.severity };
  }).filter(Boolean);
}

export default function AgentPage() {
  const business = group(catalogue.ucs, catalogue.areas);
  const housing = group(society.ucs, society.areas);
  const n = (g) => g.reduce((t, a) => t + a.checks.length, 0);
  const shortName = (k) => companyMeta(k).name.replace(/\s*\((US|Housing Society)\)\s*/g, "").replace(/ (Pvt )?Ltd\.?$/, "");
  const data = {
    sets: [
      { id: "business", label: "Businesses on Tally", count: n(business), areas: business },
      { id: "housing", label: "Housing societies", count: n(housing), areas: housing },
    ],
    usChecks: Object.keys(us.checks).length,
    stats: {
      companies: COMPANIES.length,
      issues: COMPANIES.reduce((t, c) => t + c.findings, 0),
      atStake: inr(COMPANIES.reduce((t, c) => t + c.atStake, 0)),
    },
    sample: { name: seed.company, asOf: seed.asOf, vouchers: seed.source?.vouchers || seed.sync?.vouchers, queue: queue() },
    samples: Object.fromEntries(Object.entries(PRODUCTS).map(([k, p]) => [k, p.cos.map(shortName)])),
  };
  return <Landing data={data} />;
}
