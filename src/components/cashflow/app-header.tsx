import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AppHeaderProps {
  month: string;
  onMonthChange: (month: string) => void;
}

export function AppHeader({ month, onMonthChange }: AppHeaderProps) {
  return (
    <header className="flex flex-col gap-5 border-b-2 border-brand-700 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-800 sm:text-3xl">
          Cash Flow Forecast
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          All amounts in Bangladeshi taka (BDT)
        </p>
      </div>

      <div className="flex items-end gap-2 print:hidden">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="period"
            className="text-xs font-medium uppercase tracking-wide text-slate-500"
          >
            Period
          </label>
          <Input
            id="period"
            type="month"
            value={month}
            onChange={(event) => onMonthChange(event.target.value)}
            className="w-44"
            aria-label="Filter by month"
          />
        </div>
        {month ? (
          <Button
            variant="ghost"
            size="sm"
            className="mb-0.5"
            onClick={() => onMonthChange("")}
          >
            Show all
          </Button>
        ) : null}
      </div>
    </header>
  );
}
