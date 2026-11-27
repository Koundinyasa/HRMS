import { baseApi } from "@/app/baseApi";

import type {
  UseMonthlyLeaveCalendarParams,
  GetEmployeeAttendanceCountParams,
  LeaveCalendarEmployee,
  EmployeeAttendanceCountResponse,
  AttendanceDayDetails,
} from "../types/leavecalendar.types";

type ApiRecord = Record<string, unknown>;

export interface AttendanceStatusOption {
  ID: number;
  Name: string;
}

function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeAttendanceStatuses(response: unknown): AttendanceStatusOption[] {
  if (!isApiRecord(response) || !Array.isArray(response.data)) {
    throw new Error("Unexpected attendance statuses response.");
  }

  return response.data.map((item, index) => {
    if (!isApiRecord(item)) {
      throw new Error(`Invalid attendance status at index ${index}.`);
    }

    const id = Number(item.ID);
    if (!Number.isInteger(id) || typeof item.Name !== "string") {
      throw new Error(`Invalid attendance status at index ${index}.`);
    }

    return { ID: id, Name: item.Name };
  });
}

function normalizeMonthlyLeaveCalendar(response: unknown): LeaveCalendarEmployee[] {
  const rows =
    Array.isArray(response)
      ? response
      : isApiRecord(response) && Array.isArray(response.data)
        ? response.data
        : null;

  if (!rows) {
    throw new Error("Unexpected monthly leave calendar response.");
  }

  return rows.map((row, index) => {
    if (!isApiRecord(row)) {
      throw new Error(`Invalid monthly leave calendar row at index ${index}.`);
    }

    const employeeId = row.EmployeeID ?? row.employeeId ?? row.EmployeeId;
    const fullName = row.FullName ?? row.fullName ?? row.EmployeeName;
    if (employeeId == null || fullName == null) {
      throw new Error(`Monthly leave calendar row ${index + 1} is missing employee details.`);
    }

    const employee: LeaveCalendarEmployee = {
      EmployeeID: String(employeeId),
      FullName: String(fullName),
    };

    for (const [key, value] of Object.entries(row)) {
      if (key !== "EmployeeID" && key !== "FullName" && value != null) {
        if (typeof value === "string" || typeof value === "number") {
          employee[key] = String(value);
        }
      }
    }

    return employee;
  });
}

function normalizeAttendanceDayDetails(response: unknown): AttendanceDayDetails | null {
  if (!isApiRecord(response)) {
    throw new Error("Unexpected attendance day details response.");
  }

  if (response.success === false) {
    throw new Error(
      typeof response.message === "string"
        ? response.message
        : "Unable to retrieve attendance day details.",
    );
  }

  const rows = Array.isArray(response.data) ? response.data : [];
  const firstRow = rows[0];
  if (firstRow == null) {
    return null;
  }
  if (!isApiRecord(firstRow)) {
    throw new Error("Invalid attendance day details record.");
  }

  const text = (value: unknown): string | undefined =>
    value == null ? undefined : String(value);
  const rawPermissions = firstRow.Permissions;
  const permissions = Array.isArray(rawPermissions)
    ? rawPermissions
        .filter((permission): permission is string => typeof permission === "string")
        .map((permission) => permission.trim())
        .filter(Boolean)
    : typeof rawPermissions === "string" &&
        rawPermissions.trim() &&
        !/not found/i.test(rawPermissions)
      ? [rawPermissions.trim()]
      : [];

  return {
    FH: text(firstRow.FH),
    SH: text(firstRow.SH),
    LateIn: text(firstRow.LateIn),
    EarlyOut: text(firstRow.EarlyOut),
    TotalHours: text(firstRow.TotalHours),
    OT: text(firstRow.OT),
    Permissions: permissions,
  };
}

export const leaveCalendarApi =
  baseApi.injectEndpoints({
    overrideExisting: false,

    endpoints: (builder) => ({
      getReviewAttendanceStatuses: builder.query<AttendanceStatusOption[], void>({
        query: () => ({
          url: "/review/attendance-statuses",
          method: "GET",
        }),
        transformResponse: normalizeAttendanceStatuses,
      }),

      // =========================
      // Monthly Leave Calendar
      // =========================
      getReviewMonthlyLeaveCalendar: builder.query<
        LeaveCalendarEmployee[],
        UseMonthlyLeaveCalendarParams
      >({
        query: ({
          companyId,
          year,
          month,
          branchId,
        }) => ({
          url: "/review/monthlyleavecalendar",
          method: "POST",

          body: {
            companyId,
            year,
            month,
            branchId,
          },
        }),
        transformResponse: normalizeMonthlyLeaveCalendar,
      }),

      // =========================
      // Employee Attendance Count
      // =========================
      getEmployeeAttendanceCount:
        builder.query<
          EmployeeAttendanceCountResponse,
          GetEmployeeAttendanceCountParams
        >({
          query: ({
            year,
            month,
            branchId,
          }) => ({
            url: "/review/employee-attendance-count",
            method: "GET",

            params: {
              year,
              month,
              branchId,
            },
          }),
        }),

      getAttendanceDayDetails: builder.query<
        AttendanceDayDetails | null,
        { employeeId: string; attendanceDate: string }
      >({
        query: ({ employeeId, attendanceDate }) => ({
          url: "/review/attendance-day-details",
          method: "GET",
          params: { employeeId, attendanceDate },
        }),
        transformResponse: normalizeAttendanceDayDetails,
      }),
    }),
  });

export const {
  useGetReviewAttendanceStatusesQuery,
  useGetReviewMonthlyLeaveCalendarQuery,
  useGetEmployeeAttendanceCountQuery,
  useLazyGetAttendanceDayDetailsQuery,
} = leaveCalendarApi;
