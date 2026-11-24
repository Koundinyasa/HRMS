import { baseApi } from "@/app/baseApi"; 
import type {
  BulkLeaveActionResult,
  CancelApprovedLeaveRequest,
  CompanyDropdownData,
  HierarchicalLeaveActionRequest,
  LeaveApprovalQuery,
  LeaveApprovalRow,
} from "../types/forceapproval.types";

function normalizeRow(record: unknown, approvedLeave = false): LeaveApprovalRow {
  const fields =
    record && typeof record === "object"
      ? Object.entries(record as Record<string, unknown>)
      : [];
  const getValue = (...keys: string[]) => {
    for (const key of keys) {
      const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
      const match = fields.find(
        ([field]) =>
          field.replace(/[^a-z0-9]/gi, "").toLowerCase() === normalizedKey,
      );
      if (match?.[1] !== undefined && match[1] !== null) return match[1];
    }
    return undefined;
  };

  const id = Number(
    approvedLeave
      ? getValue("leaveApplicationId")
      : getValue("approvalId", "leaveApplicationId", "id"),
  );
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(
      approvedLeave
        ? "Approved leave data is missing a valid LeaveApplicationId."
        : "Leave approval data is missing a valid ApprovalId.",
    );
  }

  const formatDate = (value: unknown) => {
    const dateText = value instanceof Date ? value.toISOString() : String(value ?? "");
    const isoDate = dateText.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDate) {
      const [, year, month, day] = isoDate;
      return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
    const dmyDate = dateText.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (dmyDate) return `${dmyDate[1]}/${dmyDate[2]}/${dmyDate[3]}`;
    return dateText;
  };
  const fromDateValue = getValue("fromDate");
  const toDateValue = getValue("toDate");
  const asText = (value: unknown) => String(value ?? "");
  const asOptionalText = (value: unknown) =>
    value === undefined || value === null ? undefined : String(value).trim();
  const asBoolean = (value: unknown) =>
    value === true || value === 1 || value === "1" ||
    (typeof value === "string" && ["true", "yes"].includes(value.trim().toLowerCase()));
  const getMatchingValue = (predicate: (normalizedField: string) => boolean) =>
    fields.find(([field]) =>
      predicate(field.replace(/[^a-z0-9]/gi, "").toLowerCase()),
    )?.[1];
  const cancellationFields = fields.filter(([field]) =>
    field.replace(/[^a-z0-9]/gi, "").toLowerCase().includes("cancel"),
  );
  const status = asOptionalText(getValue(
    "approvalStatus", "approvalStatusName", "approvalStatusId", "status",
    "statusName", "leaveStatus", "actionStatus", "actionStatusName", "actionStatusId",
  ));
  const cancellationStatus = asOptionalText(
    getValue("cancellationStatus", "cancellationApprovalStatus", "cancelStatus", "cancelApprovalStatus") ??
      getMatchingValue((field) => field.includes("cancel") && field.includes("status")),
  );
  const requestType = asOptionalText(getValue(
    "requestType", "leaveRequestType", "transactionType", "requestFor", "approvalType",
  ));
  const cancellationState = cancellationStatus?.toLowerCase() ?? "";
  const approvalState = status?.toLowerCase() ?? "";
  const isExplicitlyCancelled = fields.some(([field, value]) => {
    const key = field.replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (!key.includes("cancel")) return false;
    if (/^(?:is)?cancelled?$/.test(key) || /^is.*cancel/.test(key)) {
      return asBoolean(value);
    }
    if (key.includes("cancelledby") || key.includes("canceledby")) {
      return String(value ?? "").trim().length > 0;
    }
    return false;
  });
  const isCancellation =
    isExplicitlyCancelled ||
    /cancelled|canceled/i.test(status ?? "") ||
    /approved|completed|cancelled|canceled|success/i.test(cancellationState) ||
    (/cancel/i.test(requestType ?? "") &&
      /^(?:approved|4|completed|cancelled|canceled|success)$/i.test(approvalState)) ||
    cancellationFields.some(([field, value]) => {
      const key = field.replace(/[^a-z0-9]/gi, "").toLowerCase();
      const text = String(value ?? "").toLowerCase();
      return (
        (key.includes("cancellationtype") || key.includes("canceltype")) &&
        /cancel/i.test(text)
      );
    });
  const leaveFilterValues = fields.flatMap(([field, value]) => {
    const normalizedField = field.replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (!normalizedField.includes("leave") || value === undefined || value === null) return [];
    if (typeof value !== "string" && typeof value !== "number") return [];
    const normalizedValue = String(value).trim();
    return normalizedValue ? [normalizedValue] : [];
  });
  const noofdays = asText(getValue("noofdays", "noOfDays", "numberOfDays")).trim();
  const noofdaysDisplay = noofdays || "-";
  const date = formatDate(getValue("leaveDate", "appliedDate", "date"));

  return {
    id,
    approverName: asText(getValue("approverName", "approvedBy", "approver", "managerName")),
    employeeId: asText(getValue("employeeId", "employeeCode", "empId")),
    employeeName: asText(getValue("employeeName", "name")),
    leaveName: asText(getValue("leaveType", "leaveTypeName", "leaveName")),
    date,
    fromDate: formatDate(fromDateValue),
    toDate: formatDate(toDateValue),
    noofdays,
    noofdaysDisplay,
    reason: asText(getValue("remarks", "reason", "leaveReason", "comments")),
    status,
    cancellationStatus,
    approvedDate: formatDate(
      getValue(
        "approvedDate", "leaveApprovedDate", "approvalDate", "cancellationApprovedDate",
        "cancellationApprovedOn", "actionDate",
      ) ??
        getMatchingValue((field) => field.includes("approv") && /date|on$/.test(field)),
    ),
    isCancellation,
    branchId: asOptionalText(getValue("branchId", "branchID")),
    branchName: asOptionalText(getValue("branchName", "branch")),
    salaryStructureId: asOptionalText(getValue("salaryStructureId", "salaryStructureID")),
    salaryStructureName: asOptionalText(getValue("salaryStructureName", "salaryStructure")),
    leaveTypeId: asOptionalText(getValue("leaveTypeId", "leaveTypeID", "leaveId")),
    leaveCode: asOptionalText(getValue("leaveCode", "leaveTypeCode", "leaveAbbreviation", "leaveShortName")),
    leaveFilterValues,
    attendanceStatusId: asOptionalText(getValue("attendanceStatusId", "attendanceStatusID", "attendanceId")),
    attendanceStatus: asOptionalText(getValue("attendanceStatus", "attendanceStatusName")),
    designationId: asOptionalText(getValue("designationId", "designationID")),
    designationName: asOptionalText(getValue("designationName", "designation")),
    employeeStatusId: asOptionalText(getValue("employeeStatusId", "employeeStatusID", "empStatusId")),
    employeeStatus: asOptionalText(getValue("employeeStatus", "employeeStatusName", "empStatus")),
  };
}

