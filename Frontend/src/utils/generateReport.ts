import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

// ── Luxury Palette ──
const NAVY = [20, 27, 45] as const;
const GOLD = [191, 155, 81] as const;
const GOLD_LIGHT = [245, 238, 220] as const;
const CHARCOAL = [45, 45, 55] as const;
const CREAM = [252, 250, 245] as const;
const WARM_GRAY = [140, 135, 128] as const;
const SOFT_WHITE = [248, 246, 241] as const;
const EMERALD_DARK = [34, 85, 51] as const;
const BURGUNDY = [120, 30, 45] as const;

export interface ReportData {
  period: "today" | "weekly" | "monthly";
  leads: any[];
  siteVisits: any[];
}

function getDateRange(period: "today" | "weekly" | "monthly") {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (period === "today") {
    return { start, end: new Date(now), label: `Today — ${formatDate(now)}` };
  }
  if (period === "weekly") {
    const day = now.getDay();
    start.setDate(now.getDate() - day);
    return { start, end: new Date(now), label: `This Week — ${formatDate(start)} to ${formatDate(now)}` };
  }
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return { start: startOfMonth, end: new Date(now), label: `This Month — ${formatDate(startOfMonth)} to ${formatDate(now)}` };
}

function formatDate(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
}

function formatDateShort(d: string | Date) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function isInRange(dateStr: string | Date | null, start: Date, end: Date): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return d >= start && d <= end;
}

function drawGoldLine(doc: jsPDF, y: number, margin: number, width: number) {
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.3);
  doc.line(margin, y, width - margin, y);
}

function drawDecorativeBar(doc: jsPDF, y: number, pageWidth: number) {
  const centerX = pageWidth / 2;
  doc.setFillColor(...GOLD);
  doc.circle(centerX - 20, y, 0.8, "F");
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.2);
  doc.line(centerX - 18, y, centerX - 6, y);
  doc.setFillColor(...GOLD);
  doc.rect(centerX - 5, y - 0.6, 10, 1.2, "F");
  doc.setDrawColor(...GOLD);
  doc.line(centerX + 6, y, centerX + 18, y);
  doc.setFillColor(...GOLD);
  doc.circle(centerX + 20, y, 0.8, "F");
}

function drawSectionHeader(doc: jsPDF, y: number, title: string, count: number, pageWidth: number, accent: readonly [number, number, number] = GOLD): number {
  if (y > 250) { doc.addPage(); y = 25; }

  // Gold accent bar
  doc.setFillColor(...accent);
  doc.rect(18, y, 2, 12, "F");

  // Section title
  doc.setTextColor(...NAVY);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`${title}`, 24, y + 5);

  // Count badge
  const titleWidth = doc.getTextWidth(title);
  doc.setFillColor(...GOLD_LIGHT);
  doc.roundedRect(26 + titleWidth + 2, y - 0.5, doc.getTextWidth(`  ${count}  `) + 4, 8, 2, 2, "F");
  doc.setFontSize(9);
  doc.setTextColor(...GOLD);
  doc.text(`${count}`, 28 + titleWidth + 4, y + 5);

  // Subtle underline
  doc.setDrawColor(...GOLD_LIGHT);
  doc.setLineWidth(0.15);
  doc.line(18, y + 14, pageWidth - 18, y + 14);

  return y + 18;
}

function drawSummaryCard(doc: jsPDF, y: number, pageWidth: number, items: { label: string; value: number; color: readonly [number, number, number] }[]) {
  const cardWidth = pageWidth - 36;
  const cardHeight = 32;
  const cardX = 18;

  // Card background with shadow effect
  doc.setFillColor(230, 228, 222);
  doc.roundedRect(cardX + 1, y + 1, cardWidth, cardHeight, 4, 4, "F");
  doc.setFillColor(...SOFT_WHITE);
  doc.roundedRect(cardX, y, cardWidth, cardHeight, 4, 4, "F");

  // Gold top border
  doc.setFillColor(...GOLD);
  doc.rect(cardX, y, cardWidth, 1.2, "F");

  // Title
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...GOLD);
  doc.text("OVERVIEW", cardX + 8, y + 8);

  // Divider
  doc.setDrawColor(...GOLD_LIGHT);
  doc.setLineWidth(0.1);
  doc.line(cardX + 8, y + 10.5, cardX + cardWidth - 8, y + 10.5);

  // Stats
  const statWidth = (cardWidth - 16) / items.length;
  items.forEach((item, i) => {
    const sx = cardX + 8 + i * statWidth;

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...item.color);
    doc.text(String(item.value), sx, y + 20);

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...WARM_GRAY);
    doc.text(item.label.toUpperCase(), sx, y + 25);

    // Vertical separator
    if (i < items.length - 1) {
      doc.setDrawColor(220, 218, 212);
      doc.setLineWidth(0.1);
      doc.line(sx + statWidth - 4, y + 14, sx + statWidth - 4, y + 28);
    }
  });

  return y + cardHeight + 6;
}

