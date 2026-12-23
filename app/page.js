// FlowIQ Agent landing page. Figures are read from the same data the dashboard uses, on the server,
// so only the numbers, names and check descriptions reach the browser. Pictures in public/agent are
// screenshots of the dashboard on its sample companies; take them again when those screens change.
import catalogue from "@/lib/companies/catalogue.json";
import society from "@/lib/companies/aravali.json";
import us from "@/lib/us/alderbrook.json";
import { COMPANIES } from "@/lib/companies";
import { inr } from "@/lib/engine";
import Landing from "@/components/landing/Landing";
import "@/components/landing/landing.css";

export const metadata = {
  title: "FlowIQ Agent · Every check on your books, every day",
  description: "FlowIQ connects to Tally, reads your books every day, finds what needs attention and acts only when you approve.",
};

const group = (ucs, areas) => areas
  .map(([id, label]) => ({ id, label, checks: ucs.filter((u) => u.area === id).map((u) => ({ name: u.short || u.name, how: u.method })) }))
  .filter((a) => a.checks.length);

export default function AgentPage() {
  const business = group(catalogue.ucs, catalogue.areas);
  const housing = group(society.ucs, society.areas);
  const n = (g) => g.reduce((t, a) => t + a.checks.length, 0);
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
  };
  return <Landing data={data} />;
}
