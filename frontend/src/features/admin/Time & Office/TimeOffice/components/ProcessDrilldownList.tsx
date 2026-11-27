import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClockFading,
  FileSpreadsheet,
  Filter,
  Search,
  X,
} from "lucide-react";
import { loadXlsxStyle } from "@/shared/utils/loadXlsx";
import DropdownSelect from "../../../components/DropdownSelect";
import { ROWS_PER_PAGE_OPTIONS } from "../constants/timeoffice.constants";
import { INSIGHT_TILES } from "../constants/regularization.mock";
import type { ProcessDrilldownListProps, ProcessDrilldownRow } from "../types/timeoffice.types";
import DateField from "./DateField";

/** Column labels the backend hasn't confirmed yet -- humanised from whatever keys come back. */
const toLabel = (key: string) =>
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

const EMPLOYEE_ID_FIELDS = new Set(["employeeid", "employeecode", "employeeno", "empid"]);
const EMPLOYEE_NAME_FIELDS = new Set(["employeename", "employeefullname", "fullname", "empname", "name"]);

const normalizeField = (field: string) =>
  field.replace(/[^a-z0-9]/gi, "").toLowerCase();

const getRowField = (row: ProcessDrilldownRow, key: string) => {
  if (key in row) return row[key];
  const normalizedKey = normalizeField(key);
  const actualKey = Object.keys(row).find((field) => normalizeField(field) === normalizedKey);
  return actualKey ? row[actualKey] : undefined;
};

const toCsv = (columns: string[], rows: ProcessDrilldownRow[]) => {
  const header = columns.map(toLabel).join(",");
  const body = rows.map((row) => columns.map((col) => `"${row[col] ?? ""}"`).join(","));
  return [header, ...body].join("\n");
};

