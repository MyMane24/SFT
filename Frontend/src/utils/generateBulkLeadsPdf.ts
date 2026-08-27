import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const BLUE = [54, 126, 193] as const;
const ORANGE = [247, 106, 37] as const;
const WHITE_BG = [248, 253, 254] as const;
const DARK_TEXT = [30, 39, 50] as const;
const MUTED_TEXT = [120, 135, 150] as const;
const LIGHT_GRAY = [235, 240, 245] as const;
const ROW_ALT = [242, 248, 252] as const;

const STATUS_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested",
  4: "Site Visit Scheduled", 5: "Visit Completed", 6: "Negotiation",
  8: "Paid", 9: "Closed", 10: "Lost", 11: "Unqualified",
};

interface BulkLeadRow {
  id: number;
  leadNumber: string;
  name: string;
  mobileNumber: string;
  email: string;
  city: string;
  status: number;
  quality: number | null;
  leadType: number;
  requirementType: number;
  sourceChannel: string;
  budget: number | null;
  apartmentType: string;
  createdAt: string;
  _wizard: Record<string, any>;
}

interface FilterChip {
  key: string;
  group: string;
  label: string;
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

function safeStr(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && "area" in val && "unit" in val) {
    const obj = val as { area: string; unit: string };
    return obj.area ? `${obj.area} ${obj.unit}` : "";
  }
  return String(val);
}

function numKey(val: unknown): number {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const map: Record<string, number> = {
      NewLead: 1, Contacted: 2, Interested: 3, SiteVisitScheduled: 4,
      VisitCompleted: 5, Negotiation: 6, Paid: 8, Closed: 9, Lost: 10, Unqualified: 11,
    };
    return map[val] ?? -1;
  }
  return -1;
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

