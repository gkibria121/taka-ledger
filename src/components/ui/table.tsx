import type { ReactNode, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Table({
  children,
  className,
  minWidth = "min-w-[640px]",
}: {
  children: ReactNode;
  className?: string;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table
        className={cn(
          "w-full border-collapse text-sm",
          minWidth,
          className,
        )}
      >
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-brand-700 text-white">
      {children}
    </thead>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return (
    <tbody className="divide-y divide-slate-100">{children}</tbody>
  );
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
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr className={cn("even:bg-slate-50/60", className)}>{children}</tr>
  );
}

type Align = "left" | "right";

function alignClass(align: Align): string {
  return align === "right" ? "text-right" : "text-left";
}

export function TH({
  children,
  align = "left",
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { align?: Align }) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 text-xs font-semibold uppercase tracking-wide",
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
}: {
  children?: ReactNode;
  align?: Align;
  className?: string;
}) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-top",
        align === "right" && "tabular-nums whitespace-nowrap",
        alignClass(align),
        className,
      )}
    >
      {children}
    </td>
  );
}
