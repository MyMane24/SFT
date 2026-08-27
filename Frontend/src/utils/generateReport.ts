import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

// ── Brand Palette ──
const BLUE = [54, 126, 193] as const;           // #367EC1
const ORANGE = [247, 106, 37] as const;         // #F76A25
const WHITE_BG = [248, 253, 254] as const;      // #F8FDFE
const DARK_TEXT = [30, 39, 50] as const;
const MUTED_TEXT = [120, 135, 150] as const;
const LIGHT_GRAY = [235, 240, 245] as const;
const ROW_ALT = [242, 248, 252] as const;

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

function loadImage(src: string, maxH = 14, quality = 0.92): Promise<{ dataUrl: string; w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const ratio = maxH / img.height;
      const w = img.width * ratio;
      const h = maxH;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(w * 6);
      canvas.height = Math.round(h * 6);
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(null); return; }
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({ dataUrl: canvas.toDataURL("image/jpeg", quality), w, h });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSectionHeader(doc: jsPDF, y: number, title: string, count: number, pageWidth: number): number {
  if (y > 250) { doc.addPage(); y = 25; }

  // Blue accent bar
  doc.setFillColor(...BLUE);
  doc.rect(18, y, 2.5, 12, "F");

  // Section title
  doc.setTextColor(...DARK_TEXT);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(title, 24, y + 5.5);

  // Orange count badge
  const titleWidth = doc.getTextWidth(title);
  const badgeText = ` ${count} `;
  const badgeWidth = doc.getTextWidth(badgeText) + 5;
  doc.setFillColor(...ORANGE);
  doc.roundedRect(26 + titleWidth + 2, y + 0.5, badgeWidth, 9, 2, 2, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(badgeText, 28 + titleWidth + 4.5, y + 6.5);

  // Subtle blue dashed line
  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.15);
  doc.setLineDashPattern([2, 1], 0);
  doc.line(18, y + 14, pageWidth - 18, y + 14);
  doc.setLineDashPattern([], 0);

  return y + 18;
}

function drawSummaryCard(doc: jsPDF, y: number, pageWidth: number, items: { label: string; value: number; color: readonly [number, number, number] }[]) {
  const cardWidth = pageWidth - 36;
  const cardHeight = 30;
  const cardX = 18;

  // Card shadow
  doc.setFillColor(225, 230, 235);
  doc.roundedRect(cardX + 0.8, y + 0.8, cardWidth, cardHeight, 3, 3, "F");

  // Card background
  doc.setFillColor(...WHITE_BG);
  doc.roundedRect(cardX, y, cardWidth, cardHeight, 3, 3, "F");

  // Blue top border
  doc.setFillColor(...BLUE);
  doc.rect(cardX, y, cardWidth, 1, "F");

  // Stats
  const statWidth = (cardWidth - 16) / items.length;
  items.forEach((item, i) => {
    const sx = cardX + 8 + i * statWidth;

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...item.color);
    doc.text(String(item.value), sx, y + 16);

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED_TEXT);
    doc.text(item.label.toUpperCase(), sx, y + 22);

    // Vertical separator
    if (i < items.length - 1) {
      doc.setDrawColor(...LIGHT_GRAY);
      doc.setLineWidth(0.1);
      doc.line(sx + statWidth - 4, y + 9, sx + statWidth - 4, y + 25);
    }
  });

  return y + cardHeight + 6;
}

