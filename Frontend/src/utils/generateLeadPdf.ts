import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { NOT_DISCLOSED } from "./completionEngine";
import { CRS_SECTION_SCHEMAS } from "../config/crsQualificationSchema";

const LABEL_MAP: Record<string, string> = {};
for (const section of CRS_SECTION_SCHEMAS) {
  for (const field of section.fields) {
    if (field.options) {
      for (const opt of field.options) {
        LABEL_MAP[opt.value] = opt.label;
      }
    }
  }
}

const HOME_LOAN_LABELS: Record<string, string> = {
  yes: "Yes",
  no: "No",
  not_yet_decided: "Not yet decided",
};

export type LeadPdfExtra = {
  lead?: any;
  activities?: any[];
  sourceLabel?: string;
  statusLabel?: string;
};

function formatValue(field: any, value: any): string {
  if (value === NOT_DISCLOSED) return "Not Disclosed";
  if (value === null || value === undefined || value === "") return "";
  if (field.type === "yesno") return value ? "Yes" : "No";
  if (LABEL_MAP[value]) return LABEL_MAP[value];
  if (field.unit) return `${value} ${field.unit}`;
  return String(value);
}

function getLeadTypeLabel(values: Record<string, any>): string {
  const rt = values.requirementType;
  switch (rt) {
    case "buy": return "Buy";
    case "rent": return "Rent";
    case "lease": return "Lease";
    default: return "Lead";
  }
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && line.length + word.length + 1 > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function generateLeadPdf(values: Record<string, any>, extra?: LeadPdfExtra): void {
  const doc = new jsPDF();
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);

  const leadType = getLeadTypeLabel(values);
  const customerName = (values.fullName as string) || (extra?.lead?.name as string) || "Unknown";
  const filename = `${leadType}_${customerName.replace(/\s+/g, "_")}_${dateStr}.pdf`;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("MyMane CRM", 14, 22);

  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text("Lead Summary", 14, 32);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`, 14, 40);
  doc.text(`Lead Type: ${leadType}`, 14, 46);
  doc.text(`Customer: ${customerName}`, 14, 52);

  // ── Wizard sections ──
  let yPos = 62;

  for (const section of CRS_SECTION_SCHEMAS) {
    const rows: string[][] = [];
    for (const field of section.fields) {
      if (field.key === "postVisitFeedback") {
        if (values.visitStatus !== "completed") continue;
      }

      if (field.key === "cibilScore") {
        if (section.id === "budgetFinancial" && values.requirementType === "buy") {
          const homeLoanValue = values.homeLoanRequired;
          if (homeLoanValue != null && homeLoanValue !== "") {
            rows.push(["Home Loan Required", HOME_LOAN_LABELS[homeLoanValue] ?? homeLoanValue]);
          }
        }
        const homeLoanVal = values.homeLoanRequired;
        const showCibil = homeLoanVal === "yes" || homeLoanVal == null || homeLoanVal === "";
        if (!showCibil) continue;
      }
      const value = values[field.key];
      const formatted = formatValue(field, value);
      if (formatted !== "") {
        rows.push([field.label, formatted]);
      }
    }
    if (rows.length === 0) continue;

    yPos += 6;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(section.label, 14, yPos);
    yPos += 4;

    autoTable(doc, {
      startY: yPos,
      head: [["Field", "Value"]],
      body: rows,
      theme: "grid",
      headStyles: { fillColor: [247, 127, 0], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: "auto" } },
      margin: { left: 14 },
      tableWidth: 180,
    });

    yPos = (doc as any).lastAutoTable.finalY + 6;
  }

  // ── Activity Timeline ──
  const activities = Array.isArray(extra?.activities) ? extra.activities : [];
  if (activities.length > 0) {
    doc.addPage();
    yPos = 24;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Activity Timeline", 14, yPos);
    yPos += 4;

    const timeline = [...activities]
      .map((act) => {
        const d = new Date(act.timestamp);
        const ts = d.getTime() || 0;
        const time = d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        let text = act.action || act.description || "";
        text = text.replace(/^Completed follow-up for lead '[^']*': /, "");
        const by = act.userName ? ` (by ${act.userName})` : "";
        return { ts, time: `${time}${by}`, text };
      })
      .sort((a, b) => b.ts - a.ts);

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const leftMargin = 14;
    const rightMargin = 14;
    const col0W = 50;
    const col1W = pageW - leftMargin - rightMargin - col0W;
    const col0X = leftMargin;
    const col1X = leftMargin + col0W;
    const cellPad = 3;
    const lineH = 4.2;
    const whenMaxChars = 17;
    const actMaxChars = 40;

    const headerH = 6.5;
    const headerTop = yPos - 2;
    doc.setFillColor(54, 126, 193);
    doc.rect(leftMargin, headerTop, pageW - leftMargin - rightMargin, headerH, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("When", col0X + cellPad, headerTop + headerH - 1.8);
    doc.text("Activity", col1X + cellPad, headerTop + headerH - 1.8);
    doc.setFont("helvetica", "normal");
    yPos = headerTop + headerH + 4;

    doc.setTextColor(40, 40, 40);
    for (const entry of timeline) {
      const whenLines = wrapText(entry.time, whenMaxChars);
      const actLines = wrapText(entry.text, actMaxChars);
      const rowH = Math.max(whenLines.length, actLines.length) * lineH + cellPad * 2;

      if (yPos + rowH > pageH - 10) {
        doc.addPage();
        yPos = 20;
      }

      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.rect(leftMargin, yPos - 6, pageW - leftMargin - rightMargin, rowH, "S");

      const textY = yPos + cellPad;
      doc.setTextColor(90, 90, 90);
      whenLines.forEach((line, i) => doc.text(line, col0X + cellPad, textY + i * lineH));
      doc.setTextColor(30, 30, 30);
      actLines.forEach((line, i) => doc.text(line, col1X + cellPad, textY + i * lineH));

      yPos = yPos + rowH + 4;
    }
  }

  doc.save(filename);
}
