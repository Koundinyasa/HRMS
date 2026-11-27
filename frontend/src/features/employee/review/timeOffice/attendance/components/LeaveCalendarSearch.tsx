import { Search } from "lucide-react";
import type { LeaveCalendarSearchProps } from "../types/leavecalendar.types";

/**
 * Same search box design as Review > Leave Calendar: light grey box, soft border,
 * blue focus ring. Sized for the Attendance filter row (no extra padding).
 */
const LeaveCalendarSearch = ({
  searchTerm,
  setSearchTerm,
}: LeaveCalendarSearchProps) => {
  return (
    <div className="shrink-0 font-[Urbanist]">
      <div className="relative w-[220px] font-[Urbanist] sm:w-[250px]">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-[Urbanist]"
        />

        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Start Typing..."
          aria-label="Search employees"
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 font-[Urbanist]"
        />
      </div>
    </div>
  );
};

export default LeaveCalendarSearch;