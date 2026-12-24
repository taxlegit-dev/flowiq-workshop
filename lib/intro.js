// What each product shows about itself: beside the sign-in form (/login?product=<address name>) and on the Agent page's
// product cards. Plain words, nothing that is not in the product today. Keyed as lib/workspaces.js PRODUCTS.
// inside: four pages of the dashboard, [name, what it shows]. shot: its screenshot in public/agent/<key>.webp.
export const INTRO = {
  vcfo: {
    h: "Your daily finance desk,", em: "from your Tally books.",
    p: "Cash, receivables, payables and statements in one place. Every red flag comes with the amount involved and a fix you approve.",
    inside: [["Financial health", "profitability, liquidity, solvency and risk"], ["Working capital", "receivables, payables, stock and the cash cycle"], ["Margins", "gross, EBITDA and net, with the statements behind them"], ["Cash flow", "where cash came from and where it went"]],
    shot: { w: 1080, h: 760, alt: "CFO Dashboard: executive summary with revenue, profit, margin and cash" },
  },
  bi: {
    h: "See what drives your profit,", em: "not just what it was.",
    p: "Performance, profitability and costs from the same Tally books, explained in plain words, with the opportunities they point to.",
    inside: [["Performance", "revenue, growth, returns and collections by month"], ["Profitability", "revenue to net profit, by Tally group"], ["Costs and expenses", "where the money goes, head by head"], ["Management insights", "what crossed your watch levels, and what to do"]],
    shot: { w: 1080, h: 620, alt: "Business Intelligence: revenue by month with growth and share of period" },
  },
  dpdp: {
    h: "Get ready for the DPDP Act", em: "before 13 May 2027.",
    p: "FlowIQ finds the people in your books, shows what the law asks of you, sends notices and consent forms for your approval and keeps the proof.",
    inside: [["Do next", "notices, consent, requests and the breach drill"], ["29 documents", "pre-filled for customers, vendors and employees"], ["Website check", "your pages against DPDP duties"], ["Tally scan", "finds personal data; the file is never uploaded"]],
    shot: { w: 1080, h: 800, alt: "DPDP Execution: the Do next list with owners and due dates" },
  },
  aoa: {
    h: "Society accounts", em: "members can trust.",
    p: "Dues, funds, vendors and utilities for housing societies, checked from the society's own books.",
    inside: [["Dues and collections", "ageing by flat, with MyGate and bank matched"], ["Vendors and contracts", "manpower and AMC against what was billed"], ["Utilities", "electricity, DG and water, bill by bill"], ["Funds and investments", "sinking fund and fixed deposits"]],
    shot: { w: 1080, h: 760, alt: "AOA and RWA: the society's position with the points that need attention" },
  },
  cpa: {
    h: "One practice,", em: "every client in view.",
    p: "Work across many client organisations from one place: what is open, what needs review and what is signed off, client by client.",
    inside: [["Client overview", "statements, cash flow and working capital"], ["US client checks", "from sales tax and 1099s to fraud controls"], ["My work", "prepared by one person, approved by another"], ["Reports", "client-ready, from the same figures"]],
    shot: { w: 1080, h: 760, alt: "CPA and Advisory: a US client's overview against budget" },
  },
  audit: {
    h: "Check your controls", em: "with evidence attached.",
    p: "Checks, evidence and control reviews across your entities, read from the books without changing them.",
    inside: [["Checks by process", "each area with the money at stake"], ["Data sources", "what was read, and from where"], ["Sync status", "when it was read, and whether it tied out"], ["Read-only role", "auditors see everything and approve nothing"]],
    shot: { w: 1080, h: 800, alt: "Internal Audit: money at stake by area and approvals by severity" },
  },
};
