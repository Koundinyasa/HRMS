import { Search } from "lucide-react";

import type {
  MissedPunchFiltersProps,
} from "../types/missedPunch.types";

export default function MissedPunchFilters({
  filters,
  onSearchChange,
}: MissedPunchFiltersProps) {
  return (
    <div className="mt-2 space-y-2 font-[Urbanist]">

      {/* =====================================================
          SEARCH / FILTER BAR
      ===================================================== */}

      <div className="punch-horizontal-scroll flex h-11 w-full min-w-0 max-w-sm items-center gap-3 rounded-xl border border-[#e0e5ec] bg-white px-3 sm:w-80 sm:px-4">
        <Search
          size={18}
          className="shrink-0 text-[#8ba2c5] font-[Urbanist]"
        />
        <input
          type="text"
          value={filters.searchText}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Start Typing..."
          aria-label="Search missed punch records"
          className="min-w-0 flex-1 bg-transparent text-sm text-[#374151] outline-none placeholder:text-[#9aa9bd]"
        />
      </div>
    </div>
  );
}
