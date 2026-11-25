import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isValid,
  isAfter,
  isBefore,
  isWeekend,
  parse,
  startOfMonth,
  startOfWeek,
  startOfDay,
  subMonths,
} from "date-fns";
import { DatePicker, type DatePickerCell } from "@/components/ui/datepicker";
import type { DateFieldProps } from "../types/timeoffice.types";

const ISO_FORMAT = "yyyy-MM-dd";
const TEXT_FORMAT = "dd-MM-yyyy";
const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const today = () => startOfDay(new Date());

/**
 * State + calendar-grid generation for the headless DatePicker. `value`/`onChange`
 * are ISO ("yyyy-MM-dd"), matching what backends and <input type="date"> both use.
 */
function useDatePicker(
  value: string,
  onChange: (iso: string) => void,
  allowFutureDates: boolean,
  minDate?: string,
  maxDate?: string,
) {
  const selected = value ? parse(value, ISO_FORMAT, new Date()) : undefined;
  const validSelected = selected && isValid(selected) ? selected : undefined;
  const minDateValue = minDate ? parse(minDate, ISO_FORMAT, new Date()) : undefined;
  const maxDateValue = maxDate ? parse(maxDate, ISO_FORMAT, new Date()) : undefined;
  const validMinDate = minDateValue && isValid(minDateValue) ? startOfDay(minDateValue) : undefined;
  const validMaxDate = maxDateValue && isValid(maxDateValue) ? startOfDay(maxDateValue) : undefined;
  const isDateDisabled = (date: Date) => {
    if (!isValid(date)) return true;
    const day = startOfDay(date);
    return (
      (!allowFutureDates && isAfter(day, today())) ||
      Boolean(validMinDate && isBefore(day, validMinDate)) ||
      Boolean(validMaxDate && isAfter(day, validMaxDate))
    );
  };

  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(validSelected ?? validMinDate ?? new Date());
  const [text, setText] = useState(validSelected ? format(validSelected, TEXT_FORMAT) : "");
  const [previousValue, setPreviousValue] = useState(value);

  // Stay in sync when `value` changes from outside the picker (e.g. a reset).
  if (value !== previousValue) {
    setPreviousValue(value);
    setText(validSelected ? format(validSelected, TEXT_FORMAT) : "");
    if (validSelected) setViewMonth(validSelected);
  }

  const cells = useMemo<DatePickerCell[]>(() => {
    const gridStart = startOfWeek(startOfMonth(viewMonth));
    const gridEnd = endOfWeek(endOfMonth(viewMonth));
    return eachDayOfInterval({ start: gridStart, end: gridEnd }).map((day) => ({
      iso: format(day, ISO_FORMAT),
      day: day.getDate(),
      inMonth: isSameMonth(day, viewMonth),
      disabled: isDateDisabled(day),
      isweekend: isWeekend(day),
      selected: validSelected ? isSameDay(day, validSelected) : false,
    }));
  }, [viewMonth, validSelected, allowFutureDates, minDate, maxDate, isDateDisabled]);

  const commit = (date: Date) => {
    onChange(format(date, ISO_FORMAT));
    setViewMonth(date);
    setText(format(date, TEXT_FORMAT));
  };

  return {
    text,
    onTextChange: (raw: string) => {
      setText(raw);
      const parsed = parse(raw, TEXT_FORMAT, new Date());
      if (raw.length === TEXT_FORMAT.length && isValid(parsed) && !isDateDisabled(parsed)) commit(parsed);
    },
    onBlur: () => setText(validSelected ? format(validSelected, TEXT_FORMAT) : ""),
    isInvalid: text.length > 0 && isDateDisabled(parse(text, TEXT_FORMAT, new Date())),
    placeholder: "dd-mm-yyyy",

    open,
    onOpenChange: (nextOpen: boolean) => {
      if (nextOpen && !validSelected && validMinDate) setViewMonth(validMinDate);
      setOpen(nextOpen);
    },

    monthLabel: format(viewMonth, "MMMM yyyy"),
    weekdayLabels: WEEKDAY_LABELS,
    cells,

    onSelectDay: (iso: string) => {
      const date = parse(iso, ISO_FORMAT, new Date());
      if (isDateDisabled(date)) return;
      commit(date);
      setOpen(false);
    },
    onPrevMonth: () => setViewMonth((month) => subMonths(month, 1)),
    onNextMonth: () => setViewMonth((month) => addMonths(month, 1)),
    onClear: () => {
      onChange("");
      setText("");
    },
    onToday: () => {
      const currentDate = new Date();
      if (!isDateDisabled(currentDate)) {
        commit(currentDate);
      setOpen(false);
      }
    },
  };
}

/** Wraps the shared DatePicker + useDatePicker so callers just pass an ISO value/onChange, like a native date input. */
export default function DateField({
  label,
  value,
  onChange,
  className,
  inputClassName,
  allowFutureDates = false,
  minDate,
  maxDate,
  align,
  onOpenChange,
  fixedCalendarPosition,
  portal,
}: DateFieldProps) {
  const picker = useDatePicker(value, onChange, allowFutureDates, minDate, maxDate);

  return (
    <label className={className ?? "flex items-center gap-2 text-sm text-slate-600"}>
      {label}
      <DatePicker
        {...picker}
        align={align}
        inputClassName={inputClassName}
        fixedPosition={fixedCalendarPosition}
        portal={portal}
        onOpenChange={(open) => {
          picker.onOpenChange(open);
          onOpenChange?.(open);
        }}
      />
    </label>
  );
}
