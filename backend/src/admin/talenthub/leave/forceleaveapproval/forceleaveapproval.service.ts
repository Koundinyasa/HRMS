import { GetLeaveApprovalDto } from './dto/get-leave-approval.dto';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import * as sql from 'mssql';
import { DatabaseService } from '../../../../database/database.service';
import { ApproveRejectLeaveDto } from './dto/approve-reject-leave.dto';
import { GetApprovedLeaveApplicationsDto } from './dto/get-approved-leave-applications.dto';
import { CancelApprovedLeaveDto } from './dto/cancel-approved-leave.dto';
import { MailService } from '../../../../mail/mail.service';
@Injectable()
export class ForceLeaveApprovalService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly mailService: MailService,
  ) {}

  // ==========================================
  // Approve Leave
  // ==========================================

  async approveLeave(dto: ApproveRejectLeaveDto) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('LeaveIds', JSON.stringify(dto.leaveIds))
        .execute('USP_ForceLeaveApproval_Approve');

      return {
        success: true,
        message: 'Leave approved successfully.',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error approving leave:', error);

      return {
        success: false,
        message: 'Failed to approve leave.',
      };
    }
  }

  // ==========================================
  // Reject Leave
  // ==========================================

  async rejectLeave(dto: ApproveRejectLeaveDto) {
    try {
      const pool = await this.databaseService.connect();

      const result = await pool
        .request()
        .input('LeaveIds', JSON.stringify(dto.leaveIds))
        .execute('USP_ForceLeaveApproval_Reject');

      return {
        success: true,
        message: 'Leave rejected successfully.',
        data: result.recordset,
      };
    } catch (error) {
      console.error('Error rejecting leave:', error);

      return {
        success: false,
        message: 'Failed to reject leave.',
      };
    }
  }

  //Starting from here actual SPs
  // ==========================================
  // Get Leave Approval Records
  // ==========================================

  // async getLeaveApproval(
  //   companyId: number,
  //   approverId?: string,
  //   fromDate?: string,
  //   toDate?: string,
  //   isCurrentMonth: boolean = true,
  // ) {
  //   try {
  //     const pool = await this.databaseService.connect();

  //     const result = await pool
  //       .request()
  //       .input('CompanyID', companyId)
  //       .input('ApproverID', approverId ?? null)
  //       .input('FromDate', fromDate ?? null)
  //       .input('ToDate', toDate ?? null)
  //       .input('IsCurrentMonth', isCurrentMonth ? 1 : 0)
  //       .execute('USP_Get_LeaveApproval');

  //     return {
  //       success: true,
  //       data: result.recordset,
  //     };
  //   } catch (error) {
  //     console.error('Error fetching leave approval records:', error);

  //     return {
  //       success: false,
  //       message: 'Failed to fetch leave approval records.',
  //     };
  //   }
  // }

  //Starting from here actual SPs
  // ==========================================
  // Get Leave Approval Records
  // ==========================================
 
  async getLeaveApproval(dto: GetLeaveApprovalDto, companyId: number) {
  try {
    const pool = await this.databaseService.connect();

    if (dto.branchIds?.length) {
      const branchResults = await Promise.all(dto.branchIds.map((branchId) =>
        pool.request()
          .input('CompanyID', sql.Int, companyId)
          .input('ApproverID', sql.VarChar(100), dto.approverId ?? null)
          .input('FromDate', sql.Date, dto.fromDate ?? null)
          .input('ToDate', sql.Date, dto.toDate ?? null)
          .input('IsCurrentMonth', sql.Bit, dto.isCurrentMonth ?? true)
          .input('BranchId', sql.Int, branchId)
          .input('EmploymentStatusId', sql.Int, dto.employmentStatusId ?? null)
          .input('DesignationId', sql.Int, dto.designationId ?? null)
          .input('LeaveTypeId', sql.Int, dto.leaveTypeId ?? null)
          .input('StructureId', sql.Int, dto.structureId ?? null)
          .input('AttendanceStatusId', sql.Int, dto.attendanceStatusId ?? null)
          .execute('USP_Get_LeaveApproval'),
      ));
      const uniqueRows = new Map<unknown, Record<string, unknown>>();
      for (const result of branchResults) {
        for (const row of result.recordset as Record<string, unknown>[]) {
          const approvalId = Object.entries(row).find(([key]) => key.replace(/[^a-z0-9]/gi, '').toLowerCase() === 'approvalid')?.[1];
          uniqueRows.set(approvalId ?? Symbol(), row);
        }
      }
      return [...uniqueRows.values()];
    }
 
    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('ApproverID', sql.VarChar(100), dto.approverId ?? null)
      .input('FromDate', sql.Date, dto.fromDate ?? null)
      .input('ToDate', sql.Date, dto.toDate ?? null)
      .input('IsCurrentMonth', sql.Bit, dto.isCurrentMonth ?? true)
      .input('BranchId', sql.Int, dto.branchId ?? null)
      .input('EmploymentStatusId', sql.Int, dto.employmentStatusId ?? null)
      .input('DesignationId', sql.Int, dto.designationId ?? null)
      .input('LeaveTypeId', sql.Int, dto.leaveTypeId ?? null)
      .input('StructureId', sql.Int, dto.structureId ?? null)
      .input('AttendanceStatusId', sql.Int, dto.attendanceStatusId ?? null)
      .execute('USP_Get_LeaveApproval');
 
    return result.recordset;
  } catch (error) {
    console.error('Error while fetching leave approval records:', error);
    throw new InternalServerErrorException('Unable to fetch leave approval records.');
  }
}
  //====================================================
