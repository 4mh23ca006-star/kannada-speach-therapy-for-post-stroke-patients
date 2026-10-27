import { jsPDF } from "jspdf";
import { format } from "date-fns";
import { buildAssessmentMessage, categoryLabel } from "@/lib/assessmentTemplates";

export interface PdfAssessmentRow {
  title: string;
  category: string;
  score: number | null;
  max_score: number | null;
  severity: string | null;
  notes: string | null;
  created_at: string;
}

export interface PdfPatient {
  name: string;
  email?: string | null;
  condition?: string | null;
}

/**
 * One-click clinical summary PDF. Rendered in English so the built-in PDF fonts
 * stay legible when the report is printed or emailed to another clinician.
 */
export function exportAssessmentsPdf(
  patient: PdfPatient,
  rows: PdfAssessmentRow[],
  therapistName?: string | null
) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxW = pageW - margin * 2;
  let y = margin;

  const newPageIfNeeded = (needed: number) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const text = (
    value: string,
    size: number,
    style: "normal" | "bold" = "normal",
    color: [number, number, number] = [30, 30, 30]
  ) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(value, maxW);
    newPageIfNeeded(lines.length * (size + 4));
    doc.text(lines, margin, y);
    y += lines.length * (size + 4);
  };

  // Header
  doc.setFillColor(24, 58, 92);
  doc.rect(0, 0, pageW, 78, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text("Clinical Assessment Summary", margin, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Speech & Language Therapy Portal", margin, 60);
  y = 110;

  text(patient.name, 14, "bold");
  const meta = [
    patient.email ? `Email: ${patient.email}` : null,
    patient.condition ? `Condition: ${patient.condition}` : null,
    therapistName ? `Clinician: ${therapistName}` : null,
    `Generated: ${format(new Date(), "MMM d, yyyy HH:mm")}`,
    `Assessments: ${rows.length}`,
  ]
    .filter(Boolean)
    .join("  |  ");
  text(meta, 9, "normal", [110, 110, 110]);
  y += 8;

  doc.setDrawColor(210, 216, 224);
  doc.line(margin, y, pageW - margin, y);
  y += 18;

  if (rows.length === 0) {
    text("No assessments recorded yet.", 11);
  }

  rows.forEach((r, i) => {
    newPageIfNeeded(120);
    text(`${i + 1}. ${r.title}`, 12, "bold");
    text(
      `${categoryLabel(r.category, "en")}  ·  ${
        r.score !== null ? `Score ${r.score}${r.max_score ? ` / ${r.max_score}` : ""}` : "No score"
      }  ·  ${r.severity ?? "—"}  ·  ${format(new Date(r.created_at), "MMM d, yyyy")}`,
      9,
      "normal",
      [110, 110, 110]
    );
    if (r.notes) {
      y += 2;
      text(`Notes: ${r.notes}`, 10);
    }
    const msg = buildAssessmentMessage({
      title: r.title,
      category: r.category,
      severity: r.severity,
      score: r.score,
      maxScore: r.max_score,
    });
    y += 2;
    text("Recommended next steps:", 10, "bold");
    msg.nextSteps.forEach((s) => text(`•  ${s.en}`, 10));
    y += 12;
  });

  // Footer on each page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 140);
    doc.text(
      `${patient.name} — clinical assessment summary — page ${p} of ${pages}`,
      margin,
      pageH - 24
    );
  }

  const safe = patient.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  doc.save(`assessments-${safe}-${format(new Date(), "yyyy-MM-dd")}.pdf`);
}
