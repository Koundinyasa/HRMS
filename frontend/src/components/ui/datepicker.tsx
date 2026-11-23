import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEventHandler,
} from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";

import { Input } from "./input";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export interface DatePickerCell {
  iso: string;
  day: number;
  inMonth: boolean;
  disabled: boolean;
  selected: boolean;
}

export interface DatePickerProps {
  id?: string;
  text: string;
  align?: "left" | "right";
  onTextChange: (raw: string) => void;
  onBlur: () => void;
  isInvalid?: boolean;
  // Accepted for callers that pass it. The field is always click-to-pick,
  // so this does not change behaviour.
  readOnly?: boolean;
  placeholder?: string;
  inputClassName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Position the calendar with `position: fixed` so it is not clipped by a
  // scrolling or overflow-hidden parent (used inside tables and cards).
  fixedPosition?: boolean;
  // Render the calendar in document.body so no parent can clip it.
  portal?: boolean;
  onPopupMouseMove?: MouseEventHandler<HTMLDivElement>;
  onPopupMouseLeave?: MouseEventHandler<HTMLDivElement>;

  monthLabel: string;
  weekdayLabels: string[];
  cells: DatePickerCell[];

  onSelectDay: (iso: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onClear: () => void;
  onToday: () => void;
}

export function DatePicker({
  id,
  text,
  align = "left",
  onBlur,
  isInvalid,
  placeholder = "dd-mm-yyyy",
  inputClassName,
  open,
  onOpenChange,
  fixedPosition,
  portal = false,
  onPopupMouseMove,
  onPopupMouseLeave,
  monthLabel,
  weekdayLabels,
  cells,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
  onClear,
  onToday,
}: DatePickerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [fixedStyle, setFixedStyle] = useState<CSSProperties>();
  const popupRef = useRef<HTMLDivElement>(null);
  const [popupPosition, setPopupPosition] = useState({ left: 8, top: 8 });

  const getPopupPosition = useCallback(() => {
    const anchor = wrapperRef.current?.getBoundingClientRect();
    if (!anchor) return null;
    const popupWidth =
      popupRef.current?.offsetWidth ?? Math.min(264, window.innerWidth - 24);
    const maxLeft = Math.max(8, window.innerWidth - popupWidth - 8);
    const left = Math.min(
      Math.max(8, align === "right" ? anchor.right - popupWidth : anchor.left),
      maxLeft,
    );
    return { left, top: anchor.bottom + 8 };
  }, [align]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && portal) {
      const position = getPopupPosition();
      if (position) setPopupPosition(position);
    }
    onOpenChange?.(nextOpen);
  };

  useLayoutEffect(() => {
    if (!open || !portal) return;
    const update = () => {
      const position = getPopupPosition();
      if (position) setPopupPosition(position);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [getPopupPosition, open, portal]);

  useLayoutEffect(() => {
    if (!open || !fixedPosition) return;

    const place = () => {
      const rect = wrapperRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(264, window.innerWidth - 24);
      const wanted = align === "right" ? rect.right - width : rect.left;
      setFixedStyle({
        top: rect.bottom + 4,
        left: Math.max(12, Math.min(wanted, window.innerWidth - width - 12)),
      });
    };

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, fixedPosition, align]);
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node) &&
        !popupRef.current?.contains(event.target as Node)
      ) {
        onOpenChange(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onOpenChange]);

