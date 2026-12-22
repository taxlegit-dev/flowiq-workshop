// The completed checklist as a PDF (server only), so the file in Drive, the download and the WhatsApp link are always the same document.
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { AREAS, REQ, STATUS, firstFixes, fixOf } from "./requirements.js";
import { OPEN_SANS, OPEN_SANS_BOLD } from "./fonts.js";

// The app's font (Open Sans), so the PDF reads like the screens.
const F = "OpenSans";
function useAppFont(d) {
  d.addFileToVFS("OpenSans-Regular.ttf", OPEN_SANS); d.addFont("OpenSans-Regular.ttf", F, "normal");
  d.addFileToVFS("OpenSans-Bold.ttf", OPEN_SANS_BOLD); d.addFont("OpenSans-Bold.ttf", F, "bold");
  d.setFont(F, "normal");
}

// Keep to Latin letters, so every character has a glyph in the embedded font.
const T = (s) => String(s ?? "").replace(/₹/g, "Rs ").replace(/[–—−]/g, "-").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, "...").replace(/→/g, "->").replace(/[•]/g, "-").replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, "");
const quoted = (q) => { const t = T(q).trim(); return t.length < q.length * 0.6 ? "Wording found on the page (in another script)" : `"${t}"`; };
const COL = { met: [17, 128, 79], partial: [133, 95, 0], missing: [185, 51, 32], confirm: [29, 79, 208], na: [91, 100, 120] };
const NAVY = [15, 30, 70], MUT = [91, 100, 120], INK = [15, 23, 42];
export const pdfName = (r) => `DPDP_Readiness_${r.host.replace(/[^a-z0-9]+/gi, "_")}_${r.at.slice(0, 10)}.pdf`;

export function buildPdf(r) {
  const d = new jsPDF({ unit: "pt", format: "a4" }); useAppFont(d); const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), M = 40, s = r.sum;
  const day = new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  let y = 0;
  const room = (n) => { if (y + n > H - 50) { d.addPage(); y = 48; } };
  const para = (t, { size = 10, col = INK, bold = false, gap = 6, w = W - 2 * M } = {}) => { d.setFont(F, bold ? "bold" : "normal"); d.setFontSize(size); for (const l of d.splitTextToSize(T(t), w)) { room(size * 1.4); d.setTextColor(...col); d.setFont(F, bold ? "bold" : "normal"); d.setFontSize(size); d.text(l, M, y); y += size * 1.4; } y += gap; };
  const h2 = (t) => { room(60); y += 10; para(t, { size: 13, bold: true, gap: 4 }); };

  d.setProperties({ title: `DPDP readiness - ${r.host}`, author: "FlowIQ" });
  d.setFillColor(...NAVY); d.rect(0, 0, W, 112, "F");
  d.setTextColor(167, 181, 216); d.setFontSize(10); d.text("FlowIQ Privacy", M, 34);
  d.setTextColor(255, 255, 255); d.setFont(F, "bold"); d.setFontSize(20); d.text("Website DPDP Readiness Checklist", M, 60);
  d.setFont(F, "normal"); d.setFontSize(10.5); d.setTextColor(223, 231, 255); d.text(T(d.splitTextToSize(T(`${r.profile.name} | ${r.host} | ${day}`), W - 2 * M)[0]), M, 84);
  y = 140;
  d.setFont(F, "bold"); d.setFontSize(34); d.setTextColor(...INK); d.text(`${s.score}%`, M, y + 18);
  d.setFont(F, "normal"); d.setFontSize(9.5); d.setTextColor(...MUT); d.text(`in place, of the ${s.applies} requirements that apply`, M, y + 34);
  ["met", "partial", "missing", "confirm"].forEach((k, i) => { const x = 250 + i * 78; d.setFont(F, "bold"); d.setFontSize(18); d.setTextColor(...COL[k]); d.text(String(s[k]), x, y + 12); d.setFont(F, "normal"); d.setFontSize(8.5); d.setTextColor(...MUT); d.text({ met: "In place", partial: "Partly", missing: "Missing", confirm: "To confirm" }[k], x, y + 27); });
  y += 64;
  if (r.profile.summary) para(r.profile.summary);
  if (r.profile.data.length) para(`Personal data seen: ${r.profile.data.join(", ")}.`, { col: MUT, size: 9.5, gap: 3 });
  if (r.facts.trackers.length) para(`Third-party tools found: ${r.facts.trackers.join(", ")}.`, { col: MUT, size: 9.5, gap: 3 });

  const top = firstFixes(r.items);
  if (top.length) { h2("Fix these first"); top.forEach((i, n) => { room(34); para(`${n + 1}. ${REQ[i.id].title}`, { bold: true, gap: 0 }); para(fixOf(i), { col: MUT, size: 9.5, gap: 5 }); }); }

  h2("Full checklist");
  AREAS.forEach((a) => {
    const rows = r.items.filter((i) => REQ[i.id].area === a); if (!rows.length) return;
    room(90);
    autoTable(d, {
      startY: y, margin: { left: M, right: M, top: 48, bottom: 50 }, theme: "grid", rowPageBreak: "avoid",
      head: [[T(a), "Status", "What we found and what to do"]],
      body: rows.map((i) => {
        const q = REQ[i.id], says = i.ans ? { yes: "You confirmed this is in place.", no: q.noIsNA ? "You told us this does not apply." : "You told us this is not in place.", unsure: "You were not sure. Please check this." }[i.ans] : i.find;
        const todo = i.st === "confirm" ? `Question: ${q.ask}` : i.st === "missing" || i.st === "partial" ? `To do: ${fixOf(i)}` : "";
        return [T(`${q.title}\n${q.ref.replace(/·/g, "|")}`), STATUS[i.st] + (i.ans ? "\n(your answer)" : ""), [T(says), i.quote && !i.ans ? `${quoted(i.quote)}\n${T(i.page)}` : "", T(todo)].filter(Boolean).join("\n")];
      }),
      styles: { font: F, fontSize: 8.5, cellPadding: 6, textColor: INK, lineColor: [226, 231, 240], lineWidth: 0.6, overflow: "linebreak", valign: "top" },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: "bold" }, columnStyles: { 0: { cellWidth: 155 }, 1: { cellWidth: 74, fontStyle: "bold" } },
      didParseCell: (c) => { if (c.section === "body" && c.column.index === 1) c.cell.styles.textColor = COL[rows[c.row.index].st]; },
    });
    y = d.lastAutoTable.finalY + 16;
  });

  h2("How this was checked");
  para(`We read ${r.read.length} page${r.read.length === 1 ? "" : "s"} of the website on ${day}. Pages behind a login were not read. Items a website cannot show were left for you to confirm, and your answers were not checked.`, { size: 9.5 });
  r.read.forEach((u) => para(`- ${u}`, { size: 8, col: MUT, gap: 0 }));
  if (r.gaps.length) { y += 8; para("Not read, or read only in part:", { size: 9.5, bold: true, gap: 2 }); r.gaps.forEach((u) => para(`- ${u}`, { size: 8, col: MUT, gap: 0 })); }
  y += 10; para("This checklist was prepared with the help of AI. It is a working guide, not legal advice or a certificate of compliance. Confirm it with a qualified adviser before you rely on it.", { size: 9, col: MUT });
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) { d.setPage(i); d.setFont(F, "normal"); d.setFontSize(8); d.setTextColor(...MUT); d.text(T(`${r.host} | FlowIQ Privacy`), M, H - 24); d.text(`Page ${i} of ${n}`, W - M, H - 24, { align: "right" }); }
  return Buffer.from(d.output("arraybuffer"));
}
