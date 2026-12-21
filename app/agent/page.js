// FlowIQ Agent landing page. Figures are read from the same data the dashboard uses, on the server,
// so only the numbers, names and check descriptions reach the browser.
import catalogue from "@/lib/companies/catalogue.json";
import society from "@/lib/companies/aravali.json";
import us from "@/lib/us/alderbrook.json";
import seed from "@/lib/seed.json";
import kaveri from "@/lib/companies/books/kaveri.json";
import vardhan from "@/lib/companies/books/vardhan.json";
import dpdpCos from "@/lib/dpdp/companies.json";
import { fresh, plainName, queue as dpdpQueue } from "@/lib/dpdp/model";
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

// What each product preview shows, for the company that product opens on.
const CHECK_LABEL = {
  trial_balance_dr_equals_cr: "Trial balance: debits equal credits",
  billwise_receivables_tie_to_control: "Customer bills agree with the ledger",
  billwise_payables_tie_to_control: "Supplier bills agree with the ledger",
  no_future_dated_vouchers: "No vouchers dated in the future",
  party_ledgers_missing_gstin: "GSTIN present on party ledgers",
};
function previews() {
  const kv = kaveri.fin, vd = vardhan.fin.by_period.YTD, co = (k) => companyMeta(k).name;
  const mon = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short" }).slice(0, 3);
  const o = dpdpCos[0], tasks = dpdpQueue(fresh(o), o), dues = society.ageing.filter((b) => b.amount > 0);
  const found = (uc) => us.findings.filter((f) => f.uc === uc).length;
  return {
    bi: {
      co: co("kaveri"), total: inr(kv.by_period.YTD.pl.revenue), gm: `${kv.by_period.YTD.kpi.gross_margin.toFixed(1)}%`,
      months: kv.months.map((m) => { const v = kv.by_period[`M:${m}`].pl.revenue; return { label: mon(m), v, amount: inr(v), part: kv.books_date.startsWith(m) }; }),
    },
    dpdp: { co: plainName(o), count: tasks.length, rows: tasks.slice(0, 5).map((t) => ({ title: t.title, own: t.own, act: t.act })) },
    aoa: {
      co: "Aravali Heights AOA", total: inr(dues.reduce((t, b) => t + b.amount, 0)), old: Math.round((dues.find((b) => b.bucket === "180+").amount / dues.reduce((t, b) => t + b.amount, 0)) * 100),
      rows: dues.map((b) => ({ label: b.bucket.replace("-", "\u2013"), v: b.amount, amount: inr(b.amount) })),
    },
    vcfo: { co: co("vardhan"), cash: inr(vd.kpi.cash_bank), wc: inr(vd.kpi.nwc), ebitda: `${vd.pl.ebitda_margin.toFixed(1)}%`, dio: vd.kpi.dio, dso: vd.kpi.dso, dpo: vd.kpi.dpo, ccc: vd.kpi.ccc },
    cpa: { co: us.name, count: us.findings.length, rows: ["UC1", "UC4", "UC6", "UC17", "UC27", "UC33"].map((k) => ({ name: us.checks[k].n, tested: us.tested[k], found: found(k) })) },
    audit: {
      co: co("vardhan"), vouchers: seed.sync.vouchers.toLocaleString("en-IN"),
      rows: Object.entries(CHECK_LABEL).map(([k, label]) => ({ label, ok: seed.health_checks.find((h) => h.check === k).status === "PASS" })),
    },
  };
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
    previews: previews(),
    samples: Object.fromEntries(Object.entries(PRODUCTS).map(([k, p]) => [k, p.cos.map(shortName)])),
  };
  return <Landing data={data} />;
}