export default function ProcessDrilldownList({
  title,
  rows,
  isLoading,
  onBack,
  scrollable = false,
  enablePagination = false,
  fromDate,
  toDate,
  exportPeriod,
  onFromDateChange,
  onToDateChange,
}: ProcessDrilldownListProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [searchTerm, setSearchTerm] = useState("");
  const showPagination = enablePagination || title.trim().toLowerCase() === "missed punch";
  const isNonTimeAttendance = title.trim().toLowerCase() === "non time & attendance";
  const isShiftUnassigned = title.trim().toLowerCase() === "shift unassigned";
  const isProcessed = title.trim().toLowerCase() === "processed";
  const isTaInsight = INSIGHT_TILES.some((tile) => tile.label.toLowerCase() === title.trim().toLowerCase());
  const showSearch = isNonTimeAttendance || isShiftUnassigned || isProcessed || title.trim().toLowerCase() === "missed punch";
  const hasStyledExcelExport = isNonTimeAttendance || isShiftUnassigned || isProcessed || isTaInsight;
  const dataColumns = Object.keys(rows[0] ?? {});
  const centerColumns = title.trim().toLowerCase() === "shift unassigned";
  const employeeIdField = dataColumns.find((field) => EMPLOYEE_ID_FIELDS.has(normalizeField(field)));
  const employeeNameField = dataColumns.find((field) => EMPLOYEE_NAME_FIELDS.has(normalizeField(field)));
  const getFieldKey = (aliases: string[], fallback: string) =>
    dataColumns.find((field) => aliases.includes(normalizeField(field))) ?? fallback;
  const columns = isTaInsight
    ? dataColumns.map((field) => ({ key: field, label: toLabel(field) }))
    : isNonTimeAttendance
    ? [
        { key: employeeIdField ?? "EmployeeID", label: "Employee ID" },
        { key: employeeNameField ?? "EmployeeName", label: "Employee Name" },
        {
          key: getFieldKey(["attendancedate", "date", "punchdate"], "AttendanceDate"),
          label: "Attendance Date",
        },
        {
          key: getFieldKey(["shiftorrotation", "shiftrotation", "shiftname", "rotation"], "ShiftOrRotation"),
          label: "Shift Or Rotation",
        },
      ]
    : [
        { key: employeeIdField ?? "EmployeeID", label: "Employee ID" },
        { key: employeeNameField ?? "EmployeeName", label: "Employee Name" },
        ...dataColumns
          .filter((field) => {
            const normalized = normalizeField(field);
            return !EMPLOYEE_ID_FIELDS.has(normalized) && !EMPLOYEE_NAME_FIELDS.has(normalized);
          })
          .map((field) => ({ key: field, label: toLabel(field) })),
      ];
  const gridTemplateColumns = isNonTimeAttendance
    ? "180px 300px minmax(110px, 1fr) minmax(180px, 1fr)"
    : isShiftUnassigned
      ? ["240px", "360px", ...columns.slice(2).map(() => "minmax(140px, 1fr)")].join(" ")
    : [
        "180px",
        columns.length > 2 ? "300px" : "minmax(300px, 1fr)",
        ...columns.slice(2).map(() => "minmax(110px, 1fr)"),
      ].join(" ");
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredRows = showSearch && normalizedSearch
    ? rows.filter((row) => Object.values(row).some((value) => String(value ?? "").toLowerCase().includes(normalizedSearch)))
    : rows;
  const lastPage = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const firstRow = filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const visibleRows = showPagination
    ? filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : filteredRows;

  useEffect(() => {
    setPage(1);
    setSearchTerm("");
  }, [title, rows.length]);


  const handleExport = async () => {
    if (hasStyledExcelExport) {
      const XLSX = await loadXlsxStyle();
      const hasInsightExportPeriod = isTaInsight && Boolean(exportPeriod);
      const exportFromDate = exportPeriod?.fromDate ?? fromDate;
      const exportToDate = exportPeriod?.toDate ?? toDate;
      const exportRows: unknown[][] = [
        [title],
        ...(hasInsightExportPeriod
          ? [["Months", exportPeriod!.monthLabel], ["From Date", exportFromDate, "To Date", exportToDate]]
          : exportFromDate !== undefined && exportToDate !== undefined
          ? [["From Date", exportFromDate, "To Date", exportToDate]]
          : []),
        columns.map((column) => column.label),
        ...rows.map((row) => columns.map((column) => {
          const value = getRowField(row, column.key);
          return value === null || value === undefined ? "" : String(value);
        })),
      ];
      const worksheet = XLSX.utils.aoa_to_sheet(exportRows);
      const lastColumn = Math.max(columns.length - 1, 0);
      const headerRow = hasInsightExportPeriod
        ? 3
        : exportFromDate !== undefined && exportToDate !== undefined
          ? 2
          : 1;
      const titleCell = worksheet.A1;

      if (titleCell) {
        titleCell.s = {
          font: { bold: true, color: { rgb: "FFFFFF" }, sz: 14 },
          fill: { patternType: "solid", fgColor: { rgb: "4472C4" } },
          alignment: { horizontal: "center" },
        };
      }

      for (let column = 0; column <= lastColumn; column += 1) {
        const address = XLSX.utils.encode_cell({ r: headerRow, c: column });
        const cell = worksheet[address];
        if (cell) {
          cell.s = {
            font: { bold: true, color: { rgb: "FFFFFF" } },
            fill: { patternType: "solid", fgColor: { rgb: "4472C4" } },
            alignment: { vertical: "center" },
          };
        }
      }

      const blackGridBorder = {
        top: { style: "thin", color: { rgb: "000000" } },
        bottom: { style: "thin", color: { rgb: "000000" } },
        left: { style: "thin", color: { rgb: "000000" } },
        right: { style: "thin", color: { rgb: "000000" } },
      };
      if (isTaInsight) {
        for (let row = 0; row < exportRows.length; row += 1) {
          for (let column = 0; column <= lastColumn; column += 1) {
            const address = XLSX.utils.encode_cell({ r: row, c: column });
            const cell = worksheet[address];
            if (cell) cell.s = { ...cell.s, border: blackGridBorder };
          }
        }
      }

      worksheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn } }];
      worksheet["!cols"] = columns.map((column) => ({
        wch: Math.max(16, Math.min(32, column.label.length + 4)),
      }));
      worksheet["!autofilter"] = {
        ref: XLSX.utils.encode_range({
          s: { r: headerRow, c: 0 },
          e: { r: Math.max(exportRows.length - 1, headerRow), c: lastColumn },
        }),
      };

      const workbook = XLSX.utils.book_new();
      const exportName = isTaInsight
        ? title.trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "")
        : isShiftUnassigned
        ? "Shift_Unassigned"
        : isProcessed
          ? "Processed"
          : "Non_Time_Attendance";
      const sheetName = isTaInsight
        ? title.trim().replace(/[\\/?*[\]:]/g, " ").slice(0, 31)
        : isShiftUnassigned
        ? "Shift Unassigned"
        : isProcessed
          ? "Processed"
          : "Non Time Attendance";
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      const monthSuffix = hasInsightExportPeriod ? `_${exportPeriod!.monthLabel}` : "";
      XLSX.writeFile(workbook, `${exportName}${monthSuffix}_${exportFromDate ?? "all"}_${exportToDate ?? "dates"}.xlsx`);
      return;
    }

    const blob = new Blob([toCsv(dataColumns, rows)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/\s+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-w-0 max-w-full flex-col">
      <div className="mb-3 w-full min-w-0 overflow-visible rounded-xl border border-[#e0e5ec] bg-white px-3 py-2 shadow-sm">
        <div className="punch-horizontal-scroll w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain pb-1 [touch-action:pan-x]">
          <div className="flex w-max min-w-full items-center justify-between gap-3">
            <nav aria-label={`${title} navigation`} className="flex shrink-0 items-center gap-4">
              <span className="shrink-0 whitespace-nowrap border-b-2 border-sky-500 px-1 py-2 text-sm font-semibold text-sky-500">
                {title}
              </span>
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm text-slate-600"
                >
                  <ChevronLeft size={16} /> Back
                </button>
              )}
              {fromDate !== undefined && toDate !== undefined && (
                <>
                  <DateField
                    label="From"
                    value={fromDate}
                    onChange={(value) => onFromDateChange?.(value)}
                    fixedCalendarPosition
                    className="flex w-[170px] shrink-0 items-center gap-2 whitespace-nowrap text-sm text-slate-700 sm:w-[200px]"
                  />
                  <DateField
                    label="To"
                    value={toDate}
                    onChange={(value) => onToDateChange?.(value)}
                    align="right"
                    fixedCalendarPosition
                    className="flex w-[170px] shrink-0 items-center gap-2 whitespace-nowrap text-sm text-slate-700 sm:w-[200px]"
                  />
                  {!isNonTimeAttendance && !isShiftUnassigned && !isProcessed && (
                    <>
                      <button type="button" title="Filter" aria-label="Filter" className="shrink-0 text-slate-400">
                        <Filter size={19} />
                      </button>
                      <button type="button" title="History unavailable" aria-label="History unavailable" disabled className="shrink-0 cursor-not-allowed text-slate-300 disabled:cursor-not-allowed">
                        <ClockFading size={19} />
                      </button>
                    </>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={handleExport}
                disabled={rows.length === 0}
                title={hasStyledExcelExport ? "Export to Excel" : "Export to CSV"}
                className="h-8 w-8 shrink-0 flex items-center justify-center rounded-lg border border-slate-200 text-emerald-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <FileSpreadsheet size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {showSearch && (
        <div className="mb-2 flex h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 shadow-sm">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setPage(1);
            }}
            placeholder="Start Typing..."
            aria-label={`Search ${title}`}
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-slate-400 focus:ring-0"
          />
          {searchTerm && (
            <button type="button" onClick={() => { setSearchTerm(""); setPage(1); }} aria-label="Clear search" className="shrink-0 text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          )}
        </div>
      )}

      <div
        className={`mt-3 w-full min-w-0 max-w-full ${
          isProcessed
            ? "overflow-hidden"
            : "punch-horizontal-scroll overflow-x-auto overscroll-x-contain pb-2 [touch-action:pan-x]"
        } ${
          scrollable && !isProcessed
            ? "h-[420px] max-h-[60vh] min-h-0 overflow-y-scroll"
            : isProcessed
              ? ""
              : "overflow-y-hidden"
        }`}
      >
        {isTaInsight ? (
          <table className="w-full min-w-[1100px] table-fixed border-separate border-spacing-y-3 font-[Urbanist] text-sm text-[#172554]">
            <colgroup>
              {columns.map((column) => {
                const field = normalizeField(column.key);
                const hasKnownWidths = columns.some((item) => {
                  const key = normalizeField(item.key);
                  return EMPLOYEE_NAME_FIELDS.has(key) || key.includes("attendancedate") || key.includes("firstpunch") || key.includes("lastpunch");
                });
                const width = hasKnownWidths
                  ? EMPLOYEE_NAME_FIELDS.has(field) ? 22
                    : field.includes("attendancedate") ? 15
                      : field.includes("firstpunch") || field.includes("lastpunch") ? 21
                        : field.includes("workhours") ? 12
                          : field.includes("status") ? 9
                            : 100 / Math.max(columns.length, 1)
                  : 100 / Math.max(columns.length, 1);
                return <col key={column.key} style={{ width: `${width}%` }} />;
              })}
            </colgroup>
            <thead>
              <tr className="bg-[#d8edf9] font-semibold">
                {columns.map((column) => (
                  <th key={column.key} scope="col" className="rounded-none px-3 py-4 text-left align-middle first:rounded-l-lg last:rounded-r-lg">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={Math.max(columns.length, 1)} className="rounded-lg bg-white px-3 py-8 text-center text-[#68758a]">Loading employees...</td></tr>
              ) : filteredRows.length === 0 ? (
                <tr><td colSpan={Math.max(columns.length, 1)} className="rounded-lg bg-white px-3 py-8 text-center text-[#68758a]">{normalizedSearch ? "No matching employees found." : "No employees found."}</td></tr>
              ) : (
                visibleRows.map((row, index) => (
                  <tr key={`${row[employeeIdField ?? "EmployeeID"] ?? "employee"}-${index}`} className="bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                    {columns.map((column) => (
                      <td key={column.key} className={`${EMPLOYEE_NAME_FIELDS.has(normalizeField(column.key)) ? "break-words" : "whitespace-nowrap"} px-3 py-4 text-left align-middle font-medium`}>
                        {getRowField(row, column.key) ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
        <div className="w-full min-w-[760px] space-y-3">
          <div
            className={`grid w-max min-w-full items-center gap-8 rounded-lg bg-[#d8edf9] px-3 py-4 text-sm font-semibold text-[#172554] font-[Urbanist] ${centerColumns ? "text-center" : ""}`}
            style={{ gridTemplateColumns }}
          >
            {columns.map((column) => (
              <div key={column.key}>{column.label}</div>
            ))}
          </div>

          <div className="space-y-3">
          {isLoading ? (
            <div className="rounded-lg bg-white px-3 py-8 text-center text-sm text-[#68758a] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]">
              Loading employees...
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="rounded-lg bg-white px-3 py-8 text-center text-sm text-[#68758a] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist]">
              {normalizedSearch ? "No matching employees found." : "No employees found."}
            </div>
          ) : (
            visibleRows.map((row, index) => (
              <div
                key={`${row[employeeIdField ?? "EmployeeID"] ?? "employee"}-${index}`}
                className={`grid w-max min-w-full items-center gap-8 rounded-lg bg-white px-3 py-4 text-sm text-[#172554] shadow-[0_2px_8px_rgba(0,0,0,0.04)] font-[Urbanist] ${centerColumns ? "text-center" : ""}`}
                style={{ gridTemplateColumns }}
              >
                {columns.map((column) => (
                  <div key={column.key} className="min-w-0 break-words font-medium">
                    {getRowField(row, column.key) ?? "—"}
                  </div>
                ))}
              </div>
            ))
          )}
          </div>
        </div>
        )}
      </div>

      {showPagination && (
        <div aria-label={`${title} pagination`} className="mt-3 flex flex-wrap items-center justify-end gap-4 rounded-xl border border-[#e0e5ec] bg-white px-4 py-2 text-sm text-slate-600">
          <label className="flex items-center gap-2">
            Rows per page
            <DropdownSelect
              options={[5, ...ROWS_PER_PAGE_OPTIONS.filter((size) => size !== 5)].map((size) => ({ label: String(size), value: String(size) }))}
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
            {firstRow} to {Math.min(currentPage * pageSize, filteredRows.length)} of {filteredRows.length}
          </span>

          <div className="flex items-center gap-1">
            <PagerButton ariaLabel="First page" disabled={currentPage === 1} onClick={() => setPage(1)}><ChevronsLeft size={15} /></PagerButton>
            <PagerButton ariaLabel="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></PagerButton>
            <span className="px-2 font-medium text-slate-700">Page {currentPage} of {lastPage}</span>
            <PagerButton ariaLabel="Next page" disabled={currentPage >= lastPage} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></PagerButton>
            <PagerButton ariaLabel="Last page" disabled={currentPage >= lastPage} onClick={() => setPage(lastPage)}><ChevronsRight size={15} /></PagerButton>
          </div>

        </div>
      )}
    </div>
  );
}

function PagerButton({
  ariaLabel,
  disabled,
  onClick,
  children,
}: {
  ariaLabel: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
    >
      {children}
    </button>
  );
}
