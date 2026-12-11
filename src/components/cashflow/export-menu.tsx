"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronDownIcon,
  DownloadIcon,
} from "@/components/ui/icons";
import { useExport } from "@/hooks/use-export";
import { cn } from "@/lib/cn";
import type { ExportFormat } from "@/services/export.service";
import type { ForecastView } from "@/types";

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: "xlsx", label: "Excel (.xlsx)" },
  { value: "pdf", label: "PDF document" },
  { value: "csv", label: "CSV file" },
];

interface ExportMenuProps {
  view: ForecastView;
}

export function ExportMenu({ view }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const exportMutation = useExport(view);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const disabled = view.rows.length === 0;
  const activeFormat = exportMutation.isPending
    ? exportMutation.variables
    : null;

  return (
    <div ref={containerRef} className="relative flex items-center gap-2 print:hidden">
      {exportMutation.isError ? (
        <span className="text-xs font-medium text-red-600">
          Export failed
        </span>
      ) : null}

      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled || exportMutation.isPending}
      >
        <DownloadIcon className="h-3.5 w-3.5" />
        {exportMutation.isPending ? "Exporting…" : "Export"}
        <ChevronDownIcon
          className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
        />
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Export forecast"
          className="absolute right-0 top-full z-20 mt-2 w-48 max-w-[calc(100dvw-2rem)] overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {FORMATS.map((format) => (
            <button
              key={format.value}
              type="button"
              role="menuitem"
              className="flex min-h-10 w-full items-center px-4 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              disabled={exportMutation.isPending}
              onClick={() => {
                setOpen(false);
                exportMutation.mutate(format.value);
              }}
            >
              {activeFormat === format.value
                ? "Exporting…"
                : format.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
