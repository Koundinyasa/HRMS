import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export default function UnavailableHint({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const show = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    setPos({ left: rect.left + rect.width / 2, top: rect.bottom + 6 });
  };

  return (
    <span
      className={`inline-flex shrink-0 cursor-not-allowed [&_*]:cursor-not-allowed ${className}`}
      onMouseEnter={(event) => show(event.currentTarget)}
      onMouseLeave={() => setPos(null)}
      onFocus={(event) => show(event.currentTarget)}
      onBlur={() => setPos(null)}
    >
      {children}
      {pos &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[100001] -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow"
            style={{ left: pos.left, top: pos.top }}
          >
            Currently not available
          </span>,
          document.body,
        )}
    </span>
  );
}