function extractRows(response: unknown, approvedLeave = false): LeaveApprovalRow[] {
  if (
    response &&
    typeof response === "object" &&
    !Array.isArray(response) &&
    (response as { success?: boolean }).success === false
  ) {
    throw new Error(
      (response as { message?: string }).message ??
        "Failed to fetch leave approval records.",
    );
  }

  const rows = Array.isArray(response)
    ? response
    : response &&
        typeof response === "object" &&
        Array.isArray((response as { data?: unknown }).data)
      ? (response as { data: unknown[] }).data
      : [];
  return rows.map((row) => normalizeRow(row, approvedLeave));
}


export const leaveApprovalApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getForceLeaveApprovalDropdowns: builder.query<CompanyDropdownData, void>({
      query: () => ({
        url: "/admin/ta/leave/forceleaveapproval/company-dropdown",
        method: "GET",
      }),
      transformResponse: (response: { data?: CompanyDropdownData }) =>
        response.data ?? {
          branches: [],
          salaryStructures: [],
          leaveTypes: [],
          leaveTypeCodes: [],
          attendanceStatuses: [],
          designations: [],
          employeeStatuses: [],
        },
    }),
    getForceLeaveApprovals: builder.query<LeaveApprovalRow[], LeaveApprovalQuery>({
      query: (params) => ({
        url: "/admin/ta/leave/forceleaveapproval",
        method: "POST",
        body: {
          approverId: params.approverId,
          fromDate: params.fromDate,
          toDate: params.toDate,
          isCurrentMonth: params.monthType === "current",
          branchId: params.branchId,
          branchIds: params.branchIds,
          employmentStatusId: params.employmentStatusId,
          designationId: params.designationId,
          leaveTypeId: params.leaveTypeId,
          structureId: params.structureId,
          attendanceStatusId: params.attendanceStatusId,
        },
      }),
      // RTK passes (response, meta, arg); do not let meta become approvedLeave.
      transformResponse: (response: unknown) => extractRows(response),
      providesTags: ["ForceLeaveApproval"],
    }),
    getApprovedLeaveApplications: builder.query<LeaveApprovalRow[], LeaveApprovalQuery>({
      query: (params) => ({
        url: "/admin/ta/leave/forceleaveapproval/approved-applications",
        method: "GET",
        params: {
          approverId: params.approverId,
          fromDate: params.fromDate,
          toDate: params.toDate,
          isCurrentMonth: params.monthType === "current",
          branchId: params.branchId,
          employmentStatusId: params.employmentStatusId,
          designationId: params.designationId,
          leaveTypeId: params.leaveTypeId,
          structureId: params.structureId,
          attendanceStatusId: params.attendanceStatusId,
        },
      }),
      transformResponse: (response: unknown) =>
        extractRows(response, true).map((row) => ({ ...row, isCancellation: true })),
      providesTags: ["ForceLeaveApproval"],
    }),

    approveLeaves: builder.mutation<BulkLeaveActionResult, HierarchicalLeaveActionRequest>({
      query: (body) => ({
        url: "/admin/ta/leave/forceleaveapproval/bulk-hierarchical-action",
        method: "POST",
        body: { ...body, actionStatusId: 4 },
      }),
      invalidatesTags: ["ForceLeaveApproval"],
    }),

    rejectLeaves: builder.mutation<BulkLeaveActionResult, HierarchicalLeaveActionRequest>({
      query: (body) => ({
        url: "/admin/ta/leave/forceleaveapproval/bulk-hierarchical-action",
        method: "POST",
        body: { ...body, actionStatusId: 5 },
      }),
      invalidatesTags: ["ForceLeaveApproval"],
    }),

    cancelApprovedLeaves: builder.mutation<unknown, CancelApprovedLeaveRequest>({
      query: (body) => ({
        url: "/admin/ta/leave/forceleaveapproval/cancel-approved",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ForceLeaveApproval"],
    }),
  }),
});

export const {
  useGetForceLeaveApprovalDropdownsQuery,
  useGetForceLeaveApprovalsQuery,
  useGetApprovedLeaveApplicationsQuery,
  useApproveLeavesMutation,
  useRejectLeavesMutation,
  useCancelApprovedLeavesMutation,
} = leaveApprovalApi;
