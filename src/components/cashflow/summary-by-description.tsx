import type { CSSProperties } from "react";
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

const SUMMARY_LABELS = {
  "--label-inflow": '"Inflow"',
  "--label-outflow": '"Outflow"',
  "--label-net": '"Net"',
} as CSSProperties;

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
    <Table
      minWidth=""
      ariaLabelledBy="by-description-heading"
      className="responsive-table--summary"
      style={SUMMARY_LABELS}
    >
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
            <TH scope="row" className="font-medium text-slate-800">
              {item.title}
            </TH>
            <TD align="right" data-col="inflow" className="text-emerald-700">
              {item.inflow ? formatNumber(item.inflow) : ""}
            </TD>
            <TD align="right" data-col="outflow" className="text-red-700">
              {item.outflow ? formatNumber(item.outflow) : ""}
            </TD>
            <TD
              align="right"
              data-col="net"
              className={cn(item.net < 0 && "text-red-700")}
            >
              {formatSignedNumber(item.net)}
            </TD>
          </TR>
        ))}
      </TBody>
      <TFoot>
        <TR>
          <TH scope="row" className="font-semibold text-slate-800">
            Total
          </TH>
          <TD align="right" data-col="inflow" className="text-emerald-700">
            {formatNumber(totalInflow)}
          </TD>
          <TD align="right" data-col="outflow" className="text-red-700">
            {formatNumber(totalOutflow)}
          </TD>
          <TD align="right" data-col="net">
            {formatSignedNumber(net)}
          </TD>
        </TR>
      </TFoot>
    </Table>
  );
}
