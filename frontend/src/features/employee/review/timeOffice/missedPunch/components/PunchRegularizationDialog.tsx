import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  useGetPunchProcessEmployeePunchDetailsQuery,
  useGetPunchProcessPunchTypesQuery,
  useManualPunchRegularizationMutation,
} from "@/features/admin/Time & Office/TimeOffice/api/timeofficeApi";
import type { ProcessDrilldownRow } from "@/features/admin/Time & Office/TimeOffice/types/timeoffice.types";
import type { MissedPunchEmployee } from "../types/missedPunch.types";

interface PunchRegularizationDialogProps {
  employee: MissedPunchEmployee;
  onClose: () => void;
  onSaved: () => void;
}

const formatDate = (value: string) => {
  const dateOnly = value.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly);
  if (!match) return value;

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).replace(/ /g, "/");
};

export default function PunchRegularizationDialog({
  employee,
  onClose,
  onSaved,
}: PunchRegularizationDialogProps) {
  const [punchType, setPunchType] = useState("");
  const [time, setTime] = useState("");
  const [remarks, setRemarks] = useState("");
  const timeBlurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const {
    data: punches = [],
    isLoading: isPunchesLoading,
    isError: isPunchesError,
    refetch: refetchPunches,
  } = useGetPunchProcessEmployeePunchDetailsQuery({
    employeeId: employee.employeeId,
    date: employee.punchDate.slice(0, 10),
  }, {
    refetchOnMountOrArgChange: true,
  });
  const {
    data: punchTypes = [],
    isLoading: isPunchTypesLoading,
    isError: isPunchTypesError,
    refetch: refetchPunchTypes,
  } = useGetPunchProcessPunchTypesQuery();
  const [submitRegularization, { isLoading: isSubmitting }] =
    useManualPunchRegularizationMutation();
  const date = formatDate(employee.punchDate);

  const handleSubmit = async () => {
    if (!punchType || !time) return;

    try {
      await submitRegularization({
        employeeId: employee.employeeId,
        punchTimestamp: `${employee.punchDate.slice(0, 10)}T${time}:00`,
        punchType: Number(punchType),
      }).unwrap();
      await refetchPunches();
      toast.success("Punch regularization submitted successfully.");
      onSaved();
      onClose();
    } catch (error) {
      const data =
        error && typeof error === "object" && "data" in error
          ? error.data
          : undefined;
      const responseMessage =
        data && typeof data === "object"
          ? ("message" in data ? data.message : undefined) ??
            ("Message" in data ? data.Message : undefined)
          : undefined;
      const message =
        typeof responseMessage === "string" && responseMessage.trim()
          ? responseMessage
          : "Unable to submit punch regularization. Please try again.";
      toast.error(message);
    }
  };

  const getPunchValue = (punch: ProcessDrilldownRow, ...candidates: string[]) => {
    const key = Object.keys(punch).find((field) =>
      candidates.some((candidate) => field.toLowerCase() === candidate.toLowerCase()),
    );
    return key ? String(punch[key] ?? "") : "";
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-[960px]"
      >
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
          <DialogTitle className="text-base font-semibold text-slate-800">
            Punch Regularization
            <span className="ml-2 font-medium text-sky-500">
              ({employee.employeeName || employee.employeeId} - {date})
            </span>
          </DialogTitle>
        </div>

        <div className="grid min-h-[280px] md:grid-cols-2">
          <section className="border-b border-slate-200 p-5 md:border-b-0 md:border-r">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">Punches</h3>
            <div className="space-y-3">
              {isPunchesLoading ? (
                <p className="flex items-center justify-center gap-2 rounded-lg bg-slate-50 px-3 py-6 text-sm text-slate-500">
                  <Loader2 size={15} className="animate-spin" />
                  Loading punch details...
                </p>
              ) : isPunchesError ? (
                <div className="rounded-lg bg-red-50 px-3 py-4 text-sm text-red-600">
                  Unable to load punch details.
                  <button type="button" onClick={() => void refetchPunches()} className="ml-1 underline">
                    Retry
                  </button>
                </div>
              ) : punches.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
                  No punches found for this employee and date.
                </p>
              ) : (
                punches.map((punch, index) => {
                  const rawPunchType = getPunchValue(punch, "PunchType", "Type");
                  const punchTypeName =
                    punchTypes.find((option) => String(option.id) === rawPunchType)?.name ??
                    rawPunchType;
                  const direction = (
                    getPunchValue(punch, "Direction", "PunchDirection") ||
                    punchTypeName
                  ).trim();
                  const directionLabel = direction || "Punch";
                  const isInPunch = /\bin\b/i.test(direction);
                  const isOutPunch = /\bout\b/i.test(direction);
                  const status = getPunchValue(
                    punch,
                    "ApprovalStatus",
                    "PunchStatus",
                    "Status",
                  ).trim();
                  const statusClass = /approv/i.test(status)
                    ? "bg-emerald-500 text-white"
                    : /reject|fail/i.test(status)
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-700";

                  return (
                    <div
                      key={getPunchValue(punch, "PunchID", "PunchId", "ID") || index}
                      className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-100 bg-white px-3 py-2.5"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-sky-500">
                        {directionLabel}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-3 w-3 shrink-0 rounded-full ${
                          isInPunch
                            ? "bg-emerald-500"
                            : isOutPunch
                              ? "bg-red-500"
                              : "bg-slate-300"
                        }`}
                      />
                      <span className="shrink-0 text-sm font-medium text-slate-600">
                        {getPunchValue(punch, "PunchTimestamp", "PunchTime", "OriginalTime", "CorrectedTime", "Time") || "—"}
                      </span>
                      {status && (
                        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusClass}`}>
                          {status}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="flex flex-col gap-4 p-5">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
              <span>
                Punch Type<span className="text-red-500">*</span>
              </span>
              <select
                value={punchType}
                onChange={(event) => setPunchType(event.target.value)}
                disabled={isPunchTypesLoading || isPunchTypesError}
                className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              >
                <option value="">Select Punch Type</option>
                {punchTypes.map((option) => (
                  <option key={option.id} value={String(option.id)}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
              <span>
                Time<span className="text-red-500">*</span>
              </span>
              <input
                type="time"
                value={time}
                onChange={(event) => {
                  setTime(event.target.value);
                  if (timeBlurTimer.current) clearTimeout(timeBlurTimer.current);
                  const input = event.currentTarget;
                  timeBlurTimer.current = setTimeout(() => input.blur(), 700);
                }}
                className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
              Remarks
              <textarea
                rows={3}
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                placeholder="Enter remarks"
                className="resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>

            {isPunchTypesLoading && (
              <p className="text-sm text-slate-500">Loading punch types...</p>
            )}
            {isPunchTypesError && (
              <p className="text-sm text-red-600">
                Unable to load punch types.
                <button type="button" onClick={() => void refetchPunchTypes()} className="ml-1 underline">
                  Retry
                </button>
              </p>
            )}
          </section>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isSubmitting || isPunchTypesLoading || isPunchTypesError || !punchType || !time}
            onClick={() => void handleSubmit()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500 px-5 text-sm font-semibold text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
