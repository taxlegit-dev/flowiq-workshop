// Talks to the Contacts sheet's Apps Script (server only): counts assessments, keeps one row for each, and stores the PDF in Drive.
import { REQS, asText } from "./requirements.js";

export class SheetError extends Error {}
const OLD = "The assessment sheet is not set up yet. Publish the new apps-script/Code.gs (see README).";

async function call(body) {
  const url = process.env.CONTACTS_WEBHOOK_URL; if (!url) throw new SheetError(OLD);
  let j = {};
  try {
    const r = await fetch(url, { method: "POST", redirect: "follow", signal: AbortSignal.timeout(50000), headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: process.env.CONTACTS_WEBHOOK_SECRET || "", ...body }) });
    j = await r.json();
  } catch (e) { console.error("dpdp-site sheet", e?.name, e?.message); throw new SheetError("We could not reach the assessment sheet. Please try again."); }
  if (j.ok) return j;
  if (j.error === "limit") throw new SheetError(`You have used all ${j.limit} assessments for today. Please come back tomorrow.`);
  if (j.error === "consent") throw new SheetError("Please tick the consent box to continue.");
  console.error("dpdp-site sheet", j.error);
  throw new SheetError(j.error === "bad email" ? OLD : "We could not save to the assessment sheet. Please try again.");
}
const who = (u) => ({ id: u.id, name: u.name, email: u.email });
export const begin = (u, id, url, consent) => call({ kind: "dpdp-start", id, user: who(u), url, consent });
export const fail = (u, id, note) => call({ kind: "dpdp-fail", id, user: who(u), note }).catch(() => {});

// A sheet cell holds 50,000 characters, so the list of pages goes first if a record is ever too long.
export function cell(r) {
  const full = JSON.stringify(r); if (full.length < 49000) return full;
  const less = JSON.stringify({ ...r, read: r.read.length, gaps: r.gaps.length }); return less.length < 49000 ? less : JSON.stringify({ v: r.v, url: r.url, at: r.at, sum: r.sum, items: r.items.map((i) => [i.id, i.st, i.ans || ""]) });
}
export const keep = (u, r, pdf, name) => call({
  kind: "dpdp-save", id: r.id, user: who(u), url: r.url, business: r.profile.name, sector: r.profile.sector, score: r.sum.score, met: r.sum.met, partial: r.sum.partial, missing: r.sum.missing, confirm: r.sum.confirm, na: r.sum.na,
  status: r.sum.confirm ? "Waiting for answers" : "Completed", answered: r.items.filter((i) => i.ans).length, checklist: asText(r), data: cell(r), pages: r.read.length, model: r.ai.model, usd: r.ai.usd, of: REQS.length, pdf: pdf.toString("base64"), pdfName: name,
});
