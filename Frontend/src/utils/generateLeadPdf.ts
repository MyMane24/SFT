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

export function generateLeadPdf(values: Record<string, any>): void {
  const doc = new jsPDF();
  const leadType = getLeadTypeLabel(values);
  const customerName = (values.fullName as string) || "Unknown";

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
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

  doc.save(filename);
}