export async function generateBulkLeadsPdf(leads: BulkLeadRow[], filterChips: FilterChip[]) {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  const [sftLogo, nhLogo, myManeLogo] = await Promise.all([
    loadImage("/SFT.png", 16, 0.92),
    loadImage("/NH.png", 16, 0.92),
    loadImage("/Asset1120.png", 5, 0.92),
  ]);

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 0;

  // ═══ HEADER ═══
  doc.setFillColor(...WHITE_BG);
  doc.rect(0, 0, pageWidth, 38, "F");
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, pageWidth, 1.5, "F");
  doc.setFillColor(...BLUE);
  doc.rect(0, 37, pageWidth, 0.4, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 38, pageWidth, 0.8, "F");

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

  const badgeText = "FILTERED LEADS";
  const badgeWidth = doc.getTextWidth(badgeText) + 14;
  const logoMidY = logoY + (sftLogo?.h ?? 16) / 2;
  doc.setFillColor(...ORANGE);
  doc.roundedRect(pageWidth / 2 - badgeWidth / 2, logoMidY - 5, badgeWidth, 8, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text(badgeText, pageWidth / 2, logoMidY - 0.5, { align: "center" });

  const now = new Date();
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...MUTED_TEXT);
  doc.text(
    now.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }) + " at " +
    now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
    pageWidth / 2, logoMidY + 7, { align: "center" }
  );

  y = 44;

  // ═══ FILTER CHIPS ═══
  if (filterChips.length > 0) {
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED_TEXT);
    doc.text("Filters:", 18, y);

    let chipX = 30;
    const chipY = y - 3.5;
    filterChips.forEach((chip) => {
      const chipText = chip.label;
      const tw = doc.getTextWidth(chipText);
      const pw = tw + 6;
      if (chipX + pw > pageWidth - 18) { return; }
      doc.setFillColor(232, 240, 254);
      doc.roundedRect(chipX, chipY, pw, 6, 1.5, 1.5, "F");
      doc.setFillColor(...BLUE);
      doc.roundedRect(chipX, chipY, 1.5, 6, 0.5, 0.5, "F");
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...BLUE);
      doc.text(chipText, chipX + 3.5, y);
      chipX += pw + 3;
    });
    y += 10;
  }

  // ═══ SUMMARY CARD ═══
  const cardWidth = pageWidth - 36;
  const cardHeight = 24;
  const cardX = 18;

  doc.setFillColor(225, 230, 235);
  doc.roundedRect(cardX + 0.8, y + 0.8, cardWidth, cardHeight, 3, 3, "F");
  doc.setFillColor(...WHITE_BG);
  doc.roundedRect(cardX, y, cardWidth, cardHeight, 3, 3, "F");
  doc.setFillColor(...BLUE);
  doc.rect(cardX, y, cardWidth, 1, "F");

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...BLUE);
  doc.text(String(leads.length), cardX + 12, y + 14);

  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...MUTED_TEXT);
  doc.text("TOTAL LEADS", cardX + 12, y + 20);

  const statusCounts: Record<string, number> = {};
  leads.forEach((l) => {
    const sk = numKey(l.status);
    const label = STATUS_LABELS[sk] || String(l.status);
    statusCounts[label] = (statusCounts[label] || 0) + 1;
  });
  const topStatuses = Object.entries(statusCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  let sx = cardX + 50;
  topStatuses.forEach(([label, count], i) => {
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...DARK_TEXT);
    doc.text(String(count), sx, y + 14);

    doc.setFontSize(6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED_TEXT);
    doc.text(label.toUpperCase(), sx, y + 20);

    if (i < topStatuses.length - 1) {
      doc.setDrawColor(...LIGHT_GRAY);
      doc.setLineWidth(0.1);
      doc.line(sx + 30, y + 7, sx + 30, y + 20);
    }
    sx += 38;
  });

  y += cardHeight + 8;

  // ═══ LEADS TABLE ═══
  doc.setFillColor(...BLUE);
  doc.rect(18, y, 2.5, 12, "F");

  doc.setTextColor(...DARK_TEXT);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Leads", 24, y + 5.5);

  const titleWidth = doc.getTextWidth("Leads");
  const badgeCountText = ` ${leads.length} `;
  const badgeCountWidth = doc.getTextWidth(badgeCountText) + 5;
  doc.setFillColor(...ORANGE);
  doc.roundedRect(26 + titleWidth + 2, y + 0.5, badgeCountWidth, 9, 2, 2, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(badgeCountText, 28 + titleWidth + 4.5, y + 6.5);

  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.15);
  doc.setLineDashPattern([2, 1], 0);
  doc.line(18, y + 14, pageWidth - 18, y + 14);
  doc.setLineDashPattern([], 0);

  y += 18;

  autoTable(doc, {
    startY: y,
    head: [["#", "Lead ID", "Name", "Phone", "Status", "Source", "BHK"]],
    body: leads.map((l, i) => {
      const sk = numKey(l.status);
      return [
        String(i + 1),
        l.leadNumber || "—",
        l.name || "—",
        l.mobileNumber || "—",
        STATUS_LABELS[sk] || String(l.status),
        (l.sourceChannel || "—").replace("_", " "),
        safeStr(l._wizard?.bhkConfiguration) || "—",
      ];
    }),
    ...linkLeadNames(doc, baseUrl, (rowIndex) => {
      const sk = numKey(leads[rowIndex]?.status);
      if (sk === 11) return null;
      return leads[rowIndex]?.id;
    }),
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

  // ═══ FOOTER — every page ═══
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    doc.setFillColor(...BLUE);
    doc.rect(18, pageHeight - 16, pageWidth - 36, 0.3, "F");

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

    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 18, pageHeight - 11, { align: "right" });

    doc.text(
      `Generated ${now.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })} at ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`,
      pageWidth / 2,
      pageHeight - 11,
      { align: "center" }
    );

    doc.setFillColor(...ORANGE);
    doc.rect(0, pageHeight - 2, pageWidth, 2, "F");
  }

  const fileName = `SF_Towers_Leads_${now.toISOString().slice(0, 10)}.pdf`;
  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  return { url, fileName, blob };
}
