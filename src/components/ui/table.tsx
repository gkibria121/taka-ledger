import type {
  CSSProperties,
  HTMLAttributes,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

export function Table({
  children,
  className,
  minWidth = "min-w-[640px]",
  ariaLabelledBy,
  ariaLabel,
  style,
}: {
  children: ReactNode;
  className?: string;
  minWidth?: string;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      className="responsive-table-region rounded-xl border border-slate-200 bg-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
    >
      <table
        style={style}
        className={cn("responsive-table text-sm", minWidth, className)}
      >
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="bg-brand-700 text-white">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function TFoot({ children }: { children: ReactNode }) {
  return (
    <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-800">
      {children}
    </tfoot>
  );
}

export function TR({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLTableRowElement> & {
  children: ReactNode;
}) {
  return (
    <tr className={cn("even:bg-slate-50/60", className)} {...props}>
      {children}
    </tr>
  );
}

type Align = "left" | "right";

function alignClass(align: Align): string {
  return align === "right" ? "text-right" : "text-left";
}

export function TH({
  children,
  align = "left",
  scope = "col",
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { align?: Align }) {
  const isCol = scope === "col";

  return (
    <th
      scope={scope}
      className={cn(
        isCol
          ? "bg-brand-700 px-4 py-3 text-xs font-semibold uppercase tracking-wide"
          : "px-4 py-3 align-top font-medium",
        alignClass(align),
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function TD({
  children,
  align = "left",
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & {
  children?: ReactNode;
  align?: Align;
}) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-top",
        align === "right" && "tabular-nums whitespace-nowrap",
        alignClass(align),
        className,
      )}
      {...props}
    >
      {children}
    </td>
  );
}
