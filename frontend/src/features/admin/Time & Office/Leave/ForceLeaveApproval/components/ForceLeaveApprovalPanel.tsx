import { Button } from "@/components/ui/button";
import { useMemo, useState } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { loadXlsx } from "@/shared/utils/loadXlsx";
import { toast } from "react-toastify";
import { type FilterOption } from "@/features/admin/components/FilterDropdown";
import EmptyState from "./EmptyState";
import ForceLeaveApprovalTabs from "./ForceLeaveApprovalTabs";
import ForceLeaveApprovalTable from "./ForceLeaveApprovalTable";
import ForceLeaveApprovalRejectDialog from "./ForceLeaveApprovalRejectDialog";
import ForceLeaveApprovalCancelDialog from "./ForceLeaveApprovalCancelDialog";
import ForceLeaveApprovalPaginationControls, { useForceLeaveApprovalPagination } from "./ForceLeaveApprovalPaginationControls";
import ForceLeaveApprovalHeader from "./ForceLeaveApprovalHeader";
import ForceLeaveApprovalFilterBar from "./ForceLeaveApprovalFilterBar";
import type { FilterValues } from "@/features/admin/components/FilterBar";
import type { LeaveApprovalMonthType, LeaveApprovalRow, LeaveApprovalViewType } from "../types/forceapproval.types";
import { getSelectedIds, getSingleSelectedId } from "../validations/forceLeaveApproval.validations";
import {
  useApproveForceLeaveApprovals,
  useForceLeaveApprovalDropdowns,
  useForceLeaveApprovals,
} from "../hooks/useForceLeaveApprovalApi";

const toFilterOptions = (
  records: Record<string, unknown>[],
  valueKeys: string[],
  labelKeys: string[],
): FilterOption[] => records.flatMap((record) => {
  const entries = Object.entries(record);
  const findValue = (keys: string[]) => {
    for (const key of keys) {
      const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
      const entry = entries.find(([field]) => field.replace(/[^a-z0-9]/gi, "").toLowerCase() === normalizedKey);
      if (entry?.[1] !== undefined && entry[1] !== null && String(entry[1]).trim()) return String(entry[1]);
    }
    return undefined;
  };
  const label = findValue(labelKeys);
  const value = findValue(valueKeys) ?? label;
  return value && label ? [{ value, label }] : [];
});

const toLeaveFilterOptions = (
  leaveTypes: Record<string, unknown>[],
  leaveTypeCodes: Record<string, unknown>[],
): FilterOption[] => {
  const read = (record: Record<string, unknown>, keys: string[]) => {
    const entries = Object.entries(record);
    for (const key of keys) {
      const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
      const match = entries.find(([field]) => field.replace(/[^a-z0-9]/gi, "").toLowerCase() === normalizedKey);
      if (match?.[1] !== undefined && match[1] !== null && String(match[1]).trim()) return String(match[1]).trim();
    }
    return undefined;
  };

  return leaveTypes.flatMap((leaveType, index) => {
    const id = read(leaveType, ["leaveTypeId", "leaveId", "id", "value"]);
    const name = read(leaveType, ["leaveTypeName", "leaveName", "name", "label"]);
    const matchingById = leaveTypeCodes.find((code) => {
      const codeId = read(code, ["leaveTypeId", "leaveId", "id", "value"]);
      return id && codeId ? id === codeId : false;
    });
    const indexedCode = leaveTypeCodes[index];
    const indexedCodeId = indexedCode && read(indexedCode, ["leaveTypeId", "leaveId", "id", "value"]);
    const matchingCode = matchingById ?? (indexedCodeId ? undefined : indexedCode);
    const code = matchingCode && read(matchingCode, [
      "leaveTypeCode", "leaveCode", "code", "abbreviation", "shortName", "name", "label",
    ]);
    const value = id ?? (matchingCode && read(matchingCode, ["leaveTypeId", "leaveId", "id", "value"]));
    const label = code ?? name;
    return value && label ? [{ value, label, aliases: name && code ? [name] : undefined }] : [];
  });
};

const normalizeFilterValue = (value: string) => value.trim().toLocaleLowerCase();

