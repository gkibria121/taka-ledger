import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isDateRangeValid } from "@/lib/date";

interface AppHeaderProps {
  fromDate: string;
  toDate: string;
  onFromDateChange: (date: string) => void;
  onToDateChange: (date: string) => void;
  onClearDates: () => void;
}

export function AppHeader({
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onClearDates,
}: AppHeaderProps) {
  const hasFilter = Boolean(fromDate || toDate);
  const rangeValid = isDateRangeValid(fromDate, toDate);
  const errorId = "date-range-error";

  return (
    <header className="flex flex-col gap-4 border-b-2 border-brand-700 pb-5 sm:gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.5rem,1.25rem+1.25vw,1.875rem)] font-bold tracking-tight text-brand-800">
          Cash Flow Forecast
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          All amounts in Bangladeshi taka (BDT)
        </p>
      </div>

      <search
        aria-label="Filter forecast by date range"
        className="w-full lg:w-auto print:hidden"
      >
        <fieldset className="flex flex-col gap-2 border-0 p-0">
          <legend className="sr-only">Filter by date range</legend>
          <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-end">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor="filter-from-date"
                className="text-xs font-medium uppercase tracking-wide text-slate-500"
              >
                From date
              </label>
              <Input
                id="filter-from-date"
                name="fromDate"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                aria-invalid={!rangeValid || undefined}
                aria-describedby={!rangeValid ? errorId : undefined}
                onChange={(event) => onFromDateChange(event.target.value)}
                className="w-full sm:w-44"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor="filter-to-date"
                className="text-xs font-medium uppercase tracking-wide text-slate-500"
              >
                To date
              </label>
              <Input
                id="filter-to-date"
                name="toDate"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                aria-invalid={!rangeValid || undefined}
                aria-describedby={!rangeValid ? errorId : undefined}
                onChange={(event) => onToDateChange(event.target.value)}
                className="w-full sm:w-44"
              />
            </div>

            {hasFilter ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-self-start min-[380px]:col-span-2 sm:mb-1 sm:col-span-1"
                onClick={onClearDates}
              >
                Show all
              </Button>
            ) : null}
          </div>

          {!rangeValid ? (
            <p
              id={errorId}
              role="alert"
              aria-live="polite"
              className="text-xs font-medium text-red-700"
            >
              From date must be on or before To date.
            </p>
          ) : null}
        </fieldset>
      </search>
    </header>
  );
}
