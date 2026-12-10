import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SectionHeading({
  id,
  title,
  className,
}: {
  id?: string;
  title: string;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        "text-xs font-semibold uppercase tracking-[0.14em] text-slate-500",
        className,
      )}
    >
      {title}
    </h2>
  );
}

export function EmptyState({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500",
        className,
      )}
    >
      {children}
    </div>
  );
}
