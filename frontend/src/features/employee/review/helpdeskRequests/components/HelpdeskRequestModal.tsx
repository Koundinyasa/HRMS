import { useState } from "react";

import type {
  HelpdeskRequest,
} from "../types/helpdeskRequests.types";

interface HelpdeskRequestModalProps {
  request?: HelpdeskRequest;
  requestCount: number;
  action: "approve" | "reject";
  onClose: () => void;
  onConfirm: (remarks: string) => void;
  loading?: boolean;
}

const HelpdeskRequestModal = ({
  request,
  requestCount,
  action,
  onClose,
  onConfirm,
  loading = false,
}: HelpdeskRequestModalProps) => {
  const [remarks, setRemarks] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-[#0b315d]">
            {action === "approve" ? "Approve" : "Reject"} Helpdesk{" "}
            {requestCount === 1 ? "Request" : "Requests"}
          </h2>
        </div>

        <div className="space-y-4 p-6">
          {request ? (
            <>
              <div>
                <p className="text-sm text-slate-500">Employee</p>
                <p className="font-medium text-slate-700">
                  {request.employeeName}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Request</p>
                <p className="font-medium text-slate-700">
                  {request.subject}
                </p>
              </div>
            </>
          ) : (
            <p className="font-medium text-slate-700">
              {requestCount} helpdesk{" "}
              {requestCount === 1 ? "ticket" : "tickets"} selected
            </p>
          )}

          <div>
            <label
              htmlFor="helpdesk-remarks"
              className="mb-2 block text-sm font-medium text-slate-600"
            >
              Remarks
              <span className="text-red-500"> *</span>
            </label>

            <textarea
              id="helpdesk-remarks"
              required
              value={remarks}
              onChange={(event) =>
                setRemarks(event.target.value)
              }
              rows={4}
              placeholder={
                action === "reject"
                  ? "Enter your reason for rejecting..."
                  : "Enter approval remarks..."
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <p className="text-sm text-slate-500">
            Are you sure you want to {action}{" "}
            {requestCount === 1
              ? "this helpdesk request?"
              : `these ${requestCount} helpdesk requests?`}
          </p>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-md border border-slate-300 px-5 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => onConfirm(remarks)}
            disabled={loading || !remarks.trim()}
            className={`rounded-md px-5 py-2 text-sm font-medium text-white disabled:opacity-50 ${
              action === "approve"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {loading
              ? "Processing..."
              : action === "approve"
                ? requestCount === 1
                  ? "Approve Request"
                  : "Approve Tickets"
                : requestCount === 1
                  ? "Reject Request"
                  : "Reject Tickets"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpdeskRequestModal;
