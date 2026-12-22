import { randomUUID } from "crypto";
import { seal, unseal, verify } from "@/lib/session";
import { answer, cleanUrl } from "@/lib/dpdp/site/requirements";
import { SiteError, crawl } from "@/lib/dpdp/site/crawl";
import { AiError, analyse } from "@/lib/dpdp/site/analyse";
import { buildPdf, pdfName } from "@/lib/dpdp/site/pdf";
import { SheetError, begin, fail, keep } from "@/lib/dpdp/site/sheet";

export const runtime = "nodejs";
export const maxDuration = 300;

const bad = (error, status = 400) => Response.json({ error }, { status });
const friendly = (e) => (e instanceof SiteError || e instanceof AiError || e instanceof SheetError ? e.message : "Something went wrong. Please try again.");

// Builds the PDF and saves everything. If the sheet cannot be reached the user still gets the result, and can save it again.
async function store(u, r) {
  try { const j = await keep(u, r, buildPdf(r), pdfName(r)); return { ...seal(r), pdfUrl: j.pdfUrl || "", open: !!j.shared, saved: true }; } catch (e) { console.error("dpdp-site store", e?.message); return { ...seal(r), pdfUrl: "", open: false, saved: false, note: friendly(e) }; }
}

// { token, do: "check", url, consent }        -> progress lines, then the result (one JSON object on each line)
// { token, do: "answers", text, sig, answers } -> the updated result
// { token, do: "pdf", text, sig }              -> the PDF file
export async function POST(req) {
  let b, u; try { b = await req.json(); u = verify(b.token); } catch { return bad("Something went wrong. Please try again."); }
  if (!u?.id || !u.email) return bad("Your session has ended. Please register again.", 401);
  try {
    if (b.do === "answers" || b.do === "pdf") {
      const r = unseal(b); if (!r || r.user !== u.id) return bad("This assessment could not be opened. Please run it again.", 403);
      if (b.do === "pdf") return new Response(buildPdf(r), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${pdfName(r)}"`, "Cache-Control": "no-store" } });
      return Response.json(await store(u, answer(r, b.answers)));
    }
    if (b.do !== "check") return bad("Unknown request.");
    let url; try { url = cleanUrl(b.url); } catch (e) { return bad(e.message); }
    const id = randomUUID();
    try { await begin(u, id, url, b.consent === true); } catch (e) { return bad(friendly(e), 429); }

    const enc = new TextEncoder();
    return new Response(new ReadableStream({
      async start(c) {
        const tell = (x) => { try { c.enqueue(enc.encode(`${JSON.stringify(x)}\n`)); } catch {} };   // the user may have closed the page; the result is still saved
        const beat = setInterval(() => tell({}), 10000);
        try {
          tell({ step: "read", pages: 0 });
          const site = await crawl(url, { onPage: (pages) => tell({ step: "read", pages }) });
          tell({ step: "assess", pages: site.pages.length });
          const r = { id, user: u.id, at: new Date().toISOString(), ...(await analyse(site)) };
          tell({ step: "save" });
          tell({ done: await store(u, r) });
        } catch (e) {
          if (friendly(e) !== e.message) console.error("dpdp-site", e);
          await fail(u, id, friendly(e)); tell({ error: friendly(e) });
        } finally { clearInterval(beat); try { c.close(); } catch {} }
      },
    }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } });
  } catch (e) { console.error("dpdp-site", e); return bad("Something went wrong. Please try again.", 500); }
}