//Actual SP is used here
//==============================================
// dropdown filters
  async getCompanyDropdownData(companyId: number) {
  try {
    const pool = await this.databaseService.connect();
 
    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .execute('USP_GetCompanyDropdownData');
 
    const sets = result.recordsets as Record<string, any>[][];
 
    // The SP returns 10 result sets. Mapping is positional, so fail loudly
    // if the DB team changes the number of SELECTs.
    if (sets.length !== 10) {
      throw new Error(
        `USP_GetCompanyDropdownData returned ${sets.length} result sets, expected 10.`,
      );
    }
 
    // Only the sets needed by the filter bar are returned.
    // Unused sets: 4 presentStatus, 8 activeLeavePolicies, 9 monthYear
    return {
      success: true,
      message: 'Company dropdown data retrieved successfully.',
      data: {
        branches: sets[0],
        salaryStructures: sets[1],
        leaveTypes: sets[2],
        leaveTypeCodes: sets[3],
        attendanceStatuses: sets[5],
        designations: sets[6],
        employeeStatuses: sets[7],
      },
    };
  } catch (error) {
    console.error('Company dropdown data error:', error);
 
    throw new InternalServerErrorException(
      'Failed to retrieve company dropdown data.',
    );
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

  // ==========================================
// Get Approved Leave Applications
// ==========================================
 
async getApprovedLeaveApplications(
  dto: GetApprovedLeaveApplicationsDto,
  companyId: number,
) {
  try {
    const pool = await this.databaseService.connect();
 
    const result = await pool
      .request()
      .input('CompanyID', sql.Int, companyId)
      .input('ApproverID', sql.VarChar(50), dto.approverId ?? null)
      .input('FromDate', sql.Date, dto.fromDate ?? null)
      .input('ToDate', sql.Date, dto.toDate ?? null)
      .input('IsCurrentMonth', sql.Bit, dto.isCurrentMonth ?? true)
      .input('BranchId', sql.Int, dto.branchId ?? null)
      .input(
        'EmploymentStatusId',
        sql.Int,
        dto.employmentStatusId ?? null,
      )
      .input('DesignationId', sql.Int, dto.designationId ?? null)
      .input('LeaveTypeId', sql.Int, dto.leaveTypeId ?? null)
      .input('StructureId', sql.Int, dto.structureId ?? null)
      .input(
        'AttendanceStatusId',
        sql.Int,
        dto.attendanceStatusId ?? null,
      )
      .execute('USP_GetApprovedLeaveApplications');
 
    return result.recordset;
 
  } catch (error) {
    console.error(
      'Error fetching approved leave applications:',
      error,
    );
 
    throw new InternalServerErrorException(
      'Unable to fetch approved leave applications.',
    );
  }
}
 // ==========================================

// Cancel Approved Leave Requests

// ==========================================

async cancelApprovedLeaveRequests(

  dto: CancelApprovedLeaveDto,

  employeeId: string,

) {

  try {

    const pool = await this.databaseService.connect();
 
    const leaveApplicationIds = new sql.Table(

      'dbo.LeaveApplicationIDList',

    );
 
    leaveApplicationIds.columns.add(

      'LeaveApplicationID',

      sql.Int,

    );
 
    dto.leaveApplicationIds.forEach((id) => {

      leaveApplicationIds.rows.add(id);

    });
 
    const result = await pool

      .request()

      .input('EmployeeId', sql.VarChar(100), employeeId)

      .input('LeaveApplicationIDs', leaveApplicationIds)

      .input('Reason', sql.NVarChar(500), dto.reason ?? null)

      .execute('USP_CancelApprovedLeaveRequests');
 
    const recordsets = result.recordsets as any[][];
 
    const rows = recordsets.length

      ? recordsets[recordsets.length - 1]

      : [];
 
    return rows;
 
  } catch (error) {

    console.error('Error cancelling approved leave requests:', error);
 
    throw new InternalServerErrorException(

      'Failed to cancel approved leave requests.',

    );

  }

}
 
}
