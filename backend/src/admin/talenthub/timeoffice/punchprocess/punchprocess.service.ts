import { Injectable, InternalServerErrorException, BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';

import { DatabaseService } from '../../../../database/database.service';
import { GetAttendanceOverviewDetailsDto } from './dto/get-attendance-overview-details.dto';

import { GetAttendanceDashboardDto } from './dto/get-attendance-dashboard.dto';
import { GetYesterdayPresentCountDto } from './dto/get-yesterday-present-count.dto';
import { GetYesterdayAbsentEmployeesDto } from './dto/get-yesterday-absent-employees.dto';
import { GetOnLeaveEmployeesDto } from './dto/get-on-leave-employees.dto';
import { GetLateInEmployeesDto } from './dto/get-late-in-employees.dto';
import { GetEarlyInEmployeesDto } from './dto/get-early-in-employees.dto';
import { GetEarlyOutEmployeesDto } from './dto/get-early-out-employees.dto';
import { GetYetToLoginEmployeesDto } from './dto/get-yet-to-login-employees.dto';
import { GetLoggedInEmployeesDto } from './dto/get-logged-in-employees.dto';
import { GetAverageOtWorkHoursDto } from './dto/get-average-ot-work-hours.dto';
import { GetAttendanceDashboardOverviewDto } from './dto/get-attendance-dashboard-overview.dto';
import { GetLateInEarlyOutGraphDto } from './dto/get-late-in-early-out-graph.dto';
import { GetMissedPunchEmployeesDto } from './dto/get-missed-punch-employees.dto';
import { ProcessHistoryDto } from './dto/process-history.dto';
import { AttendanceProcessingDashboardDto } from './dto/attendance-processing-dashboard.dto';
import * as sql from 'mssql';
import { EmployeeMonthlyAttendanceDetailsDto } from './dto/employee-monthly-attendance-details.dto';
import { GetEmployeeRawPunchesDto } from './dto/get-employee-raw-punches.dto';
import { ManualPunchRegularizationDto } from './dto/manual-punch-regularization.dto';

@Injectable()
export class PunchProcessService {
  constructor(private readonly databaseService: DatabaseService) {}

  /** SQL DATE → YYYY-MM-DD in IST (fixes 18:30Z looking like previous day). */
  private toDateOnlyIST(value: unknown): string | null {
    if (value == null || value === '') return null;
    const d = value instanceof Date ? value : new Date(value as string);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  }

  //==========================================================
  // Attendance Dashboard Counts
  //==========================================================

 async getAttendanceDashboardCounts(
  companyId: number,
  date?: string,
) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyID', companyId)
      .input('Date', date || null)
      .execute('usp_GetAttendanceDashboardCounts');

    const latestPunch = result.recordsets?.[0]?.[0] ?? {};
    const dateInfo = result.recordsets?.[1]?.[0] ?? {};
    const counts = result.recordsets?.[2]?.[0] ?? {};

    if (counts.StatusCode) {
      return counts;
    }

    return {
      latestPunchIntegratedAt: latestPunch.LatestPunchIntegratedAt,
      dayName: dateInfo.DayName,
      displayDate: dateInfo.DisplayDate,
      ...counts,
      SelectedDate: this.toDateOnlyIST(counts.SelectedDate)
        ?? counts.SelectedDate,
    };

  } catch (error) {
    console.error(
      'Error while fetching attendance dashboard counts:',
      error,
    );

    throw new InternalServerErrorException(
      'Unable to fetch attendance dashboard counts.',
    );
  }
}

  // =====================================================
  // YESTERDAY PRESENT COUNT
  // =====================================================

  async getYesterdayPresentCount(companyId: number, dto: GetYesterdayPresentCountDto) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyID', companyId)
      .input('Date', dto.date ?? null)
      .execute('USP_GetYesterdayPresentEmployees');

    const record = result.recordset?.[0] ?? {};

    return {
      ...record,
      AttendanceDate:
        this.toDateOnlyIST(record.AttendanceDate) ??
        record.AttendanceDate,
    };
  } catch (error) {
    console.error('Error while fetching yesterday present count:', error);

    throw new InternalServerErrorException(
      'Unable to fetch yesterday present count.',
    );
  }
}

