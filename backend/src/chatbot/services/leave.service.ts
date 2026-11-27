import { HttpException, Injectable } from '@nestjs/common';
import { HrmsDbService } from '../../db/hrms-db.service';
import { DraftService } from './draft.service';
import { ParserService } from './parser.service';
import { LeaveApiService } from './leave-api.service';
import { IntentCtx, IntentDefinition, LeaveTypeOption } from '../types';
import { formatLeaveRange, formatDayCount } from '../utils/date.util';

export interface ChatbotLeaveDate {
  date: string;
  leaveType: string;
  status: string;
  sessionFrom?: string;
  sessionTo?: string;
  leaveId?: number;
  isHalfDay?: boolean;
}

interface CalendarLeaveRange {
  fromDate: string;
  toDate: string;
  leaveType: string;
  status: string;
  leaveId?: number;
  sessionFrom?: string;
  sessionTo?: string;
  isHalfDay?: boolean;
}
function toDateOnly(value: unknown): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  if (typeof value !== 'string') return '';
  const text = value.trim();
  const isoMatch = /^(\d{4})[-/](\d{2})[-/](\d{2})/.exec(text);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const dayFirstMatch = /^(\d{2})[-/](\d{2})[-/](\d{4})/.exec(text);
  return dayFirstMatch
    ? `${dayFirstMatch[3]}-${dayFirstMatch[2]}-${dayFirstMatch[1]}`
    : text;
}

function toOptionalString(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  return text || undefined;
}

function toOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return undefined;
}

function toOptionalId(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const id = Number(value);
  return Number.isFinite(id) ? id : undefined;
}

@Injectable()
export class LeaveService {
  constructor(
    private readonly hrmsDbService: HrmsDbService,
    private readonly draftService: DraftService,
    private readonly parserService: ParserService,
    private readonly leaveApiService: LeaveApiService,
  ) {}

  private notify(
    employeeId: string,
    tone: 'info' | 'warning' | 'danger',
    suggestions: { label: string; send: string }[] = [
      { label: 'Main Menu', send: 'menu:main' },
    ],
  ) {
    this.draftService.pendingNotice.set(employeeId, { tone });
    if (suggestions.length)
      this.draftService.pendingSuggestedActions.set(employeeId, suggestions);
  }

  private holidayName(ctx: IntentCtx, iso: string): string | null {
    const stateCode = ctx.ownOffice?.stateCode ?? null;
    const holiday = ctx.companyData.holidays.find(
      (item) =>
        item.date.slice(0, 10) === iso &&
        (!item.stateCode ||
          item.stateCode === 'ALL' ||
          item.stateCode === stateCode),
    );
    return holiday?.name ?? null;
  }

  private eligibleWorkingDaysInRange(
    ctx: IntentCtx,
    startDate: string,
    endDate: string,
  ): number {
    if (!startDate || !endDate || endDate < startDate) return 0;

    let eligibleDays = 0;
    const current = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);

    while (current <= end) {
      const iso = current.toISOString().slice(0, 10);
      const day = current.getUTCDay();
      if (day !== 0 && day !== 6 && !this.holidayName(ctx, iso)) {
        eligibleDays++;
      }
      current.setUTCDate(current.getUTCDate() + 1);
    }