// Adds a clickable link over the lead-name cell (column 1) that opens the lead profile.
function linkLeadNames(doc: jsPDF, baseUrl: string, getLeadId: (rowIndex: number) => number | null | undefined) {
  return {
    didParseCell: (data: any) => {
      if (data.section !== "body" || data.column.index !== 1) return;
      if (data.cell.styles) data.cell.styles.textColor = [37, 99, 235];
    },
    didDrawCell: (data: any) => {
      if (data.section !== "body" || data.column.index !== 1) return;
      const leadId = getLeadId(data.row.index);
      if (!leadId || !baseUrl) return;
      const { x, y, width, height } = data.cell;
      doc.link(x, y, width, height, { url: `${baseUrl}/lead/${leadId}` });
    },
  };
}

export async function generateReport(data: ReportData) {
  const { period, leads, siteVisits } = data;
  const { start, end, label } = getDateRange(period);

  const filteredLeads = leads.filter((l) => isInRange(l.createdAt, start, end));
  const followUpLeads = leads.filter((l) => isInRange(l.followUpDate, start, end));
  const scheduledVisits = siteVisits.filter((v) => isInRange(v.scheduledAt, start, end));
  const completedVisits = siteVisits.filter((v) => v.status === "Completed" && isInRange(v.completedAt || v.scheduledAt, start, end));

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 0;

  // ══════════════════════════════════════════════
  // HEADER — Full-width dark navy with gold accents
  // ══════════════════════════════════════════════
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 52, "F");

  // Gold accent line at top
  doc.setFillColor(...GOLD);
  doc.rect(0, 0, pageWidth, 1.5, "F");

  // Gold accent line below header
  doc.setFillColor(...GOLD);
  doc.rect(0, 50.5, pageWidth, 0.5, "F");

  // Company name
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("SF TOWERS", 22, 20);

  // Gold underline under company name
  doc.setFillColor(...GOLD);
  doc.rect(22, 22, doc.getTextWidth("SF TOWERS"), 0.6, "F");

  // Subtitle
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 175, 165);
  doc.text("PREMIUM  REAL  ESTATE  DEVELOPMENT", 22, 28);

  // Report type badge
  const periodLabel = period === "today" ? "DAILY" : period === "weekly" ? "WEEKLY" : "MONTHLY";
  const reportTypeWidth = doc.getTextWidth(periodLabel) + 12;
  doc.setFillColor(...GOLD);
  doc.roundedRect(pageWidth - reportTypeWidth - 22, 10, reportTypeWidth, 10, 2, 2, "F");
  doc.setTextColor(...NAVY);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text(periodLabel, pageWidth - reportTypeWidth / 2 - 22, 16.5);

  // Report title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Activity Report", 22, 38);

  // Date range
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(160, 155, 145);
  doc.text(label, 22, 44);

  y = 58;

  // ══════════════════════════════════════════════
  // SUMMARY CARD
  // ══════════════════════════════════════════════
  y = drawSummaryCard(doc, y, pageWidth, [
    { label: "Leads Generated", value: filteredLeads.length, color: NAVY },
    { label: "Follow-ups", value: followUpLeads.length, color: GOLD },
    { label: "Visits Scheduled", value: scheduledVisits.length, color: BURGUNDY },
    { label: "Visits Completed", value: completedVisits.length, color: EMERALD_DARK },
  ]);

  y += 2;

  // ══════════════════════════════════════════════
  // SECTION 1: Leads Generated
  // ══════════════════════════════════════════════
  y = drawSectionHeader(doc, y, "Leads Generated", filteredLeads.length, pageWidth, NAVY);
  if (filteredLeads.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["#", "Name", "Phone", "Source", "Status", "Created"]],
      body: filteredLeads.map((l, i) => [
        String(i + 1),
        l.name || "—",
        l.mobileNumber || "—",
        (l.sourceChannel || "—").replace("_", " "),
        l.status || "—",
        formatDateShort(l.createdAt),
      ]),
      ...linkLeadNames(doc, baseUrl, (rowIndex) => filteredLeads[rowIndex]?.id),
      styles: {
        fontSize: 7.5,
        cellPadding: 3.5,
        textColor: [...CHARCOAL],
        lineColor: [235, 232, 225],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...NAVY],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [...CREAM] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [235, 232, 225],
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  } else {
    drawEmptyState(doc, y, pageWidth);
    y += 14;
  }

  // ══════════════════════════════════════════════
  // SECTION 2: Follow-ups
  // ══════════════════════════════════════════════
  y = drawSectionHeader(doc, y, "Follow-ups Made", followUpLeads.length, pageWidth, GOLD);
  if (followUpLeads.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["#", "Name", "Phone", "Follow-up Date", "Status"]],
      body: followUpLeads.map((l, i) => [
        String(i + 1),
        l.name || "—",
        l.mobileNumber || "—",
        formatDateShort(l.followUpDate),
        l.status || "—",
      ]),
      ...linkLeadNames(doc, baseUrl, (rowIndex) => followUpLeads[rowIndex]?.id),
      styles: {
        fontSize: 7.5,
        cellPadding: 3.5,
        textColor: [...CHARCOAL],
        lineColor: [235, 232, 225],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [171, 135, 61],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [252, 249, 240] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [235, 232, 225],
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  } else {
    drawEmptyState(doc, y, pageWidth);
    y += 14;
  }

  // ══════════════════════════════════════════════
  // SECTION 3: Site Visits Scheduled
  // ══════════════════════════════════════════════
  y = drawSectionHeader(doc, y, "Site Visits Scheduled", scheduledVisits.length, pageWidth, BURGUNDY);
  if (scheduledVisits.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["#", "Lead", "Executive", "Date", "Time", "Status"]],
      body: scheduledVisits.map((v, i) => [
        String(i + 1),
        v.lead?.name || "—",
        v.fieldAssociate?.fullName || "—",
        formatDateShort(v.scheduledAt),
        new Date(v.scheduledAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
        v.status || "—",
      ]),
      ...linkLeadNames(doc, baseUrl, (rowIndex) => scheduledVisits[rowIndex]?.lead?.id),
      styles: {
        fontSize: 7.5,
        cellPadding: 3.5,
        textColor: [...CHARCOAL],
        lineColor: [235, 232, 225],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [150, 38, 55],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [252, 245, 247] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [235, 232, 225],
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  } else {
    drawEmptyState(doc, y, pageWidth);
    y += 14;
  }

  // ══════════════════════════════════════════════
  // SECTION 4: Site Visits Completed
  // ══════════════════════════════════════════════
  if (y > 230) { doc.addPage(); y = 25; }
  y = drawSectionHeader(doc, y, "Site Visits Completed", completedVisits.length, pageWidth, EMERALD_DARK);
  if (completedVisits.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["#", "Lead", "Executive", "Date", "Time", "Status"]],
      body: completedVisits.map((v, i) => [
        String(i + 1),
        v.lead?.name || "—",
        v.fieldAssociate?.fullName || "—",
        formatDateShort(v.completedAt || v.scheduledAt),
        v.completedAt
          ? new Date(v.completedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
          : "—",
        "Completed",
      ]),
      ...linkLeadNames(doc, baseUrl, (rowIndex) => completedVisits[rowIndex]?.lead?.id),
      styles: {
        fontSize: 7.5,
        cellPadding: 3.5,
        textColor: [...CHARCOAL],
        lineColor: [235, 232, 225],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...EMERALD_DARK],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [240, 248, 242] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [235, 232, 225],
    });
  } else {
    drawEmptyState(doc, y, pageWidth);
  }

  // ══════════════════════════════════════════════
  // FOOTER — Every page
  // ══════════════════════════════════════════════
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    // Gold line
    doc.setFillColor(...GOLD);
    doc.rect(18, pageHeight - 16, pageWidth - 36, 0.3, "F");

    // Left: confidential
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...WARM_GRAY);
    doc.text("CONFIDENTIAL  |  SF Towers — MyMane CRM", 18, pageHeight - 11);

    // Right: page number
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 18, pageHeight - 11, { align: "right" });

    // Center: generated date
    doc.text(
      `Generated ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })} at ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`,
      pageWidth / 2,
      pageHeight - 11,
      { align: "center" }
    );

    // Gold bottom bar
    doc.setFillColor(...GOLD);
    doc.rect(0, pageHeight - 2, pageWidth, 2, "F");
  }

  const fileName = `SF_Towers_${period}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}

function drawEmptyState(doc: jsPDF, y: number, pageWidth: number) {
  doc.setFillColor(...CREAM);
  doc.roundedRect(18, y, pageWidth - 36, 12, 2, 2, "F");
  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(...WARM_GRAY);
  doc.text("No data available for this period", pageWidth / 2, y + 7.5, { align: "center" });
}
