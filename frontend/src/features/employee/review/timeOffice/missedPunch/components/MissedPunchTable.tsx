import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import MissedPunchRow from "./MissedPunchRow";
import DropdownSelect from "@/features/admin/components/DropdownSelect";
import { ROWS_PER_PAGE_OPTIONS } from "@/features/admin/Time & Office/TimeOffice/constants/timeoffice.constants";

import type {
  MissedPunchTableProps,
} from "../types/missedPunch.types";

function PagerButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export default function MissedPunchTable({
  employees,
  isLoading,
  onAction,
  showPagination = true,
}: MissedPunchTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const lastPage = Math.max(1, Math.ceil(employees.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const firstRow = employees.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  // showPagination={false}: the page already passes one page of rows and
  // draws its own pager, so show the rows as given and hide this pager.
  const visibleEmployees = showPagination
    ? employees.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : employees;

  useEffect(() => {
    setPage(1);
  }, [employees]);

  return (
    <>
      <div className="punch-horizontal-scroll mt-3 w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain [touch-action:pan-x]">
        <div className="w-full min-w-[760px] space-y-3">
          <div className="grid w-full grid-cols-[180px_300px_110px_minmax(50px,1fr)] items-center gap-8 rounded-lg bg-[#d8edf9] px-3 py-4 text-sm font-semibold text-[#172554]">
            <div>Employee ID</div>
            <div>Employee Name</div>
            <div>Punch Date</div>
            <div className="text-right">Action</div>
          </div>

          {isLoading ? (
            <div className="rounded-lg bg-white px-3 py-8 text-center text-sm text-[#68758a] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]">
              Loading...
            </div>
          ) : employees.length === 0 ? (
            <div className="rounded-lg bg-white px-3 py-8 text-center text-sm text-[#68758a] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]">
              No missed punches found
            </div>
          ) : (
            visibleEmployees.map((employee) => (
              <MissedPunchRow
                key={`${employee.employeeId}-${employee.punchDate}`}
                employee={employee}
                onAction={onAction}
              />
            ))
          )}
        </div>
      </div>

      {showPagination && (
      <div aria-label="Missed Punch pagination" className="mt-3 flex flex-wrap items-center justify-end gap-4 rounded-xl border border-[#e0e5ec] bg-white px-4 py-2 text-sm text-slate-600">
        <label className="flex items-center gap-2">
          Rows per page
          <DropdownSelect
            options={[5, ...ROWS_PER_PAGE_OPTIONS.filter((size) => size !== 5)].map((size) => ({
              label: String(size),
              value: String(size),
            }))}
            value={String(pageSize)}
            onChange={(value) => {
              setPageSize(Number(value));
              setPage(1);
            }}
            align="right"
            menuClassName="w-20"
            className="h-7 rounded-lg border border-slate-200 bg-white px-1.5"
          />
        </label>
        <span>
          {firstRow} to {Math.min(currentPage * pageSize, employees.length)} of {employees.length}
        </span>
        <div className="flex items-center gap-1">
          <PagerButton label="First page" disabled={currentPage === 1} onClick={() => setPage(1)}>
            <ChevronsLeft size={15} />
          </PagerButton>
          <PagerButton label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
            <ChevronLeft size={15} />
          </PagerButton>
          <span className="px-2 font-medium text-slate-700">
            Page {currentPage} of {lastPage}
          </span>
          <PagerButton label="Next page" disabled={currentPage >= lastPage} onClick={() => setPage(currentPage + 1)}>
            <ChevronRight size={15} />
          </PagerButton>
          <PagerButton label="Last page" disabled={currentPage >= lastPage} onClick={() => setPage(lastPage)}>
            <ChevronsRight size={15} />
          </PagerButton>
        </div>
      </div>
      )}
    </>
  );
}