const getLeaveMatchKeys = (value: string) => {
  const normalized = normalizeFilterValue(value);
  const keys = new Set([normalized]);
  const parenthesizedCode = normalized.match(/\(([a-z0-9_-]+)\)\s*$/i);
  const leaveName = normalized.replace(/\s*\([^)]+\)\s*$/, "").trim();
  if (parenthesizedCode?.[1]) keys.add(parenthesizedCode[1].toLowerCase());
  if (leaveName && leaveName !== normalized) keys.add(leaveName);
  return [...keys];
};

// Everything the "No. of Days" column can show: the raw value, the displayed text,
// and the "1 Day" / "1.5 Days" style label.
const getDaysSearchValues = (row: LeaveApprovalRow): string[] => {
  const raw = String(row.noofdays ?? "").trim();
  const display = String(row.noofdaysDisplay ?? "").trim();
  const values = [raw, display];
  const amount = parseFloat(raw || display);
  if (!Number.isNaN(amount)) {
    const unit = amount === 1 ? "Day" : "Days";
    values.push(`${amount} ${unit}`, `${raw || display} ${unit}`);
  }
  return values;
};

const filterLeaveApprovalRows = ({
  rows,
  viewType,
  monthType,
  search,
  filters,
  filterOptions,
}: {
  rows: LeaveApprovalRow[];
  viewType: LeaveApprovalViewType;
  monthType: LeaveApprovalMonthType;
  search: string;
  filters: FilterValues;
  filterOptions: Record<string, FilterOption[]>;
}): LeaveApprovalRow[] => {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const previousMonth = new Date(currentYear, currentMonth - 1, 1);
  const targetMonth = monthType === "current" ? currentMonth : previousMonth.getMonth();
  const targetYear = monthType === "current" ? currentYear : previousMonth.getFullYear();
  const searchTerm = search.trim().toLocaleLowerCase();
  const serverFilteredKeys = new Set<keyof FilterValues>(
    (["salaryStructure", "leave", "attendance", "designation", "empStatus"] as const)
      .filter((key) => getSingleSelectedId(filters[key], filterOptions[key]) !== undefined),
  );
  const selectedBranchCount = getSelectedIds(filters.branch, filterOptions.branch).length;
  if (selectedBranchCount === 1 || (viewType === "applied" && selectedBranchCount > 0)) {
    serverFilteredKeys.add("branch");
  }

  return rows.filter((row) => {
    if (viewType === "cancellation" && !row.isCancellation) return false;

    // Search every column shown in the table for the current view
    // (Approver Name only exists in "applied"; Approved By / Approved Date only in "cancellation").
    const searchableValues = viewType === "cancellation"
      ? [
          row.employeeId,
          row.employeeName,
          row.leaveName,
          row.leaveCode,
          row.approverName,
          row.approvedDate,
          row.fromDate,
          row.toDate,
          ...getDaysSearchValues(row),
        ]
      : [
          row.approverName,
          row.employeeId,
          row.employeeName,
          row.leaveName,
          row.leaveCode,
          row.date,
          row.fromDate,
          row.toDate,
          ...getDaysSearchValues(row),
        ];
    const matchesSearch = !searchTerm ||
      searchableValues.some((value) =>
        String(value ?? "").toLocaleLowerCase().includes(searchTerm),
      );
    if (!matchesSearch) return false;

    const matchesFilter = (key: keyof FilterValues, ...rowValues: (string | undefined)[]) => {
      const selected = (filters[key] as string[] | undefined) ?? [];
      if (!selected.length) return true;
      if (key === "branch" && serverFilteredKeys.has(key)) return true;
      if (serverFilteredKeys.has(key) && rowValues.every((value) => !value?.trim())) return true;
      const selectedLabels = filterOptions[key]
        .filter((option) => selected.includes(option.value))
        .flatMap((option) => [option.label, ...(option.aliases ?? [])])
        .flatMap((label) => key === "leave" ? getLeaveMatchKeys(label) : [normalizeFilterValue(label)]);
      const selectedKeys = new Set([...selected.map(normalizeFilterValue), ...selectedLabels]);
      return rowValues.some((value) => {
        if (!value) return false;
        const rowKeys = key === "leave" ? getLeaveMatchKeys(value) : [normalizeFilterValue(value)];
        return rowKeys.some((rowKey) => selectedKeys.has(rowKey));
      });
    };

    const matchesDropdowns =
      matchesFilter("branch", row.branchId, row.branchName) &&
      matchesFilter("salaryStructure", row.salaryStructureId, row.salaryStructureName) &&
      matchesFilter("leave", row.leaveTypeId, row.leaveName, row.leaveCode, ...row.leaveFilterValues) &&
      matchesFilter("attendance", row.attendanceStatusId, row.attendanceStatus) &&
      matchesFilter("designation", row.designationId, row.designationName) &&
      matchesFilter("empStatus", row.employeeStatusId, row.employeeStatus);
    if (!matchesDropdowns) return false;

    if (viewType === "cancellation") return true;

    const dateText = row.date || row.fromDate;
    const iso = dateText.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const dmy = dateText.match(/^(\d{1,2})[/-]([A-Za-z]{3}|\d{1,2})[/-](\d{4})$/);
    const formattedDmy = dateText.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
    let year: number;
    let month: number;
    if (iso) {
      year = Number(iso[1]);
      month = Number(iso[2]) - 1;
    } else if (dmy) {
      year = Number(dmy[3]);
      month = /^\d+$/.test(dmy[2]) ? Number(dmy[2]) - 1 : new Date(`${dmy[2]} 1, ${dmy[3]}`).getMonth();
    } else if (formattedDmy) {
      year = Number(formattedDmy[3]);
      month = new Date(`${formattedDmy[2]} 1, ${formattedDmy[3]}`).getMonth();
    } else {
      return false;
    }
    return month === targetMonth && year === targetYear;
  });
};

