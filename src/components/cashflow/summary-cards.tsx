import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/format";
import type { ForecastView } from "@/types";

interface SummaryCardsProps {
  view: ForecastView;
  isLoading?: boolean;
}

export function SummaryCards({ view, isLoading }: SummaryCardsProps) {
  const items = [
    {
      label: "Total projected cash movement",
      value: formatCurrency(view.totalMovement),
      tone: "text-slate-900",
    },
    {
      label: "Expected inflows",
      value: formatCurrency(view.totalInflow),
      tone: "text-emerald-700",
    },
    {
      label: "Expected outflows",
      value: formatCurrency(view.totalOutflow),
      tone: "text-red-700",
    },
    {
      label: "Projected net position",
      value: formatCurrency(view.netPosition),
      tone: view.netPosition < 0 ? "text-red-700" : "text-brand-800",
      hint: view.hasOpeningBalance
        ? `Includes opening balance ${formatCurrency(view.openingBalance)}`
        : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {item.label}
          </p>
          <p
            className={cn(
              "mt-2 text-xl font-semibold tabular-nums sm:text-2xl",
              item.tone,
            )}
          >
            {isLoading ? "—" : item.value}
          </p>
          {item.hint ? (
            <p className="mt-1 text-xs text-slate-400">
              {isLoading ? "\u00a0" : item.hint}
            </p>
          ) : null}
        </Card>
      ))}
    </div>
  );
}
