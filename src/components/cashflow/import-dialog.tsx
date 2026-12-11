"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { CloseIcon, UploadIcon } from "@/components/ui/icons";
import { useImportEntries } from "@/hooks/use-entries";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date";
import { formatCurrency, formatNumber } from "@/lib/format";
import { parseImportFile } from "@/services/import.service";
import type { ParsedImportResult } from "@/types";

const ACCEPTED_FILES =
  ".csv,.json,.xlsx,.xls,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

const PREVIEW_LIMIT = 5;
const SKIPPED_LIMIT = 5;

const FORMAT_LABELS = {
  csv: "CSV",
  json: "JSON",
  xlsx: "Excel",
} as const;

interface ImportDialogProps {
  onImported: (result: { count: number; fileName: string }) => void;
}

export function ImportDialog({ onImported }: ImportDialogProps) {
  const titleId = useId();
  const fileInputId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [parsed, setParsed] = useState<ParsedImportResult | null>(null);
  const [parseError, setParseError] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const importMutation = useImportEntries();
  const resetMutation = importMutation.reset;

  // Fallback for browsers without native <dialog closedby="any"> support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function handleClose() {
      if (!dialog) return;
      dialog.returnValue = "";
      setParsed(null);
      setParseError("");
      setIsParsing(false);
      setIsDragging(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      resetMutation();
    }

    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }

    let pressedOutside = false;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [resetMutation]);

  function openDialog() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  async function processFile(file: File | undefined) {
    if (!file) return;
    setParseError("");
    setParsed(null);
    importMutation.reset();
    setIsParsing(true);

    try {
      const result = await parseImportFile(file);
      setParsed(result);
    } catch (error) {
      setParseError(
        error instanceof Error ? error.message : "Could not read this file.",
      );
    } finally {
      setIsParsing(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    void processFile(file);
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    void processFile(file);
  }

  function handleCommitImport() {
    if (!parsed || parsed.entries.length === 0) return;

    const targetFileName = parsed.fileName;
    importMutation.mutate(parsed.entries, {
      onSuccess: (data) => {
        closeDialog();
        onImported({
          count: data.importedCount,
          fileName: targetFileName,
        });
      },
    });
  }

  const totals = useMemo(() => {
    if (!parsed) return { inflow: 0, outflow: 0 };
    let inflow = 0;
    let outflow = 0;
    for (const entry of parsed.entries) {
      if (entry.type === "inflow") inflow += entry.amount;
      else outflow += entry.amount;
    }
    return { inflow, outflow };
  }, [parsed]);

  const errorMessage =
    parseError ||
    (importMutation.isError
      ? importMutation.error instanceof Error
        ? importMutation.error.message
        : "Could not import these entries."
      : "");

  return (
    <div className="print:hidden">
      <Button variant="secondary" size="sm" onClick={openDialog}>
        <UploadIcon className="h-3.5 w-3.5" />
        Import
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[min(calc(100dvw-1.5rem),36rem)] max-h-[88dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h1 id={titleId} className="text-lg font-semibold text-brand-800">
              Import forecast entries
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload a CSV, JSON, or Excel (.xlsx, .xls) file to add entries.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close import dialog"
            onClick={closeDialog}
          >
            <CloseIcon />
          </Button>
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-6 sm:py-5">
          <label
            htmlFor={fileInputId}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2",
              isDragging
                ? "border-brand-600 bg-brand-50/70"
                : "border-slate-300 bg-slate-50/60 hover:border-brand-400 hover:bg-slate-50",
            )}
          >
            <input
              ref={fileInputRef}
              id={fileInputId}
              name="importFile"
              type="file"
              accept={ACCEPTED_FILES}
              className="sr-only"
              disabled={isParsing || importMutation.isPending}
              onChange={handleFileChange}
            />
            <UploadIcon className="h-6 w-6 text-brand-700" />
            <span className="mt-2 text-sm font-medium text-slate-800">
              {isParsing
                ? "Reading file…"
                : parsed
                  ? "Choose a different file or drop one here"
                  : "Click to choose a file or drag and drop"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Supports .csv, .json, .xlsx, and .xls (up to 10 MB)
            </span>
          </label>

          {!parsed && !errorMessage ? (
            <div className="rounded-lg bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
              <p className="font-medium text-slate-700">Expected structure</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  <strong>CSV / Excel</strong>: Columns for{" "}
                  <code>Date</code>, <code>Description</code>, and either{" "}
                  <code>Inflow</code>/<code>Outflow</code> (including Taka
                  Ledger exports) or <code>Type</code> + <code>Amount</code>.
                </li>
                <li>
                  <strong>JSON</strong>: Array of objects (or{" "}
                  <code>{`{ "entries": [...] }`}</code>) with{" "}
                  <code>date</code>, <code>title</code>/<code>description</code>,{" "}
                  <code>type</code> (<code>inflow</code>/<code>outflow</code>),
                  and <code>amount</code>.
                </li>
              </ul>
            </div>
          ) : null}

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              {errorMessage}
            </p>
          ) : null}

          {parsed ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="rounded bg-brand-100 px-2 py-0.5 font-semibold text-brand-800">
                    {FORMAT_LABELS[parsed.format]}
                  </span>
                  <span className="truncate font-medium text-slate-800">
                    {parsed.fileName}
                  </span>
                </div>
                <span className="font-medium text-slate-600">
                  {parsed.entries.length}{" "}
                  {parsed.entries.length === 1 ? "entry" : "entries"} ready
                </span>
              </div>

              {parsed.entries.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
                    <div className="min-w-0 rounded-lg border border-slate-200 px-3 py-2">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Total inflows
                      </p>
                      <p className="mt-0.5 break-words text-sm font-semibold tabular-nums text-emerald-700">
                        {formatCurrency(totals.inflow)}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-lg border border-slate-200 px-3 py-2">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Total outflows
                      </p>
                      <p className="mt-0.5 break-words text-sm font-semibold tabular-nums text-red-700">
                        {formatCurrency(totals.outflow)}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label="Import preview rows"
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[26rem] border-collapse text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-3 py-2 font-medium">Date</th>
                          <th className="px-3 py-2 font-medium">Description</th>
                          <th className="px-3 py-2 font-medium">Type</th>
                          <th className="px-3 py-2 text-right font-medium">
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsed.entries.slice(0, PREVIEW_LIMIT).map((entry, idx) => (
                          <tr key={`${entry.date}-${entry.title}-${idx}`}>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                              {formatDate(entry.date)}
                            </td>
                            <td className="max-w-[12rem] truncate px-3 py-2 font-medium text-slate-800">
                              {entry.title}
                            </td>
                            <td className="px-3 py-2 capitalize text-slate-600">
                              {entry.type}
                            </td>
                            <td
                              className={cn(
                                "whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums",
                                entry.type === "inflow"
                                  ? "text-emerald-700"
                                  : "text-red-700",
                              )}
                            >
                              {formatNumber(entry.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                    {parsed.entries.length > PREVIEW_LIMIT ? (
                      <p className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-xs text-slate-500">
                        Showing first {PREVIEW_LIMIT} of {parsed.entries.length}{" "}
                        entries.
                      </p>
                    ) : null}
                  </div>
                </>
              ) : (
                <p
                  role="alert"
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800"
                >
                  No valid forecast entries were found in this file.
                </p>
              )}

              {parsed.ignoredSummaryRows > 0 ? (
                <p className="text-xs text-slate-500">
                  Automatically ignored {parsed.ignoredSummaryRows} summary{" "}
                  {parsed.ignoredSummaryRows === 1 ? "row" : "rows"} (e.g.
                  Balance brought forward / Total).
                </p>
              ) : null}

              {parsed.skipped.length > 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <p className="font-semibold">
                    Skipped {parsed.skipped.length} invalid{" "}
                    {parsed.skipped.length === 1 ? "row" : "rows"}:
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {parsed.skipped.slice(0, SKIPPED_LIMIT).map((item) => (
                      <li key={`${item.rowNumber}-${item.reason}`}>
                        Row {item.rowNumber}: {item.reason}
                      </li>
                    ))}
                  </ul>
                  {parsed.skipped.length > SKIPPED_LIMIT ? (
                    <p className="mt-1 text-amber-800">
                      …and {parsed.skipped.length - SKIPPED_LIMIT} more.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={importMutation.isPending}
            onClick={closeDialog}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={
              !parsed ||
              parsed.entries.length === 0 ||
              isParsing ||
              importMutation.isPending
            }
            onClick={handleCommitImport}
          >
            {importMutation.isPending
              ? "Importing…"
              : parsed && parsed.entries.length > 0
                ? `Import ${parsed.entries.length} ${parsed.entries.length === 1 ? "entry" : "entries"}`
                : "Import entries"}
          </Button>
        </div>
      </dialog>
    </div>
  );
}