async getYesterdayPresentEmployees(companyId: number, dto: GetYesterdayPresentCountDto) {
  try {
    const pool = await this.databaseService.connect();
    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('Date', sql.Date, dto.date ? new Date(`${dto.date}T00:00:00`) : null)
      .execute('USP_GetYesterdayPresentEmployees');

    return (result.recordset ?? []).map((record) => ({
      ...record,
      AttendanceDate: this.toDateOnlyIST(record.AttendanceDate) ?? record.AttendanceDate,
    }));
  } catch (error) {
    console.error('Error while fetching yesterday present employees:', error);
    throw new InternalServerErrorException('Unable to fetch yesterday present employees.');
  }
}

  // =====================================================
  // YESTERDAY ABSENT EMPLOYEES
  // =====================================================

  async getYesterdayAbsentEmployees(companyId: number, dto: GetYesterdayAbsentEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const request = pool.request();

      request.input('CompanyId', sql.Int, companyId);
      request.input('AttendanceDate', sql.Date, dto.attendanceDate || null);

      const result = await request.execute('usp_GetYesterdayAbsentEmployees');

      return {
        success: true,
        message: 'Absent employees retrieved successfully',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error fetching yesterday absent employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve yesterday absent employees',
      );
    }
  }

  // =====================================================
  // ON LEAVE EMPLOYEES
  // =====================================================

  async getOnLeaveEmployees(companyId: number, dto: GetOnLeaveEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const request = pool.request();

      request.input('CompanyId', sql.Int, companyId);
      request.input('FromDate', sql.Date, dto.fromDate || null);

      const result = await request.execute('USP_GetOnLeaveEmployees');

      return {
        success: true,
        message: 'On leave employees retrieved successfully',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error fetching on leave employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve on leave employees',
      );
    }
  }

  // =====================================================
  // LATE IN EMPLOYEES
  // =====================================================

  async getLateInEmployees(companyId: number, dto: GetLateInEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const request = pool.request();

      request.input('CompanyID', sql.Int, companyId);
      request.input(
        'Date',
        sql.Date,
        dto.date ? new Date(`${dto.date}T00:00:00`) : null,
      );

      const result = await request.execute('USP_GetLateInEmployees');
      console.log('LATE IN PARAMS:', dto, 'ROWS:', result.recordset?.length);
      return {
        success: true,
        message: 'Late in employees retrieved successfully',
        data: result.recordset,
      };

    } catch (error) {
      console.error('Error fetching late in employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve late in employees',
      );
    }
  }

  // =====================================================
  // EARLY IN EMPLOYEES
  // =====================================================

  async getEarlyInEmployees(companyId: number, dto: GetEarlyInEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const request = pool.request();

      request.input('CompanyID', sql.Int, companyId);
      request.input('Date', sql.Date, dto.date || null);

      const result = await request.execute('usp_GetEarlyInEmployees');

      return {
        success: true,
        message: 'Early in employees retrieved successfully',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error fetching early in employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve early in employees',
      );
    }
  }

  // =====================================================
  // EARLY OUT EMPLOYEES
  // =====================================================

  async getEarlyOutEmployees(companyId: number, dto: GetEarlyOutEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const request = pool.request();

      request.input('CompanyId', sql.Int, companyId);
      request.input(
        'FromDate',
        sql.Date,
        dto.date ? new Date(`${dto.date}T00:00:00`) : null,
      );

      const result = await request.execute('USP_GetEarlyOutEmployees');

      return {
        success: true,
        message: 'Early out employees retrieved successfully',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error fetching early out employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve early out employees',
      );
    }
  }

  // =====================================================
  // YET TO LOGIN EMPLOYEES
  // =====================================================

  async getYetToLoginEmployees(

  companyId: number,

  dto: GetYetToLoginEmployeesDto,

) {

  try {

    const pool = await this.databaseService.connect();

    const request = pool.request();

    request.input('CompanyID', sql.Int, companyId);

    request.input(

      'AttendanceDate',

      sql.Date,

      dto.attendanceDate || null,

    );

    const result = await request.execute(

      'USP_GetYetToLoginEmployees',

    );

    console.log(

      'Result-set row counts:',

      Array.isArray(result.recordsets)

        ? result.recordsets.map((rs) => rs.length)

        : [],

    );

    return {

      success: true,

      message: 'Yet to login employees retrieved successfully',

      data: result.recordset,

    };

  } catch (error) {

    console.error('Error fetching yet to login employees:', error);

    throw new InternalServerErrorException(

      'Failed to retrieve yet to login employees',

    );

  }

}

  // =====================================================
  // LOGGED IN EMPLOYEES
  // =====================================================

  async getLoggedInEmployees(companyId: number, dto: GetLoggedInEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const request = pool.request();

      request.input('CompanyID', sql.Int, companyId);
      request.input(
        'AttendanceDate',
        sql.Date,
        dto.attendanceDate
          ? new Date(`${dto.attendanceDate}T00:00:00`)
          : null,
      );

      const result = await request.execute('USP_GetLoggedInEmployees');

      return {
        success: true,
        message: 'Logged in employees retrieved successfully',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error fetching logged in employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve logged in employees',
      );
    }
  }

  // =====================================================
  // AVERAGE OT WORK HOURS
  // =====================================================
