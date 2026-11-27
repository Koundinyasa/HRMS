import { Search } from "lucide-react";
import FilterDropdown from "@/features/admin/components/FilterDropdown";
import DateField from "@/features/admin/Time & Office/TimeOffice/components/DateField";
import type { ForceLeaveApprovalFilterBarProps } from "../types/forceapproval.types";

export default function ForceLeaveApprovalFilterBar({
  show,
  searchValue,
  fromDate,
  toDate,
  filters,
  options,
  onSearchChange,
  onFromDateChange,
  onToDateChange,
  onFilterChange,
}: ForceLeaveApprovalFilterBarProps) {
  return (
    <div className={`relative min-w-0 overflow-visible rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm ${show ? "" : "hidden"}`}>
      <div className="relative flex min-w-0 items-center gap-1 font-[Urbanist]">
        <div className="-mx-1 min-w-0 flex-1 overflow-x-auto overscroll-x-contain px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex min-h-[40px] w-max flex-nowrap items-center gap-2">
            <div className="flex h-9 w-[200px] min-w-[150px] shrink-0 items-center rounded-lg border border-transparent bg-slate-100 px-2.5 transition-colors focus-within:border-indigo-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-50">
              <Search size={17} strokeWidth={1.8} className="mr-2 shrink-0 text-[#8FA0C2]" />
              <input
                type="text"
                value={searchValue}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Start Typing..."
                className="min-w-0 w-full border-0 bg-transparent text-sm font-medium text-[#27364F] outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="flex w-max flex-nowrap items-center gap-2">
              {([
              ["branch", "Branch"],
              ["salaryStructure", "Salary Structure"],
              ["leave", "Leave"],
              ["attendance", "Attendance"],
              ["designation", "Designation"],
              ["empStatus", "Emp Status"],
            ] as const).map(([key, label]) => (
              <FilterDropdown
                key={key}
                label={label}
                options={options[key]}
                selected={(filters[key] as string[]) ?? []}
                onChange={(value) => onFilterChange(key, value)}
                appearance="employee-list"
                variant="chip"
                portal
                hideScrollbar
              />
              ))}
            </div>

            <DateField
              label="From"
              value={fromDate}
              onChange={onFromDateChange}
              className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-600 [&>div]:w-[150px]"
              inputClassName="!h-8 !w-full !rounded-xl !px-3 !pr-10 !text-xs"
              maxDate={toDate || undefined}
              allowFutureDates
              portal
            />

            <DateField
              label="To"
              value={toDate}
              onChange={onToDateChange}
              className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-600 [&>div]:w-[150px]"
              inputClassName="!h-8 !w-full !rounded-xl !px-3 !pr-10 !text-xs"
              minDate={fromDate || undefined}
              allowFutureDates
              portal
            />

          </div>
        </div>
      </div>
    </div>
  );
}
