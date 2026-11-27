import type { ReactNode } from "react";

export default function UnavailableHoverCard({
  children,
  active = true,
  className = "",
}: {
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <div className={`group relative ${className}`}>
      {children}
      {active && (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-800 px-3 py-2 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
        >
          Currently not available
        </span>
      )}
    </div>
  );
}
