import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  Search,
  X,
} from "lucide-react";
import * as XLSX from "xlsx-js-style";
import DateField from "./DateField";
import DropdownSelect from "../../../components/DropdownSelect";
import { ROWS_PER_PAGE_OPTIONS } from "../constants/timeoffice.constants";
import type { ProcessDrilldownRow } from "../types/timeoffice.types";

const EMPLOYEE_ID_FIELDS = new Set(["employeeid", "employeecode", "employeeno", "empid"]);
const EMPLOYEE_NAME_FIELDS = new Set(["employeename", "employeefullname", "fullname", "empname", "name"]);

const normalizeField = (field: string) =>
  field.replace(/[^a-z0-9]/gi, "").toLowerCase();

const PagerButton = ({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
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

export default function TimeAttendanceEmployeeList({
  rows,
  isLoading,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onBack,
}: {
  rows: ProcessDrilldownRow[];
  isLoading: boolean;
  fromDate: string;
  toDate: string;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onBack: () => void;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const firstRow = rows[0] ?? {};
  const fields = Object.keys(firstRow);
  const employeeIdField = fields.find((field) => EMPLOYEE_ID_FIELDS.has(normalizeField(field)));
  const employeeNameField = fields.find((field) => EMPLOYEE_NAME_FIELDS.has(normalizeField(field)));
  const findField = (aliases: string[], fallback: string) =>
    fields.find((field) => aliases.includes(normalizeField(field))) ?? fallback;
  const columns = [
    { key: employeeIdField ?? "EmployeeID", label: "Employee ID" },
    { key: employeeNameField ?? "EmployeeName", label: "Employee Name" },
    {
      key: findField(["attendancedate", "date", "punchdate"], "AttendanceDate"),
      label: "Attendance Date",
    },
    {
      key: findField(["shiftorrotation", "shiftrotation", "shiftname", "rotation"], "ShiftOrRotation"),
      label: "Shift Or Rotation",
    },
  ];
  const gridTemplateColumns = [
    "minmax(120px, 1fr)",
    "minmax(180px, 1.4fr)",
    "minmax(135px, 1fr)",
    "minmax(180px, 1.4fr)",
  ].join(" ");

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(query),
      ),
    );
  }, [rows, search]);

  const lastPage = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const visibleRows = filteredRows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const firstVisibleRow = filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const downloadExcel = () => {
    if (rows.length === 0 || isLoading) return;

    const exportRows = [
      ["Time & Attendance"],
      ["From Date", fromDate, "To Date", toDate],
      columns.map((column) => column.label),
      ...filteredRows.map((row) => columns.map((column) => {
        const value = row[column.key];
        return value === null || value === undefined ? "" : String(value);
      })),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(exportRows);
    const lastColumn = Math.max(columns.length - 1, 0);
    const titleCell = worksheet.A1;
    if (titleCell) {
      titleCell.s = {
        font: { bold: true, color: { rgb: "FFFFFF" }, sz: 14 },
        fill: { patternType: "solid", fgColor: { rgb: "4472C4" } },
        alignment: { horizontal: "center" },
      };
    }

    for (let column = 0; column <= lastColumn; column += 1) {
      const address = XLSX.utils.encode_cell({ r: 2, c: column });
      const cell = worksheet[address];
      if (cell) {
        cell.s = {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { patternType: "solid", fgColor: { rgb: "4472C4" } },
          alignment: { vertical: "center" },
        };
      }
    }

    worksheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn } }];
    worksheet["!cols"] = columns.map((column) => ({
      wch: Math.max(16, Math.min(32, column.label.length + 4)),
    }));
    worksheet["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: 2, c: 0 },
        e: { r: Math.max(exportRows.length - 1, 2), c: lastColumn },
      }),
    };

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Time Attendance");
    XLSX.writeFile(workbook, `Time_Attendance_${fromDate}_${toDate}.xlsx`);
  };

  useEffect(() => {
    setPage(1);
  }, [rows.length, fromDate, toDate]);

  return (
    <div className="min-h-full w-full min-w-0 bg-[#f4f5f9]">
      <div className="mb-3 w-full min-w-0 overflow-visible rounded-xl border border-[#e0e5ec] bg-white px-3 py-2 shadow-sm">
        <div className="punch-horizontal-scroll w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain pb-1 [touch-action:pan-x]">
          <div className="flex w-max min-w-full items-center justify-between gap-3">
            <nav aria-label="Time & Attendance navigation" className="flex shrink-0 items-center gap-4">
              <span className="shrink-0 whitespace-nowrap border-b-2 border-sky-500 px-1 py-2 text-sm font-semibold text-sky-500">
                Time &amp; Attendance
              </span>
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm text-slate-600"
              >
                <ChevronLeft size={16} /> Back
              </button>
              <DateField
                label="From"
                value={fromDate}
                onChange={onFromDateChange}
                fixedCalendarPosition
                className="flex w-[170px] shrink-0 items-center gap-2 whitespace-nowrap text-sm text-slate-700 sm:w-[200px]"
              />
              <DateField
                label="To"
                value={toDate}
                onChange={onToDateChange}
                align="right"
                fixedCalendarPosition
                className="flex w-[170px] shrink-0 items-center gap-2 whitespace-nowrap text-sm text-slate-700 sm:w-[200px]"
              />
              <button
                type="button"
                title="Download Excel"
                aria-label="Download Time and Attendance Excel"
                onClick={downloadExcel}
                disabled={isLoading || rows.length === 0}
                className="shrink-0 text-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FileSpreadsheet size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 space-y-2 font-[Urbanist]">
        <div className="flex h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 shadow-sm">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Start Typing..."
            aria-label="Search employees"
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-slate-400 focus:ring-0"
          />
          {search && (
            <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear search" className="shrink-0 text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="punch-horizontal-scroll mt-3 w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain [touch-action:pan-x]">
        <div className="w-full min-w-[760px] space-y-3">
          <div
            className="grid w-full min-w-full items-center gap-6 rounded-lg bg-[#d8edf9] px-3 py-4 text-sm font-semibold text-[#172554] font-[Urbanist]"
            style={{ gridTemplateColumns }}
          >
            {columns.map((column) => (
              <div key={column.key}>{column.label}</div>
            ))}
          </div>

          {isLoading ? (
            <div className="rounded-lg bg-white px-3 py-8 text-center text-sm text-[#68758a] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]">
              Loading employees...
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="rounded-lg bg-white px-3 py-8 text-center text-sm text-[#68758a] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]">
              No employees found.
            </div>
          ) : (
            visibleRows.map((row, index) => (
              <div
                key={`${row[employeeIdField ?? "EmployeeID"] ?? "employee"}-${index}`}
                className="grid w-full min-w-full items-center gap-6 rounded-lg bg-white px-3 py-4 text-sm text-[#172554] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]"
                style={{ gridTemplateColumns }}
              >
                {columns.map((column) => (
                  <div key={column.key} className="min-w-0 break-words font-medium">
                    {row[column.key] ?? "—"}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </div>

      <div aria-label="T&A pagination" className="mt-3 flex flex-wrap items-center justify-end gap-4 rounded-xl border border-[#e0e5ec] bg-white px-4 py-2 text-sm text-slate-600">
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
          {firstVisibleRow} to {Math.min(currentPage * pageSize, filteredRows.length)} of {filteredRows.length}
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
    </div>
  );
}
