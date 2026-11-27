import {
  useMemo,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import MissedPunchFilters from "../components/MissedPunchFilters";
import MissedPunchNavbar from "../components/MissedPunchNavbar";
import MissedPunchTable from "../components/MissedPunchTable";
import PunchRegularizationDialog from "../components/PunchRegularizationDialog";

import {
  useMissedPunch,
} from "../hooks/useMissedPunchEmployees";
import { useGetMissedPunchQuery } from "@/features/admin/Time & Office/TimeOffice/api/timeofficeApi";
import type { ProcessDrilldownRow } from "@/features/admin/Time & Office/TimeOffice/types/timeoffice.types";
import {
  getMonthStartDate,
  getTodayDate,
  formatDateForDisplay,
  isValidDate,
  validateDateRange,
} from "../validations/missedPunch.validation";
import type { MissedPunchFilters as MissedPunchFilterState } from "../types/missedPunch.types";

import type {
  MissedPunchEmployee,
} from "../types/missedPunch.types";

const normalizeFieldName = (field: string) =>
  field.replace(/[^a-z0-9]/gi, "").toLowerCase();

const getRowValue = (
  row: ProcessDrilldownRow,
  candidates: string[],
) => {
  const candidateNames = new Set(candidates.map(normalizeFieldName));
  const key = Object.keys(row).find((field) =>
    candidateNames.has(normalizeFieldName(field)),
  );
  return key ? String(row[key] ?? "") : "";
};

const matchesPunchDate = (punchDate: string, search: string) => {
  const normalizedSearch = search.replace(/[^a-z0-9]/gi, "").toLowerCase();
  if (!normalizedSearch) return false;

  const normalizedDate = `${punchDate} ${formatDateForDisplay(punchDate)}`
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();

  return normalizedDate.includes(normalizedSearch);
};

const getPunchDateForNavigation = (punchDate: string) => {
  if (!punchDate.includes("T")) return punchDate.slice(0, 10);

  const date = new Date(punchDate);
  if (Number.isNaN(date.getTime())) return punchDate.slice(0, 10);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toMissedPunchEmployee = (
  row: ProcessDrilldownRow,
): MissedPunchEmployee => ({
  ...row,
  employeeId: getRowValue(row, ["employeeId", "employeeCode", "employeeNo", "empId"]),
  employeeName: getRowValue(row, ["employeeName", "employeeFullName", "fullName", "name"]),
  punchDate: getRowValue(row, ["punchDate", "date", "attendanceDate"]),
});

const getPageNumbers = (totalPages: number, currentPage: number) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 2) return [1, 2, "…", totalPages] as const;
  if (currentPage >= totalPages - 1) {
    return [1, "…", totalPages - 1, totalPages] as const;
  }
  return [
    1,
    "…",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "…",
    totalPages,
  ] as const;
};

export default function MissedPunchPage({
  adminMode = false,
}: {
  adminMode?: boolean;
}) {
  return adminMode ? <AdminMissedPunchPage /> : <EmployeeMissedPunchPage />;
}

function EmployeeMissedPunchPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const {
    employees,
    isLoading,
    error,
    filters,
    setFromDate,
    setToDate,
    setSearchText,
    refetch,
  } = useMissedPunch();

  const filteredEmployees = useMemo(() => {
    const search =
      filters.searchText
        .trim()
        .toLowerCase();

    if (!search) {
      return employees;
    }

    return employees.filter(
      (employee) =>
        employee.employeeId
          .toLowerCase()
          .includes(search) ||
        employee.employeeName
          .toLowerCase()
          .includes(search) ||
        matchesPunchDate(employee.punchDate, search),
    );
  }, [
    employees,
    filters.searchText,
  ]);
  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedEmployees = useMemo(
    () =>
      filteredEmployees.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      ),
    [filteredEmployees, currentPage, pageSize],
  );

  const handleRegularize = (
    employee: MissedPunchEmployee,
  ) => {
    navigate(
      "../Punch",
      {
        state: {
          employeeId:
            employee.employeeId,

          selectedDate:
            getPunchDateForNavigation(employee.punchDate),
        },
      },
    );
  };

  return (
    <div className="min-h-full w-full min-w-0 bg-[#f4f5f9] p-3 sm:p-6">
      {/* Header / Navigation */}
      <MissedPunchNavbar
        filters={filters}
        onFromDateChange={(value) => {
          setFromDate(value);
          setPage(1);
        }}
        onToDateChange={(value) => {
          setToDate(value);
          setPage(1);
        }}
        onRefresh={() => {
          void refetch();
        }}
      />

      <MissedPunchFilters
        filters={filters}
        onSearchChange={(value) => {
          setSearchText(value);
          setPage(1);
        }}
      />

      {/* Error */}
      {error && (
        <div className="mt-4 rounded-lg border border-black bg-red-50 px-4 py-3 text-sm text-red-600 font-[Urbanist]">
          {error}
        </div>
      )}

      {/* Table */}
      <MissedPunchTable
        employees={paginatedEmployees}
        isLoading={isLoading}
        onAction={handleRegularize}
        showPagination={false}
      />
      {!isLoading && !error && filteredEmployees.length > 0 && (
        <div className="ml-auto mt-3 flex w-fit max-w-full flex-wrap items-center justify-end gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2 font-[Urbanist] text-[12px] text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 whitespace-nowrap">Rows per page</span>
            {[5, 10, 25, 50, 100].map((size) => (
              <Button
                key={size}
                type="button"
                variant="ghost"
                onClick={() => {
                  setPageSize(size);
                  setPage(1);
                }}
                aria-pressed={pageSize === size}
                className={`min-w-8 rounded-md px-2 py-1 font-semibold transition-colors ${
                  pageSize === size
                    ? "bg-sky-500 text-white shadow-sm hover:bg-sky-600"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {size}
              </Button>
            ))}
            <span className="ml-2 whitespace-nowrap">
              {(currentPage - 1) * pageSize + 1} to{" "}
              {Math.min(currentPage * pageSize, filteredEmployees.length)} of{" "}
              {filteredEmployees.length}
            </span>
          </div>
          <nav className="flex items-center gap-1" aria-label="Missed punch pagination">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </Button>
            {getPageNumbers(totalPages, currentPage).map((pageNumber, index) =>
              typeof pageNumber === "number" ? (
                <Button
                  key={`${pageNumber}-${index}`}
                  type="button"
                  variant="ghost"
                  onClick={() => setPage(pageNumber)}
                  aria-current={currentPage === pageNumber ? "page" : undefined}
                  className={`h-7 min-w-7 rounded px-2 font-semibold ${
                    currentPage === pageNumber
                      ? "bg-sky-500 text-white shadow-sm hover:bg-sky-600"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {pageNumber}
                </Button>
              ) : (
                <span key={`ellipsis-${index}`} className="px-1 text-slate-400" aria-hidden="true">
                  {pageNumber}
                </span>
              ),
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </Button>
          </nav>
        </div>
      )}
    </div>
  );
}

function AdminMissedPunchPage() {
  const [searchParams] = useSearchParams();
  const [selectedEmployee, setSelectedEmployee] = useState<MissedPunchEmployee | null>(null);
  const [submittedPunches, setSubmittedPunches] = useState<Set<string>>(() => new Set());
  // The Process dashboard opens this page with ?fromDate=&toDate=.
  const [filters, setFilters] = useState<MissedPunchFilterState>(() => {
    const fromDate = searchParams.get("fromDate");
    const toDate = searchParams.get("toDate");
    const isDate = (value: string | null): value is string =>
      Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && isValidDate(value));

    const validRange =
      isDate(fromDate) &&
      isDate(toDate) &&
      validateDateRange(fromDate, toDate) === null;

    return {
      fromDate: validRange ? fromDate : getMonthStartDate(),
      toDate: validRange ? toDate : getTodayDate(),
      searchText: "",
    };
  });

  const dateRangeError = validateDateRange(filters.fromDate, filters.toDate);

  const {
    data: rows = [],
    isFetching,
    isError,
    refetch,
  } = useGetMissedPunchQuery(
    { fromDate: filters.fromDate, tillDate: filters.toDate },
    { skip: Boolean(dateRangeError) },
  );

  const employees = useMemo(
    () => rows.map(toMissedPunchEmployee),
    [rows],
  );
  const filteredEmployees = useMemo(() => {
    const search = filters.searchText.trim().toLowerCase();
    return employees.filter((employee) => {
      const punchKey = `${employee.employeeId}|${employee.punchDate.slice(0, 10)}`;
      if (submittedPunches.has(punchKey)) return false;
      return !search ||
        employee.employeeId.toLowerCase().includes(search) ||
        employee.employeeName.toLowerCase().includes(search) ||
        matchesPunchDate(employee.punchDate, search);
    });
  }, [employees, filters.searchText, submittedPunches]);

  const updateFilter = (
    key: "fromDate" | "toDate" | "searchText",
    value: string,
  ) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="min-h-full w-full min-w-0 bg-[#f4f5f9] p-3 sm:p-6">
      <MissedPunchNavbar
        adminMode
        filters={filters}
        onFromDateChange={(value) => updateFilter("fromDate", value)}
        onToDateChange={(value) => updateFilter("toDate", value)}
        onRefresh={() => void refetch()}
      />
      <MissedPunchFilters
        filters={filters}
        onSearchChange={(value) => updateFilter("searchText", value)}
      />
      {dateRangeError && (
        <div role="alert" className="mt-4 rounded-lg border border-black bg-red-50 px-4 py-3 text-sm text-red-600 font-[Urbanist]">
          {dateRangeError}
        </div>
      )}
      {isError && !dateRangeError && (
        <div role="alert" className="mt-4 rounded-lg border border-black bg-red-50 px-4 py-3 text-sm text-red-600 font-[Urbanist]">
          Unable to load missed punch employees. Please try again.
        </div>
      )}
      <MissedPunchTable
        employees={dateRangeError ? [] : filteredEmployees}
        isLoading={isFetching}
        onAction={setSelectedEmployee}
      />
      {selectedEmployee && (
        <PunchRegularizationDialog
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
          onSaved={() => {
            const punchKey = `${selectedEmployee.employeeId}|${selectedEmployee.punchDate.slice(0, 10)}`;
            setSubmittedPunches((current) => new Set(current).add(punchKey));
          }}
        />
      )}
    </div>
  );
}
