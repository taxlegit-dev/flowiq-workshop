// The short introduction each product shows beside the sign-in form (/login?product=<address name>).
// Plain words, nothing that is not in the product today. Keyed as lib/workspaces.js PRODUCTS.
export const INTRO = {
  vcfo: {
    h: "Your daily finance desk,", em: "from your Tally books.",
    p: "Cash, receivables, payables and statements in one place. Every red flag comes with the amount involved and a fix you approve.",
    points: ["Cash position and a 13-week forecast", "Overdue customers, supplier payments and GST credit checked daily", "Statements and MIS reports, ready each morning"], stats: true,
  },
  bi: {
    h: "See what drives your profit,", em: "not just what it was.",
    p: "Performance, profitability and costs from the same Tally books, explained in plain words, with the opportunities they point to.",
    points: ["Margins by product, customer and month", "Cost and expense trends, with what moved them", "Opportunities to free up cash and protect margin"], stats: true,
  },
  dpdp: {
    h: "Get ready for the DPDP Act", em: "before 13 May 2027.",
    p: "FlowIQ finds the people in your books, shows what the law asks of you, sends notices and consent forms for your approval and keeps the proof.",
    points: ["People and personal data found in your Tally books", "Notices, consent forms and vendor agreements, approved before they go", "Rights requests, breach drill and one evidence file"],
  },
  aoa: {
    h: "Society accounts", em: "members can trust.",
    p: "Dues, funds, vendors and utilities for housing societies, checked from the society's own books.",
    points: ["Maintenance dues and defaulters followed up", "Funds and collections tracked against the books", "Vendor and utility bills checked before they are paid"],
  },
  cpa: {
    h: "One practice,", em: "every client in view.",
    p: "Work across many client organisations from one place: what is open, what needs review and what is signed off, client by client.",
    points: ["All clients and their open work in one list", "Close and bookkeeping checks for each client", "Review and sign-off, with notes kept"],
  },
  audit: {
    h: "Check your controls", em: "with evidence attached.",
    p: "Checks, evidence and control reviews across your entities, read from the books without changing them.",
    points: ["Ready-made checks across sales, purchases and payments", "Samples and evidence linked to each control", "Findings followed through to closure"], stats: true,
  },
};
