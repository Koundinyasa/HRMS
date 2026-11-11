import { Injectable } from '@nestjs/common';
import { IntentDefinition } from '../types';
import { fuzzyContains, levenshteinDistance } from '../utils/fuzzy.util';
import { MenuService } from './menu.service';
import { DraftService } from './draft.service';
import { HrmsDbService } from '../../db/hrms-db.service';

const CAPTURE_SOURCE_LABEL: Record<number, string> = {
  1: 'Biometric',
  2: 'GPS',
  3: 'Face Recognition',
  4: 'QR',
  5: 'Web',
  6: 'Mobile App',
  7: 'Manual Regularization',
};

// "09:12" -> "9:12 AM"
function to12Hour(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${suffix}`;
}

// Shows at most `max` rows in a list card, then says how many more there are.
const LIST_CAP = 10;

// True when the message contains a word close to `word` (allowing a few
// wrong or missing letters; very short words must match exactly).
function hasWord(msg: string, word: string): boolean {
  const allowed = word.length >= 6 ? 2 : word.length >= 5 ? 1 : 0;
  return msg
    .split(/\s+/)
    .some((token) => levenshteinDistance(token, word) <= allowed);
}

// True when the message mentions holidays, including misspellings and
// swapped letters ("holdiays", "holliday", "holidys").
function mentionsHoliday(msg: string): boolean {
  if (msg.includes('holiday')) return true;
  return msg.split(/\s+/).some((token) => {
    const word = token.replace(/s$/, '');
    return word.length >= 5 && levenshteinDistance(word, 'holiday') <= 2;
  });
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

// Today's calendar date in India, as YYYY-MM-DD.
function istToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatHolidayDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round(
    (Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) /
      86_400_000,
  );
}

function describeDaysAway(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

// Works out which month a message is asking about: "this month", "next
// month", or a month name ("december", "dec"). Returns null if none is named.
function monthFromMessage(
  msg: string,
  today: string,
): { year: number; month: number } | null {
  const todayYear = Number(today.slice(0, 4));
  const todayMonth = Number(today.slice(5, 7));
  if (/\bthis month\b/.test(msg)) {
    return { year: todayYear, month: todayMonth };
  }
  if (/\bnext month\b/.test(msg)) {
    return todayMonth === 12
      ? { year: todayYear + 1, month: 1 }
      : { year: todayYear, month: todayMonth + 1 };
  }
  const explicitYear = msg.match(/\b(20\d{2})\b/);
  const year = explicitYear ? Number(explicitYear[1]) : todayYear;
  for (let index = 0; index < MONTH_NAMES.length; index++) {
    const name = MONTH_NAMES[index];
    const short = name.slice(0, 3);
    const pattern =
      name === 'may'
        ? /\b(?:in|of|for|during)\s+may\b|\bmay\s+holidays?\b/
        : new RegExp(`\\b(?:${name}|${short})\\b`);
    if (pattern.test(msg)) return { year, month: index + 1 };
  }

  // No exact month name: allow a misspelt one ("novemeber", "decemeber").
  // Only longer words are compared, and the allowed number of wrong letters
  // depends on the month's length, so ordinary words are not mistaken for one.
  let best: { month: number; distance: number } | null = null;
  let tie = false;
  for (const token of msg.split(/\s+/)) {
    if (token.length < 4 || /^holidays?$/.test(token)) continue;
    for (let index = 0; index < MONTH_NAMES.length; index++) {
      const name = MONTH_NAMES[index];
      if (name === 'may') continue;
      const allowed = name.length >= 7 ? 2 : 1;
      const distance = levenshteinDistance(token, name);
      if (distance > allowed) continue;
      if (!best || distance < best.distance) {
        best = { month: index + 1, distance };
        tie = false;
      } else if (distance === best.distance && best.month !== index + 1) {
        tie = true;
      }
    }
  }
  return best && !tie ? { year, month: best.month } : null;
}
 
@Injectable()
export class CompanyService {
  constructor(
    private readonly menuService: MenuService,
    private readonly draftService: DraftService,
    private readonly hrmsDbService: HrmsDbService,
  ) {}
 
  // Tints the reply bubble (info/warning/danger) and optionally attaches a
  // quick-reply chip, for dead-end replies (no data, access denied, etc.)
  // that would otherwise just be a plain, easy-to-miss sentence.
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
 
  // Holidays that apply to this employee's office state (or to everyone).
  private relevantHolidays(ctx: {
    ownOffice: { stateCode: string } | null;
    companyData: {
      holidays: { date: string; name: string; stateCode: string | null }[];
    };
  }) {
    const myState = ctx.ownOffice?.stateCode ?? null;
    return ctx.companyData.holidays.filter(
      (h) => !h.stateCode || h.stateCode === 'ALL' || h.stateCode === myState,
    );
  }

  getIntents(): IntentDefinition[] {
    return [
      {
        name: 'officeLocation',
        test: (ctx) =>
          (ctx.msg.includes('office') || ctx.msg.includes('branch')) &&
          (ctx.msg.includes('location') ||
            ctx.msg.includes('address') ||
            ctx.msg.includes('where') ||
            ctx.msg.includes('branch')),
        handle: async (ctx) => {
          const isPrivileged = ctx.role === 'admin' || ctx.role === 'hr';
 
          if (!isPrivileged) {
            if (!ctx.ownOffice) {
              this.notify(ctx.employeeId, 'info');
              return "Your office location isn't set up yet. Contact HR.";
            }
            const b = ctx.ownOffice;
            this.draftService.pendingDataCard.set(ctx.employeeId, {
              title: b.branchName,
              subtitle: b.city,
              fields: [
                { label: 'Address', value: b.address || '—' },
                { label: 'Phone', value: b.phone || '—' },
              ],
            });
            return `Your office location:`;
          }
 
          this.menuService.pendingMenu.set(ctx.employeeId, 'officeChoice');
          return `You can view your current office, or every office in the company.\nType "current office" or "all offices".`;
        },
      },
 
      {
        name: 'officeLocationCurrent',
        test: (ctx) =>
          (ctx.role === 'admin' || ctx.role === 'hr') &&
          (ctx.msg === 'current office' ||
            ctx.msg === 'office location current' ||
            ctx.msg === 'my office'),
        handle: async (ctx) => {
          if (!ctx.ownOffice) {
            this.notify(ctx.employeeId, 'info');
            return "Your office location isn't set up yet. Contact HR.";
          }
          const b = ctx.ownOffice;
          this.draftService.pendingDataCard.set(ctx.employeeId, {
            title: b.branchName,
            subtitle: b.city,
            fields: [
              { label: 'Address', value: b.address || '—' },
              { label: 'Phone', value: b.phone || '—' },
            ],
          });
          return `Your current office:`;
        },
      },
 
      {
        name: 'officeLocationAll',
        test: (ctx) =>
          (ctx.role === 'admin' || ctx.role === 'hr') &&
          (ctx.msg === 'all offices' ||
            ctx.msg === 'office location all' ||
            ctx.msg === 'all office locations'),
        handle: async (ctx) => {
          if (!ctx.branches.length) {
            this.notify(ctx.employeeId, 'info');
            return 'Office location details are available in the portal. Contact HR.';
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'All office locations',
            rows: ctx.branches.map((b) => ({
              primary: b.branchName,
              meta: [b.address, b.city].filter(Boolean).join(', '),
              secondary: b.phone || undefined,
            })),
          });
          return `Here are all ${ctx.branches.length} office locations:`;
        },
      },
 
      {
        name: 'help',
        test: (ctx) =>
          /^(?:please )?(?:help|helps|i need help|need help|help please|can you help|can you help me|what can i (?:ask|type)|how does this work|how do you work|how to use (?:this|the chatbot|the chat|it))$/.test(
            ctx.msg,
          ),
        handle: async (ctx) => {
          const isPrivileged = ctx.role === 'admin' || ctx.role === 'hr';
          const items = [
            'Leave: "leave balance", "apply leave", "latest leave", "cancel leave"',
            'Holidays: "next holiday", "holidays in December"',
            'Your details: "my details", "my payslip", "my Form16"',
            'Company: "office location", "company info"',
            'Account: "change password", "forgot password"',
          ];
          if (isPrivileged) {
            items.push(
              'HR: "search employee <name or ID>", "all employees", "teams"',
            );
          }
          this.draftService.pendingSteps.set(ctx.employeeId, {
            title: 'You can type things like',
            items,
            note: 'Or tap the ☰ Menu button to browse everything with buttons.',
          });
          this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
            { label: 'Main Menu', send: 'menu:main' },
          ]);
          return `Happy to help, ${ctx.name}. Type what you need in your own words, or use the menu:`;
        },
      },

      {
        name: 'punchStatus',
        test: (ctx) => {
          if (ctx.msg.split(/\s+/).length > 8) return false;
          if (
            /(miss|forgot|forget|regulari|correct|fix|how|why|not working|wrong|face|register)/.test(
              ctx.msg,
            )
          ) {
            return false;
          }
          return ctx.msg
            .split(/\s+/)
            .some((t) =>
              ['punch', 'punched', 'punching', 'punches'].some(
                (w) => levenshteinDistance(t, w) <= (w.length >= 6 ? 2 : 1),
              ),
            );
        },
        handle: async (ctx) => {
          try {
            const punches = await this.hrmsDbService.getTodaysPunches(
              ctx.employeeId,
            );
            if (!punches.length) {
              return `I don't see any punch for you today yet, ${ctx.name}.`;
            }
            const last = punches[punches.length - 1];
            this.draftService.pendingListPreview.set(ctx.employeeId, {
              title: "Today's punches",
              rows: punches.map((p) => ({
                primary: `${p.action === 'IN' ? 'Punch IN' : 'Punch OUT'} · ${to12Hour(p.time)}`,
                meta:
                  [
                    p.captureSource != null
                      ? CAPTURE_SOURCE_LABEL[p.captureSource]
                      : null,
                    p.location
                      ? p.location.split(',').slice(0, 2).join(',').trim()
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || undefined,
              })),
            });
            return last.action === 'IN'
              ? `You're punched IN since ${to12Hour(last.time)} today.`
              : `Your last punch today was OUT at ${to12Hour(last.time)}.`;
          } catch {
            return `I couldn't check your punches right now. Please try again in a moment.`;
          }
        },
      },
      {
        name: 'myTeam',
        test: (ctx) =>
          /^(?:show |list |view |see )?(?:my|the) (?:team|team members|reportees|direct reports|reports)$/.test(
            ctx.msg,
          ) || /^who (?:reports|report) to me$/.test(ctx.msg),
        handle: async (ctx) => {
          try {
            const team = await this.hrmsDbService.getDirectReports(
              ctx.employeeId,
            );
            if (!team.length) {
              return `Nobody reports to you, ${ctx.name}.`;
            }
            const designationById = new Map(
              ctx.directory.map((d) => [d.id.toLowerCase(), d.designation]),
            );
            this.draftService.pendingListPreview.set(ctx.employeeId, {
              title: `Your team (${team.length})`,
              rows: team.slice(0, LIST_CAP).map((t) => ({
                primary: t.name,
                meta: designationById.get(t.id.toLowerCase()) || undefined,
              })),
            });
            return team.length > LIST_CAP
              ? `You have ${team.length} people reporting to you. Showing the first ${LIST_CAP}.`
              : `You have ${team.length} ${team.length === 1 ? 'person' : 'people'} reporting to you.`;
          } catch {
            return `I couldn't load your team right now. Please try again in a moment.`;
          }
        },
      },
      {
        name: 'pendingApprovals',
        test: (ctx) =>
          /^(?:my |any |show |view |list |see )?(?:pending )?approvals?(?: pending| waiting| to do)?$/.test(
            ctx.msg,
          ) ||
          /^(?:what|anything|something|any requests?|requests?|leaves?) (?:is |are )?(?:waiting )?(?:for me )?to approve$/.test(
            ctx.msg,
          ) ||
          /^(?:pending|waiting) (?:for )?(?:my )?approvals?$/.test(ctx.msg) ||
          /^(?:do i have|have i got) (?:any )?(?:pending )?approvals?(?: pending)?$/.test(
            ctx.msg,
          ),
        handle: async (ctx) => {
          try {
            const items = await this.hrmsDbService.getApprovalBreakdown(
              ctx.employeeId,
            );
            const total = items.reduce((sum, i) => sum + i.count, 0);
            if (!total) {
              return `Nothing is waiting for your approval right now, ${ctx.name}.`;
            }
            this.draftService.pendingDataCard.set(ctx.employeeId, {
              title: 'Pending approvals',
              subtitle: `${total} waiting for you`,
              fields: items.map((i) => ({
                label: i.type,
                value: String(i.count),
              })),
            });
            if (items.some((i) => /leave/i.test(i.type))) {
              this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
                { label: 'Leave request details', send: 'pending leave approvals' },
              ]);
            }
            return `You have ${total} ${total === 1 ? 'approval' : 'approvals'} waiting, ${ctx.name}.`;
          } catch {
            return `I couldn't load your approvals right now. Please try again in a moment.`;
          }
        },
      },
      {
        name: 'pendingLeaveApprovals',
        test: (ctx) =>
          /^(?:my |show |view |list |see )?(?:pending )?leave approvals?(?: pending| waiting)?$/.test(
            ctx.msg,
          ) || /^pending approvals? leave$/.test(ctx.msg),
        handle: async (ctx) => {
          try {
            const pending = await this.hrmsDbService.getPendingLeaveApprovals(
              ctx.employeeId,
            );
            if (!pending.length) {
              return `Nothing is waiting for your approval right now, ${ctx.name}.`;
            }
            this.draftService.pendingListPreview.set(ctx.employeeId, {
              title: `Waiting for your approval (${pending.length})`,
              rows: pending.slice(0, LIST_CAP).map((p) => ({
                primary: `${p.employeeName} · ${p.leaveName}`,
                meta: `${p.fromDate} to ${p.toDate} · ${p.days} ${p.days === 1 ? 'day' : 'days'}`,
              })),
            });
            return pending.length > LIST_CAP
              ? `${pending.length} leave requests are waiting for you. Showing the first ${LIST_CAP}. Open the approvals screen to act on them.`
              : `${pending.length} leave ${pending.length === 1 ? 'request is' : 'requests are'} waiting for you. Open the approvals screen to approve or reject.`;
          } catch {
            return `I couldn't load your approvals right now. Please try again in a moment.`;
          }
        },
      },
      {
        name: 'onLeaveToday',
        test: (ctx) =>
          /^(?:who(?: s|s| is| are)? (?:on leave|off|out)(?: today)?|(?:employees|people|anyone|anybody|who) (?:on|is on|are on) leave(?: today)?|on leave today|(?:is )?(?:anyone|anybody) (?:on leave|off|out)(?: today)?)$/.test(
            ctx.msg,
          ),
        handle: async (ctx) => {
          const isPrivileged = ctx.role === 'admin' || ctx.role === 'hr';
          const companyId = Number(ctx.selfEmployee?.companyId);
          try {
            let people: Awaited<
              ReturnType<HrmsDbService['getEmployeesOnLeaveToday']>
            >;
            if (isPrivileged) {
              if (!Number.isInteger(companyId) || companyId <= 0) {
                return `I couldn't work out your company just now. Please try again.`;
              }
              people = await this.hrmsDbService.getEmployeesOnLeaveToday(
                companyId,
              );
            } else {
              const team = await this.hrmsDbService.getDirectReports(
                ctx.employeeId,
              );
              if (!team.length) {
                return `This is available to managers (for their team) and HR. You don't have anyone reporting to you.`;
              }
              if (!Number.isInteger(companyId) || companyId <= 0) {
                return `I couldn't work out your company just now. Please try again.`;
              }
              people = await this.hrmsDbService.getEmployeesOnLeaveToday(
                companyId,
                ctx.employeeId,
              );
            }
            if (!people.length) {
              return isPrivileged
                ? `Nobody is on approved leave today.`
                : `Nobody in your team is on approved leave today.`;
            }
            this.draftService.pendingListPreview.set(ctx.employeeId, {
              title: `On leave today (${people.length})`,
              rows: people.slice(0, LIST_CAP).map((p) => ({
                primary: p.name,
                meta: `${p.leaveName}${p.halfDay ? ` (${p.halfDay})` : ''} · till ${p.toDate}`,
              })),
            });
            return people.length > LIST_CAP
              ? `${people.length} people are on approved leave today. Showing the first ${LIST_CAP}.`
              : `${people.length} ${people.length === 1 ? 'person is' : 'people are'} on approved leave today.`;
          } catch {
            return `I couldn't check who is on leave right now. Please try again in a moment.`;
          }
        },
      },
      {
        name: 'nextHoliday',
        test: (ctx) =>
          mentionsHoliday(ctx.msg) &&
          /\b(next|upcoming|coming|nearest|closest)\b/.test(ctx.msg),
        handle: async (ctx) => {
          const today = istToday();
          const upcoming = this.relevantHolidays(ctx)
            .filter((h) => h.date >= today)
            .sort((a, b) => a.date.localeCompare(b.date));
          if (!upcoming.length) {
            this.notify(ctx.employeeId, 'info');
            return 'There are no upcoming holidays on the calendar right now.';
          }
          const next = upcoming[0];
          this.draftService.pendingDataCard.set(ctx.employeeId, {
            title: next.name,
            subtitle: describeDaysAway(daysBetween(today, next.date)),
            fields: [{ label: 'Date', value: formatHolidayDate(next.date) }],
          });
          this.draftService.pendingSuggestedActions.set(ctx.employeeId, [
            { label: 'All Holidays', send: 'holiday list' },
          ]);
          return `Your next holiday is ${next.name}.`;
        },
      },

      {
        name: 'holidaysByMonth',
        test: (ctx) =>
          mentionsHoliday(ctx.msg) &&
          monthFromMessage(ctx.msg, istToday()) !== null,
        handle: async (ctx) => {
          const wanted = monthFromMessage(ctx.msg, istToday());
          if (!wanted) return 'Which month would you like the holidays for?';
          const prefix = `${wanted.year}-${String(wanted.month).padStart(2, '0')}`;
          const label = `${MONTH_NAMES[wanted.month - 1]} ${wanted.year}`
            .replace(/^./, (c) => c.toUpperCase());
          const rows = this.relevantHolidays(ctx)
            .filter((h) => h.date.startsWith(prefix))
            .sort((a, b) => a.date.localeCompare(b.date));
          if (!rows.length) {
            this.notify(ctx.employeeId, 'info', [
              { label: 'All Holidays', send: 'holiday list' },
            ]);
            return `There are no holidays listed for ${label}.`;
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: `Holidays — ${label}`,
            rows: rows.map((h) => ({
              primary: h.name,
              meta: formatHolidayDate(h.date),
            })),
          });
          return rows.length === 1
            ? `There is 1 holiday in ${label}:`
            : `There are ${rows.length} holidays in ${label}:`;
        },
      },

      {
        name: 'howToChangePassword',
        test: (ctx) =>
          hasWord(ctx.msg, 'password') &&
          (hasWord(ctx.msg, 'change') ||
            hasWord(ctx.msg, 'update') ||
            hasWord(ctx.msg, 'modify')) &&
          !hasWord(ctx.msg, 'forgot') &&
          !hasWord(ctx.msg, 'forget') &&
          !hasWord(ctx.msg, 'reset') &&
          !/\blost\b/.test(ctx.msg),
        handle: async (ctx) => {
          this.draftService.pendingSteps.set(ctx.employeeId, {
            title: 'How to change your password',
            items: [
              'Click your name at the top right of the portal to open the profile menu.',
              'Choose "Change Password".',
              'Enter your current password, then your new password twice (New Password and Confirm New Password).',
              'Click "Change Password". Your new password must be different from the current one.',
            ],
            note: 'New password: at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character (@ $ ! % * ? &). You will be signed out afterwards and need to sign in with the new password. If you have forgotten your current password, sign out and use "Forgot password?" on the sign-in page.',
          });
          return `Here's how to change your password:`;
        },
      },

      {
        name: 'howToResetPassword',
        test: (ctx) =>
          hasWord(ctx.msg, 'password') &&
          (hasWord(ctx.msg, 'forgot') ||
            hasWord(ctx.msg, 'forget') ||
            hasWord(ctx.msg, 'reset') ||
            hasWord(ctx.msg, 'recover') ||
            /\blost\b/.test(ctx.msg)),
        handle: async (ctx) => {
          this.draftService.pendingSteps.set(ctx.employeeId, {
            title: 'How to reset a forgotten password',
            items: [
              'On the sign-in page, click "Forgot password?".',
              'Enter your registered email ID and choose Send OTP.',
              'Enter the 6-digit OTP from your email within 3 minutes. If it expires, use Resend OTP.',
              'Set a new password: at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character (@ $ ! % * ? &).',
            ],
            note: 'Never share your OTP with anyone. If you are already signed in and remember your current password, use "Change Password" from your profile menu (top right) instead.',
          });
          return `Here's how to reset a forgotten password:`;
        },
      },

      {
        name: 'whyLoggedOut',
        test: (ctx) =>
          (/\b(logged|signed|log|sign)\s*out\b/.test(ctx.msg) &&
            /\b(why|automatic|automatically|again|keeps?|suddenly)\b/.test(
              ctx.msg,
            )) ||
          /\bsession\b.*\b(expire|expired|timeout|time out|ended)\b/.test(
            ctx.msg,
          ),
        handle: async (ctx) => {
          this.draftService.pendingSteps.set(ctx.employeeId, {
            title: 'Why you get signed out',
            items: [
              'For security, a session lasts 30 minutes from the time you sign in.',
              'When it ends you are signed out automatically, even if you are busy.',
              'Sign in again to continue. Anything half-finished in the chat is cleared when a new session starts.',
            ],
          });
          return `Here's why you were signed out:`;
        },
      },

      {
        name: 'holidays',
        test: (ctx) =>
          mentionsHoliday(ctx.msg) ||
          ctx.msg.includes('vacation') ||
          /\boff\b/.test(ctx.msg) ||
          ctx.msg.includes('festive'),
        handle: async (ctx) => {
          const myState = ctx.ownOffice?.stateCode ?? null;
          const relevant = ctx.companyData.holidays.filter(
            (h) =>
              !h.stateCode || h.stateCode === 'ALL' || h.stateCode === myState,
          );
          if (!relevant.length) {
            this.notify(ctx.employeeId, 'info');
            return 'Company holidays are listed in the portal calendar. Contact HR for the full list.';
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Holidays',
            rows: relevant.map((h) => ({ primary: h.name, meta: h.date })),
          });
          return `Here are your upcoming holidays (${relevant.length}):`;
        },
      },
 
      {
        name: 'announcements',
        test: (ctx) =>
          ctx.msg.includes('announcement') ||
          ctx.msg.includes('news') ||
          ctx.msg.includes('latest news') ||
          ctx.msg.includes('update'),
        handle: async (ctx) => {
          if (!ctx.companyData.announcements.length) {
            this.notify(ctx.employeeId, 'info');
            return 'No announcements found. Check the portal for the latest updates.';
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Announcements',
            rows: ctx.companyData.announcements.map((a) => ({
              primary: a.title,
              meta: a.date,
            })),
          });
          return `Here are the latest announcements:`;
        },
      },
 
      {
        name: 'policy',
        test: (ctx) =>
          fuzzyContains(ctx.msg, 'policy') ||
          ctx.msg.includes('pto') ||
          ctx.msg.includes('procedure') ||
          ctx.msg.includes('leave type') ||
          ctx.msg.includes('types of leave'),
        handle: async (ctx) => {
          if (!ctx.leaveTypes.length) {
            this.notify(ctx.employeeId, 'info');
            return 'Leave policy details are available in the portal. Contact HR for the full list.';
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Leave types and policy',
            rows: ctx.leaveTypes.map((t) => ({
              primary: `${t.name} (${t.code})`,
              meta:
                t.annualQuota === null
                  ? 'As per policy'
                  : `${t.annualQuota} days/year`,
            })),
          });
          return `Here are the leave types and policy:`;
        },
      },
 
      {
        name: 'designation',
        test: (ctx) =>
          ctx.msg.includes('designation') ||
          ctx.msg.includes('job title') ||
          ctx.msg.includes('job titles') ||
          ctx.msg.includes('roles in company') ||
          ctx.msg.includes('positions'),
        handle: async (ctx) => {
          if (!ctx.designation.length) {
            this.notify(ctx.employeeId, 'info');
            return 'Designation information is available in the portal. Contact HR for details.';
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Company designations',
            rows: ctx.designation.map((d) => ({ primary: d })),
          });
          return `Here are all company designations:`;
        },
      },
 
      {
        name: 'companyInfo',
        test: (ctx) =>
          ctx.msg.includes('company name') ||
          ctx.msg.includes('about company') ||
          ctx.msg.includes('company info') ||
          ctx.msg.includes('company details') ||
          ctx.msg.includes('which company') ||
          ctx.msg.includes('company contact'),
        handle: async (ctx) => {
          if (!ctx.companyInfo) {
            this.notify(ctx.employeeId, 'info');
            return 'Company information is available in the portal.';
          }
          const c = ctx.companyInfo;
          this.draftService.pendingDataCard.set(ctx.employeeId, {
            title: c.name,
            subtitle: c.code || undefined,
            fields: [
              ...(c.contactPerson
                ? [{ label: 'Contact', value: c.contactPerson }]
                : []),
              ...(c.contactEmail
                ? [{ label: 'Email', value: c.contactEmail }]
                : []),
            ],
          });
          return `Company details:`;
        },
      },
 
      {
        name: 'department',
        test: (ctx) => ctx.msg.includes('department'),
        handle: async (ctx) => {
          if (ctx.role !== 'admin' && ctx.role !== 'hr') {
            this.notify(ctx.employeeId, 'danger', [
              { label: 'My Details', send: 'my details' },
            ]);
            return `Access denied: the full department list is only available to HR/Admin.`;
          }
          if (!ctx.departments.length) {
            this.notify(ctx.employeeId, 'info');
            return 'Department information is available in the portal. Contact HR for details.';
          }
          this.draftService.pendingListPreview.set(ctx.employeeId, {
            title: 'Company departments',
            rows: ctx.departments.map((d) => ({ primary: d })),
          });
          return `Here are all company departments:`;
        },
      },
    ];
  }
}