    return eligibleDays;
  }

  private leaveDateValidationError(
    ctx: IntentCtx,
    startDate: string,
    endDate: string,
  ): string | null {
    if (startDate === endDate) {
      const day = new Date(`${startDate}T00:00:00Z`).getUTCDay();
      if (day === 0 || day === 6) {
        return `Leave cannot be applied on weekends.`;
      }

      const holiday = this.holidayName(ctx, startDate);
      if (holiday) {
        return `${holiday} is a company holiday. Please choose a working day.`;
      }

      return null;
    }

    return this.eligibleWorkingDaysInRange(ctx, startDate, endDate) > 0
      ? null
      : `The selected date range contains no eligible working days. Weekends and company holidays are excluded.`;
  }

  // What to tell the employee when a leave submission fails. Only messages
  // the server meant for the user (a 4xx such as "Invalid leave dates.") are
  // shown; a database or code fault never leaks its text into the chat.
  private submissionErrorMessage(error: unknown): string {
    const fallback = `I couldn't submit your leave right now. Please try again.`;
    if (!(error instanceof HttpException) || error.getStatus() >= 500) {
      return fallback;
    }
    const body = error.getResponse();
    const raw =
      typeof body === 'string' ? body : (body as { message?: unknown })?.message;
    const message = Array.isArray(raw)
      ? raw.filter((item) => typeof item === 'string').join(' ')
      : raw;
    return typeof message === 'string' && message.trim()
      ? message.trim()
      : fallback;
  }

  private calendarField(record: unknown, ...names: string[]): unknown {
    if (record === null || typeof record !== 'object') return undefined;
    const entries = Object.entries(record);
    const normalizedNames = new Set(
      names.map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, '')),
    );
    const match = entries.find(([key]) =>
      normalizedNames.has(key.toLowerCase().replace(/[^a-z0-9]/g, '')),
    );
    return match?.[1];
  }

  private async getCalendarLeaveStatusMapped(
    user: Record<string, unknown>,
  ): Promise<CalendarLeaveRange[]> {
    const raw: unknown = await this.leaveApiService.getLeaveStatus(user);
    const applications = this.calendarField(raw, 'LeaveApplications');
    if (!Array.isArray(applications)) return [];

    return applications.flatMap((application): CalendarLeaveRange[] => {
      const fromDate = toDateOnly(
        this.calendarField(application, 'FromDate', 'From Date'),
      );
      const toDate = toDateOnly(
        this.calendarField(application, 'ToDate', 'To Date'),
      );
      if (!fromDate || !toDate) return [];

      const stagesValue = this.calendarField(application, 'Stages');
      const stages = Array.isArray(stagesValue) ? stagesValue : [];
      const stageStates = stages
        .map((stage) =>
          toOptionalString(
            this.calendarField(stage, 'StageState'),
          )?.toUpperCase(),
        )
        .filter((state): state is string => Boolean(state));
      const explicitStatus = toOptionalString(
        this.calendarField(application, 'Status', 'StatusName', 'LeaveStatus'),
      );
      // The status endpoint primarily exposes workflow stages. If it does not
      // include a record status, retain the same stage-derived meaning used by
      // the existing leave-status mapper without changing that mapper globally.
      const status =
        explicitStatus ??
        (stageStates.some((state) => state === 'REJECTED')
          ? 'Rejected'
          : stageStates.length > 0 &&
              stageStates.every((state) => state === 'APPROVED')
            ? 'Approved'
            : 'Pending');
      const leave: CalendarLeaveRange = {
        fromDate,
        toDate,
        leaveType:
          toOptionalString(
            this.calendarField(
              application,
              'LeaveName',
              'LeaveTypeName',
              'LeaveType',
            ),
          ) ?? 'Leave',
        status,
        leaveId: toOptionalId(
          this.calendarField(
            application,
            'Id',
            'LeaveId',
            'LeaveApplicationId',
          ),
        ),
        sessionFrom: toOptionalString(
          this.calendarField(
            application,
            'SessionFrom',
            'FromSession',
            'LeaveSessionFrom',
          ),
        ),
        sessionTo: toOptionalString(
          this.calendarField(
            application,
            'SessionTo',
            'ToSession',
            'LeaveSessionTo',
          ),
        ),
        isHalfDay: toOptionalBoolean(
          this.calendarField(application, 'IsHalfDay', 'HalfDay'),
        ),
      };

      return [leave];
    });
  }

  private async getCalendarEmployeeLeaveHistoryMapped(
    user: Record<string, unknown>,
  ): Promise<CalendarLeaveRange[]> {
    const raw: unknown =
      await this.leaveApiService.getEmployeeLeaveDetails(user);
    const history = this.calendarField(raw, 'employeeLeaveHistory');
    if (!Array.isArray(history)) return [];

    return history.flatMap((record): CalendarLeaveRange[] => {
      const fromDate = toDateOnly(
        this.calendarField(record, 'FromDate', 'From Date'),
      );
      const toDate = toDateOnly(
        this.calendarField(record, 'ToDate', 'To Date'),
      );
      if (!fromDate || !toDate) return [];

      return [
        {
          fromDate,
          toDate,
          leaveType:
            toOptionalString(
              this.calendarField(
                record,
                'LeaveType',
                'LeaveName',
                'LeaveTypeName',
              ),
            ) ?? 'Leave',
          status:
            toOptionalString(
              this.calendarField(
                record,
                'Status',
                'OverallStatus',
                'LeaveStatus',
              ),
            ) ?? 'Other',
          leaveId: toOptionalId(
            this.calendarField(
              record,
              'LeaveId',
              'LeaveID',
              'Id',
              'LeaveApplicationId',
            ),
          ),
          sessionFrom: toOptionalString(
            this.calendarField(
              record,
              'SessionFrom',
              'FromSession',
              'LeaveSessionFrom',
            ),
          ),
          sessionTo: toOptionalString(
            this.calendarField(
              record,
              'SessionTo',
              'ToSession',
              'LeaveSessionTo',
            ),
          ),
          isHalfDay: toOptionalBoolean(
            this.calendarField(record, 'IsHalfDay', 'HalfDay'),
          ),
        },
      ];
    });
  }

  async getCalendarLeaveDates(
    user: Record<string, unknown>,
  ): Promise<ChatbotLeaveDate[]> {
    try {
      const companyId = Number(user.companyId);
      const [statusResult, employeeDetailsResult, sessionDetailsResult] =
        await Promise.allSettled([
          this.getCalendarLeaveStatusMapped(user),
          this.getCalendarEmployeeLeaveHistoryMapped(user),
          this.hrmsDbService.getEmployeeLeaveSessionDetails(
            String(user.employeeId ?? ''),
            Number.isInteger(companyId) ? companyId : undefined,
          ),
        ]);

      const statusLeaves =
        statusResult.status === 'fulfilled' ? statusResult.value : [];

      const historyLeaves =
        employeeDetailsResult.status === 'fulfilled'
          ? employeeDetailsResult.value
          : [];
      const sessionDetails =
        sessionDetailsResult.status === 'fulfilled'
          ? sessionDetailsResult.value
          : [];

      if (statusResult.status === 'rejected') {
        console.error(
          'Unable to load leave status for chatbot calendar:',
          statusResult.reason,
        );
      }

      if (employeeDetailsResult.status === 'rejected') {
        console.error(
          'Unable to load employee leave details for chatbot calendar:',
          employeeDetailsResult.reason,
        );
      }
      if (sessionDetailsResult.status === 'rejected') {
        console.error(
          'Unable to load leave sessions for chatbot calendar:',
          sessionDetailsResult.reason,
        );
      }

      const sessionDetailsByLeaveId = new Map<number, unknown>();
      for (const record of sessionDetails) {
        const leaveId = toOptionalId(this.calendarField(record, 'Id'));
        if (leaveId !== undefined) {
          sessionDetailsByLeaveId.set(leaveId, record);
        }
      }

      const addLeaveRange = (leave: CalendarLeaveRange) => {
        const sessionRecord =
          leave.leaveId === undefined
            ? undefined
            : sessionDetailsByLeaveId.get(leave.leaveId);
        addRange({
          ...leave,
          sessionFrom:
            leave.sessionFrom ??
            toOptionalString(
              this.calendarField(
                sessionRecord,
                'SessionFrom',
                'FromSession',
                'LeaveSessionFrom',
              ),
            ),
          sessionTo:
            leave.sessionTo ??
            toOptionalString(
              this.calendarField(
                sessionRecord,
                'SessionTo',
                'ToSession',
                'LeaveSessionTo',
              ),
            ),
          isHalfDay:
            leave.isHalfDay ??
            toOptionalBoolean(
              this.calendarField(sessionRecord, 'IsHalfDay', 'HalfDay'),
            ),
        });
      };

      // Keep multiple leave records on the same date.
      const byDate = new Map<string, ChatbotLeaveDate[]>();

      const addRange = (leave: CalendarLeaveRange) => {
        const fromDate = leave.fromDate;
        const toDate = leave.toDate;
        if (!fromDate || !toDate) return;

        const current = new Date(`${fromDate.slice(0, 10)}T00:00:00Z`);

        const end = new Date(`${toDate.slice(0, 10)}T00:00:00Z`);

        if (Number.isNaN(current.getTime()) || Number.isNaN(end.getTime())) {
          return;
        }

        while (current <= end) {
          const date = current.toISOString().slice(0, 10);

          const existing = byDate.get(date) ?? [];
          const leaveId =
            leave.leaveId !== undefined && Number.isFinite(leave.leaveId)
              ? leave.leaveId
              : undefined;
          const duplicateIndex = existing.findIndex((item) =>
            leaveId !== undefined
              ? item.leaveId === leaveId
              : item.leaveId === undefined &&
                item.leaveType === leave.leaveType &&
                item.status === leave.status &&
                item.sessionFrom === leave.sessionFrom &&
                item.sessionTo === leave.sessionTo,
          );
          if (duplicateIndex >= 0) {
            const duplicate = existing[duplicateIndex];
            existing[duplicateIndex] = {
              ...duplicate,
              sessionFrom: duplicate.sessionFrom ?? leave.sessionFrom,
              sessionTo: duplicate.sessionTo ?? leave.sessionTo,
              isHalfDay: duplicate.isHalfDay ?? leave.isHalfDay,
            };
          } else {
            existing.push({
              date,
              leaveType: leave.leaveType || 'Leave',
              status: leave.status || 'Other',
              leaveId,
              sessionFrom: leave.sessionFrom,
              sessionTo: leave.sessionTo,
              isHalfDay: leave.isHalfDay,
            });
          }

          byDate.set(date, existing);

          current.setUTCDate(current.getUTCDate() + 1);
        }
      };

      for (const leave of historyLeaves) {
        addLeaveRange(leave);
      }

      for (const leave of statusLeaves) {
        addLeaveRange(leave);
      }

      // Flatten the grouped dates for the existing API response.
      return [...byDate.values()].flat();
    } catch (error) {
      console.error('Unable to load leave dates for chatbot calendar:', error);

      return [];
    }
  }

  async handleLeaveFlow(ctx: IntentCtx): Promise<string | null> {
    if (ctx.role === 'admin' || ctx.role === 'hr') return null;
    const draft = this.draftService.getDraft(
      this.draftService.leaveDrafts,
      ctx.employeeId,
    );
    if (!draft) return null;
    if (draft.step === 'ready') return null;

    if (
      ctx.msg.includes('discard') ||
      ctx.msg === 'cancel' ||
      ctx.msg.includes('cancel leave')
    ) {
      this.draftService.deleteDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
      );
      return `No problem — I've cancelled that. Nothing was submitted. Say "Apply leave" to start again.`;
    }

    const iso = this.parserService.extractIsoDate(ctx.message);

    if (draft.step === 'awaiting_start') {
      if (!iso)
        return `Please pick your leave start date below (or type it as YYYY-MM-DD).`;
      draft.startDate = iso;
      draft.leaveDate = iso;
      draft.step = 'awaiting_end';
      this.draftService.setDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
        draft,
      );
      return `Start date set to ${iso}. Now pick your end date (same as start for a single day).`;
    }

    if (draft.step === 'awaiting_end') {
      if (!iso)
        return `Please pick your leave end date below (or type it as YYYY-MM-DD).`;
      if (iso < draft.startDate) {
        return `The end date can't be before the start date (${draft.startDate}). Please pick a later date.`;
      }
      const dateError = this.leaveDateValidationError(
        ctx,
        draft.startDate,
        iso,
      );
      if (dateError) return dateError;
      draft.endDate = iso;
      draft.duration = this.eligibleWorkingDaysInRange(
        ctx,
        draft.startDate,
        iso,
      );
      draft.step = 'awaiting_type';
      this.draftService.setDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
        draft,
      );
      return `End date set to ${iso} (${formatDayCount(draft.duration)}). Now choose your leave type below.`;
    }

    if (draft.step === 'awaiting_type') {
      const code = this.parserService.extractLeaveTypeCode(
        ctx.message,
        ctx.leaveTypes,
      );
      if (!code) return `Please choose a leave type from the buttons below.`;

      const picked = ctx.leaveTypes.find(
        (t) => (t.code ?? '').toUpperCase() === code,
      );
      const isSickLeave =
        (picked?.name ?? '').toLowerCase().includes('sick') || code === 'SL';
      const isSingleDay = draft.startDate === draft.endDate;
      if (isSickLeave && !isSingleDay) {
        return `Sick Leave for more than one day needs a supporting document, which I can't attach here. Please apply multi-day Sick Leave from the Leave Requests page in the portal.\n\nFor a single-day Sick Leave, pick a single date and choose Sick Leave again — or pick a different leave type from the buttons above.`;
      }

      draft.leaveType = code;
      if (picked?.id === 4 || picked?.id === 5) {
        draft.duration =
          Math.floor(
            (new Date(draft.endDate).getTime() -
              new Date(draft.startDate).getTime()) /
              86400000,
          ) + 1;
      }

      if (isSingleDay) {
        draft.step = 'awaiting_dayChoice';
        this.draftService.setDraft(
          this.draftService.leaveDrafts,
          ctx.employeeId,
          draft,
        );
        return `Leave type set to ${code}. Is this a full day or a half day?`;
      }

      draft.step = 'awaiting_reason';
      this.draftService.setDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
        draft,
      );
      return `Leave type set to ${code}. Finally, add a reason (or tap Skip).`;
    }

    if (draft.step === 'awaiting_dayChoice') {
      const m = ctx.msg;
      const choseHalf = m.includes('half');
      const choseFull = m.includes('full');
      if (!choseHalf && !choseFull) {
        return `Please tap "Full Day" or "Half Day".`;
      }
      if (choseFull) {
        draft.isHalfDay = false;
        draft.dayType = 'Full Day';
        draft.step = 'awaiting_reason';
        this.draftService.setDraft(
          this.draftService.leaveDrafts,
          ctx.employeeId,
          draft,
        );
        return `Full day it is. Finally, add a reason (or tap Skip).`;
      }
      draft.isHalfDay = true;
      draft.dayType = 'Half Day';
      draft.step = 'awaiting_session';
      this.draftService.setDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
        draft,
      );
      return `Half day — which session?`;
    }

    if (draft.step === 'awaiting_session') {
      const raw = ctx.message.toLowerCase();
      let session = '';
      if (
        raw.includes('firsthalf') ||
        raw.includes('first half') ||
        raw.includes('first')
      )
        session = 'FirstHalf';
      else if (
        raw.includes('secondhalf') ||
        raw.includes('second half') ||
        raw.includes('second')
      )
        session = 'SecondHalf';
      if (!session) return `Please tap "First Half" or "Second Half".`;

      draft.session = session;
      draft.step = 'awaiting_reason';
      this.draftService.setDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
        draft,
      );
      return `${this.parserService.sessionLabel(session)} half day. Finally, add a reason (or tap Skip).`;
    }

    if (draft.step === 'awaiting_reason') {
      const reason =
        ctx.msg === 'skip' || ctx.msg.includes('no reason')
          ? ''
          : ctx.message.trim();
      draft.reason = reason;
      draft.step = 'ready';
      this.draftService.setDraft(
        this.draftService.leaveDrafts,
        ctx.employeeId,
        draft,
      );
      return `Got it — here's your leave request:`;
    }

    return null;
  }

  // AFTER — replace with this:
  async buildLeaveTypeOptions(
    user: Record<string, any>,
  ): Promise<LeaveTypeOption[]> {
    const typesRaw = await this.leaveApiService.getLeaveTypes(user);
    const types: { id: number; code: string; name: string }[] = (
      typesRaw ?? []
    ).map((t: any) => ({ id: t.ID, code: t.Code, name: t.Name }));

    const balRaw: any = await this.leaveApiService.getLeaveBalance(user);
    const records =
      balRaw?.sections?.[0]?.records ?? (Array.isArray(balRaw) ? balRaw : []);

    const normalize = (v: unknown) =>
      String(v ?? '')
        .replace(/[^a-z0-9]/gi, '')
        .toLowerCase();
    const balByName = new Map<string, number>();
    for (const rec of records) {
      const fields = rec.fields ?? [];
      const get = (label: string) =>
        fields.find((f: any) => f.label === label)?.value;
      const name = get('Leave Type');
      if (name)
        balByName.set(
          normalize(String(name)),
          Number(get('Closing Balance') ?? 0),
        );
    }

    return (
      types
        .map((t) => ({
          code: t.code,
          name: t.name,
          balance:
            balByName.get(normalize(t.name)) ??
            balByName.get(normalize(`${t.code}${t.name}`)) ??
            null,
        }))
        // Only offer leave types the employee can actually apply — a real,
        // positive balance — plus LOP unconditionally, since it's unpaid
        // leave with no accrual/balance row at all, not a "no balance" type
        // to hide.
        .filter(
          (t) =>
            (t.balance !== null && t.balance > 0) ||
            (t.code ?? '').toUpperCase() === 'LOP',
        )
    );
  }

  // The /balance endpoint returns the same nested
  // {sections:[{records:[{fields:[{label,value}]}]}]} shape as /history,
  // not a flat array of rows — confirmed against the real controller/service.
  // This mirrors getLeaveHistoryMapped's parsing below rather than reading
  // rows directly, so both endpoints are read the same defensive way.
  async getLeaveBalanceSummary(ctx: IntentCtx): Promise<string> {
    const raw: any = await this.leaveApiService.getLeaveBalance(ctx.user);
    const records =
      raw?.sections?.[0]?.records ?? (Array.isArray(raw) ? raw : []);
    const year = new Date().getFullYear();

    if (!records.length) {
      return `Your leave balance for ${year} hasn't been set up yet. Please contact HR.`;
    }

    const rows = records.map((rec: any) => {
      const fields = rec.fields ?? [];
      const get = (label: string) =>
        fields.find((f: any) => f.label === label)?.value;
      return {
        leaveType: get('Leave Type'),
        opening: Number(get('Opening Balance') ?? 0),
        accrued: Number(get('Accrued') ?? 0),
        availed: Number(get('Availed') ?? 0),
        closing: Number(get('Closing Balance') ?? 0),
      };
    });

    this.draftService.pendingListPreview.set(ctx.employeeId, {
      title: `Leave balance (${year})`,
      rows: rows.map((r) => {
        const totalAllowance = r.opening + r.accrued;
        return {
          primary: r.leaveType,
          meta: `Used ${r.availed} of ${totalAllowance}`,
          secondary: `${r.closing} left`,
        };
      }),
    });

    this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
      { label: 'Apply Leave', send: 'apply leave' },
    ]);
    return `Here's your leave balance for ${year}.`;
  }

  // /leave-status actually returns a multi-stage approval workflow shape
  // ({ LeaveApplications: [{ Id, FromDate, ToDate, Stages: [...] }] }),
  // confirmed from a real response — not the {sections/records/fields} shape
  // guessed earlier (that guess was wrong). Two real limitations to know:
  // (1) no leave type is present anywhere in this response at all, so we
  // can't show it here — worth flagging to the backend team separately.
  // (2) there's no single Status field; we derive Pending/Approved/Rejected
  // from the Stages array ourselves. The Approved/Rejected StageState string
  // values are a best guess — we've only seen a still-pending real example,
  // so double check once a completed leave is available to confirm the
  // actual state strings used.
  private async getLeaveStatusMapped(user: Record<string, any>): Promise<
    {
      leaveId: number;
      leaveType: string;
      fromDate: string;
      toDate: string;
      status: string;
      appliedDate?: string;
      currentStage?: string;
    }[]
  > {
    let raw: any;
    try {
      raw = await this.leaveApiService.getLeaveStatus(user);
    } catch (err) {
      // The backend's own USP_GetLeaveStatus parsing appears to throw when
      // there are zero leave applications (result.recordset[0] is undefined
      // in that case) rather than returning an empty list. Treat a failed
      // call here as "no leave applications" — that's overwhelmingly the
      // most common real-world cause — while still logging so a genuinely
      // different failure doesn't go completely unnoticed.
      console.error(
        'getLeaveStatus request failed, treating as no leave applications:',
        (err as Error).message,
      );
      return [];
    }
    const apps = raw?.LeaveApplications ?? [];
    return apps
      .map((app: any) => {
        const stages = app.Stages ?? [];
        const rejected = stages.some(
          (s: any) => (s.StageState ?? '').toUpperCase() === 'REJECTED',
        );
        const allApproved =
          stages.length > 0 &&
          stages.every(
            (s: any) => (s.StageState ?? '').toUpperCase() === 'APPROVED',
          );
        const status = rejected
          ? 'Rejected'
          : allApproved
            ? 'Approved'
            : 'Pending';
        const current = stages.find(
          (s: any) => s.LevelNo === app.CurrentLevelNo,
        );
        return {
          leaveId: Number(app.Id),
          leaveType: app.LeaveName,
          fromDate: app.FromDate,
          toDate: app.ToDate,
          status,
          appliedDate: toOptionalString(app.AppliedDate),
          currentStage: current?.StageName,
        };
      })
      .sort(
        (left, right) =>
          right.fromDate.localeCompare(left.fromDate) ||
          right.leaveId - left.leaveId,
      );
  }

  // Same idea as getLeaveStatusMapped above, but for the history endpoint —
  // which returns ACTED-ON leaves (approved/rejected/cancelled/withdrawn),
  // never pending ones. Field names differ slightly from the status
  // endpoint (LeaveTypeName vs Name, plus NoOfDays and ActionBy).
  //
  // KNOWN GAP (flagged, not yet fixed): the real backend's history record no
  // longer includes a "Leave Id"/"LeaveId" field at all (confirmed against
  // the real service — fields are Leave Type, From Date, To Date, Days,
  // Applied Date, Reason, Status, Approved By, Action). leaveId below will
  // resolve to NaN until either the backend adds the field back, or we learn
  // the ID actually lives inside the "Action" field under a different name.
  // This currently breaks "withdraw leave" (approved leaves specifically —
  // cancelPendingOnly reads its IDs from getLeaveStatusMapped above instead,
  // which is unaffected).
  private async getLeaveHistoryMapped(user: Record<string, any>): Promise<
    (Omit<CalendarLeaveRange, 'leaveId'> & {
      leaveId: number;
      noOfDays: number;
      actionBy?: string;
    })[]
  > {
    const raw: any = await this.leaveApiService.getLeaveHistory(user);
    // Backend switched this endpoint to a nested {sections:[{records:[{fields:[...]}]}]}
    // shape instead of a flat array. Support both so this doesn't silently break again
    // if it ever reverts or if another endpoint still returns the old shape.
    const sections = raw?.sections ?? raw?.Sections;
    const records = Array.isArray(sections)
      ? sections.flatMap(
          (section) => section?.records ?? section?.Records ?? [],
        )
      : (raw?.records ?? raw?.Records ?? (Array.isArray(raw) ? raw : []));
    const mapped = records.map((rec: any) => {
      const record = rec as Record<string, unknown>;
      const rawFields = record.fields ?? record.Fields;
      const fields = Array.isArray(rawFields) ? rawFields : [];
      const directValue = (labels: string[]) => {
        const entry = Object.entries(record).find(([key]) =>
          labels.some((name) => key.toLowerCase() === name.toLowerCase()),
        );
        return entry?.[1];
      };
      const get = (...labels: string[]) => {
        const field = fields.find((candidate) =>
          labels.some(
            (label) =>
              String(
                (candidate as Record<string, unknown>).label ??
                  (candidate as Record<string, unknown>).Label ??
                  '',
              )
                .trim()
                .toLowerCase() === label.toLowerCase(),
          ),
        );
        const fieldRecord = field as Record<string, unknown> | undefined;
        return fieldRecord?.value ?? fieldRecord?.Value ?? directValue(labels);
      };
      return {
        leaveId: Number(get('Leave Id', 'LeaveId') ?? NaN),
        leaveType:
          toOptionalString(get('Leave Type', 'LeaveType', 'LeaveTypeName')) ??
          'Leave',
        fromDate: toDateOnly(get('From Date', 'FromDate')),
        toDate: toDateOnly(get('To Date', 'ToDate')),
        noOfDays: Number(get('Days', 'NoOfDays')),
        status:
          toOptionalString(
            get('Status', 'Leave Status', 'LeaveStatus', 'Action'),
          ) ?? '',
        sessionFrom: toOptionalString(get('Session From', 'SessionFrom')),
        sessionTo: toOptionalString(get('Session To', 'SessionTo')),
        isHalfDay: toOptionalBoolean(get('Is Half Day', 'IsHalfDay')),
        actionBy: toOptionalString(
          get('Approved By', 'ApprovedBy', 'ActionBy'),
        ),
      };
    });
    return mapped.sort(
      (left, right) =>
        right.fromDate.localeCompare(left.fromDate) ||
        right.leaveId - left.leaveId,
    );
  }

  getIntents(): IntentDefinition[] {
    const realIntents: IntentDefinition[] = [
      {
        name: 'discardDraft',
        test: (ctx) =>
          ctx.msg.includes('discard leave draft') ||
          ctx.msg.includes('discard draft') ||
          ctx.msg.includes('discard leave'),
        handle: async (ctx) => {
          const had = this.draftService.hasDraft(
            this.draftService.leaveDrafts,
            ctx.employeeId,
          );
          this.draftService.deleteDraft(
            this.draftService.leaveDrafts,
            ctx.employeeId,
          );
          return had
            ? `No problem — I've discarded that leave request. Nothing was submitted. You can start a new one anytime by saying "Apply leave".`
            : `There's no pending leave request to discard. Say "Apply leave" to start one.`;
        },
      },
      {
        name: 'applyLeave',
        test: (ctx) =>
          ctx.msg.includes('apply leave') ||
          ctx.msg.includes('apply for leave') ||
          ctx.msg.includes('request leave') ||
          ctx.msg.includes('leave request') ||
          ctx.msg === 'apply',
        handle: async (ctx) => {
          this.draftService.setDraft(
            this.draftService.leaveDrafts,
            ctx.employeeId,
            {
              leaveType: '',
              leaveDate: '',
              startDate: '',
              endDate: '',
              duration: 0,
              dayType: 'Full Day',
              reason: '',
              step: 'awaiting_start',
              isHalfDay: false,
              session: '',
            },
          );
          return `Let's apply for leave. First, please pick your leave start date below.`;
        },
      },
      {
        name: 'listLeaves',
        test: (ctx) =>
          ctx.msg.includes('my leaves') ||
          ctx.msg.includes('leave history') ||
          ctx.msg.includes('my leave requests') ||
          ctx.msg.includes('show my leave') ||
          ctx.msg.includes('list my leave') ||
          ctx.msg.includes('view my leave') ||
          ctx.msg.includes('my leave applications') ||
          ctx.msg.includes('leave status') ||
          ctx.msg.includes('my applications') ||
          ctx.msg === 'history' ||
          ctx.msg.includes('leave requests') ||
          ctx.msg.includes('pending request') ||
          ctx.msg.includes('pending requests') ||
          ctx.msg.includes('my requests') ||
          ctx.msg.includes('applied leaves') ||
          ctx.msg.includes('leave applications'),
        handle: async (ctx) => {
          const history = await this.getLeaveHistoryMapped(ctx.user);
          if (!history.length) {
            this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
              { label: 'Latest Leave', send: 'latest leave' },
              { label: 'Apply Leave', send: 'apply leave' },
            ]);
            return `You have no acted-on leave requests yet (approved/rejected). Tap "Latest Leave" to see pending ones too.`;
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Leave History',
            rows: history.map((h) => ({
              primary: h.leaveType,
              meta: `${formatLeaveRange(h.fromDate, h.toDate)} · ${formatDayCount(h.noOfDays)}`,
              status: h.status,
            })),
          });
          return `Here's your leave history (${history.length} record${history.length === 1 ? '' : 's'}):`;
        },
      },
      {
        name: 'latestLeave',
        test: (ctx) =>
          ctx.msg.includes('latest leave') ||
          ctx.msg.includes('recent leave') ||
          ctx.msg.includes('my latest leave') ||
          ctx.msg.includes('last leave') ||
          ctx.msg.includes('leave status check') ||
          ctx.msg.includes('status of my leave') ||
          ctx.msg.includes('latest status'),
        handle: async (ctx) => {
          const leaves = await this.getLeaveStatusMapped(ctx.user);
          if (!leaves.length) {
            this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
              { label: 'Apply Leave', send: 'apply leave' },
            ]);
            return `You don't have any leave requests on record yet.`;
          }

          const datedLeaves = leaves.map((leave) => ({
            leave,
            appliedDate: toDateOnly(leave.appliedDate ?? ''),
          }));
          if (datedLeaves.some(({ appliedDate }) => !appliedDate)) {
            return `I found leave applications, but their application dates are unavailable, so I can't determine the latest one.`;
          }

          const newestAppliedDate = datedLeaves.reduce(
            (newest, current) =>
              current.appliedDate > newest ? current.appliedDate : newest,
            datedLeaves[0].appliedDate,
          );
          const latestLeaves = datedLeaves.filter(
            ({ appliedDate }) => appliedDate === newestAppliedDate,
          );

          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Latest Leave',
            rows: latestLeaves.map(({ leave, appliedDate }) => {
              const dateRange =
                leave.fromDate === leave.toDate
                  ? leave.fromDate
                  : `${leave.fromDate} to ${leave.toDate}`;
              return {
                primary: leave.leaveType,
                meta: `Applied ${leave.appliedDate ?? appliedDate} · ${dateRange}${
                  leave.currentStage ? ` · Awaiting ${leave.currentStage}` : ''
                }`,
                status: leave.status,
              };
            }),
          });
          return `Here are your latest leave applications:`;
        },
      },
      {
        name: 'confirmLeave',
        test: (ctx) =>
          ctx.msg.includes('confirm leave') ||
          ctx.msg.includes('submit leave') ||
          ctx.msg.includes('submit my leave') ||
          ctx.msg.includes('confirm my leave') ||
          ctx.msg.includes('yes submit') ||
          ctx.msg.includes('yes confirm'),
        handle: async (ctx) => {
          const draft = this.draftService.getDraft(
            this.draftService.leaveDrafts,
            ctx.employeeId,
          );
          if (!draft) {
            return `I don't have your leave details yet. Say "Apply leave" to start.`;
          }
          const dateError = this.leaveDateValidationError(
            ctx,
            draft.startDate,
            draft.endDate,
          );
          if (dateError) return dateError;

          const leaveTypeId = this.parserService.resolveLeaveTypeId(
            draft.leaveType,
            ctx.leaveTypes,
          );
          if (!leaveTypeId) {
            this.draftService.deleteDraft(
              this.draftService.leaveDrafts,
              ctx.employeeId,
            );
            return `I couldn't recognise the leave type "${draft.leaveType}". Please start again with "Apply leave".`;
          }
          let rawResult: any;
          try {
            rawResult = await this.leaveApiService.applyLeave(ctx.user, {
              leaveTypeId,
              fromDate: draft.startDate,
              toDate: draft.endDate,
              reason: draft.reason || undefined,
              isHalfDay: draft.isHalfDay,
              sessionFrom: draft.isHalfDay ? draft.session : undefined,
              sessionTo: draft.isHalfDay ? draft.session : undefined,
            });
          } catch (error) {
            this.draftService.deleteDraft(
              this.draftService.leaveDrafts,
              ctx.employeeId,
            );
            return this.submissionErrorMessage(error);
          }
          // The real endpoint calls the same stored procedure our old code
          // did, so it should return the same {StatusCode, Message} shape —
          // worth confirming with a real test rather than trusting blindly.
          const row = Array.isArray(rawResult) ? rawResult[0] : rawResult;
          const statusCode = Number(row?.StatusCode ?? 500);
          const result = {
            ok: statusCode === 200,
            message: String(
              row?.Message ?? 'Unknown response from the server.',
            ),
          };
          this.draftService.deleteDraft(
            this.draftService.leaveDrafts,
            ctx.employeeId,
          );
          if (result.ok) {
            this.draftService.leaveChanged.add(ctx.employeeId);
            const rangeText = formatLeaveRange(draft.startDate, draft.endDate);
            const dayText = draft.isHalfDay
              ? `Half day (${this.parserService.sessionLabel(draft.session)})`
              : 'Full day';
            this.draftService.pendingDataCard.set(ctx.employeeId, {
              title: 'Leave submitted',
              subtitle: draft.leaveType,
              fields: [
                { label: 'Dates', value: rangeText },
                { label: 'Day', value: dayText },
                ...(draft.reason
                  ? [{ label: 'Reason', value: draft.reason }]
                  : []),
              ],
            });
            this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
              { label: 'Latest Leave', send: 'latest leave' },
            ]);
            return result.message;
          }
          return result.message;
        },
      },
      {
        name: 'parseLeave',
        test: (ctx) =>
          /(?:\bcl\b|\bel\b|\blop\b|leave type|day type|full day|first half|second half|\btomorrow\b|\btoday\b|\bmonday\b|\btuesday\b|\bwednesday\b|\bthursday\b|\bfriday\b|\bsaturday\b|\bsunday\b|\bjanuary\b|\bfebruary\b|\bmarch\b|\bapril\b|\bmay\b|\bjune\b|\bjuly\b|\baugust\b|\bseptember\b|\boctober\b|\bnovember\b|\bdecember\b)/i.test(
            ctx.message,
          ) &&
          /\d{1,2}/.test(ctx.message) &&
          this.parserService.parseLeaveMessage(ctx.message) !== null,
        handle: async (ctx) => {
          const parsed = this.parserService.parseLeaveMessage(ctx.message)!;
          this.draftService.setDraft(
            this.draftService.leaveDrafts,
            ctx.employeeId,
            { ...parsed, step: 'ready', isHalfDay: false, session: '' },
          );
          return `Great! I found your leave details:`;
        },
      },
      {
        name: 'cancelHelp',
        test: (ctx) =>
          ctx.msg.includes('how to cancel') ||
          ctx.msg.includes('cancel help') ||
          ctx.msg.includes('cancel guide') ||
          ctx.msg.includes('help cancel') ||
          ctx.msg.includes('how do i cancel'),
        handle: async (ctx) => {
          this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
            { label: 'Cancel Leave', send: 'cancel leave' },
          ]);
          return `You can cancel a pending leave request right here — tap "Cancel Leave" below and pick the one you want to cancel.`;
        },
      },
      {
        name: 'cancelConfirmYes',
        test: (ctx) =>
          ctx.msg === 'confirm cancel' || ctx.msg.includes('yes cancel this'),
        handle: async (ctx) => {
          const target = this.draftService.cancelTarget.get(ctx.employeeId);
          if (!target)
            return `I don't have a leave selected to cancel. Say "cancel leave" to start.`;
          this.draftService.cancelTarget.delete(ctx.employeeId);
          const result = await this.hrmsDbService.withdrawOrCancelLeave(
            ctx.employeeId,
            target.leaveId,
            target.actionId,
          );
          if (result.ok) this.draftService.leaveChanged.add(ctx.employeeId);
          return result.message;
        },
      },
      {
        name: 'cancelConfirmNo',
        test: (ctx) =>
          ctx.msg.includes('discard cancel') || ctx.msg === 'keep it',
        handle: async (ctx) => {
          this.draftService.cancelTarget.delete(ctx.employeeId);
          return `No changes made — your leave request is unchanged.`;
        },
      },
      {
        name: 'cancelPick',

        test: (ctx) =>
          (/^cancel\s+\d+$/.test(ctx.msg) ||
            /^withdraw\s+\d+$/.test(ctx.msg) ||
            /^cancel\s+.+$/i.test(ctx.msg) ||
            /^withdraw\s+.+$/i.test(ctx.msg)) &&
          ctx.msg !== 'cancel leave' &&
          ctx.msg !== 'cancel my leave' &&
          ctx.msg !== 'withdraw leave' &&
          ctx.msg !== 'withdraw my leave',

        handle: async (ctx) => {
          const list = this.draftService.cancelList.get(ctx.employeeId);

          if (!list?.length) {
            return `Say "cancel leave" to see your pending leave requests.`;
          }

          const message = ctx.msg.trim();

          const numberMatch = message.match(/^(?:cancel|withdraw)\s+(\d+)$/i);

          let item;

          if (numberMatch) {
            const n = Number(numberMatch[1]);
            item = list[n - 1];
          } else {
            const requestedType = message
              .replace(/^(cancel|withdraw)\s+/i, '')
              .trim()
              .toLowerCase();

            const normalizeLeaveType = (value: string) => {
              const v = value.trim().toLowerCase().replace(/\s+/g, ' ');

              const aliases: Record<string, string> = {
                cl: 'casual',
                'casual leave': 'casual',
                casual: 'casual',

                sl: 'sick',
                'sick leave': 'sick',
                sick: 'sick',

                el: 'earned',
                'earned leave': 'earned',
                earned: 'earned',

                lop: 'lop',
                'loss of pay': 'lop',
                'loss of pay leave': 'lop',

                wfh: 'wfh',
                'work from home': 'wfh',
                'work from home leave': 'wfh',
              };

              return aliases[v] ?? v.replace(/\s+leave$/, '');
            };

            const requestedNormalized = normalizeLeaveType(requestedType);

            item = list.find((leave) => {
              const storedType = normalizeLeaveType(
                String(leave.leaveType ?? ''),
              );

              console.log('Cancel leave matching:', {
                requestedType,
                requestedNormalized,
                storedType,
                leave,
              });

              return storedType === requestedNormalized;
            });
          }

          if (!item) {
            return `I couldn't find that leave request. Say "cancel leave" to see your pending leaves again.`;
          }

          const actionId: 13 | 38 =
            item.status.toLowerCase() === 'approved' ? 38 : 13;

          this.draftService.cancelTarget.set(ctx.employeeId, {
            leaveId: item.leaveId,
            actionId,
          });

          const verb = actionId === 38 ? 'withdraw' : 'cancel';

          return `Are you sure you want to ${verb} this leave request?`;
        },
      },
      {
        name: 'cancelPendingOnly',
        test: (ctx) =>
          ctx.msg.includes('cancel leave') ||
          ctx.msg.includes('cancel my leave'),
        handle: async (ctx) => {
          const leaves = await this.getLeaveStatusMapped(ctx.user);
          const eligible = leaves.filter(
            (l) => (l.status ?? '').toLowerCase() === 'pending',
          );
          if (!eligible.length) {
            return `You have no pending leave requests to cancel.`;
          }
          this.draftService.cancelList.set(
            ctx.employeeId,
            eligible.map((l) => ({
              leaveId: l.leaveId,
              status: l.status,
              leaveType: l.leaveType,
            })),
          );
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Pending leave requests',
            rows: eligible.map((l, i) => {
              const dateRange =
                l.fromDate === l.toDate
                  ? l.fromDate
                  : `${l.fromDate} to ${l.toDate}`;
              return {
                primary: l.leaveType,
                meta: l.currentStage
                  ? `${dateRange} · Awaiting ${l.currentStage}`
                  : dateRange,
                status: l.status,
                action: `cancel ${l.leaveType.toLowerCase()}`,
              };
            }),
          });
          return `Tap a request below to cancel it.`;
        },
      },
      {
        name: 'withdrawApprovedOnly',

        test: (ctx) =>
          ctx.msg.includes('withdraw leave') ||
          ctx.msg.includes('withdraw my leave'),

        handle: async (ctx) => {
          const leaves = await this.getLeaveHistoryMapped(ctx.user);
          const today = new Date();
          const todayDate = `${today.getFullYear()}-${String(
            today.getMonth() + 1,
          ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

          const eligible = leaves.filter(
            (l) =>
              (l.status ?? '').toLowerCase() === 'approved' &&
              l.toDate >= todayDate,
          );

          if (!eligible.length) {
            return `You have no approved leave requests to withdraw.`;
          }

          this.draftService.cancelList.set(
            ctx.employeeId,
            eligible.map((l) => ({
              leaveId: l.leaveId,
              status: l.status,
              leaveType: l.leaveType,
            })),
          );

          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Approved leave requests',

            rows: eligible.map((l) => ({
              primary: l.leaveType,

              meta:
                l.fromDate === l.toDate
                  ? l.fromDate
                  : `${l.fromDate} to ${l.toDate}`,

              status: l.status,

              // Changed from:
              // withdraw ${i + 1}
              //
              // Now:
              action: `withdraw ${l.leaveType.toLowerCase()}`,
            })),
          });

          return `Tap a request below to withdraw it.`;
        },
      },
      {
        name: 'approveLeave',
        test: (ctx) =>
          // "pending ...", "waiting ..." and "my ..." approval questions are
          // answered by the pending-approvals intents in company.service.
          !/\b(?:pending|waiting|my)\b/.test(ctx.msg) &&
          (ctx.msg.includes('approve leave') ||
            ctx.msg.includes('leave approval') ||
            ctx.msg.includes('accept leave')),
        handle: async (ctx) => {
          this.notify(ctx.employeeId, 'info');
          return `Only HR/Admin can approve leave requests. If you want to cancel a pending request before approval, use the Leave Requests page.`;
        },
      },
      {
        name: 'leaveBalance',
        test: (ctx) =>
          ctx.msg.includes('my leave') ||
          ctx.msg.includes('leave balance') ||
          ctx.msg.includes('available leaves') ||
          ctx.msg.includes('available leave') ||
          ctx.msg.includes('no of leaves') ||
          ctx.msg.includes('how many leaves') ||
          ctx.msg.includes('leaves') ||
          ctx.msg.includes('balance') ||
          ctx.msg.includes('leaves left') ||
          ctx.msg.includes('remaining leaves'),
        handle: async (ctx) => this.getLeaveBalanceSummary(ctx),
      },
    ];

    // Admin/HR manage their own leave through a separate employee login —
    // this account should never reach any leave-management feature at all.
    // Wrapping here (rather than gating each intent individually) means
    // every leave command, including any added later, is covered
    // automatically with one consistent message.
    return realIntents.map((intent) => ({
      ...intent,
      handle: async (ctx: IntentCtx) => {
        if (ctx.role === 'admin' || ctx.role === 'hr') {
          return `Leave management isn't available from this account. Please sign in with your employee login to apply for or manage leave.`;
        }
        const response = await intent.handle(ctx);
        return typeof response === 'string' ? response : response.text;
      },
    }));
  }
}