function linkLeadNames(doc: jsPDF, baseUrl: string, getLeadId: (rowIndex: number) => number | null | undefined) {
  return {
    didParseCell: (data: any) => {
      if (data.section !== "body" || data.column.index !== 1) return;
      if (data.cell.styles) data.cell.styles.textColor = [...BLUE];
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
  const followUpLeads = leads.filter((l) => isInRange((l as any).lastFollowUpCompletedAt || l.followUpDate, start, end));
  const scheduledVisits = siteVisits.filter((v) => isInRange(v.scheduledAt, start, end));
  const completedVisits = siteVisits.filter((v) => v.status === "Completed" && isInRange(v.completedAt || v.scheduledAt, start, end));

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  // Load logos in parallel
  const [sftLogo, nhLogo, myManeLogo] = await Promise.all([
    loadImage("/SFT.png", 16, 0.92),
    loadImage("/NH.png", 16, 0.92),
    loadImage("/Asset1120.png", 5, 0.92),
  ]);

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 0;

  // ══════════════════════════════════════════════
  // HEADER — Clean white with logos
  // ══════════════════════════════════════════════

  // White header background
  doc.setFillColor(...WHITE_BG);
  doc.rect(0, 0, pageWidth, 38, "F");

  // Blue top bar
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, pageWidth, 1.5, "F");

  // Blue bottom border
  doc.setFillColor(...BLUE);
  doc.rect(0, 37, pageWidth, 0.4, "F");

  // Orange accent stripe
  doc.setFillColor(...ORANGE);
  doc.rect(0, 38, pageWidth, 0.8, "F");

  // Logos row
  const logoY = 6;

  if (sftLogo) {
    doc.addImage(sftLogo.dataUrl, "JPEG", 18, logoY, sftLogo.w, sftLogo.h);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...BLUE);
    doc.text("SF Towers", 18 + sftLogo.w / 2, logoY + sftLogo.h + 4, { align: "center" });
  }
  if (nhLogo) {
    doc.addImage(nhLogo.dataUrl, "JPEG", pageWidth - 18 - nhLogo.w, logoY, nhLogo.w, nhLogo.h);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...BLUE);
    doc.text("New Homes Realty", pageWidth - 18 - nhLogo.w / 2, logoY + nhLogo.h + 4, { align: "center" });
  }

  // Report type badge (orange) — centered between logos
  const periodLabel = period === "today" ? "DAILY REPORT" : period === "weekly" ? "WEEKLY REPORT" : "MONTHLY REPORT";
  const badgeWidth = doc.getTextWidth(periodLabel) + 14;
  const logoMidY = logoY + (sftLogo?.h ?? 16) / 2;
  doc.setFillColor(...ORANGE);
  doc.roundedRect(pageWidth / 2 - badgeWidth / 2, logoMidY - 5, badgeWidth, 8, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text(periodLabel, pageWidth / 2, logoMidY - 0.5, { align: "center" });

  // Date range
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...MUTED_TEXT);
  doc.text(label, pageWidth / 2, logoMidY + 7, { align: "center" });

  y = 44;

  // ══════════════════════════════════════════════
  // SUMMARY CARD
  // ══════════════════════════════════════════════
  y = drawSummaryCard(doc, y, pageWidth, [
    { label: "Leads Generated", value: filteredLeads.length, color: BLUE },
    { label: "Follow-ups", value: followUpLeads.length, color: ORANGE },
    { label: "Visits Scheduled", value: scheduledVisits.length, color: BLUE },
    { label: "Visits Completed", value: completedVisits.length, color: ORANGE },
  ]);

  y += 2;

  // ══════════════════════════════════════════════
  // SECTION 1: Leads Generated
  // ══════════════════════════════════════════════
  y = drawSectionHeader(doc, y, "Leads Generated", filteredLeads.length, pageWidth);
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
        textColor: [...DARK_TEXT],
        lineColor: [...LIGHT_GRAY],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...BLUE],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [...ROW_ALT] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [...LIGHT_GRAY],
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  } else {
    drawEmptyState(doc, y, pageWidth);
    y += 14;
  }

  // ══════════════════════════════════════════════
  // SECTION 2: Follow-ups
  // ══════════════════════════════════════════════
  y = drawSectionHeader(doc, y, "Follow-ups Made", followUpLeads.length, pageWidth);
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
        textColor: [...DARK_TEXT],
        lineColor: [...LIGHT_GRAY],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...ORANGE],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [255, 248, 244] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [...LIGHT_GRAY],
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  } else {
    drawEmptyState(doc, y, pageWidth);
    y += 14;
  }

  // ══════════════════════════════════════════════
  // SECTION 3: Site Visits Scheduled
  // ══════════════════════════════════════════════
  y = drawSectionHeader(doc, y, "Site Visits Scheduled", scheduledVisits.length, pageWidth);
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
        textColor: [...DARK_TEXT],
        lineColor: [...LIGHT_GRAY],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...BLUE],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [...ROW_ALT] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [...LIGHT_GRAY],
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
  y = drawSectionHeader(doc, y, "Site Visits Completed", completedVisits.length, pageWidth);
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
        textColor: [...DARK_TEXT],
        lineColor: [...LIGHT_GRAY],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...ORANGE],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
        cellPadding: 4,
      },
      alternateRowStyles: { fillColor: [255, 248, 244] },
      margin: { left: 18, right: 18 },
      tableLineWidth: 0.15,
      tableLineColor: [...LIGHT_GRAY],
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

    // Blue line
    doc.setFillColor(...BLUE);
    doc.rect(18, pageHeight - 16, pageWidth - 36, 0.3, "F");

    // Left: Powered by + MyMane logo
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED_TEXT);
    const poweredByText = "Powered by";
    const pbTextWidth = doc.getTextWidth(poweredByText);
    const pbSpacing = 2;
    if (myManeLogo) {
      doc.text(poweredByText, 18, pageHeight - 11);
      doc.addImage(myManeLogo.dataUrl, "JPEG", 18 + pbTextWidth + pbSpacing, pageHeight - 13.5, myManeLogo.w, myManeLogo.h);
    } else {
      doc.text("Powered by MyMane", 18, pageHeight - 11);
    }

    // Right: page number
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 18, pageHeight - 11, { align: "right" });

    // Center: generated date
    doc.text(
      `Generated ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })} at ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`,
      pageWidth / 2,
      pageHeight - 11,
      { align: "center" }
    );

    // Orange bottom bar
    doc.setFillColor(...ORANGE);
    doc.rect(0, pageHeight - 2, pageWidth, 2, "F");
  }

  const fileName = `SF_Towers_${period}_${new Date().toISOString().slice(0, 10)}.pdf`;
  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  return { url, fileName, blob };
}

function drawEmptyState(doc: jsPDF, y: number, pageWidth: number) {
  doc.setFillColor(...ROW_ALT);
  doc.roundedRect(18, y, pageWidth - 36, 12, 2, 2, "F");
  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(...MUTED_TEXT);
  doc.text("No data available for this period", pageWidth / 2, y + 7.5, { align: "center" });
}