export default function ForceLeaveApprovalPanel() {
  const approverId = useAppSelector((state) => state.auth.employeeId);
  const { data: dropdownData } = useForceLeaveApprovalDropdowns();
  const [viewType, setViewType] =
    useState<LeaveApprovalViewType>("applied");
  const [monthType, setMonthType] =
    useState<LeaveApprovalMonthType>("current");
  const [filters, setFilters] =
    useState<FilterValues>({});
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedIds, setSelectedIds] =
    useState<Set<number>>(new Set());
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const filterOptions = useMemo<Record<string, FilterOption[]>>(() => ({
    branch: toFilterOptions(dropdownData?.branches ?? [], ["branchId", "id", "value"], ["branchName", "name", "label"]),
    salaryStructure: toFilterOptions(dropdownData?.salaryStructures ?? [], ["salaryStructureId", "structureId", "id", "value", "salaryStructure", "structureName"], ["salaryStructureName", "salaryStructure", "structureName", "salaryStructureDesc", "description", "name", "label"]),
    leave: toLeaveFilterOptions(dropdownData?.leaveTypes ?? [], dropdownData?.leaveTypeCodes ?? []),
    attendance: toFilterOptions(dropdownData?.attendanceStatuses ?? [], ["attendanceStatusId", "statusId", "attendanceId", "id", "value", "attendanceStatus", "status", "code"], ["attendanceStatus", "attendanceStatusName", "statusName", "status", "attendanceName", "description", "name", "label", "code"]),
    designation: toFilterOptions(dropdownData?.designations ?? [], ["designationId", "id", "value", "designationName", "name"], ["designationName", "designation", "name", "description", "label"]),
    empStatus: toFilterOptions(dropdownData?.employeeStatuses ?? [], ["employeeStatusId", "employeeStatusID", "statusId", "id", "value", "employeeStatus", "status"], ["employeeStatus", "employeeStatusName", "statusName", "status", "description", "name", "label"]),
  }), [dropdownData]);

  const {
    data: rows,
    isFetching,
    isError: isLoadError,
    refetch,
  } = useForceLeaveApprovals({
    viewType,
    monthType,
    approverId: approverId ?? undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    branchId: getSelectedIds(filters.branch, filterOptions.branch).length === 1
      ? getSelectedIds(filters.branch, filterOptions.branch)[0]
      : undefined,
    branchIds: getSelectedIds(filters.branch, filterOptions.branch).length > 1
      ? getSelectedIds(filters.branch, filterOptions.branch)
      : undefined,
    structureId: getSingleSelectedId(filters.salaryStructure, filterOptions.salaryStructure),
    leaveTypeId: getSingleSelectedId(filters.leave, filterOptions.leave),
    attendanceStatusId: getSingleSelectedId(filters.attendance, filterOptions.attendance),
    designationId: getSingleSelectedId(filters.designation, filterOptions.designation),
    employmentStatusId: getSingleSelectedId(filters.empStatus, filterOptions.empStatus),
  });

  const updateFilter = (key: keyof FilterValues, value: string[]) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
    setSelectedIds(new Set());
  };
  const updateDateRange = (key: "from" | "to", value: string) => {
    if (key === "from") setFromDate(value);
    else setToDate(value);
    setPage(1);
    setSelectedIds(new Set());
  };

  const visibleRows = useMemo(() => filterLeaveApprovalRows({
    rows: rows ?? [],
    viewType,
    monthType,
    search,
    filters,
    filterOptions,
  }), [rows, monthType, search, filters, filterOptions, viewType]);

  const {
    setPage,
    pageSize,
    setPageSize,
    currentPage,
    totalPages,
    paginatedRows,
  } = useForceLeaveApprovalPagination(visibleRows);

  const [
    approveLeaves,
    {
      isLoading: isApproving,
    },
  ] = useApproveForceLeaveApprovals();
  const switchView = (
    value: LeaveApprovalViewType,
  ) => {
    setViewType(value);
    setPage(1);
    setSelectedIds(new Set());
  };
  const switchMonth = (
    value: LeaveApprovalMonthType,
  ) => {
    setMonthType(value);
    setPage(1);
    setSelectedIds(new Set());
  };
  const handleSearchChange = (
    value: string,
  ) => {
    setSearch(value);
    setPage(1);
    setSelectedIds(new Set());
  };

  /* ============================================================
     SELECTION
     ============================================================ */

  const handleSelectionChange = (
    ids: number[],
  ) => {
    setSelectedIds(new Set(ids));
  };

  const hasSelection =
    selectedIds.size > 0;
  const selectedRows = visibleRows.filter((row) =>
    selectedIds.has(row.id),
  );

  /* ============================================================
     APPROVE
     ============================================================ */

  const handleApprove = async () => {
    if (!hasSelection) {
      return;
    }

    try {
      const result = await approveLeaves({
        approvalIds: Array.from(selectedIds),
      }).unwrap();

      // The message from the stored procedure (first row) wins over the generic one
      const responseMessage =
        (result.data?.[0] as { Message?: string } | undefined)?.Message ||
        result.message;

      if (result.success === false) {
        toast.error(responseMessage || "Failed to approve leave.");
        return;
      }

      if (result.failed > 0) {
        toast.warning(
          `${result.succeeded} approved, ${result.failed} could not be approved.`,
        );
      } else {
        toast.success(responseMessage || "Leave approved successfully.");
      }

      setSelectedIds(new Set());
    } catch (error) {
      console.error(
        "Failed to approve leave applications:",
        error,
      );
      const serverMessage = (error as { data?: { message?: string | string[] } })
        ?.data?.message;
      toast.error(
        (Array.isArray(serverMessage) ? serverMessage[0] : serverMessage) ||
          "Unable to approve the selected leave. Please try again.",
      );
    }
  };
  const openRejectDialog = () => {
    setShowRejectDialog(true);
  };

  const handleExcelDownload = async () => {
    const XLSX = await loadXlsx();
    const headers = viewType === "cancellation"
      ? ["Employee Id", "Employee Name", "Leave Type", "Approved By", "Approved Date", "From Date", "To Date", "No. of Days"]
      : ["Approver Name", "Employee Id", "Employee Name", "Leave Type", "Applied Date", "From Date", "To Date", "No. of Days"];
    const exportRows = visibleRows.map((row) => viewType === "cancellation"
      ? [
          row.employeeId,
          row.employeeName,
          row.leaveName,
          row.approverName || "-",
          row.approvedDate || "-",
          row.fromDate,
          row.toDate,
          row.noofdaysDisplay,
        ]
      : [
          row.approverName,
          row.employeeId,
          row.employeeName,
          row.leaveName,
          row.date,
          row.fromDate,
          row.toDate,
          row.noofdaysDisplay,
        ]);
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...exportRows]);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Leave Approval",
    );

    XLSX.writeFile(
      workbook,
      `leave-approval-${viewType}-${monthType}.xlsx`,
    );
  };

  const emptyMessage =
    useMemo(
      () =>
        viewType === "applied"
          ? "No Data Found in - Leave approval"
          : "No Data Found in - Leave Cancellation",
      [viewType],
    );

  return (
    <div className="w-full bg-[#F4F6FA] font-[Urbanist]">

      <ForceLeaveApprovalHeader
        viewType={viewType}
        showRejectAction={viewType === "applied"}
        hasSelection={hasSelection}
        isApproving={isApproving}
        isRejecting={isRejecting}
        isCancelling={isCancelling}
        onApprove={() => void handleApprove()}
        onReject={openRejectDialog}
        onCancel={() => setShowCancelDialog(true)}
        onExport={handleExcelDownload}
      />

      <div className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <ForceLeaveApprovalTabs
          activeTab={viewType}
          onTabChange={switchView}
        />
      </div>

      <div className="grid w-full grid-cols-2 items-center gap-2 py-4 sm:flex sm:flex-wrap sm:gap-2 sm:py-5">
        <Button variant="ghost"
          type="button"
          onClick={() =>
            switchMonth("current")
          }
          className={`h-auto min-w-0 whitespace-normal rounded-full px-2 py-2 text-center text-xs font-medium leading-tight transition sm:px-4 sm:text-[15px] ${
            monthType === "current"
              ? "bg-[#914f3f] text-white"
              : "bg-[#E1E3E7] text-[#172033] hover:bg-[#f8e4df] hover:text-[#9a5547]"
          }`}
        >
          Current Month Details
        </Button>

        <Button variant="ghost"
          type="button"
          onClick={() => switchMonth("non-current")}
          className={`h-auto min-w-0 whitespace-normal rounded-full px-2 py-2 text-center text-xs font-medium leading-tight transition sm:px-4 sm:text-[15px] ${
            monthType === "non-current"
              ? "bg-[#914f3f] text-white"
              : "bg-[#E1E3E7] text-[#172033] hover:bg-[#f8e4df] hover:text-[#9a5547]"
          }`}
        >
          Non-Current Month Details
        </Button>

      </div>
      <ForceLeaveApprovalFilterBar
        show={true}
        searchValue={search}
        fromDate={fromDate}
        toDate={toDate}
        filters={filters}
        options={filterOptions}
        onSearchChange={handleSearchChange}
        onFromDateChange={(value) => updateDateRange("from", value)}
        onToDateChange={(value) => updateDateRange("to", value)}
        onFilterChange={updateFilter}
      />
      <div className="mt-4 min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-3 shadow-sm sm:px-4 sm:py-4">
        {isLoadError ? (
          <div
            role="alert"
            className="flex min-h-[180px] flex-col items-center justify-center gap-3 text-center text-sm text-red-600"
          >
            <span>Unable to load leave approvals from the server.</span>
            <Button variant="ghost"
              type="button"
              onClick={() => void refetch()}
              className="rounded-md border border-red-300 px-3 py-1.5 font-medium hover:bg-red-50"
            >
              Retry
            </Button>
          </div>
        ) : isFetching ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <span className="text-[14px] text-slate-400">
              Loading...
            </span>
          </div>
        ) : (
          <>
            <ForceLeaveApprovalTable
              rows={paginatedRows}
              viewType={viewType}
              selectedIds={Array.from(
                selectedIds,
              )}
              onSelectionChange={
                handleSelectionChange
              }
              loading={false}
            />
            {visibleRows.length === 0 && (
              <div className="pt-5">
                <EmptyState
                  message={
                    emptyMessage
                  }
                />
              </div>
            )}
            {visibleRows.length > 0 && (
              <ForceLeaveApprovalPaginationControls
                itemCount={visibleRows.length}
                currentPage={currentPage}
                pageSize={pageSize}
                totalPages={totalPages}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            )}
          </>
        )}
      </div>
      {showRejectDialog && (
        <ForceLeaveApprovalRejectDialog
          rows={selectedRows}
          onClose={() => setShowRejectDialog(false)}
          onRejected={() => setSelectedIds(new Set())}
          onSubmittingChange={setIsRejecting}
        />
      )}
      {showCancelDialog && (
        <ForceLeaveApprovalCancelDialog
          rows={selectedRows}
          onClose={() => setShowCancelDialog(false)}
          onCancelled={() => setSelectedIds(new Set())}
          onSubmittingChange={setIsCancelling}
        />
      )}
    </div>
  );
}
