import { baseApi } from "@/app/baseApi";

import type {
  AttendanceDay,
  AttendanceOverviewParams,
  AttendanceOverviewResponse,
  EmployeePunchDashboardResponse,
  MonthlyAttendanceParams,
  PunchDashboardParams,
  PunchRecord,
  RawPunchParams,
  ReportingEmployee,
  UpdateRawPunchParams,
} from "../types/regularization.types";
import type { EmployeeAttendanceOverviewDetails } from "@/features/admin/Time & Office/TimeOffice/types/timeoffice.types";

export const regularizationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // =====================================================
    // EMPLOYEE MONTHLY ATTENDANCE DETAILS
    // POST /attendance/employeemonthlyattendancedetails
    // =====================================================
    getEmployeeMonthlyAttendanceDetails: builder.query<
      AttendanceDay[],
      MonthlyAttendanceParams
    >({
      query: ({
        employeeId,
        month,
        year,
        classificationId,
      }) => {
        const body: Record<string, unknown> = {
          employeeId,
          month,
          year,
        };

        // Only send classificationId when it is a real positive value
        // Sending 0 was causing: {"StatusCode":400,"StatusMessage":"Invalid Attendance..."}
        if (classificationId && classificationId > 0) {
          body.classificationId = classificationId;
        }

        return {
          url: "/review/employeemonthlyattendancedetails",
          method: "POST",
          body,
        };
      },

      transformResponse: (
        response: unknown,
      ): AttendanceDay[] => {
        // Handle backend error response
        if (
          Array.isArray(response) &&
          response.length > 0 &&
          response[0] &&
          typeof response[0] === "object" &&
          "StatusCode" in response[0] &&
          Number(response[0].StatusCode) === 400
        ) {
          console.warn(
            "Monthly attendance API returned 400:",
            response[0],
          );
          return [];
        }

        if (Array.isArray(response)) {
          return response as AttendanceDay[];
        }

        if (response && typeof response === "object") {
          const data = response as Record<string, unknown>;

          if (Array.isArray(data.data)) {
            return data.data as AttendanceDay[];
          }
          if (Array.isArray(data.result)) {
            return data.result as AttendanceDay[];
          }
          if (Array.isArray(data.recordset)) {
            return data.recordset as AttendanceDay[];
          }
          const recordsets = data.recordsets;
          if (Array.isArray(recordsets) && Array.isArray(recordsets[0])) {
            return recordsets[0] as AttendanceDay[];
          }
        }

        return [];
      },
    }),

    // =====================================================
    // EMPLOYEE ATTENDANCE OVERVIEW
    // POST /attendance/employeeattendanceoverview
    // =====================================================
    getEmployeeAttendanceOverview: builder.query<
      AttendanceOverviewResponse,
      AttendanceOverviewParams
    >({
      query: ({
        employeeId,
        year,
        month,
      }) => ({
        url: "/review/employeeattendanceoverview",
        method: "POST",
        body: {
          employeeId,
          year,
          month,
        },
      }),

      transformResponse: (
        response: unknown,
      ): AttendanceOverviewResponse => {
        if (Array.isArray(response)) {
          return response as AttendanceOverviewResponse;
        }

        if (response && typeof response === "object") {
          const data = response as Record<string, unknown>;

          if (Array.isArray(data.data)) {
            return data.data as AttendanceOverviewResponse;
          }
          if (Array.isArray(data.result)) {
            return data.result as AttendanceOverviewResponse;
          }
          if (Array.isArray(data.recordset)) {
            return data.recordset as AttendanceOverviewResponse;
          }
          const recordsets = data.recordsets;
          if (Array.isArray(recordsets) && Array.isArray(recordsets[0])) {
            return recordsets[0] as AttendanceOverviewResponse;
          }
        }

        return [];
      },
    }),

    getEmployeeAttendanceOverviewDetails: builder.query<
      EmployeeAttendanceOverviewDetails,
      { employeeId: string; attendanceDate?: string }
    >({
      query: ({ employeeId, attendanceDate }) => ({
        url: "/review/employee-attendance-overview-details",
        method: "GET",
        params: {
          employeeId,
          ...(attendanceDate ? { attendanceDate } : {}),
        },
      }),
      transformResponse: (response: unknown): EmployeeAttendanceOverviewDetails => {
        let payload = response;
        // Review endpoint returns { success, data: { ...detail recordsets } }.
        if (payload && typeof payload === "object" && !Array.isArray(payload)) {
          const envelope = payload as Record<string, unknown>;
          if (envelope.data && typeof envelope.data === "object") {
            payload = envelope.data;
          }
        }

        const data = payload && typeof payload === "object" && !Array.isArray(payload)
          ? payload as Record<string, unknown>
          : {};
        const rows = (value: unknown): Record<string, unknown>[] =>
          Array.isArray(value)
            ? value.filter((row): row is Record<string, unknown> =>
                Boolean(row && typeof row === "object" && !Array.isArray(row)),
              )
            : [];

        return {
          employeeDetails: rows(data.employeeDetails),
          assignedShiftDetails: rows(data.assignedShiftDetails),
          workedShiftDetails: rows(data.workedShiftDetails),
          attendancePolicy: rows(data.attendancePolicy),
        };
      },
    }),

    // =====================================================
    // EMPLOYEE PUNCH DASHBOARD
    // POST /attendance/employeepunchdashboard
    // =====================================================
    getEmployeePunchDashboard: builder.query<
      EmployeePunchDashboardResponse,
      PunchDashboardParams
    >({
      query: ({
        employeeId,
        selectedDate,
        viewType = "CustomMonth",
      }) => ({
        url: "/review/employeepunchdashboard",
        method: "POST",
        body: {
          employeeId,
          ...(selectedDate ? { selectedDate } : {}),
          viewType,
        },
      }),

      transformResponse: (
        response: EmployeePunchDashboardResponse,
      ): EmployeePunchDashboardResponse => ({
        employeeProfile: Array.isArray(response?.employeeProfile)
          ? response.employeeProfile
          : [],
        attendanceSummary: Array.isArray(response?.attendanceSummary)
          ? response.attendanceSummary
          : [],
        punchRecords: Array.isArray(response?.punchRecords)
          ? response.punchRecords
          : [],
      }),
    }),

    // =====================================================
    // EMPLOYEE RAW PUNCHES
    // POST /attendance/employeerawpunches
    // =====================================================
    getEmployeeDailyRawPunches: builder.query<
      PunchRecord[],
      RawPunchParams
    >({
      query: ({
        employeeId,
        date,
      }) => ({
        url: "/review/employeerawpunches",
        method: "POST",
        body: {
          employeeId,
          date,
        },
      }),

      transformResponse: (
        response: unknown,
      ): PunchRecord[] => {
        let records: unknown[] = [];

        if (Array.isArray(response)) {
          records = response;
        } else if (response && typeof response === "object") {
          const data = response as Record<string, unknown>;

          if (Array.isArray(data.data)) {
            records = data.data;
          } else if (Array.isArray(data.result)) {
            records = data.result;
          }
        }

        return records
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item && typeof item === "object"),
          )
          .map((item) => ({
            time: String(item.OriginalTime ?? ""),
            type: String(item.PunchType ?? ""),
            source: String(item.EntryType ?? ""),
            approverStatus:
              item.Approverstatus !== undefined
                ? String(item.Approverstatus)
                : undefined,
            remarks:
              item.Remarks !== undefined
                ? String(item.Remarks)
                : undefined,
          }))
          .filter(
            (item) => item.time || item.type || item.source,
          );
      },
    }),

    updateRawPunch: builder.mutation<unknown, UpdateRawPunchParams>({
      query: (body) => ({
        url: "/review/update-raw-punch",
        method: "POST",
        body,
      }),
    }),

    // =====================================================
    // REPORTING EMPLOYEES
    // POST /attendance/reportingemployees
    // =====================================================
    getAttendanceOverviewEmployees: builder.query<
      ReportingEmployee[],
      void
    >({
      query: () => ({
        url: "/review/reporting-employees",
        method: "GET",
      }),

      transformResponse: (
        response: unknown,
      ): ReportingEmployee[] => {
        if (Array.isArray(response)) {
          return response as ReportingEmployee[];
        }

        if (response && typeof response === "object") {
          const data = response as Record<string, unknown>;

          if (Array.isArray(data.data)) {
            return data.data as ReportingEmployee[];
          }
          if (Array.isArray(data.result)) {
            return data.result as ReportingEmployee[];
          }
          if (Array.isArray(data.recordset)) {
            return data.recordset as ReportingEmployee[];
          }
          const recordsets = data.recordsets;
          if (Array.isArray(recordsets) && Array.isArray(recordsets[0])) {
            return recordsets[0] as ReportingEmployee[];
          }
        }

        return [];
      },
    }),
  }),
});

// =====================================================
// HOOKS
// =====================================================

export const {
  useGetEmployeeMonthlyAttendanceDetailsQuery,
  useLazyGetEmployeeMonthlyAttendanceDetailsQuery,

  useGetEmployeeAttendanceOverviewQuery,
  useGetEmployeeAttendanceOverviewDetailsQuery,
  useLazyGetEmployeeAttendanceOverviewQuery,

  useGetEmployeePunchDashboardQuery,
  useLazyGetEmployeePunchDashboardQuery,

  useGetEmployeeDailyRawPunchesQuery,
  useLazyGetEmployeeDailyRawPunchesQuery,
  useUpdateRawPunchMutation,

  useGetAttendanceOverviewEmployeesQuery,
  useLazyGetAttendanceOverviewEmployeesQuery,
} = regularizationApi;
