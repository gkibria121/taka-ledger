"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { PencilIcon, TrashIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/section";
import {
  Table,
  TBody,
  TD,
  TFoot,
  TH,
  THead,
  TR,
} from "@/components/ui/table";
import { useDeleteEntry } from "@/hooks/use-entries";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { ForecastEntry, ForecastView } from "@/types";

const SCHEDULE_LABELS = {
  "--label-date": '"Expected date"',
  "--label-inflow": '"Inflow"',
  "--label-outflow": '"Outflow"',
  "--label-balance": '"Projected balance"',
} as CSSProperties;

interface ForecastScheduleProps {
  view: ForecastView;
  isLoading?: boolean;
  onEdit: (entry: ForecastEntry) => void;
  onDeleted: (id: string) => void;
}

export function ForecastSchedule({
  view,
  isLoading,
  onEdit,
  onDeleted,
}: ForecastScheduleProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(
    null,
  );
  const deleteEntry = useDeleteEntry();

  useEffect(() => {
    if (!pendingDeleteId) return;
    const timer = window.setTimeout(() => setPendingDeleteId(null), 3000);
    return () => window.clearTimeout(timer);
  }, [pendingDeleteId]);

  function handleDelete(id: string) {
    if (pendingDeleteId !== id) {
      setPendingDeleteId(id);
      return;
    }

    deleteEntry.mutate(id, {
      onSuccess: () => {
        setPendingDeleteId(null);
        onDeleted(id);
      },
    });
  }

  if (isLoading) {
    return <EmptyState>Loading forecast schedule…</EmptyState>;
  }

  if (view.rows.length === 0) {
    return (
      <EmptyState>
        No forecast entries for this period. Add an expected inflow or
        outflow above.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-3">
      {deleteEntry.isError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
        >
          {deleteEntry.error instanceof Error
            ? deleteEntry.error.message
            : "Could not delete this entry. Please try again."}
        </p>
      ) : null}

      <Table
        minWidth=""
        ariaLabelledBy="schedule-heading"
        className="responsive-table--schedule"
        style={SCHEDULE_LABELS}
      >
        <THead>
          <TR>
            <TH>Expected date</TH>
            <TH>Description</TH>
            <TH align="right">Inflow</TH>
            <TH align="right">Outflow</TH>
            <TH align="right">Projected balance</TH>
            <TH align="right" className="print:hidden">
              <span className="sr-only">Actions</span>
            </TH>
          </TR>
        </THead>
        <TBody>
          {view.hasOpeningBalance ? (
            <TR className="text-slate-500" data-summary="opening">
              <TD />
              <TH scope="row" className="font-normal italic text-slate-500">
                Balance brought forward
              </TH>
              <TD />
              <TD />
              <TD align="right" data-col="balance">
                {formatCurrency(view.openingBalance)}
              </TD>
              <TD className="print:hidden" />
            </TR>
          ) : null}

          {view.rows.map((row) => {
            const confirming = pendingDeleteId === row.id;

            return (
              <TR key={row.id}>
                <TD
                  data-col="date"
                  className="whitespace-nowrap text-slate-600"
                >
                  {formatDate(row.date)}
                </TD>
                <TH scope="row" className="font-medium text-slate-800">
                  {row.title}
                </TH>
                <TD align="right" data-col="inflow" className="text-emerald-700">
                  {row.type === "inflow" ? formatNumber(row.amount) : ""}
                </TD>
                <TD align="right" data-col="outflow" className="text-red-700">
                  {row.type === "outflow" ? formatNumber(row.amount) : ""}
                </TD>
                <TD
                  align="right"
                  data-col="balance"
                  className={cn(row.balance < 0 && "text-red-700")}
                >
                  {formatCurrency(row.balance)}
                </TD>
                <TD align="right" data-col="actions" className="print:hidden">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${row.title}`}
                      title="Edit entry"
                      onClick={() => onEdit(row)}
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      variant={confirming ? "danger" : "ghost"}
                      size={confirming ? "sm" : "icon"}
                      aria-label={
                        confirming
                          ? `Confirm delete ${row.title}`
                          : `Delete ${row.title}`
                      }
                      title={
                        confirming ? "Click again to confirm" : "Delete entry"
                      }
                      disabled={deleteEntry.isPending}
                      onClick={() => handleDelete(row.id)}
                    >
                      {confirming ? "Delete?" : <TrashIcon />}
                    </Button>
                  </div>
                </TD>
              </TR>
            );
          })}
        </TBody>
        <TFoot>
          <TR>
            <TD />
            <TH scope="row" className="font-semibold text-slate-800">
              Total
            </TH>
            <TD align="right" data-col="inflow" className="text-emerald-700">
              {formatNumber(view.totalInflow)}
            </TD>
            <TD align="right" data-col="outflow" className="text-red-700">
              {formatNumber(view.totalOutflow)}
            </TD>
            <TD align="right" data-col="balance">
              {formatCurrency(view.netPosition)}
            </TD>
            <TD className="print:hidden" />
          </TR>
        </TFoot>
      </Table>
    </div>
  );
}