async getAverageOtWorkHours(companyId: number, dto: GetAverageOtWorkHoursDto) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('ToDate', sql.Date, dto.toDate || null)
      .execute('USP_GetAverageOtWorkHours');

    const workHours = (result.recordsets?.[0] || []).map(
      (row: Record<string, unknown>) => ({
        ...row,
        Date: this.toDateOnlyIST(row.Date) ?? row.Date,
      }),
    );

    const otHours = (result.recordsets?.[1] || []).map(
      (row: Record<string, unknown>) => ({
        ...row,
        Date: this.toDateOnlyIST(row.Date) ?? row.Date,
      }),
    );

    return {
      success: true,
      message: 'Average OT work hours retrieved successfully',
      data: [workHours, otHours],
    };
  } catch (error) {
    console.error('AVERAGE OT WORK HOURS ERROR:', error);

    throw new InternalServerErrorException(
      'Unable to fetch average OT work hours.',
    );
  }
}
  // =====================================================
  // LATE IN / EARLY OUT GRAPH
  // =====================================================

  async getLateInEarlyOutGraph(companyId: number, dto: GetLateInEarlyOutGraphDto) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('CompanyID', sql.Int, companyId)
        .input('Date', sql.Date, dto.date || null)
        .execute('USP_GetLateInEarlyOutGraph');

      return {
        success: true,
        message: 'Late in and early out graph retrieved successfully',
        data: {
          lateIn: result.recordsets?.[0] || [],
          earlyOut: result.recordsets?.[1] || [],
        },
      };
    } catch (error) {
      console.error('Error fetching late in and early out graph:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve late in and early out graph',
      );
    }
  }

  // =====================================================
  // MISSED PUNCH EMPLOYEES
  // =====================================================

  async getMissedPunchEmployees(companyId: number, dto: GetMissedPunchEmployeesDto) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('FromDate', sql.Date, dto.fromDate)
        .input('ToDate', sql.Date, dto.toDate)
        .input('CompanyId', sql.Int, companyId)
        .execute('usp_GetMissedPunchEmployees');

      return {
  success: true,
  message: 'Missed punch employees retrieved successfully',
  data: (result.recordset || []).map((row: any) => ({
    ...row,
    'Punch Date': this.toDateOnlyIST(row['Punch Date']) ?? row['Punch Date'],
  })),
};
    } catch (error) {
      console.error('Error fetching missed punch employees:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve missed punch employees',
      );
    }
  }

  // =====================================================
  // PROCESS HISTORY
  // =====================================================

   async getProcessHistory(companyId: number, dto: ProcessHistoryDto) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('CompanyID', sql.Int, companyId)
        .input(
          'FromDate',
          sql.Date,
          dto.fromDate ? new Date(dto.fromDate) : null,
        )
        .input(
          'ToDate',
          sql.Date,
          dto.toDate ? new Date(dto.toDate) : null,
        )
        .execute('USP_GetProcessHistory');

      // The SP returns an error row instead of throwing, so catch it here
      const first = result.recordset?.[0];
      if (first?.StatusCode === 500) {
        throw new InternalServerErrorException(
          first.StatusMessage || 'Failed to fetch process history',
        );
      }

      return (result.recordset ?? []).map((record) => ({
        ...record,
        FromDate: this.toDateOnlyIST(record.FromDate) ?? record.FromDate,
        ToDate: this.toDateOnlyIST(record.ToDate) ?? record.ToDate,
      }));
    } catch (error) {
      throw new InternalServerErrorException(
        error instanceof Error
          ? error.message
          : 'Failed to fetch process history',
      );
    }
  }
  // =====================================================
  // ATTENDANCE PROCESSING DASHBOARD
  // =====================================================

  async getAttendanceProcessingDashboard(
    companyId: number,
    dto: AttendanceProcessingDashboardDto,
  ) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('CompanyID', sql.Int, companyId)
        .input('FromDate', sql.Date, dto.fromDate || null)
        .input('ToDate', sql.Date, dto.toDate || null)
        .execute('USP_GetAttendanceProcessingDashboard');

      return result.recordset ?? [];
    } catch (error) {
      throw new InternalServerErrorException(
        error instanceof Error
          ? error.message
          : 'Failed to fetch attendance processing dashboard',
      );
    }
  }

  // =====================================================
  // ATTENDANCE DASHBOARD OVERVIEW  (FIXED DATE FORMAT)
  // =====================================================

  async getAttendanceDashboardOverview(
    companyId: number,
    dto: GetAttendanceDashboardOverviewDto,
  ) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('CompanyID', sql.Int, companyId)
        .input('ToDate', sql.Date, dto.toDate || null)
        .execute('USP_GetAttendanceDashboardOverview');

      let attendanceOverview: Record<string, unknown>[];
      if (dto.toDate) {
        const selectedDate = dto.toDate.slice(0, 10);
        const [year, month, day] = selectedDate.split('-').map(Number);
        const dates = Array.from({ length: 7 }, (_, index) => {
          const date = new Date(Date.UTC(year, month - 1, day - 6 + index));
          return date.toISOString().slice(0, 10);
        });
        const dailyResults = await Promise.all(
          dates.map((date) =>
            pool
              .request()
              .input('CompanyID', sql.Int, companyId)
              .input('Date', sql.Date, new Date(`${date}T00:00:00`))
              .execute('usp_GetAttendanceDashboardCounts'),
          ),
        );
        const getCount = (record: Record<string, unknown>, fields: string[]) => {
          const candidates = new Set(
            fields.map((field) => field.replace(/[^a-z0-9]/gi, '').toLowerCase()),
          );
          const key = Object.keys(record).find((field) =>
            candidates.has(field.replace(/[^a-z0-9]/gi, '').toLowerCase()),
          );
          const value = key ? Number(record[key]) : 0;
          return Number.isFinite(value) ? value : 0;
        };

        attendanceOverview = dailyResults.map((dailyResult, index) => {
          const record = dailyResult.recordset?.[0] ?? {};
          return {
            Date: dates[index],
            Present: getCount(record, [
              'present',
              'presentCount',
              'presentEmployees',
              'presentEmployeeCount',
            ]),
            Absent: getCount(record, [
              'absent',
              'absentCount',
              'absentEmployees',
              'absentEmployeeCount',
            ]),
            Leave: getCount(record, [
              'onLeave',
              'onLeaveCount',
              'onLeaveEmployees',
              'leaveCount',
            ]),
            WeekOff: getCount(record, [
              'weekOff',
              'weekOffCount',
              'weekOffEmployees',
            ]),
            GeneralHoliday: getCount(record, [
              'holiday',
              'holidayCount',
              'holidayEmployees',
              'generalHoliday',
            ]),
          };
        });
      } else {
        attendanceOverview = (result.recordsets?.[0] || []).map(
          (row: Record<string, unknown>) => ({
            ...row,
            Date: this.toDateOnlyIST(row.Date ?? row.date) ?? row.Date,
          }),
        );
      }

      return {
        success: true,
        message: 'Attendance dashboard overview retrieved successfully',
        data: {
          attendanceOverview,
          punchModeDistribution: result.recordsets?.[1] || [],
        },
      };
    } catch (error) {
      console.error('Error fetching attendance dashboard overview:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve attendance dashboard overview',
      );
    }
  }
