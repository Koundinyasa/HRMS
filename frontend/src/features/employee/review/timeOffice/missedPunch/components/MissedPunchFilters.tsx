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

      <div className="punch-horizontal-scroll flex w-full min-w-0 items-center justify-between gap-3 overflow-x-auto rounded-xl border border-[#e0e5ec] bg-white px-3 py-3 sm:px-4">

        {/* SEARCH */}

        <div className="flex w-[150px] shrink-0 items-center gap-3">

          <Search
            size={20}
            className="shrink-0 text-[#8ba2c5] font-[Urbanist]"
          />

          <input
            type="text"
            value={
              filters.searchText
            }
            onChange={(event) =>
              onSearchChange(
                event.target.value,
              )
            }
            placeholder="Start Typing..."
            className="min-w-0 w-full bg-transparent text-sm text-[#374151] outline-none placeholder:text-[#9aa9bd]"
          />

        </div>

      </div>
    </div>
  );
}
