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
import { cn } from "@/lib/cn";
import { formatNumber, formatSignedNumber } from "@/lib/format";
import type { DescriptionSummary } from "@/types";

interface SummaryByDescriptionProps {
  items: DescriptionSummary[];
  totalInflow: number;
  totalOutflow: number;
  isLoading?: boolean;
}

export function SummaryByDescription({
  items,
  totalInflow,
  totalOutflow,
  isLoading,
}: SummaryByDescriptionProps) {
  if (isLoading) {
    return <EmptyState>Loading summary…</EmptyState>;
  }

  if (items.length === 0) {
    return <EmptyState>No entries for this period.</EmptyState>;
  }

  const net = totalInflow - totalOutflow;

  return (
    <Table minWidth="min-w-[520px]">
      <THead>
        <TR>
          <TH>Description</TH>
          <TH align="right">Inflow</TH>
          <TH align="right">Outflow</TH>
          <TH align="right">Net</TH>
        </TR>
      </THead>
      <TBody>
        {items.map((item) => (
          <TR key={item.title}>
            <TD className="font-medium text-slate-800">{item.title}</TD>
            <TD align="right" className="text-emerald-700">
              {item.inflow ? formatNumber(item.inflow) : ""}
            </TD>
            <TD align="right" className="text-red-700">
              {item.outflow ? formatNumber(item.outflow) : ""}
            </TD>
            <TD
              align="right"
              className={cn(item.net < 0 && "text-red-700")}
            >
              {formatSignedNumber(item.net)}
            </TD>
          </TR>
        ))}
      </TBody>
      <TFoot>
        <TR>
          <TD>Total</TD>
          <TD align="right" className="text-emerald-700">
            {formatNumber(totalInflow)}
          </TD>
          <TD align="right" className="text-red-700">
            {formatNumber(totalOutflow)}
          </TD>
          <TD align="right">{formatSignedNumber(net)}</TD>
        </TR>
      </TFoot>
    </Table>
  );
}
