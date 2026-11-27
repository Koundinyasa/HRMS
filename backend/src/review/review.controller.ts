import { GetEmployeeAttendanceCountDto } from './dto/get-employee-attendance-count.dto';

import {
  Body,
  Controller,
  Post,
  Query,
  Get,
  Req,
  Param,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { ReviewService } from './review.service';
import { EmployeeScopeService } from '../common/scope/employee-scope.service';
import { GateClosed, RequiresMenu } from '../common/decorators/module-gate.decorator';
import { MenuCode } from '../common/constants/menu-codes';

import { MonthlyLeaveCalendarDto } from './dto/monthly-leave-calendar.dto';
import { MissedPunchEmployeesDto } from './dto/missed-punch-employees.dto';
import { EmployeePunchDashboardDto } from './dto/employee-punch-dashboard.dto';
import { EmployeeRawPunchesDto } from './dto/employee-raw-punches.dto';
import { EmployeeDashboardCountsDto } from './dto/employee-dashboard-counts.dto';
import { EmployeeMonthlyAttendanceDetailsDto } from './dto/employee-monthly-attendance-details.dto';
import { EmployeeAttendanceOverviewDto } from './dto/employee-attendance-overview.dto';
import { EmployeeDashboardDetailsDto } from './dto/employee-dashboard-details.dto';
import { HierarchicalLeaveActionDto } from '../employee/leave/dto/hierarchical-leave-action.dto';
import { BulkHierarchicalLeaveActionDto } from './dto/bulk-hierarchical-leave-action.dto';
import { FaceReRegistrationService } from '../employee/attendance/face-reregistration/face-reregistration.service';
import { GetAttendanceOverviewDetailsDto } from '../admin/talenthub/timeoffice/punchprocess/dto/get-attendance-overview-details.dto';
 
// Review is the reporting-manager menu. Force Leave Approval (HR Admin) also
// uses the approval route.
@RequiresMenu(MenuCode.Review)
@Controller('review')
export class ReviewController {
  constructor(
    private readonly reviewService: ReviewService,
    private readonly scope: EmployeeScopeService,
    private readonly faceReRegistration: FaceReRegistrationService,
  ) {}

  // ==========================================
  // Face Re-registration Approvals
  // ==========================================
  // Only requests routed to the signed-in manager are returned or changed:
  // every query filters on ApproverID = the caller's employeeId (from the JWT).

  @Get('face-reregistration')
  async getFaceReRegistrationRequests(
    @Req() req: any,
    @Query('status') status?: string,
  ) {
    return this.faceReRegistration.listForManager(req.user.employeeId, status);
  }

  @Post('face-reregistration/:id/approve')
  async approveFaceReRegistration(@Req() req: any, @Param('id') id: string) {
    return this.faceReRegistration.approve(
      this.parseRequestId(id),
      req.user.employeeId,
    );
  }

  @Post('face-reregistration/:id/reject')
  async rejectFaceReRegistration(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { rejectionReason?: string },
  ) {
    return this.faceReRegistration.reject(
      this.parseRequestId(id),
      req.user.employeeId,
      typeof body?.rejectionReason === 'string' ? body.rejectionReason : '',
    );
  }

  private parseRequestId(id: string): number {
    const value = Number(id);
    if (!Number.isInteger(value) || value <= 0) {
      throw new BadRequestException('Invalid request id.');
    }
    return value;
  }

  // 1. Monthly Leave Calendar
  @Post('monthlyleavecalendar')
  async getMonthlyLeaveCalendar(
    @Req() req: any,
    @Body() dto: MonthlyLeaveCalendarDto,
  ) {
    return this.reviewService.getMonthlyLeaveCalendar(
      dto,
      req.user.companyId,
      req.user.employeeId,
    );
  }

  // 2. Pending Leave Requests
  @Post('pendingleaverequests')
  async getPendingLeaveRequests(@Req() req: any) {
    return this.reviewService.getPendingLeaveRequests(req.user.employeeId);
  }

  // 3. Missed Punch Employees
  @Post('missedpunchemployees')
  async getMissedPunchEmployees(
    @Req() req: any,
    @Body() dto: MissedPunchEmployeesDto,
  ) {
    return this.reviewService.getMissedPunchEmployees(
      dto,
      req.user.companyId,
      req.user.employeeId,
    );
  }

  // 4. Employee Punch Dashboard
  @Post('employeepunchdashboard')
  async getEmployeePunchDashboard(
    @Req() req: any,
    @Body() dto: EmployeePunchDashboardDto,
  ) {
    await this.scope.assertCanAccess(req.user, dto.employeeId);
    return this.reviewService.getEmployeePunchDashboard(
      dto.employeeId,
      dto.selectedDate,
      dto.viewType,
      dto.showAll,
    );
  }

  // 5. Employee Raw Punches
  @Post('employeerawpunches')
  async getEmployeeRawPunches(
    @Req() req: any,
    @Body() dto: EmployeeRawPunchesDto,
  ) {
    await this.scope.assertCanAccess(req.user, dto.employeeId);
    return this.reviewService.getEmployeeRawPunches(dto.employeeId, dto.date);
  }

  // 6. Employee Dashboard Counts (TA Insights screen, not part of Phase 1)
  @GateClosed()
  @Post('employeedashboardcounts')
  async getEmployeeDashboardCounts(
    @Req() req: any,
    @Body() dto: EmployeeDashboardCountsDto,
  ) {
    return this.reviewService.getEmployeeDashboardCounts(
      req.user.companyId,
      dto.fromDate,
      dto.toDate,
    );
  }
  // 7. Employee Monthly Attendance Details
  @Post('employeemonthlyattendancedetails')
  async getEmployeeMonthlyAttendanceDetails(
    @Req() req: any,
    @Body() dto: EmployeeMonthlyAttendanceDetailsDto,
  ) {
    await this.scope.assertCanAccess(req.user, dto.employeeId);
    return this.reviewService.getEmployeeMonthlyAttendanceDetails(
      dto.employeeId,
      req.user.companyId,
      dto.month,
      dto.year,
      dto.classificationId,
    );
  }
  // 8. Employee Attendance Overview
  @Post('employeeattendanceoverview')
  async getEmployeeAttendanceOverview(
    @Req() req: any,
    @Body() dto: EmployeeAttendanceOverviewDto,
  ) {
    await this.scope.assertCanAccess(req.user, dto.employeeId);
    return this.reviewService.getEmployeeAttendanceOverview(
      dto.employeeId,
      req.user.companyId,
      dto.year,
      dto.month,
    );
  }
  // 9. Employee Dashboard Details (TA Insights screen, not part of Phase 1)
  @GateClosed()
  @Post('employeedashboarddetails')
  async getEmployeeDashboardDetails(
    @Req() req: any,
    @Body() dto: EmployeeDashboardDetailsDto,
  ) {
    return this.reviewService.getEmployeeDashboardDetails(
      dto.insightId,
      req.user.companyId,
      dto.fromDate,
      dto.toDate,
    );
  }
  //10. Reporting Employee List
  @Get('reporting-employees')
  async getReportingManagerEmployeeList(@Req() req) {
    const reportingUserId = Number(
      req.user?.createdBy ?? req.user?.userId ?? 0,
    );
    return this.reviewService.getReportingManagerEmployeeList(
      reportingUserId,
    );
  }
  // Approval / Rejection
  @RequiresMenu(MenuCode.Review, MenuCode.ForceLeaveApproval)
  @Post('approval')
  async hierarchicalLeaveAction(
    @Req() req,
    @Body() body: HierarchicalLeaveActionDto,
  ) {
    return this.reviewService.hierarchicalLeaveAction(
      body.approvalId,
      req.user.employeeId,
      body.actionStatusId,
      body.remarks,
    );
  }
  // Bulk Approval / Rejection (one or many leave requests)
  @RequiresMenu(MenuCode.Review, MenuCode.ForceLeaveApproval)
  @Post('bulk-hierarchical-action')
  async bulkHierarchicalLeaveAction(
    @Req() req: any,
    @Body() dto: BulkHierarchicalLeaveActionDto,
  ) {
    return this.reviewService.bulkHierarchicalLeaveAction(
      dto.approvalIds,
      req.user.employeeId,
      dto.actionStatusId,
      dto.remarks,
    );
  }
  //Dropdown for Attendance Statuses
  @Get('attendance-statuses')
  async getAttendanceStatuses(@Req() req: any) {
    return this.reviewService.getAttendanceStatuses(req.user.companyId);
  }

  // ==========================================
  // Employees With Reporting Authority
  // ==========================================

  // Used by Admin Center > Apply for Employee (HR) and by reporting managers,
  // so it is allowed for the Applied Leave menu as well as Review.
  @RequiresMenu(MenuCode.AppliedLeave, MenuCode.Review)
  @Get('employees/:companyId')
  async getEmployeesWithAuthority(
    @Req() req: any,
    @Param('companyId') companyId: string,
  ) {
    // The company always comes from the signed-in user's token; the value in
    // the URL must match it, so nobody can read another company's employees.
    const ownCompanyId = Number(req.user.companyId);
    if (Number(companyId) !== ownCompanyId) {
      throw new ForbiddenException('You cannot access another company.');
    }
    return this.reviewService.getEmployeesWithAuthority(ownCompanyId);
  }
  //=====================================================
// Attendance Overview Details
//=====================================================
 
@Get('employee-attendance-overview-details')
async getAttendanceOverviewDetails(
  @Req() req: any,
  @Query() dto: GetAttendanceOverviewDetailsDto,
) {
  const companyId = req.user.companyId;
 
  return this.reviewService.getAttendanceOverviewDetails(
    companyId,
    dto.employeeId,
    dto.attendanceDate,
  );
}

  @Get('attendance-day-details')
  async getAttendanceDayDetails(
    @Req() req: any,
    @Query() dto: GetAttendanceOverviewDetailsDto,
  ) {
    await this.scope.assertCanAccess(req.user, dto.employeeId);
    return this.reviewService.getAttendanceDayDetails(
      dto.employeeId,
      dto.attendanceDate,
    );
}
}
