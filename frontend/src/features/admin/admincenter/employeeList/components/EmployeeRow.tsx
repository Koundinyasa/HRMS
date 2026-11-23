import { Eye, Trash2 } from "lucide-react";

import { isEmployeeFull, type Employee } from "../api/employeeListApi";
import { ACTION_COLUMN_WIDTH, GRID_COLUMNS } from "../constants/employeeList.constants";
import { formatName, getStatus, initials } from "../utils/employeeList.utils";

const muted = "text-[12.5px] text-[#626262]";

function Tag({ children, tone = "orange" }: { children: string; tone?: "orange" | "red" | "green" | "gray" }) {
  const tones = {
    orange: "bg-[#FFF5EE] text-[#FF6200]",
    red: "bg-[#FEECEC] text-[#DD3232]",
    green: "bg-[#E7F8F1] text-[#0B8F63]",
    gray: "bg-[#F1F1F1] text-[#626262]",
  };
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-4 ${tones[tone]}`}>
      {children}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const active = status.toLowerCase() === "active";
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold",
        active ? "bg-[#E7F8F1] text-[#0B8F63]" : "bg-[#FEECEC] text-[#DD3232]",
      ].join(" ")}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#10B981]" : "bg-[#DD3232]"}`} />
      {status}
    </span>
  );
}

interface EmployeeRowProps {
  employee: Employee;
  onOpen: (employeeId: number) => void;
  onDelete: (employee: Employee) => void;
}

function MobileField({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string | null;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8A8A8A]">
        {label}
      </div>
      <div className="mt-0.5 break-words text-[13px] text-[#131313]">{value}</div>
      {detail && <div className={`mt-0.5 break-words ${muted}`}>{detail}</div>}
    </div>
  );
}

/** One employee in the list. */
export default function EmployeeRow({ employee, onOpen, onDelete }: EmployeeRowProps) {
  const full = isEmployeeFull(employee) ? employee : null;
  const reportingTo = full?.ReportingManager ?? employee.ReportingAuthorityName;
  const employeeName = formatName(employee.EmployeeName);

  return (
    <div
      className="grid items-center border-t border-[#EDEDED] py-3.5 transition-colors hover:bg-[#FFFAF6]"
      style={{ gridTemplateColumns: GRID_COLUMNS }}
    >
      {/* Name */}
      <div className="flex min-w-0 items-center gap-3 px-2 xl:px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF5EE] text-[14px] font-semibold text-[#FF6200]">
          {initials(employeeName)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-semibold text-[#131313]">{employeeName}</div>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            <Tag>{String(employee.EmployeeID)}</Tag>
            {full?.DesignationName && <span className={`truncate ${muted}`}>{full.DesignationName}</span>}
          </div>
        </div>
      </div>

      {/* Dates */}
      <div className="min-w-0 space-y-1 px-2 xl:px-4">
        {employee.JoiningDate ? (
          <div className="flex items-center gap-2 whitespace-nowrap text-[13.5px] text-[#131313]">
            <Tag>DOJ</Tag>
            {employee.JoiningDate}
          </div>
        ) : (
          <span className={muted}>—</span>
        )}
        {employee.ExitDate && (
          <div className="flex items-center gap-2 text-[13.5px] text-[#DD3232]">
            <Tag tone="red">DOL</Tag>
            {employee.ExitDate}
          </div>
        )}
      </div>

      {/* Contact */}
      <div className="min-w-0 space-y-1 px-2 xl:px-4">
        <div className="truncate text-[13.5px] text-[#131313]">{full?.Email || "—"}</div>
        {full?.MobileNo && <div className={muted}>{full.MobileNo}</div>}
      </div>

      {/* Branch */}
      <div className="min-w-0 space-y-1 px-2 xl:px-4">
        <div className="truncate text-[13.5px] text-[#131313]">{full?.BranchName || "—"}</div>
        {reportingTo && <div className={`truncate ${muted}`}>Reports to {reportingTo}</div>}
      </div>

      {/* Leave policy */}
      <div className="min-w-0 space-y-1 px-2 xl:px-4">
        <div className="truncate text-[13.5px] text-[#131313]">{full?.LeavePolicyName || "—"}</div>
        {full?.AttendanceType && <div className={`truncate ${muted}`}>{full.AttendanceType}</div>}
      </div>

      {/* Status */}
      <div className="min-w-0 px-2 xl:px-4">
        <StatusPill status={getStatus(employee)} />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-center gap-0.5" style={{ width: ACTION_COLUMN_WIDTH }}>
        <button
          type="button"
          aria-label={`View ${employeeName}`}
          title="View details"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(employee.EmployeeID);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#626262] transition-colors hover:bg-[#FFF5EE] hover:text-[#FF6200]"
        >
          <Eye size={17} strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label={`Remove ${employeeName}`}
          title="Remove employee"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(employee);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8A8A8A] transition-colors hover:bg-[#FEECEC] hover:text-[#DD3232]"
        >
          <Trash2 size={17} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

export function EmployeeCard({ employee, onOpen, onDelete }: EmployeeRowProps) {
  const full = isEmployeeFull(employee) ? employee : null;
  const reportingTo = full?.ReportingManager ?? employee.ReportingAuthorityName;
  const employeeName = formatName(employee.EmployeeName);

  return (
    <article className="rounded-lg border border-[#E2E2E2] bg-white p-3 shadow-[0_1px_3px_rgba(19,19,19,0.06)]">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF5EE] text-[13px] font-semibold text-[#FF6200]">
            {initials(employeeName)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold text-[#131313]">
              {employeeName}
            </div>
            <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-1.5">
              <Tag>{String(employee.EmployeeID)}</Tag>
              {full?.DesignationName && (
                <span className={`truncate ${muted}`}>{full.DesignationName}</span>
              )}
            </div>
          </div>
        </div>
        <StatusPill status={getStatus(employee)} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#EDEDED] pt-3">
        <MobileField
          label="Joining date"
          value={employee.JoiningDate || "—"}
        />
        <MobileField
          label="Contact"
          value={full?.Email || "—"}
          detail={full?.MobileNo}
        />
        <MobileField
          label="Branch"
          value={full?.BranchName || "—"}
          detail={reportingTo ? `Reports to ${reportingTo}` : undefined}
        />
        <MobileField
          label="Leave policy"
          value={full?.LeavePolicyName || "—"}
          detail={full?.AttendanceType}
        />
        {employee.ExitDate && (
          <MobileField label="Leaving date" value={employee.ExitDate} />
        )}
      </div>

      <div className="mt-2 flex justify-end gap-1 border-t border-[#EDEDED] pt-2">
        <button
          type="button"
          aria-label={`View ${employeeName}`}
          title="View details"
          onClick={() => onOpen(employee.EmployeeID)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#626262] transition-colors hover:bg-[#FFF5EE] hover:text-[#FF6200]"
        >
          <Eye size={17} strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label={`Remove ${employeeName}`}
          title="Remove employee"
          onClick={() => onDelete(employee)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8A8A8A] transition-colors hover:bg-[#FEECEC] hover:text-[#DD3232]"
        >
          <Trash2 size={17} strokeWidth={2} />
        </button>
      </div>
    </article>
  );
}