//===================================
// employeerawpunches
//===================================

  async getEmployeeRawPunches(
    employeeId: string,
    date?: string,
  ) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input(
        'EmployeeID',
        sql.VarChar(25),
        employeeId,
      )
      .input(
        'Date',
        sql.Date,
        date
          ? new Date(date)
          : null,
      )
      .execute('USP_GetEmployeeRawPunches');

    return result.recordset;
  }

//=============================================
//holiday and week off
//============================================
async getHolidayWeekOffEmployees(
  companyId: number,
  date?: string,
  type?: number,
) {
  const pool = await this.databaseService.connect();

  const result = await pool
    .request()
    .input('CompanyID', sql.Int, companyId)
    .input('Date', sql.Date, date ?? null)
    .input('Type', sql.Int, type ?? null)
    .execute('USP_GetHolidayWeekOffEmployees');

  const first = result.recordset?.[0];

  if (first?.StatusCode === 400) {
    throw new BadRequestException(
      first.StatusMessage || 'Invalid request',
    );
  }

  if (first?.StatusCode === 500) {
    throw new InternalServerErrorException(
      first.StatusMessage ||
        'Failed to retrieve holiday/week-off details',
    );
  }

  const records = result.recordset ?? [];

  return records.map((row: any) => {
    const attendanceDate = row['Date'];

    if (!attendanceDate) {
      return row;
    }

    let formattedDate: string;

    if (
      typeof attendanceDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)
    ) {
      formattedDate = attendanceDate;
    } else {
      formattedDate = new Date(attendanceDate).toLocaleDateString(
        'en-CA',
        {
          timeZone: 'Asia/Kolkata',
        },
      );
    }

    return {
      ...row,
      Date: formattedDate,
    };
  });
}