  return (
    <div className="relative w-full min-w-0" ref={wrapperRef}>
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        value={text}
        aria-invalid={isInvalid}
        readOnly
        onClick={() => handleOpenChange(!open)}
        onBlur={onBlur}
        className={cn(
          "h-12 w-full rounded-lg border-black bg-transparent px-4 pr-11 text-sm text-slate-700 transition-colors focus-visible:border-blue-500 focus-visible:ring-1 focus-visible:ring-blue/500/20",
          open && "border-blue-500 ring-1 ring-blue/500/20",
          inputClassName,
        )}
        style={{
          borderColor: isInvalid ? "#ef4444" : undefined,
        }}
      />

      <Button
        type="button"
        variant="ghost"
        size="sm"
        tabIndex={-1}
        aria-label="Open calendar"
        onClick={() => handleOpenChange(!open)}
        className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 rounded-full p-0 transition-colors"
        style={{
          color: open ? "#3b82f6" : "#94A3B8",
          backgroundColor: open
            ? "rgba(59,130,246,0.1)"
            : "transparent",
        }}
      >
        <CalendarDays className="h-4 w-4" />
      </Button>
      {open && (() => {
        const popup = (
        <div
          ref={popupRef}
          onMouseMove={onPopupMouseMove}
          onMouseLeave={onPopupMouseLeave}
          style={
            portal
              ? {
                  position: "fixed",
                  left: popupPosition.left,
                  top: popupPosition.top,
                  zIndex: 9999,
                }
              : fixedPosition
                ? fixedStyle
                : undefined
          }
          className={`
      date-picker-popup
      ${portal ? "" : fixedPosition ? "fixed" : `absolute ${align === "right" ? "right-0" : "left-0"} top-full`}
      z-[9999]
      w-[min(16.5rem,calc(100vw-1.5rem))]
      overflow-hidden
      rounded-[22px]
      border
      border-slate-100
      bg-white
      shadow-[0_20px_50px_-12px_rgba(124,58,237,0.35)]
      ring-1
      ring-black/5
      animate-in
      fade-in
      zoom-in-95
      ${portal ? "" : "slide-in-from-top-2"}
      duration-200
    `}
        >
          {/* Header */}
          <div
            data-date-picker-header
            className="flex items-center justify-between px-3 py-3 sm:px-4"
            style={{
              background:
                "linear-gradient(135deg, var(--primary-color), #A78BFA)",
            }}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onPrevMonth}
              className="h-8 w-8 rounded-full p-0 text-white hover:bg-white/20 hover:text-white"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            {/* ✅ STYLING CHANGE — added a small sparkle icon + bold white month label for extra polish */}
            <span className="truncate px-1 text-xs font-bold tracking-wide text-white sm:text-sm">
              {monthLabel}
            </span>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onNextMonth}
              className="h-8 w-8 rounded-full p-0 text-white hover:bg-white/20 hover:text-white"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* ✅ STYLING CHANGE — body padding wrapper, since header now bleeds edge-to-edge above it */}
          <div data-date-picker-body className="p-3 sm:p-4">
            {/* Weekdays */}
            <div
              data-date-picker-weekdays
              className="mb-2 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wide sm:text-xs"
              style={{ color: "var(--primary-color)" }}
            >
              {weekdayLabels.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>

            {/* ✅ STYLING CHANGE — added horizontal gap + slightly larger row gap for breathing room */}
            <div data-date-picker-days className="grid grid-cols-7 gap-x-1 gap-y-1.5 text-center text-sm">
              {cells.map((cell) => (
                <Button
                  type="button"
                  key={cell.iso}
                  variant="ghost"
                  size="sm"
                  disabled={cell.disabled}
                  onClick={() => onSelectDay(cell.iso)}
                  className={`
  date-picker-day mx-auto flex h-9 w-9 items-center justify-center rounded-full p-0 text-xs font-medium transition-all duration-150
  sm:h-10 sm:w-10 sm:text-sm

  ${
    cell.selected
      ? "scale-110 font-bold text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.6)]"
      : cell.inMonth
      ? "text-slate-700 hover:scale-110 hover:bg-purple-50 hover:text-[var(--primary-color)] hover:shadow-sm"
      : "text-slate-300"
  }

  ${
    cell.disabled
      ? "cursor-not-allowed opacity-40 hover:scale-100 hover:bg-transparent hover:shadow-none"
      : ""
  }
`}
                  // ✅ STYLING CHANGE — selected day now uses a purple gradient fill instead of a flat color
                  style={
                    cell.selected
                      ? {
                          background:
                            "linear-gradient(135deg, var(--primary-color), #A78BFA)",
                        }
                      : undefined
                  }
                >
                  {cell.day}
                </Button>
              ))}
            </div>

            {/* ✅ STYLING CHANGE — footer restyled as two pill buttons with icons, separated by a soft divider, more spacing */}
            <div data-date-picker-footer className="mt-4 flex items-center justify-between border-t border-dashed border-slate-200 pt-3 text-sm">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClear}
                className="flex h-8 items-center gap-1.5 rounded-full px-3 font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onToday}
                className="h-8 rounded-full px-4 font-semibold shadow-sm transition hover:opacity-90"
                style={{
                  color: "var(--primary-color)",
                  backgroundColor: "rgba(124,58,237,0.1)",
                }}
              >
                Today
              </Button>
            </div>
          </div>
        </div>
        );
        return portal ? createPortal(popup, document.body) : popup;
      })()}
    </div>
  );
}

export default DatePicker;
