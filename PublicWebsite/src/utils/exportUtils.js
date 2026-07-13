import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const sanitizeFilename = (name, ext) => {
  const safeBase = String(name || "export")
    .replace(/[^a-z0-9-_]+/gi, "_")
    .replace(/^_+|_+$/g, "");
  const suffix = ext.startsWith(".") ? ext : `.${ext}`;
  return `${safeBase || "export"}${suffix}`;
};

const formatCSVValue = (value) => {
  if (value === null || value === undefined) return "";
  const str = String(value);
  const escaped = str.replace(/"/g, '""');
  return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
};

const getCellValue = (row, column, rowIndex) => {
  if (typeof column.accessor === "function") {
    return column.accessor(row, rowIndex);
  }
  if (column.key) return row[column.key];
  return "";
};

export const downloadCSV = ({ columns, rows, filename }) => {
  const header = columns.map((c) => formatCSVValue(c.header)).join(",");
  const body = rows
    .map((row, rowIndex) =>
      columns
        .map((c) => formatCSVValue(getCellValue(row, c, rowIndex)))
        .join(",")
    )
    .join("\n");

  const csv = [header, body].filter(Boolean).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sanitizeFilename(filename, "csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const downloadPDF = ({ title, columns, rows, filename }) => {
  const doc = new jsPDF();
  const safeTitle = title || "Export";
  doc.setFontSize(14);
  doc.text(safeTitle, 14, 16);

  autoTable(doc, {
    startY: 22,
    head: [columns.map((c) => c.header)],
    body: rows.map((row, rowIndex) =>
      columns.map((c) => {
        const value = getCellValue(row, c, rowIndex);
        return value === null || value === undefined ? "" : String(value);
      })
    ),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [240, 242, 246], textColor: 20 },
    alternateRowStyles: { fillColor: [250, 250, 252] }
  });

  doc.save(sanitizeFilename(filename, "pdf"));
};
