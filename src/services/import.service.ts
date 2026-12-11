import {
  parseCsvImport,
  parseJsonImport,
  parseTabularRows,
} from "@/lib/import-parser";
import type { ImportFormat, ParsedImportResult } from "@/types";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function detectImportFormat(file: File): ImportFormat | null {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".csv")) return "csv";
  if (lowerName.endsWith(".json")) return "json";
  if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) return "xlsx";

  const mime = file.type.toLowerCase();
  if (mime === "text/csv" || mime === "application/csv") return "csv";
  if (mime === "application/json" || mime === "text/json") return "json";
  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mime === "application/vnd.ms-excel"
  ) {
    return "xlsx";
  }

  return null;
}

/**
 * Parse a user-selected CSV, JSON, or Excel (.xlsx/.xls) file in the browser.
 * SheetJS (`xlsx`) is loaded dynamically only when reading Excel files.
 */
export async function parseImportFile(file: File): Promise<ParsedImportResult> {
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File is too large. Maximum supported size is 10 MB.");
  }

  const format = detectImportFormat(file);
  if (!format) {
    throw new Error(
      "Unsupported file type. Choose a CSV (.csv), JSON (.json), or Excel (.xlsx, .xls) file.",
    );
  }

  if (format === "csv") {
    const text = await file.text();
    return parseCsvImport(text, file.name);
  }

  if (format === "json") {
    const text = await file.text();
    return parseJsonImport(text, file.name);
  }

  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error("The Excel workbook has no worksheets.");
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    raw: true,
    defval: "",
  });

  return parseTabularRows(rows, "xlsx", file.name);
}
