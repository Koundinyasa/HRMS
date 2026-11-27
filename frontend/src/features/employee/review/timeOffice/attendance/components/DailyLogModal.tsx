import {
  CalendarClock,
  Plane,
  CalendarCheck2,
  Plus,
  Fingerprint,
  X,
  Clock,
  Timer,
  MapPin,
  Camera,
  Pencil,
} from "lucide-react";

// =========================================================
// TYPES
// =========================================================

export interface PunchLogEntry {
  type: "In" | "Out";
  time: string;
  entryType?: string;
  location?: string;
  hasSelfie?: boolean;
}

export interface DailyLogModalProps {
  open: boolean;
  onClose: () => void;

  employeeName: string;
  employeeId: string;
  date: string;
  status: string;

  firstHalfStatus?: string;
  secondHalfStatus?: string;

  lateIn?: string;
  earlyOut?: string;
  totalHours?: string;
  overtime?: string;

  permissions?: string[];

  // API punch data
  punches?: PunchLogEntry[];

  // API loading
  punchesLoading?: boolean;
  detailsLoading?: boolean;
  detailsError?: string | null;

  onCorrectStatus?: () => void;
  onApplyLeave?: () => void;
  onAssignShift?: () => void;
  onAddPermission?: () => void;
  onAddPunch?: () => void;
  onEditPunch?: (
    index: number,
  ) => void;
}

// =========================================================
// DAILY LOG MODAL
// =========================================================