//=====================================================
// Employee dashboard
//=====================================================


async getEmployeeDashboardCounts(
  companyId: number,
  fromDate?: string,
  toDate?: string,
) {
  const pool = await this.databaseService.connect();

  const result = await pool
    .request()
    .input('CompanyID', sql.Int, companyId)
    .input(
      'FromDate',
      sql.Date,
      fromDate ? new Date(`${fromDate}T00:00:00`) : null,
    )
    .input(
      'ToDate',
      sql.Date,
      toDate ? new Date(`${toDate}T00:00:00`) : null,
    )
    .execute('USP_GetEmployeeDashboardCounts');

  const first = result.recordset?.[0];

  if (first?.ErrorMessage) {
    throw new InternalServerErrorException(first.ErrorMessage);
  }

  return first ?? {};
}

//=================================================
// Employee dashbaord details
//================================================

async getEmployeeDashboardDetails(
  insightId: number,
  companyId: number,
  fromDate?: string,
  toDate?: string,
) {
  const pool = await this.databaseService.connect();

  const result = await pool
    .request()
    .input('InsightID', sql.Int, insightId)
    .input('CompanyID', sql.Int, companyId)
    .input(
      'FromDate',
      sql.Date,
      fromDate ? new Date(`${fromDate}T00:00:00`) : null,
    )
    .input(
      'ToDate',
      sql.Date,
      toDate ? new Date(`${toDate}T00:00:00`) : null,
    )
    .execute('USP_GetEmployeeDashboardDetails');

  const first = result.recordset?.[0];

  if (first?.StatusCode === 400) {
    throw new BadRequestException(
      first.StatusMessage || 'Invalid insight ID',
    );
  }

  if (first?.StatusCode === 500) {
    throw new InternalServerErrorException(
      first.StatusMessage || 'Failed to retrieve employee dashboard details',
    );
  }

  return result.recordset ?? [];
}

//=================================================
// Attendace overview
//===============================================
async getEmployeeAttendanceOverview(
  employeeId: string,
  companyId: number,
  year: number,
  month: number,
) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('EmployeeID', sql.VarChar(50), employeeId)
      .input('CompanyID', sql.Int, companyId)
      .input('Year', sql.Int, year)
      .input('Month', sql.Int, month)
      .execute('dbo.usp_GetEmployeeAttendanceOverview');

    return {
      success: true,
      message: 'Employee attendance overview retrieved successfully',
      data: result.recordset ?? [],
    };
  } catch (error) {
    console.error('Error fetching employee attendance overview:', error);

    throw new InternalServerErrorException(
      'Failed to retrieve employee attendance overview',
    );
  }
}

