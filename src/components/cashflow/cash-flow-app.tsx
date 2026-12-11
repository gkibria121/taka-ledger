"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section";
import { useDescriptionOptions } from "@/hooks/use-descriptions";
import { useForecast } from "@/hooks/use-forecast";
import { formatDateRange } from "@/lib/date";
import type { ForecastEntry } from "@/types";
import { AppHeader } from "./app-header";
import { EntryForm } from "./entry-form";
import { ExportMenu } from "./export-menu";
import { ForecastSchedule } from "./forecast-schedule";
import { ImportDialog } from "./import-dialog";
import { SummaryByDescription } from "./summary-by-description";
import { SummaryCards } from "./summary-cards";

export function CashFlowApp() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [editing, setEditing] = useState<ForecastEntry | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const { view, isPending, isError, error, refetch, isRangeValid } =
    useForecast({ fromDate, toDate });
  const { options: descriptions } = useDescriptionOptions();

  const activeRangeLabel = isRangeValid
    ? formatDateRange(view.fromDate, view.toDate)
    : null;
  const isLoading = isRangeValid && isPending;

  function handleDeleted(id: string) {
    setEditing((current) => (current?.id === id ? null : current));
  }

  function handleClearDates() {
    setFromDate("");
    setToDate("");
  }

  return (
    <main className="mx-auto w-full max-w-5xl ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8 lg:py-12">
      <AppHeader
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        onClearDates={handleClearDates}
      />

      {importNotice ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden"
        >
          <span>{importNotice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setImportNotice(null)}
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      {isError ? (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>
            {error instanceof Error
              ? error.message
              : "Could not read your saved entries."}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : null}

      <div className="mt-6 space-y-6 sm:mt-8 sm:space-y-8">
        <section aria-labelledby="summary-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <SectionHeading id="summary-heading" title="Forecast summary" />
            {activeRangeLabel ? (
              <span className="text-xs font-medium text-slate-500">
                Showing: {activeRangeLabel}
              </span>
            ) : null}
          </div>
          <SummaryCards view={view} isLoading={isLoading} />
        </section>

        <section
          aria-labelledby="by-description-heading"
          className="space-y-3"
        >
          <SectionHeading
            id="by-description-heading"
            title="Summary by description"
          />
          <SummaryByDescription
            items={view.byDescription}
            totalInflow={view.totalInflow}
            totalOutflow={view.totalOutflow}
            isLoading={isLoading}
          />
        </section>

        <EntryForm
          key={editing?.id ?? "new"}
          editing={editing}
          descriptions={descriptions}
          onFinished={() => setEditing(null)}
        />

        <section aria-labelledby="schedule-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <SectionHeading
              id="schedule-heading"
              title="Forecast schedule"
            />
            <div className="flex flex-wrap items-center gap-2">
              <ImportDialog
                onImported={({ count, fileName }) =>
                  setImportNotice(
                    `Imported ${count} ${count === 1 ? "entry" : "entries"} from ${fileName}.`,
                  )
                }
              />
              <ExportMenu view={view} />
            </div>
          </div>
          <ForecastSchedule
            view={view}
            isLoading={isLoading}
            onEdit={setEditing}
            onDeleted={handleDeleted}
          />
        </section>
      </div>

      <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-400">
        Stored in Supabase PostgreSQL via Prisma. Amounts are projected, not
        actual bank balances.
      </footer>
    </main>
  );
}
