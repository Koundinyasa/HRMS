import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import * as sql from 'mssql';
import { MailService } from '../mail/mail.service';
import { DatabaseService } from '../database/database.service';
import { MonthlyLeaveCalendarDto } from './dto/monthly-leave-calendar.dto';
import { MissedPunchEmployeesDto } from './dto/missed-punch-employees.dto';
import { keepReportees } from './reportee-filter';

@Injectable()
export class ReviewService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly mailService: MailService,
  ) {}

  /** EmployeeIDs (lower case) of the manager's active direct reports. */
  private async reporteeIdsOf(managerEmployeeId: string): Promise<Set<string>> {
    const manager = String(managerEmployeeId ?? '').trim();
    if (!manager) return new Set();
    const pool = await this.databaseService.connect();
    const result = await pool
      .request()
      .input('ManagerID', sql.VarChar(25), manager)
      .query(
        `SELECT EmployeeID FROM Employee
          WHERE ReportingManagerID = @ManagerID
            AND Deleted = 0
            AND EmploymentStatusID = 1`,
      );
    return new Set(
      (result.recordset ?? []).map((r: any) => String(r.EmployeeID).trim().toLowerCase()),
    );
  }

  // 1. Monthly Leave Calendar
  async getMonthlyLeaveCalendar(
    dto: MonthlyLeaveCalendarDto,
    companyId: number,
    managerEmployeeId: string,
  ) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('Year', sql.Int, dto.year ?? null)
      .input('Month', sql.Int, dto.month ?? null)
      .input('CompanyId', sql.Int, companyId)
      .input('BranchId', sql.Int, dto.branchId ?? null)
      .execute('usp_GetMonthlyLeaveCalendar');

    // The procedure returns the whole company; a manager sees only their team.
    return keepReportees(
      result.recordset,
      await this.reporteeIdsOf(managerEmployeeId),
      'EmployeeID',
    );
  }

  // 2. Pending Leave Requests
  async getPendingLeaveRequests(approverId: string) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('ApproverId', sql.VarChar(50), approverId)
      .execute('USP_GetPendingLeaveRequests');

    return result.recordset;
  }

  // 3. Missed Punch Employees
  async getMissedPunchEmployees(
    dto: MissedPunchEmployeesDto,
    companyId: number,
    managerEmployeeId: string,
  ) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('FromDate', sql.Date, dto.fromDate ?? null)
      .input('ToDate', sql.Date, dto.toDate ?? null)
      .input('CompanyId', sql.Int, companyId)
      .execute('usp_GetMissedPunchEmployees');

    // The procedure returns the whole company; a manager sees only their team.
    return keepReportees(
      result.recordset,
      await this.reporteeIdsOf(managerEmployeeId),
      'Employee ID',
    );
  }

  // 4. Employee Punch Dashboard
  async getEmployeePunchDashboard(
    employeeId: string,
    selectedDate?: string,
    viewType?: string,
    showAll?: boolean,
  ) {
    const pool = await this.databaseService.connect();

    const request = pool.request();

    request.input('EmployeeID', sql.VarChar(25), employeeId);

    request.input(
      'SelectedDate',
      sql.Date,
      selectedDate ? new Date(selectedDate) : null,
    );

    request.input('ViewType', sql.VarChar(20), viewType || 'CustomMonth');

    request.input('ShowAll', sql.Bit, showAll ?? false);

    const result = await request.execute('USP_GetEmployeePunchDashboard');

    return {
      employeeProfile: result.recordsets[0] || [],

      attendanceSummary: result.recordsets[1] || [],

      punchRecords: result.recordsets[2] || [],
    };
  }

  // 5. Employee Raw Punches
  async getEmployeeRawPunches(employeeId: string, date?: string) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('EmployeeID', sql.VarChar(25), employeeId)
      .input('Date', sql.Date, date ? new Date(date) : null)
      .execute('USP_GetEmployeeRawPunches');

    return result.recordset;
  }

  // 6. Employee Dashboard Counts
  async getEmployeeDashboardCounts(
    companyId: number,
    fromDate?: string,
    toDate?: string,
  ) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('FromDate', sql.Date, fromDate ? new Date(fromDate) : null)
      .input('ToDate', sql.Date, toDate ? new Date(toDate) : null)
      .execute('USP_GetEmployeeDashboardCounts');

    return result.recordset;
  }

  // 7. Employee Monthly Attendance Details
  async getEmployeeMonthlyAttendanceDetails(
    employeeId: string,
    companyId: number,
    month: number | undefined,
    year: number | undefined,
    classificationId: number | undefined,
  ) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('EmployeeID', sql.VarChar(25), employeeId)
      .input('CompanyID', sql.Int, companyId)
      .input('Month', sql.Int, month ?? null)
      .input('Year', sql.Int, year ?? null)
      .input('ClassificationID', sql.Int, classificationId ?? null)
      .execute('USP_EmployeeMonthlyAttendanceDetails');

    return result.recordset;
  }

  // 8. Employee Attendance Overview
  async getEmployeeAttendanceOverview(
    employeeId: string,
    companyId: number,
    year: number,
    month: number,
  ) {
    const pool = await this.databaseService.connect();

    const result = await pool
      .request()
      .input('EmployeeID', sql.VarChar(50), employeeId)
      .input('CompanyID', sql.Int, companyId)
      .input('Year', sql.Int, year)
      .input('Month', sql.Int, month)
      .execute('usp_GetEmployeeAttendanceOverview');

    return result.recordsets[0] || [];
  }

  // 9. Employee Dashboard Details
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
      .input('FromDate', sql.Date, fromDate ? new Date(fromDate) : null)
      .input('ToDate', sql.Date, toDate ? new Date(toDate) : null)
      .execute('USP_GetEmployeeDashboardDetails');

    return result.recordset;
  }

  // 10.Reporting Manager Employee List
  async getReportingManagerEmployeeList(userId: number) {
    try {
      if (!userId || Number.isNaN(Number(userId))) {
        return [];
      }
      const pool =
        await this.databaseService.connect();

      const result = await pool
        .request()
        .input(
          'UserID',
          sql.Int,
          Number(userId),
        )
        .execute(
          'USP_GetReportingManagerEmployeeList',
        );

      return result.recordset;
    } catch (error) {
      console.error('Error in getReportingManagerEmployeeList:', error);

      throw error;
    }
  }
  // // Approval / Rejection
  async hierarchicalLeaveAction(
    approvalId: number,
    approverEmployeeId: string,
    actionStatusId: number,
    remarks?: string,
  ) {
    console.log('REVIEW HIERARCHICAL ACTION', {
      approvalId,
      approverEmployeeId,
      actionStatusId,
    });
 
    try {
      const pool = await this.databaseService.connect();
 
      const result = await pool
        .request()
        .input('ApprovalId', approvalId)
        .input('ApproverEmployeeId', approverEmployeeId)
        .input('ActionStatusId', actionStatusId)
        .input('Remarks', remarks ?? null)
        .output('StatusCode', sql.Int)
        .output('Message', sql.NVarChar(500))
        .execute('USP_HierarchicalLeaveAction');
 
      const statusCode =
        result.output.StatusCode ?? result.recordset?.[0]?.StatusCode;
 
      const message = result.output.Message ?? result.recordset?.[0]?.Message;
 
      console.log('REVIEW APPROVAL RESULT', { statusCode, message });
 
      if (Number(statusCode) === 200) {
        await this.notifyLeaveDecision([approvalId]);
      } else {
        console.warn('Mail skipped: action did not succeed', {
          statusCode,
          message,
        });
      }
 
      return result.recordset;
    } catch (error) {
      console.error('Error in hierarchicalLeaveAction:', error);
      throw error;
    }
  }
 
  // ==========================================
  // Bulk Hierarchical Leave Action
  // Approve (4) or reject (5) one or many leave requests
  // ==========================================

  // ---------- helpers ----------

  /** Table-valued parameter for dbo.LeaveApprovalType (column: ApprovalId INT). */
  private buildApprovalIdsTable(ids: number[]) {
    const table = new sql.Table('dbo.LeaveApprovalType');
    table.columns.add('ApprovalId', sql.Int);
    ids.forEach((id) => table.rows.add(id));
    return table;
  }

  /** Rows come back only for approvals that are in a FINAL state (4 / 5). */
  private async getLeaveEmailContexts(approvalIds: number[]): Promise<any[]> {
    const pool = await this.databaseService.connect();
    const res = await pool
      .request()
      .input('ApprovalIds', this.buildApprovalIdsTable(approvalIds))
      .execute('USP_GetLeaveApprovalEmailDetails');

    const rows = res.recordset ?? [];
    if (rows[0]?.ErrorMessage) {
      console.warn(
        'USP_GetLeaveApprovalEmailDetails error:',
        rows[0].ErrorMessage,
      );
      return [];
    }
    return rows;
  }

  // ---------- bulk action ----------

  async bulkHierarchicalLeaveAction(
    approvalIds: number[],
    approverEmployeeId: string,
    actionStatusId: number,
    remarks?: string,
  ) {
    console.log('REVIEW BULK HIERARCHICAL ACTION', {
      approvalIds,
      approverEmployeeId,
      actionStatusId,
    });

    try {
      if (!approvalIds?.length) {
        throw new BadRequestException('At least one approval ID is required.');
      }

      if (![4, 5].includes(actionStatusId)) {
        throw new BadRequestException(
          'Invalid action status. Only Approved (4) or Rejected (5) is allowed.',
        );
      }

      const uniqueApprovalIds = [...new Set(approvalIds.map(Number))];

      const pool = await this.databaseService.connect();

      // Approvals already final BEFORE this call must not be mailed again.
      const alreadyFinal = new Set<number>(
        (await this.getLeaveEmailContexts(uniqueApprovalIds)).map((r) =>
          Number(r.ApprovalId),
        ),
      );

      const result = await pool
        .request()
        .input('ApprovalIds', this.buildApprovalIdsTable(uniqueApprovalIds))
        .input('ApproverEmployeeId', sql.VarChar(25), approverEmployeeId)
        .input('ActionStatusId', sql.Int, actionStatusId)
        .input('Remarks', sql.NVarChar(500), remarks ?? null)
        .execute('USP_BulkHierarchicalLeaveAction');

      // The inner SP emits its own result sets (e.g. NotificationId), so the
      // bulk summary is always the LAST recordset.
      const recordsets = result.recordsets as any[];
      const summary = recordsets?.[recordsets.length - 1]?.[0];

      const statusCode = Number(summary?.StatusCode);
      const successCount = Number(summary?.SuccessCount ?? 0);
      const failureCount = Number(summary?.FailureCount ?? 0);

      console.log('BULK APPROVAL RESULT:', summary);

      // Partial success (207) must still mail the leaves that succeeded.
      if (successCount > 0) {
        try {
          await this.notifyLeaveDecision(uniqueApprovalIds, alreadyFinal);
        } catch (emailError) {
          console.error('Bulk email notification failed:', emailError);
        }
      } else {
        console.warn('Mail skipped: no leave was processed', summary);
      }

      const message = summary?.Message ?? 'Bulk leave action completed.';

      return {
        statusCode,
        successCount,
        failureCount,
        message,
        // Kept for the Force Leave Approval screen, which reads these fields
        // (success / succeeded / failed / data[0].Message).
        success: successCount > 0 && failureCount === 0,
        succeeded: successCount,
        failed: failureCount,
        data: summary ? [summary] : [],
      };
    } catch (error: any) {
      if (error instanceof BadRequestException) throw error;

      console.error('Error in bulkHierarchicalLeaveAction:', error);

      // A rule the procedure refused (THROW 50000 and above): show the reason.
      if (error instanceof sql.RequestError && Number(error.number) >= 50000) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException(
        'Failed to process bulk hierarchical leave action.',
      );
    }
  }

  // ---------- mail ----------

  // Send Approval / Rejection Emails and Save Email Logs
  private async notifyLeaveDecision(
    approvalIds: number[],
    skipApprovalIds: Set<number> = new Set(),
  ): Promise<void> {
    console.log('notifyLeaveDecision called, approvalIds =', approvalIds);

    try {
      if (!approvalIds?.length) {
        console.warn('No approval IDs provided for email notification.');
        return;
      }

      const pool = await this.databaseService.connect();
      const emailDetails = await this.getLeaveEmailContexts(approvalIds);

      if (!emailDetails.length) {
        console.warn('No leave email details found (not final yet?).');
        return;
      }

      for (const ctx of emailDetails) {
        const approvalId = Number(ctx.ApprovalId);

        try {
          if (skipApprovalIds.has(approvalId)) continue;

          const finalStatus = String(ctx.FinalStatus ?? '').toUpperCase();
          if (finalStatus !== 'APPROVED' && finalStatus !== 'REJECTED') {
            console.warn(
              `Invalid final status for ApprovalId ${approvalId}: ${finalStatus}`,
            );
            continue;
          }

          if (!ctx.EmployeeEmail) {
            console.warn(
              `Employee has no email; leave mail skipped (${approvalId})`,
            );
            continue;
          }

          const fmt = (d: any) =>
            d ? new Date(d).toISOString().slice(0, 10) : '';

          const emailVariables = {
            companycode: String(ctx.CompanyCode ?? ''),
            companyname: String(ctx.CompanyName ?? ''),
            recipientname: String(ctx.EmployeeName ?? ''),
            sendername: String(ctx.ApproverName ?? ''),
            employeename: String(ctx.EmployeeName ?? ''),
            leavetype: String(ctx.LeaveTypeName ?? ''),
            fromdate: fmt(ctx.FromDate),
            todate: fmt(ctx.ToDate),
            totaldays: String(ctx.NoOfDays ?? ''),
            appliedon: fmt(ctx.AppliedDate),
            // Approved: always "Approved". Rejected: the rejection remark.
            comments:
              finalStatus === 'APPROVED'
                ? 'Approved'
                : String(ctx.Remarks ?? '').trim(),
            senderdesignation: String(ctx.ApproverDesignation ?? ''),
          };

          const emailSubject =
            finalStatus === 'APPROVED'
              ? 'Leave Approval Status - Approved'
              : 'Leave Approval Status - Rejected';

          const emailBody = [
            `Dear ${emailVariables.recipientname},`,
            `Your leave request has been ${finalStatus.toLowerCase()}.`,
            `Leave Type: ${emailVariables.leavetype}`,
            `From Date: ${emailVariables.fromdate}`,
            `To Date: ${emailVariables.todate}`,
            `Total Days: ${emailVariables.totaldays}`,
            `Applied On: ${emailVariables.appliedon}`,
            `Comments: ${emailVariables.comments}`,
            'Regards,',
            emailVariables.sendername,
          ].join('\n');

          // Step 1: send through MSG91
          const emailResult = await this.mailService.sendLeaveActionEmail(
            ctx.EmployeeEmail,
            ctx.EmployeeName,
            finalStatus as 'APPROVED' | 'REJECTED',
            emailVariables,
          );
          console.log(
            `MSG91 RESPONSE for ApprovalId ${approvalId}:`,
            JSON.stringify(emailResult, null, 2),
          );

          const messageId = emailResult?.data?.unique_id ?? null;

          // Step 2: save the email log (failure here must not matter)
          try {
            const logResult = await pool
              .request()
              .input('ModuleName', sql.VarChar(50), 'Leave')
              .input(
                'EmailType',
                sql.VarChar(50),
                finalStatus === 'APPROVED' ? 'LeaveApproved' : 'LeaveRejected',
              )
              .input('ToEmail', sql.VarChar(500), ctx.EmployeeEmail)
              .input('ReferenceTable', sql.VarChar(100), 'LeaveApplication')
              .input('ReferenceId', sql.Int, Number(ctx.LeaveApplicationId))
              .input('CompanyId', sql.Int, ctx.CompanyId ?? null)
              .input(
                'RecipientEmployeeId',
                sql.VarChar(25),
                String(ctx.EmployeeID),
              )
              .input(
                'ApproverEmployeeId',
                sql.VarChar(25),
                ctx.ApproverEmployeeId ? String(ctx.ApproverEmployeeId) : null,
              )
              .input('FromEmail', sql.VarChar(200), null)
              .input('Subject', sql.NVarChar(500), emailSubject)
              .input('Body', sql.NVarChar(sql.MAX), emailBody)
              .input(
                'MessageId',
                sql.VarChar(300),
                messageId ? String(messageId) : null,
              )
              .output('LogId', sql.Int)
              .execute('USP_SaveSentEmailLog');

            const logResponse = logResult.recordset?.[0];
            if (Number(logResponse?.StatusCode) !== 200) {
              console.warn(
                `Email sent, but log not saved for ApprovalId ${approvalId}:`,
                logResponse?.Message,
              );
            }
          } catch (logError) {
            console.error(
              `Email sent, but saving email log failed for ApprovalId ${approvalId}:`,
              logError,
            );
          }
        } catch (emailError) {
          console.error(
            `Notification failed for ApprovalId ${approvalId}:`,
            emailError,
          );
        }
      }
    } catch (error) {
      console.error('notifyLeaveDecision failed (non-fatal):', error);
    }
  }

  async getAttendanceStatuses(companyId: number) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('CompanyID', sql.Int, companyId)
        .execute('USP_GetCompanyDropdownData');

      const sets = result.recordsets as Record<string, any>[][];

      if (sets.length !== 10) {
        throw new Error(
          `USP_GetCompanyDropdownData returned ${sets.length} result sets, expected 10.`,
        );
      }

      return {
        success: true,
        message: 'Attendance statuses retrieved successfully.',
        data: sets[5],
      };
    } catch (error) {
      console.error('Attendance statuses error:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve attendance statuses.',
      );
    }


  }
  async getEmployeesWithAuthority(
    companyId: number,
  ) {
    try {
      const pool =
        await this.databaseService.connect();

      const result = await pool
        .request()
        .input(
          'CompanyId',
          companyId,
        )
        .execute(
          'USP_GetEmployeesWithAuthority',
        );

      const firstRecordset =
        result.recordsets[0];

      if (
        firstRecordset &&
        firstRecordset.length > 0 &&
        firstRecordset[0].StatusCode
      ) {
        return {
          success: false,
          statusCode:
            firstRecordset[0].StatusCode,
          message:
            firstRecordset[0].StatusMessage,
        };
      }
      return {
        success: true,
        data: {
          reportingAuthorities:
            result.recordsets[0] ?? [],

        },
      };
    } catch (error) {
      console.error(
        'Error while fetching employees with authority:',
        error,
      );

      throw new InternalServerErrorException(
        'Unable to fetch employees with authority.',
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
 
    const firstRecord = result.recordsets[0]?.[0];
 
    if (firstRecord?.StatusCode) {
      return {
        success: false,
        statusCode: firstRecord.StatusCode,
        message: firstRecord.Message,
      };
    }
 
    return {
      success: true,
      message: 'Attendance overview details retrieved successfully',
      data: {
        employeeDetails: result.recordsets[0] ?? [],
        assignedShiftDetails: result.recordsets[1] ?? [],
        workedShiftDetails: result.recordsets[2] ?? [],
        attendancePolicy: result.recordsets[3] ?? [],
      },
    };
  } catch (error) {
    console.error(
      'Error fetching attendance overview details:',
      error,
    );
 
    throw new InternalServerErrorException(
      'Failed to retrieve attendance overview details.',
    );
  }
}

  async getAttendanceDayDetails(employeeId: string, attendanceDate?: string) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('EmployeeID', sql.VarChar(25), employeeId)
        .input(
          'AttendanceDate',
          sql.Date,
          attendanceDate ? new Date(`${attendanceDate}T00:00:00`) : null,
        )
        .execute('dbo.USP_GetAttendanceDayDetails');

      const firstRecord = result.recordset?.[0];

      if (firstRecord?.StatusCode) {
        return {
          success: false,
          statusCode: firstRecord.StatusCode,
          message: firstRecord.StatusMessage,
          data: [],
        };
}

      return {
        success: true,
        message: 'Attendance day details retrieved successfully.',
        data: result.recordset ?? [],
      };
    } catch (error) {
      console.error('Error fetching attendance day details:', error);

      throw new InternalServerErrorException(
        'Failed to retrieve attendance day details.',
      );
    }
  }
}
