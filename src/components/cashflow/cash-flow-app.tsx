"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section";
import { useDescriptionOptions } from "@/hooks/use-descriptions";
import { useForecast } from "@/hooks/use-forecast";
import { useStorageSync } from "@/hooks/use-storage-sync";
import type { ForecastEntry } from "@/types";
import { AppHeader } from "./app-header";
import { EntryForm } from "./entry-form";
import { ExportMenu } from "./export-menu";
import { ForecastSchedule } from "./forecast-schedule";
import { SummaryByDescription } from "./summary-by-description";
import { SummaryCards } from "./summary-cards";

export function CashFlowApp() {
  const [month, setMonth] = useState("");
  const [editing, setEditing] = useState<ForecastEntry | null>(null);

  const { view, isPending, isError, refetch } = useForecast(month);
  const { options: descriptions } = useDescriptionOptions();

  useStorageSync();

  function handleDeleted(id: string) {
    setEditing((current) => (current?.id === id ? null : current));
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <AppHeader month={month} onMonthChange={setMonth} />

      {isError ? (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>Could not read your saved entries.</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : null}

      <div className="mt-8 space-y-8">
        <section aria-labelledby="summary-heading" className="space-y-3">
          <SectionHeading id="summary-heading" title="Forecast summary" />
          <SummaryCards view={view} isLoading={isPending} />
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
            isLoading={isPending}
          />
        </section>

        <EntryForm
          key={editing?.id ?? "new"}
          editing={editing}
          descriptions={descriptions}
          onFinished={() => setEditing(null)}
        />

        <section aria-labelledby="schedule-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeading
              id="schedule-heading"
              title="Forecast schedule"
            />
            <ExportMenu view={view} />
          </div>
          <ForecastSchedule
            view={view}
            isLoading={isPending}
            onEdit={setEditing}
            onDeleted={handleDeleted}
          />
        </section>
      </div>

      <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-400">
        Data stays in your browser. Amounts are projected, not actual bank
        balances.
      </footer>
    </main>
  );
}
