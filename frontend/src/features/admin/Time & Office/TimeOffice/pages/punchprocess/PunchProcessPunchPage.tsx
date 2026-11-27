import { NavLink, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  FileSpreadsheet,
  History,
  Search,
} from "lucide-react";
import * as XLSX from "xlsx-js-style";

import DateField from "../../components/DateField";
import InPageUnavailableTooltip from "../../components/InPageUnavailableTooltip";
import {
  PUNCH_PROCESS_TABS,
  TIME_OFFICE_SECTION_PATH,
} from "../../constants/timeoffice.constants";
import { useActivePunchTab } from "../../hooks/useActivePunchTab";
import {
  useGetPpEmployeesByCompanyQuery,
  usePostPpEmployeeRawPunchesMutation,
} from "../../api/timeofficeApi";

const formatPunchCell = (value: unknown) =>
  value == null || value === "" ? "—" : typeof value === "string" ? value : String(value);

const punchColumnLabels: Record<string, string> = {
  approverstatus: "Approver Status",
  employeeid: "Employee ID",
  punchid: "Punch ID",
  selfieurl: "Selfie URL",
};

const formatPunchColumnLabel = (column: string) =>
  punchColumnLabels[column.replace(/[^a-z0-9]/gi, "").toLowerCase()] ??
  column.replace(/([a-z0-9])([A-Z])/g, "$1 $2");

