import { Search } from "lucide-react";
import type { LeaveCalendarSearchProps } from "../types/leavecalendar.types";

const LeaveCalendarSearch = ({
  searchTerm,
  setSearchTerm,
}: LeaveCalendarSearchProps) => {
  return (
    <div className="shrink-0 px-3 py-3 font-[Urbanist]">
      <div className="relative w-full max-w-sm font-[Urbanist] sm:w-[250px]">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-[Urbanist]"
        />

        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Start Typing..."
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 font-[Urbanist]"
        />
      </div>
    </div>
  );
};

export default LeaveCalendarSearch;