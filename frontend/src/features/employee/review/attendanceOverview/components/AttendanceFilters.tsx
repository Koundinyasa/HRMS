import { useState } from "react";
import {
  Calendar,
  ChevronDown,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  UserCheck,
} from "lucide-react";

import AttendanceDropdown, {
  AttendanceDropdownItem,
} from "./AttendanceDropdown";

import type { AttendanceFiltersProps } from "../types/attendanceOverview.types";

function OverviewDetailRows({
  details,
}: {
  details: Record<string, unknown>;
}) {
  return (
    <dl className="divide-y divide-slate-100 px-3 py-1">
      {Object.entries(details).map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-3 py-2 text-xs">
          <dt className="shrink-0 font-medium text-slate-500">{label}</dt>
          <dd className="min-w-0 text-right text-slate-700">
            {value === null || value === undefined ? "—" : String(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const ASSIGNED_SHIFT_FIELDS: { label: string; keys: string[] }[] = [
  { label: "Shift Name", keys: ["ShiftName"] },
  { label: "Shift Code", keys: ["ShiftCode"] },
  { label: "Shift Allowance", keys: ["ShiftAllowance"] },
  { label: "Flexi Time", keys: ["FlexiTime"] },
  { label: "Ends on Next Day", keys: ["EndsOnNextDay", "EndOnNextDay"] },
  { label: "Include Break Min", keys: ["IncludeBreakMin", "IncludeBreakMins"] },
  { label: "Total Break Mins", keys: ["TotalBreakMins", "TotalBreakMinutes"] },
  { label: "Start Time", keys: ["StartTime", "ShiftStartTime"] },
  { label: "End Time", keys: ["EndTime", "ShiftEndTime"] },
  { label: "Half Day", keys: ["HalfDay", "HalfDayTime"] },
  { label: "Full Day", keys: ["FullDay", "FullDayTime"] },
  { label: "Min Early Punch", keys: ["MinEarlyPunch", "MinimumEarlyPunch"] },
  { label: "Max Late Punch", keys: ["MaxLatePunch", "MaximumLatePunch"] },
  { label: "Total Duration", keys: ["TotalDuration", "ShiftDuration"] },
];

function AssignedShiftDetailsGrid({
  details,
}: {
  details: Record<string, unknown>;
}) {
  const normalizedDetails = new Map(
    Object.entries(details).map(([key, value]) => [
      key.toLowerCase().replace(/[^a-z0-9]/g, ""),
      value,
    ]),
  );

  return (
    <dl
      className="grid min-w-[690px] gap-x-3 gap-y-1 px-2 py-2 md:min-w-0"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
      }}
    >
      {ASSIGNED_SHIFT_FIELDS.map(({ label, keys }) => {
        const value = keys
          .map((key) => normalizedDetails.get(key.toLowerCase()))
          .find((item) => item !== undefined);

        return (
          <div
            key={label}
            className="flex min-w-0 items-center justify-between gap-2 border-b border-r border-slate-200 px-2 py-1.5 text-xs"
          >
            <dt className="shrink-0 text-xs font-bold text-slate-600">{label}:</dt>
            <dd className="min-w-0 truncate text-right text-xs text-slate-700">
              {value === null || value === undefined
                ? "—"
                : typeof value === "boolean"
                  ? value
                    ? "Yes"
                    : "No"
                  : String(value)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function OverviewDetailsGrid({
  details,
}: {
  details: Record<string, unknown>;
}) {
  const entries = Object.entries(details);

  return (
    <dl
      className="grid gap-x-3 gap-y-1 px-2 py-2"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
      }}
    >
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="flex min-w-0 items-center justify-between gap-2 border-b border-r border-slate-200 px-2 py-1.5 text-xs"
        >
          <dt className="shrink-0 text-xs font-bold text-slate-600">
            {key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ")}:
          </dt>
          <dd className="min-w-0 truncate text-right text-xs text-slate-700">
            {value === null || value === undefined
              ? "—"
              : typeof value === "boolean"
                ? value
                  ? "Yes"
                  : "No"
                : String(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const getOverviewDetail = (
  details: Record<string, unknown> | undefined,
  field: string,
  fallback: string,
) => {
  const value = details?.[field];
  return value === null || value === undefined || value === ""
    ? fallback
    : String(value);
};

export default function AttendanceFilters({
  employees,
  reportingEmployeesLoading = false,
  selectedEmployee,
  managerEmployee,
  attendanceOverviewDetails,
  selectedDate,
  selectedMonthNumber,
  selectedYear,
  assignedShift,
  workedShift,
  assignedPolicy,
  days,
  onDateChange,
  onExport,
}: AttendanceFiltersProps) {
  const [openDetails, setOpenDetails] = useState<
    "assignedShift" | "workedShift" | "assignedPolicy" | null
  >(null);
  const assignedShiftDetailsOpen = openDetails === "assignedShift";
  const workedShiftDetailsOpen = openDetails === "workedShift";
  const assignedPolicyDetailsOpen = openDetails === "assignedPolicy";
  const employeeDetails = attendanceOverviewDetails?.employeeDetails[0];
  const assignedShiftDetails = attendanceOverviewDetails?.assignedShiftDetails[0];
  const workedShiftDetails = attendanceOverviewDetails?.workedShiftDetails[0];
  const attendancePolicyDetails = attendanceOverviewDetails?.attendancePolicy[0];
  const reportingManagerName = employeeDetails
    ? getOverviewDetail(employeeDetails, "ReportingManagerName", "REPORTING MANAGER")
    : (managerEmployee ?? selectedEmployee)?.name?.toUpperCase() ?? "SELECT EMPLOYEE";
  const reportingManagerId = employeeDetails
    ? getOverviewDetail(employeeDetails, "ReportingManagerID", "")
    : "";
  const reportingManagerFields = employeeDetails
    ? {
        ReportingManagerID: employeeDetails.ReportingManagerID,
        ReportingManagerName: employeeDetails.ReportingManagerName,
      }
    : undefined;
  const assignedShiftName = getOverviewDetail(assignedShiftDetails, "ShiftName", assignedShift);
  const workedShiftName = getOverviewDetail(workedShiftDetails, "ShiftName", workedShift);
  const assignedPolicyName = getOverviewDetail(attendancePolicyDetails, "PolicyName", assignedPolicy);

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-[#dbe3ee] bg-white shadow-sm font-[Urbanist]">
      <div className="punch-horizontal-scroll w-full min-w-0 overflow-x-auto overscroll-x-contain [touch-action:pan-x] md:overflow-x-visible">
      <div className="grid w-max min-w-[700px] grid-cols-[repeat(4,minmax(160px,1fr))_60px] font-[Urbanist] md:w-full md:min-w-0 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_60px]">
        <AttendanceDropdown
          widthClass="w-64"
          trigger={(open, toggle) => (
            <button
              type="button"
              onClick={toggle}
              className="flex h-[60px] w-full min-w-0 items-center gap-2 bg-white px-3 text-left hover:bg-slate-50 font-[Urbanist]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-100 font-[Urbanist]">
                <UserCheck className="h-3.5 w-3.5 text-sky-600 font-[Urbanist]" />
              </span>

              <span className="min-w-0 flex-1 font-[Urbanist]">
                <span className="block truncate text-[12px] font-semibold leading-4 text-sky-700 font-[Urbanist]">
                  {reportingManagerName}
                </span>

                {reportingManagerId && (
                  <span className="block truncate text-[9px] leading-3 text-slate-400 font-[Urbanist]">
                    Manager ID: {reportingManagerId}
                  </span>
                )}

                <span className="mt-0.5 flex items-center gap-1 text-[10px] leading-3 text-slate-400 font-[Urbanist]">
                  <Calendar className="h-3 w-3 font-[Urbanist]" />
                  {String(selectedDate).padStart(2, "0")}/
                  {String(selectedMonthNumber).padStart(2, "0")}/{selectedYear}
                </span>
              </span>

              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-sky-500 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        >
          {reportingManagerFields ? (
            <OverviewDetailRows details={reportingManagerFields} />
          ) : reportingEmployeesLoading ? (
            <div className="px-3 py-4 text-center text-xs text-slate-400 font-[Urbanist]">
              Loading employees...
            </div>
          ) : (
            [employees.find((employee) =>
              employee.name.toLowerCase().includes("preetham"),
            )].map((employee) => (
              <AttendanceDropdownItem
                key={employee?.id ?? "preetham"}
                active={employee?.id === (managerEmployee ?? selectedEmployee)?.id}
                onClick={() => undefined}
              >
                Sriram Preetham
              </AttendanceDropdownItem>
            ))
          )}
        </AttendanceDropdown>

        {/* Assigned shift */}
        <button
          type="button"
          aria-expanded={assignedShiftDetailsOpen}
          aria-controls="assigned-shift-details"
          onClick={() =>
            setOpenDetails((open) =>
              open === "assignedShift" ? null : "assignedShift",
            )
          }
          className="flex h-[60px] w-full min-w-0 items-center gap-3 bg-white px-3 text-left hover:bg-slate-50 font-[Urbanist]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-violet-100 font-[Urbanist]">
            <Clock className="h-3.5 w-3.5 text-violet-600 font-[Urbanist]" />
          </span>

          <span className="min-w-0 flex-1 leading-tight font-[Urbanist]">
            <span className="block truncate text-[12px] font-semibold text-violet-600 font-[Urbanist]">
              {assignedShiftName}
            </span>
            <span className="block text-[10px] text-slate-400 font-[Urbanist]">
              Assigned Shift
            </span>
          </span>

          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-violet-500 transition-transform ${
              assignedShiftDetailsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Worked shift */}
        <button
          type="button"
          aria-expanded={workedShiftDetailsOpen}
          aria-controls="worked-shift-details"
          onClick={() =>
            setOpenDetails((open) =>
              open === "workedShift" ? null : "workedShift",
            )
          }
          className="flex h-[60px] w-full min-w-0 items-center gap-3 bg-white px-3 text-left hover:bg-slate-50 font-[Urbanist]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-100 font-[Urbanist]">
            <Clock className="h-3.5 w-3.5 text-amber-600 font-[Urbanist]" />
          </span>

          <span className="min-w-0 flex-1 leading-tight font-[Urbanist]">
            <span className="block truncate text-[12px] font-semibold text-amber-600 font-[Urbanist]">
              {workedShiftName}
            </span>
            <span className="block text-[10px] text-slate-400 font-[Urbanist]">
              Worked Shift
            </span>
          </span>

          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-amber-500 transition-transform ${
              workedShiftDetailsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Assigned policy */}
        <button
          type="button"
          aria-expanded={assignedPolicyDetailsOpen}
          aria-controls="assigned-policy-details"
          onClick={() =>
            setOpenDetails((open) =>
              open === "assignedPolicy" ? null : "assignedPolicy",
            )
          }
          className="flex h-[60px] w-full min-w-0 items-center gap-3 bg-white px-3 text-left hover:bg-slate-50 font-[Urbanist]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-100 font-[Urbanist]">
            <ClipboardList className="h-3.5 w-3.5 text-emerald-600 font-[Urbanist]" />
          </span>

          <span className="min-w-0 flex-1 leading-tight font-[Urbanist]">
            <span className="block truncate text-[12px] font-semibold text-emerald-600 font-[Urbanist]">
              {assignedPolicyName}
            </span>
            <span className="block text-[10px] text-slate-400 font-[Urbanist]">
              Assigned Policy
            </span>
          </span>

          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-emerald-500 transition-transform ${
              assignedPolicyDetailsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Export */}
        <button
          type="button"
          title="Export attendance"
          aria-label="Export attendance"
          onClick={onExport}
          className="flex h-[60px] w-full min-w-0 items-center justify-center border-t border-[#dbe3ee] bg-white text-emerald-700 hover:bg-emerald-50 font-[Urbanist] sm:border-t-0 xl:border-l"
        >
          <FileSpreadsheet size={18} />
        </button>
        
      </div>
      </div>

      {assignedShiftDetailsOpen && (
        <section
          id="assigned-shift-details"
          className="border-t border-[#dbe3ee] bg-white font-[Urbanist]"
        >
          <h3 className="border-b border-slate-200 px-3 pb-2 pt-3 text-center text-sm font-bold text-slate-800">
            ASSIGNED SHIFT DETAILS -{" "}
            <span className="text-blue-600">
              {getOverviewDetail(assignedShiftDetails, "ShiftName", assignedShiftName).toUpperCase()}
            </span>
          </h3>
          {assignedShiftDetails ? (
            <div className="overflow-x-auto">
              <AssignedShiftDetailsGrid details={assignedShiftDetails} />
            </div>
          ) : assignedShift ? (
            <div className="px-3 py-3 text-xs text-slate-500">{assignedShift}</div>
          ) : (
            <div className="px-3 py-3 text-xs text-slate-500">No shift assigned.</div>
          )}
        </section>
      )}

      {workedShiftDetailsOpen && (
        <section
          id="worked-shift-details"
          className="border-t border-[#dbe3ee] bg-white font-[Urbanist]"
        >
          <h3 className="border-b border-slate-200 px-3 pb-2 pt-3 text-center text-sm font-bold text-slate-800">
            WORKED SHIFT DETAILS -{" "}
            <span className="text-blue-600">
              {getOverviewDetail(workedShiftDetails, "ShiftName", workedShiftName).toUpperCase()}
            </span>
          </h3>
          {workedShiftDetails ? (
            <div className="overflow-x-auto">
              <AssignedShiftDetailsGrid details={workedShiftDetails} />
            </div>
          ) : workedShift ? (
            <div className="px-3 py-3 text-center text-sm text-slate-500">{workedShift}</div>
          ) : (
            <div className="px-3 py-3 text-center text-sm text-slate-500">
              No worked shift data.
            </div>
          )}
        </section>
      )}

      {assignedPolicyDetailsOpen && (
        <section
          id="assigned-policy-details"
          className="border-t border-[#dbe3ee] bg-white font-[Urbanist]"
        >
          <h3 className="border-b border-slate-200 px-3 pb-2 pt-3 text-center text-sm font-bold text-slate-800">
            ASSIGNED POLICY DETAILS -{" "}
            <span className="text-blue-600">
              {getOverviewDetail(attendancePolicyDetails, "PolicyName", assignedPolicyName).toUpperCase()}
            </span>
          </h3>
          {attendancePolicyDetails ? (
            <div className="overflow-x-auto">
              <OverviewDetailsGrid details={attendancePolicyDetails} />
            </div>
          ) : assignedPolicy ? (
            <div className="px-3 py-3 text-center text-sm text-slate-500">{assignedPolicy}</div>
          ) : (
            <div className="px-3 py-3 text-center text-sm text-slate-500">
              No policy assigned.
            </div>
          )}
        </section>
      )}

      {/* Date list helper */}
      <div className="hidden font-[Urbanist]">
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            onClick={() => onDateChange(day.date)}
          >
            {day.date}
          </button>
        ))}
      </div>
    </div>
  );
}