export default function DailyLogModal({
  open,
  onClose,

  employeeName,
  employeeId,
  date,
  status,

  firstHalfStatus = status,
  secondHalfStatus = status,

  lateIn = "00:00",
  earlyOut = "00:00",
  totalHours = "00:00",
  overtime = "00:00",

  permissions = [],

  // IMPORTANT:
  // These now come from API
  punches = [],

  punchesLoading = false,
  detailsLoading = false,
  detailsError = null,

  onCorrectStatus,
  onApplyLeave,
  onAssignShift,
  onAddPermission,
  onAddPunch,
  onEditPunch,
}: DailyLogModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="
        fixed
        inset-0
        z-[99999]
        flex
        items-center
        justify-center
        bg-black/50
        p-4
       font-[Urbanist]"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      {/* =====================================================
          MODAL
      ===================================================== */}

      <div
        className="
          relative
          flex
          max-h-[90vh]
          w-full
          max-w-[1225px]
          flex-col
          overflow-hidden
          rounded-xl
          bg-white
          shadow-2xl
         font-[Urbanist]"
        onMouseDown={(event) => {
          event.stopPropagation();
        }}
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="flex shrink-0 items-center justify-between border-b border-black px-6 py-4 font-[Urbanist]">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 font-[Urbanist]">
              Daily Log of{" "}
              {employeeName || "-"}{" "}
              on {date}
            </h2>

            {employeeId && (
              <p className="mt-0.5 text-xs text-slate-400 font-[Urbanist]">
                Employee ID:{" "}
                {employeeId}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-[Urbanist]"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* =====================================================
            BODY
        ===================================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 font-[Urbanist]">
          {detailsLoading && (
            <p className="mb-3 text-sm text-slate-500" role="status">
              Loading attendance details...
            </p>
          )}
          {detailsError && (
            <p className="mb-3 text-sm text-red-600" role="alert">
              {detailsError}
            </p>
          )}

          {/* =================================================
              ACTION BUTTONS
          ================================================= */}

          <div className="mb-4 flex flex-wrap gap-3 font-[Urbanist]">

            <button
              type="button"
              onClick={
                onCorrectStatus
              }
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 font-[Urbanist]"
            >
              <CalendarClock
                size={16}
              />

              Correct Status
            </button>

            <button
              type="button"
              onClick={
                onApplyLeave
              }
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 font-[Urbanist]"
            >
              <Plane size={16} />

              Apply Leave
            </button>

            <button
              type="button"
              onClick={
                onAssignShift
              }
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 font-[Urbanist]"
            >
              <CalendarCheck2
                size={16}
              />

              Assign Shift
            </button>

            <button
              type="button"
              onClick={
                onAddPermission
              }
              className="ml-auto inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 font-[Urbanist]"
            >
              <Plus size={16} />

              Permission
            </button>

            <button
              type="button"
              onClick={onAddPunch}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 font-[Urbanist]"
            >
              <Fingerprint
                size={16}
              />

              Punch
            </button>
          </div>

          {/* =================================================
              FH / SH
          ================================================= */}

          <div className="mb-4 flex gap-2 font-[Urbanist]">

            <span className="rounded-md border border-black bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 font-[Urbanist]">
              FH:{" "}
              {firstHalfStatus ||
                "-"}
            </span>

            <span className="rounded-md border border-black bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 font-[Urbanist]">
              SH:{" "}
              {secondHalfStatus ||
                "-"}
            </span>
          </div>

          {/* =================================================
              MAIN CONTENT
          ================================================= */}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[395px_minmax(0,1fr)] font-[Urbanist]">

            {/* ===============================================
                LEFT SIDE
            =============================================== */}

            <div>

              {/* =============================================
                  STAT BOXES
              ============================================= */}

              <div className="grid grid-cols-2 gap-3 font-[Urbanist]">

                {/* Late In */}

                <div className="flex items-center justify-between rounded-lg border border-black px-4 py-3 shadow-sm font-[Urbanist]">
                  <div>
                    <div className="text-sm font-semibold text-red-500 font-[Urbanist]">
                      {lateIn}
                    </div>

                    <div className="text-xs text-slate-500 font-[Urbanist]">
                      Late In
                    </div>
                  </div>

                  <Clock
                    size={18}
                    className="text-red-400 font-[Urbanist]"
                  />
                </div>

                {/* Early Out */}

                <div className="flex items-center justify-between rounded-lg border border-black px-4 py-3 shadow-sm font-[Urbanist]">
                  <div>
                    <div className="text-sm font-semibold text-red-500 font-[Urbanist]">
                      {earlyOut}
                    </div>

                    <div className="text-xs text-slate-500 font-[Urbanist]">
                      Early Out
                    </div>
                  </div>

                  <Clock
                    size={18}
                    className="text-red-400 font-[Urbanist]"
                  />
                </div>

                {/* Total Hours */}

                <div className="flex items-center justify-between rounded-lg border border-black px-4 py-3 shadow-sm font-[Urbanist]">
                  <div>
                    <div className="text-sm font-semibold text-blue-600 font-[Urbanist]">
                      {totalHours}
                    </div>

                    <div className="text-xs text-slate-500 font-[Urbanist]">
                      Total Hours
                    </div>
                  </div>

                  <Clock
                    size={18}
                    className="text-blue-500 font-[Urbanist]"
                  />
                </div>

                {/* OT */}

                <div className="flex items-center justify-between rounded-lg border border-black px-4 py-3 shadow-sm font-[Urbanist]">
                  <div>
                    <div className="text-sm font-semibold text-blue-600 font-[Urbanist]">
                      {overtime}
                    </div>

                    <div className="text-xs text-slate-500 font-[Urbanist]">
                      OT
                    </div>
                  </div>

                  <Timer
                    size={18}
                    className="text-blue-500 font-[Urbanist]"
                  />
                </div>
              </div>

              {/* =============================================
                  PERMISSIONS
              ============================================= */}

              <div className="mt-3 rounded-lg border border-black px-4 py-3 shadow-sm font-[Urbanist]">

                <div className="mb-1 text-sm font-semibold text-slate-700 font-[Urbanist]">
                  Permissions
                </div>

                {permissions.length ===
                0 ? (
                  <button
                    type="button"
                    onClick={
                      onAddPermission
                    }
                    className="text-sm text-blue-600 hover:underline font-[Urbanist]"
                  >
                    Permissions Not Found
                  </button>
                ) : (
                  <ul className="list-disc pl-5 text-sm text-slate-600 font-[Urbanist]">
                    {permissions.map(
                      (
                        permission,
                        index,
                      ) => (
                        <li
                          key={index}
                        >
                          {
                            permission
                          }
                        </li>
                      ),
                    )}
                  </ul>
                )}
              </div>
            </div>

            {/* ===============================================
                RIGHT SIDE - PUNCH TABLE
            =============================================== */}

            <div className="overflow-hidden rounded-lg border border-black font-[Urbanist]">

              <table className="w-full table-fixed border-collapse text-sm font-[Urbanist]">

                {/* TABLE HEADER */}

                <thead className="bg-blue-100 font-[Urbanist]">

                  <tr>

                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-600 font-[Urbanist]">
                      Punch Type
                    </th>

                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-600 font-[Urbanist]">
                      Punch Time
                    </th>

                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-600 font-[Urbanist]">
                      Entry Type
                    </th>

                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-600 font-[Urbanist]">
                      Location
                    </th>

                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-600 font-[Urbanist]">
                      Selfie
                    </th>

                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-600 font-[Urbanist]">
                      Action
                    </th>

                  </tr>

                </thead>

                {/* TABLE BODY */}

                <tbody>

                  {/* LOADING */}

                  {punchesLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-sm text-slate-400 font-[Urbanist]"
                      >
                        Loading punches...
                      </td>
                    </tr>
                  ) : punches.length ===
                    0 ? (

                    /* NO DATA */

                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-sm text-slate-400 font-[Urbanist]"
                      >
                        No punches recorded
                        for this day.
                      </td>
                    </tr>

                  ) : (

                    /* API DATA */

                    punches.map(
                      (
                        punch,
                        index,
                      ) => (
                        <tr
                          key={`${punch.time}-${index}`}
                          className="border-t border-black odd:bg-white even:bg-slate-50 font-[Urbanist]"
                        >

                          {/* Punch Type */}

                          <td
                            className={`px-3 py-3 font-medium ${
                              punch.type ===
                              "In"
                                ? "text-green-600"
                                : "text-red-500"
                            }`}
                          >
                            {punch.type}
                          </td>

                          {/* Punch Time */}

                          <td className="px-3 py-3 text-slate-600 font-[Urbanist]">
                            {punch.time}
                          </td>

                          {/* Entry Type */}

                          <td className="px-3 py-3 text-slate-600 font-[Urbanist]">
                            {punch.entryType ||
                              "-"}
                          </td>

                          {/* Location */}

                          <td className="px-3 py-3 text-slate-500 font-[Urbanist]">

                            {punch.location ? (
                              <MapPin
                                size={16}
                                className="text-slate-500 font-[Urbanist]"
                              />
                            ) : (
                              "-"
                            )}

                          </td>

                          {/* Selfie */}

                          <td className="px-3 py-3 text-slate-500 font-[Urbanist]">

                            {punch.hasSelfie ? (
                              <Camera
                                size={16}
                              />
                            ) : (
                              "-"
                            )}

                          </td>

                          {/* Action */}

                          <td className="px-3 py-3 font-[Urbanist]">

                            <button
                              type="button"
                              onClick={() =>
                                onEditPunch?.(
                                  index,
                                )
                              }
                              className="text-blue-500 transition hover:text-blue-700 font-[Urbanist]"
                              aria-label="Edit punch"
                            >
                              <Pencil
                                size={16}
                              />
                            </button>

                          </td>

                        </tr>
                      ),
                    )
                  )}

                </tbody>

              </table>
            </div>
          </div>
        </div>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <div className="flex shrink-0 justify-end border-t border-black px-6 py-4 font-[Urbanist]">

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-md border border-black px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 font-[Urbanist]"
          >
            <X size={16} />

            Cancel
          </button>

        </div>
      </div>
    </div>
  );
}