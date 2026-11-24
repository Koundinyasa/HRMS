import type { ReactNode } from "react";

export default function InPageUnavailableTooltip({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <span
      className="group relative inline-flex shrink-0"
      title="Currently not available"
    >
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute right-full top-1/2 z-[10001] mr-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-800 px-3 py-2 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        Currently not available
      </span>
    </span>
  );
}
