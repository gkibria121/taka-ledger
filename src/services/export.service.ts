import { formatDate, formatDateRange } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import type { ForecastView } from "@/types";

export type ExportFormat = "csv" | "xlsx" | "pdf";

const HEADERS = [
  "Expected date",
  "Description",
  "Inflow (BDT)",
  "Outflow (BDT)",
  "Projected balance (BDT)",
];

type Cell = string | number;
type Row = Cell[];

function documentTitle(view: ForecastView): string {
  const rangeLabel = formatDateRange(view.fromDate, view.toDate);
  return rangeLabel
    ? `Cash Flow Forecast - ${rangeLabel}`
    : "Cash Flow Forecast";
}

function fileName(view: ForecastView, extension: string): string {
  let suffix = "";
  if (view.fromDate && view.toDate) {
    suffix =
      view.fromDate === view.toDate
        ? `-${view.fromDate}`
        : `-${view.fromDate}-to-${view.toDate}`;
  } else if (view.fromDate) {
    suffix = `-from-${view.fromDate}`;
  } else if (view.toDate) {
    suffix = `-to-${view.toDate}`;
  }
  return `cash-flow-forecast${suffix}.${extension}`;
}

function buildRows(view: ForecastView): Row[] {
  const rows: Row[] = [];

  if (view.hasOpeningBalance) {
    rows.push(["", "Balance brought forward", "", "", view.openingBalance]);
  }

  for (const row of view.rows) {
    rows.push([
      formatDate(row.date),
      row.title,
      row.type === "inflow" ? row.amount : "",
      row.type === "outflow" ? row.amount : "",
      row.balance,
    ]);
  }

  rows.push([
    "",
    "Total",
    view.totalInflow,
    view.totalOutflow,
    view.netPosition,
  ]);

  return rows;
}

function download(blob: Blob, name: string): void {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function csvCell(value: Cell): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportCsv(view: ForecastView): void {
  const lines = [HEADERS, ...buildRows(view)].map((row) =>
    row.map(csvCell).join(","),
  );
  const content = `\uFEFF${lines.join("\r\n")}`;
  download(
    new Blob([content], { type: "text/csv;charset=utf-8" }),
    fileName(view, "csv"),
  );
}

async function exportXlsx(view: ForecastView): Promise<void> {
  const XLSX = await import("xlsx");
  const worksheet = XLSX.utils.aoa_to_sheet([
    [documentTitle(view)],
    [],
    HEADERS,
    ...buildRows(view),
  ]);
  worksheet["!cols"] = [
    { wch: 14 },
    { wch: 34 },
    { wch: 16 },
    { wch: 16 },
    { wch: 24 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Forecast");
  const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" });

  download(
    new Blob([output], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    fileName(view, "xlsx"),
  );
}

async function exportPdf(view: ForecastView): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(documentTitle(view), 14, 18);

  const body = buildRows(view).map((row) =>
    row.map((cell, index) =>
      index >= 2 && cell !== "" ? formatNumber(Number(cell)) : cell,
    ),
  );

  autoTable(doc, {
    startY: 24,
    head: [HEADERS],
    body,
    headStyles: { fillColor: [31, 58, 95] },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
    styles: { fontSize: 9 },
  });

  download(
    new Blob([doc.output("arraybuffer")], { type: "application/pdf" }),
    fileName(view, "pdf"),
  );
}

export async function exportForecast(
  view: ForecastView,
  format: ExportFormat,
): Promise<void> {
  switch (format) {
    case "csv":
      return exportCsv(view);
    case "xlsx":
      return exportXlsx(view);
    case "pdf":
      return exportPdf(view);
  }
}