//==================================================
// Attendance overview Drop down
//================================================
async getEmployeesByCompany(
  companyId: number,
  branchId?: number,
) {
  const pool = await this.databaseService.connect();

  const request = pool
    .request()
    .input('CompanyId', sql.Int, companyId)
    .input(
      'BranchId',
      sql.Int,
      branchId ?? null,
    );

  const result = await request.execute(
    'dbo.USP_GetEmployeesByCompany',
  );

  const firstResultSet = result.recordsets?.[0] ?? [];
  const secondResultSet = result.recordsets?.[1] ?? [];

  // The SP returns validation errors in its first result set.
  const status = firstResultSet[0] as
    | { StatusCode?: number; Message?: string }
    | undefined;

  if (status?.StatusCode) {
    if (status.StatusCode === 400) {
      throw new BadRequestException(status.Message);
    }

    if (status.StatusCode === 404) {
      throw new NotFoundException(status.Message);
    }

    throw new InternalServerErrorException(
      status.Message ?? 'Failed to fetch employees.',
    );
  }

  return {
    employees: firstResultSet,
    salaryStructures: secondResultSet,
  };
}
//====================================================
//monthly overview
//===================================================
async getEmployeeMonthlyAttendanceDetails(
  companyId: number,
  dto: EmployeeMonthlyAttendanceDetailsDto,
) {
  try {
    const pool = await this.databaseService.connect();
    const request = pool.request();

    request.input('EmployeeID', sql.VarChar(25), dto.employeeId);
    request.input('CompanyID', sql.Int, companyId);
    request.input('Month', sql.Int, dto.month ?? null);
    request.input('Year', sql.Int, dto.year ?? null);
    request.input('ClassificationID', sql.Int, null);

    const result = await request.execute(
      'dbo.USP_EmployeeMonthlyAttendanceDetails',
    );

    return {
      success: true,
      message: 'Employee monthly attendance summary retrieved successfully',
      data: result.recordset ?? [],
    };
  } catch (error) {
    console.error(
      'Error fetching employee monthly attendance summary:',
      error,
    );

    throw new InternalServerErrorException(
      'Failed to retrieve employee monthly attendance summary',
    );
  }
}
//=====================================================
// Attendance Policy and Shift Dropdown
//=====================================================

async getAttendancePolicyAndShift(companyId: number) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyId', sql.Int, companyId)
      .execute('USP_GetAttendancePolicyAndShift');

    return {
      success: true,
      message: 'Attendance policies and shifts retrieved successfully',
      data: {
        attendancePolicies: result.recordsets?.[0] ?? [],
        shifts: result.recordsets?.[1] ?? [],
      },
    };
  } catch (error) {
    console.error('Error fetching attendance policies and shifts:', error);

    throw new InternalServerErrorException(
      'Failed to retrieve attendance policies and shifts',
    );
  }
}

//Manual Punch regularization
//-===============================================
async manualPunchRegularization(dto: ManualPunchRegularizationDto) {
  let record:
    | { StatusCode?: number | string; Message?: string; PunchTimestamp?: unknown }
    | undefined;

  try {
    const pool = await this.databaseService.connect();

    // Build the punch time in server-local (IST) time, same as the other methods
    const [datePart, timePart] = dto.punchTimestamp.split('T');
    const [year, month, day] = datePart.split('-').map(Number);

    const [hours, minutes, seconds = '0'] = timePart.split(':');
    const [sec, fraction = '0'] = seconds.split('.');

    const punchDate = new Date(
      year,
      month - 1,
      day,
      Number(hours),
      Number(minutes),
      Number(sec),
      Number(fraction.padEnd(3, '0').slice(0, 3)),
    );

    const result = await pool
      .request()
      .input('EmployeeID', sql.VarChar(25), dto.employeeId)
      .input('PunchTimestamp', sql.DateTime2(7), punchDate)
      .input('PunchType', sql.Int, dto.punchType)
      .input('Latitude', sql.Decimal(9, 6), dto.latitude ?? null)
      .input('Longitude', sql.Decimal(9, 6), dto.longitude ?? null)
      .input('GeoFenceID', sql.Int, dto.geoFenceId ?? null)
      .input('ClientLocationID', sql.Int, dto.clientLocationId ?? null)
      .input(
        'VerificationStatus',
        sql.NVarChar(20),
        dto.verificationStatus ?? 'Success',
      )
      .input(
        'PunchLocation',
        sql.VarChar(sql.MAX),
        dto.punchLocation ?? 'Manual Regularization - Admin',
      )
      .execute('USP_ManualPunchRegularization');

    record = result.recordset?.[0];

    // Format SQL DATETIME2 in IST, same approach as toDateOnlyIST
    if (record?.PunchTimestamp instanceof Date) {
      record.PunchTimestamp = record.PunchTimestamp.toLocaleString('sv-SE', {
        timeZone: 'Asia/Kolkata',
        });
    }
  } catch (error) {
    console.error('Manual Punch Regularization Error:', error);

    throw new InternalServerErrorException(
      'Failed to complete manual punch regularization.',
    );
  }

  const statusCode = Number(record?.StatusCode);
  const message = record?.Message ?? 'Failed to complete manual punch regularization.';

  switch (statusCode) {
    case 400:
      throw new BadRequestException(message);
    case 403:
      throw new ForbiddenException(message);
    case 404:
      throw new NotFoundException(message);
    case 409:
      throw new ConflictException(message);
    default:
      if (statusCode >= 500) {
        throw new InternalServerErrorException(message);
      }
      return record;
  }
}

