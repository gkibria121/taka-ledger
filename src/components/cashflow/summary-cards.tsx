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
    <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="min-w-0 p-3.5 sm:p-4">
          <p className="text-[11px] font-medium uppercase leading-snug tracking-wide text-slate-500 sm:text-xs">
            {item.label}
          </p>
          <p
            className={cn(
              "mt-1.5 break-words text-lg font-semibold tabular-nums sm:mt-2 sm:text-2xl",
              item.tone,
            )}
          >
            {isLoading ? "—" : item.value}
          </p>
          {item.hint ? (
            <p className="mt-1 text-[11px] leading-snug text-slate-400 sm:text-xs">
              {isLoading ? "\u00a0" : item.hint}
            </p>
          ) : null}
        </Card>
      ))}
    </div>
  );
}
