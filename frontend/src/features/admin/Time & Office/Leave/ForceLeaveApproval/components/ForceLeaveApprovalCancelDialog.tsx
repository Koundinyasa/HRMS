import { Button } from "@/components/ui/button";
import { useState } from "react";
import { createPortal } from "react-dom";
import { X as XIcon } from "lucide-react";
import { toast } from "react-toastify";
import type { ForceLeaveApprovalCancelDialogProps } from "../types/forceapproval.types";
import { useCancelApprovedForceLeaveApprovals } from "../hooks/useForceLeaveApprovalApi";

const getResponseDetails = (response: unknown) => {
  const record =
    response && typeof response === "object" && !Array.isArray(response)
      ? response as Record<string, unknown>
      : undefined;
  const rows = Array.isArray(response)
    ? response
    : Array.isArray(record?.data)
      ? record.data
      : [];
  const firstRow =
    rows[0] && typeof rows[0] === "object"
      ? rows[0] as Record<string, unknown>
      : undefined;
  const message = firstRow?.Message ?? firstRow?.message ?? record?.message;
  const statusCode = Number(firstRow?.StatusCode ?? firstRow?.statusCode);

  return {
    message: typeof message === "string" ? message : undefined,
    failed: record?.success === false || firstRow?.success === false ||
      (Number.isFinite(statusCode) && statusCode >= 400),
  };
};

export default function ForceLeaveApprovalCancelDialog({
  rows,
  onClose,
  onCancelled,
  onSubmittingChange,
}: ForceLeaveApprovalCancelDialogProps) {
  const [cancelApprovedLeaves] = useCancelApprovedForceLeaveApprovals();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!rows.length) return;

    setError("");
    setIsSubmitting(true);
    onSubmittingChange(true);
    try {
      const request = {
        leaveApplicationIds: rows.map((row) => row.id),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      };
      const response = await cancelApprovedLeaves(request).unwrap();
      const result = getResponseDetails(response);

      if (result.failed) {
        const message = result.message || "Failed to cancel approved leave.";
        toast.error(message);
        setError(message);
        return;
      }

      toast.success(result.message || "Approved leave cancelled successfully.");
      onCancelled();
      onClose();
    } catch (submitError) {
      console.error("Failed to cancel approved leave applications:", submitError);
      const serverMessage = (submitError as { data?: { message?: string | string[] } })
        ?.data?.message;
      const message =
        (Array.isArray(serverMessage) ? serverMessage[0] : serverMessage) ||
        "Unable to cancel the selected leave. Please try again.";
      toast.error(message);
      setError(message);
    } finally {
      setIsSubmitting(false);
      onSubmittingChange(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="force-cancel-leave-title"
        className="max-h-[calc(100vh-2rem)] w-full max-w-[640px] overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="force-cancel-leave-title" className="text-lg font-semibold text-slate-900">Cancel Approved Leave</h2>
            <p className="mt-1 text-sm text-slate-600">Confirm the approved leave applications to cancel.</p>
          </div>
          <Button variant="ghost" type="button" onClick={onClose} disabled={isSubmitting} aria-label="Close cancellation dialog" className="text-slate-900 hover:text-slate-500 disabled:opacity-50">
            <XIcon size={20} />
          </Button>
        </div>

        <div className="mt-5 max-h-44 overflow-y-auto rounded-md border border-slate-200">
          {rows.map((row) => (
            <div key={row.id} className="grid grid-cols-[auto_1fr] gap-x-3 border-b border-slate-100 px-3 py-2 text-sm last:border-b-0">
              <span className="font-medium text-slate-800">{row.employeeName}</span>
              <span className="text-right text-slate-600">{row.leaveName} · {row.fromDate} – {row.toDate} · ID {row.id}</span>
            </div>
          ))}
        </div>

        <label htmlFor="force-cancellation-reason" className="mt-5 block text-sm font-medium text-slate-800">
          Reason <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="force-cancellation-reason"
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setError("");
          }}
          disabled={isSubmitting}
          maxLength={500}
          rows={4}
          placeholder="Enter a reason for cancellation..."
          className="mt-1 w-full resize-none rounded-md border border-slate-900/80 px-3 py-3 text-sm text-slate-700 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-100"
        />

        {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex justify-end gap-2 border-t border-slate-400 pt-5">
          <Button variant="ghost" type="button" onClick={onClose} disabled={isSubmitting} className="rounded-md border border-slate-900 px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:opacity-50">Close</Button>
          <Button variant="ghost" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting || !rows.length} className="rounded-md bg-red-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50">
            {isSubmitting ? "Cancelling..." : "Confirm Cancellation"}
          </Button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