//================================================
// punch details
//===============================================
async getEmployeePunchedetails(dto: GetEmployeeRawPunchesDto) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('EmployeeID', sql.VarChar(25), dto.employeeId)
      .input(
        'Date',
        sql.Date,
        dto.date ? new Date(`${dto.date}T00:00:00`) : null,
      )
      .execute('USP_GetEmployeeRawPunches');

    return result.recordset;

  } catch (error) {
    console.error('Get Employee Raw Punches Error:', error);
    throw new InternalServerErrorException(
      'Failed to fetch employee raw punches.',
    );
  }
}
//================================================
// Punch Types Dropdown
//================================================
async getPunchTypes() {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool.request().query(`
      SELECT ID, Name
      FROM dbo.Mst_Status
      WHERE ID IN (60, 61);
    `);

    return result.recordset;
  } catch (error) {
    console.error('Get Punch Types Error:', error);
    throw new InternalServerErrorException(
      'Failed to fetch punch types.',
    );
  }
}
//=====================================================
// Attendance Overview Details
//=====================================================

async getAttendanceOverviewDetails(
  companyId: number,
  employeeId: string,
  attendanceDate?: string,
) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('EmployeeID', sql.VarChar(25), employeeId)
      .input('AttendanceDate', sql.Date, attendanceDate ?? null)
      .execute('dbo.USP_AttendanceOverviewDetails');

    const recordsets = result.recordsets;

    // Handle stored procedure validation errors
    const firstRecord = recordsets?.[0]?.[0] as
      | { StatusCode?: number; Message?: string }
      | undefined;

    if (firstRecord?.StatusCode) {
      if (firstRecord.StatusCode === 400) {
        throw new BadRequestException(firstRecord.Message);
      }

      if (firstRecord.StatusCode === 404) {
        throw new NotFoundException(firstRecord.Message);
      }

      throw new InternalServerErrorException(
        firstRecord.Message ?? 'Failed to retrieve attendance overview details.',
      );
    }

    return {
      success: true,
      message: 'Attendance overview details retrieved successfully',
      data: {
        employeeDetails: recordsets?.[0] ?? [],
        assignedShiftDetails: recordsets?.[1] ?? [],
        workedShiftDetails: recordsets?.[2] ?? [],
        attendancePolicy: recordsets?.[3] ?? [],
      },
    };
  } catch (error) {
    if (
      error instanceof BadRequestException ||
      error instanceof NotFoundException ||
      error instanceof InternalServerErrorException
    ) {
      throw error;
    }

    console.error('Error fetching attendance overview details:', error);

    throw new InternalServerErrorException(
      'Failed to retrieve attendance overview details.',
    );
  }
}

//==================================================
// Attendance Processing Dashboard Details
//==================================================

async getAttendanceProcessingDashboardDetails(
  companyId: number,
  fromDate: string | undefined,
  toDate: string | undefined,
  card: number,
) {
  try {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('FromDate', sql.Date, fromDate || null)
      .input('ToDate', sql.Date, toDate || null)
      .input('Card', sql.Int, card)
      .execute('USP_GetAttendanceProcessingDashboardDetails');

    const records = result.recordset ?? [];

    if (records[0]?.StatusCode === 400) {
      throw new BadRequestException(records[0].Message);
    }

    if (records[0]?.StatusCode === 500) {
      throw new InternalServerErrorException(records[0].Message);
    }

    return records;

  } catch (error) {
    if (
      error instanceof BadRequestException ||
      error instanceof InternalServerErrorException
    ) {
      throw error;
    }

    console.error(
      'Error fetching attendance processing dashboard details:',
      error,
    );

    throw new InternalServerErrorException(
      'Failed to retrieve attendance processing dashboard details.',
    );
  }
}
}