export default function PunchProcessPunchPage() {
  const tabScrollRef = useActivePunchTab();
  const { domain } = useParams();

  const [date, setDate] = useState(() => {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
  });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const {
    data: companyEmployees = [],
    isLoading: isEmployeesLoading,
    isError: isEmployeesError,
    refetch: refetchEmployees,
  } = useGetPpEmployeesByCompanyQuery();
  const [
    fetchRawPunches,
    {
      data: rawPunches,
      isError,
      isLoading,
      originalArgs,
    },
  ] = usePostPpEmployeeRawPunchesMutation();

  const basePath = `${domain ? `/${domain}` : ""}/admin/${TIME_OFFICE_SECTION_PATH}`;

  useEffect(() => {
    if (selected) {
      fetchRawPunches({ employeeId: selected, date });
    }
  }, [date, fetchRawPunches, selected]);

  const employees = useMemo(
    () => {
      const query = search.trim().toLowerCase();
      return query
        ? companyEmployees.filter((employee) =>
            employee.employeeName.toLowerCase().includes(query) ||
            employee.employeeId.toLowerCase().includes(query),
          )
        : companyEmployees;
    },
    [companyEmployees, search],
  );
  const hasCurrentRequest =
    originalArgs?.employeeId === selected && originalArgs?.date === date;
  const punches = hasCurrentRequest ? rawPunches ?? [] : [];
  const punchColumns = [...new Set(punches.flatMap((punch) => Object.keys(punch)))];
  const selectedEmployee = companyEmployees.find((employee) => employee.employeeId === selected);

  const downloadPunchesToExcel = () => {
    if (!selected || !hasCurrentRequest || isLoading || isError) return;

    const rows: (string | number)[][] = [
      ["Punch Details"],
      ["Employee ID", selected, "Date", date],
      ["Employee Name", selectedEmployee?.employeeName ?? ""],
      [],
      punchColumns.map(formatPunchColumnLabel),
      ...(punches.length
        ? punches.map((punch) => punchColumns.map((column) => formatPunchCell(punch[column])))
        : [punchColumns.map(() => "—")]),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const range = XLSX.utils.decode_range(worksheet["!ref"] ?? "A1:E1");
    const border = {
      top: { style: "medium", color: { rgb: "7F98AC" } },
      bottom: { style: "medium", color: { rgb: "7F98AC" } },
      left: { style: "medium", color: { rgb: "7F98AC" } },
      right: { style: "medium", color: { rgb: "7F98AC" } },
    };

    for (let row = range.s.r; row <= range.e.r; row += 1) {
      for (let column = range.s.c; column <= range.e.c; column += 1) {
        const address = XLSX.utils.encode_cell({ r: row, c: column });
        const cell = worksheet[address] ?? (worksheet[address] = { t: "s", v: "" });
        const isHeading = row === 0 || row === 4;
        cell.s = {
          border,
          font: { bold: true, ...(isHeading ? { color: { rgb: "FFFFFF" } } : {}) },
          ...(isHeading ? { fill: { patternType: "solid", fgColor: { rgb: "4472C4" } } } : {}),
        };
      }
    }

    worksheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];
    worksheet["!cols"] = [
      { wch: 20 },
      { wch: 26 },
      { wch: 34 },
      { wch: 54 },
      { wch: 22 },
    ];
    worksheet["!autofilter"] = {
      ref: XLSX.utils.encode_range({ s: { r: 4, c: 0 }, e: range.e }),
    };

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Punch Details");
    const safeEmployeeName = (selectedEmployee?.employeeName ?? selected)
      .trim()
      .replace(/[^a-z0-9_-]+/gi, "_");
    const safeEmployeeId = selected.trim().replace(/[^a-z0-9_-]+/gi, "_");
    const fileData = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const file = new Blob([fileData], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Punch_Details_${safeEmployeeName}_${safeEmployeeId}_${date}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="w-full min-w-0 bg-[#F3F7FE] pb-3 pt-0 sm:pb-5">
      {/* Punch process tabs and date actions */}
<div className="w-full min-w-0 rounded-xl border border-emerald-400 bg-emerald-50 shadow-sm">
<div className="w-full min-w-0">
  <header className="flex w-full min-w-0 flex-col gap-2 px-3 py-2 md:flex-row md:items-center md:gap-3">

    {/* Navigation tabs */}
    <nav
      ref={tabScrollRef}
      aria-label="Punch process"
      className="punch-horizontal-scroll flex min-w-0 max-w-full items-center gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap pb-1 [touch-action:pan-x] md:overflow-x-visible md:overflow-y-visible md:pb-0 lg:flex-1"
    >
      {PUNCH_PROCESS_TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={`${basePath}/${tab.path}`}
          end
          className={({ isActive }) =>
            `flex h-[38px] shrink-0 items-center whitespace-nowrap rounded-lg border px-4 text-sm font-medium transition-colors ${
              isActive
                ? "border-emerald-500 bg-white text-emerald-600"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>

    {/* Date picker and action buttons */}
    <div className="flex min-w-0 flex-wrap items-center gap-2 md:ml-auto lg:shrink-0">
      <DateField
        label="Date"
        value={date}
        onChange={setDate}
        align="right"
        fixedCalendarPosition
        className="flex h-9 w-[190px] shrink-0 items-center gap-2 whitespace-nowrap text-sm text-slate-700 [&>div]:w-[145px] [&_input]:h-9 [&_input]:rounded-lg [&_input]:border-slate-200 [&_input]:px-2 [&_input]:text-sm [&_input]:text-slate-700"
      />

      <button
        type="button"
        title="Export to Excel"
        aria-label="Export to Excel"
        onClick={downloadPunchesToExcel}
        disabled={!selected || !hasCurrentRequest || isLoading || isError}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-emerald-600 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <FileSpreadsheet size={16} />
      </button>

      <InPageUnavailableTooltip>
        <button
          type="button"
          aria-label="History"
          disabled
          className="flex h-9 w-9 shrink-0 cursor-not-allowed items-center justify-center rounded-lg border border-slate-200 bg-white text-[#A3A3A3]"
        >
          <History size={16} />
        </button>
      </InPageUnavailableTooltip>
    </div>

  </header>
</div>
</div>

      {/* Employee list and punch content */}
      <main className="mt-4 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Employee sidebar */}
        <aside className="flex h-[420px] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:h-[560px]">
          <div className="shrink-0 p-3">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                placeholder="Search..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSelected("");
                }}
                className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-3 text-sm outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
            {isEmployeesLoading && (
              <p className="py-6 text-center text-sm text-slate-400">
                Loading employees...
              </p>
            )}
            {isEmployeesError && (
              <p className="py-6 text-center text-sm text-red-600">
                Unable to load employees.
                <button
                  type="button"
                  onClick={() => refetchEmployees()}
                  className="ml-1 font-medium underline"
                >
                  Retry
                </button>
              </p>
            )}
            {employees.map((employee) => (
              <button
                key={employee.employeeId}
                type="button"
                onClick={() => setSelected(employee.employeeId)}
                className={`mb-2 flex w-full items-center gap-2 rounded-lg border px-2.5 py-2.5 text-left transition-colors ${
                  selected === employee.employeeId
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-transparent bg-white hover:bg-slate-50"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-medium text-emerald-600">
                  {employee.employeeName.charAt(0).toUpperCase()}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-700">
                    {employee.employeeName}
                  </span>

                  <span className="block text-xs text-slate-500">
                    {employee.employeeId}
                  </span>
                </span>
              </button>
            ))}

            {!isEmployeesLoading && !isEmployeesError && employees.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-400">
                No employees found
              </p>
            )}
          </div>
        </aside>

        <section className="min-h-[420px] min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:min-h-[560px]">
          <div className="punch-horizontal-scroll punch-table-horizontal-scroll overflow-x-auto overscroll-x-contain [touch-action:pan-x]">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="bg-[#EAF1FE]">
                <tr className="text-left">
                  {punchColumns.map((column) => {
                    const isSelfieColumn = column.replace(/[^a-z0-9]/gi, "").toLowerCase().includes("selfie");
                    return (
                      <th
                        key={column}
                        className={`px-4 py-3 md:px-3 font-semibold text-slate-700 whitespace-nowrap ${isSelfieColumn ? "sticky right-0 z-20 bg-[#EAF1FE] shadow-[-8px_0_10px_-10px_rgba(15,23,42,0.45)]" : ""}`}
                      >
                        {formatPunchColumnLabel(column)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {(!selected || !hasCurrentRequest || isLoading) && (
                  <tr>
                    <td colSpan={Math.max(punchColumns.length, 1)} className="px-4 py-12 text-center text-slate-400">
                      {selected ? "Loading punches..." : "Select an employee to see punches"}
                    </td>
                  </tr>
                )}
                {selected && hasCurrentRequest && !isLoading && isError && (
                  <tr>
                    <td colSpan={Math.max(punchColumns.length, 1)} className="px-4 py-12 text-center text-red-600">
                      Unable to load punches for this employee and date.
                      <button
                        type="button"
                        onClick={() => fetchRawPunches({ employeeId: selected, date })}
                        className="ml-2 font-medium underline"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {selected && hasCurrentRequest && !isLoading && !isError && punches.length === 0 && (
                  <tr>
                    <td colSpan={Math.max(punchColumns.length, 1)} className="px-4 py-12 text-center text-slate-400">
                      No punches found for this employee and date.
                    </td>
                  </tr>
                )}
                {selected && hasCurrentRequest && !isLoading && !isError && punches.map((punch, index) => (
                  <tr key={String(punch.PunchID ?? index)} className="border-t border-slate-100">
                    {punchColumns.map((column) => {
                      const value = formatPunchCell(punch[column]);
                      const direction = value.trim().toUpperCase();
                      const directionClass = direction === "IN"
                        ? "font-semibold text-emerald-600"
                        : direction === "OUT"
                          ? "font-semibold text-red-500"
                          : "text-slate-700";

                      const isSelfieColumn = column.replace(/[^a-z0-9]/gi, "").toLowerCase().includes("selfie");
                      const isLocation = column.replace(/[^a-z0-9]/gi, "").toLowerCase().includes("location");

                      return (
                        <td key={column} className={`px-4 py-3 md:px-3 align-top ${directionClass} ${isSelfieColumn ? "sticky right-0 z-10 bg-white shadow-[-8px_0_10px_-10px_rgba(15,23,42,0.45)]" : ""}`}>
                          {isLocation ? (
                            <div className="punch-horizontal-scroll max-w-[260px] overflow-x-auto whitespace-nowrap overscroll-x-contain [touch-action:pan-x]" title={value}>
                              {value}
                            </div>
                          ) : (
                            <span className="break-all">{value}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
