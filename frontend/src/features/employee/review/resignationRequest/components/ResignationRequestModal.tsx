import { useState } from "react";

import type { ResignationRequest } from "../types/resignationRequest.types";

interface ResignationRequestModalProps {
  request?: ResignationRequest;
  requestCount: number;
  action: "approve" | "reject";
  onClose: () => void;
  onConfirm: (remarks?: string) => void;
  loading?: boolean;
}

const ResignationRequestModal = ({
  request,
  requestCount,
  action,
  onClose,
  onConfirm,
  loading = false,
}: ResignationRequestModalProps) => {
  const [remarks, setRemarks] = useState("");

  const isApprove = action === "approve";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-[#0b315d]">
            {isApprove ? "Approve Resignation" : "Reject Resignation"}{" "}
            {requestCount === 1 ? "Request" : "Requests"}
          </h2>
        </div>

        <div className="space-y-4 p-6">
          {request ? (
            <div>
              <p className="text-sm text-slate-500">Employee</p>
              <p className="font-medium text-slate-700">
                {request.employeeName}
              </p>
            </div>
          ) : (
            <div>
              <p className="font-medium text-slate-700">
                {requestCount} resignation{" "}
                {requestCount === 1 ? "request" : "requests"} selected
              </p>
            </div>
          )}

          {!isApprove && (
            <div>
              <label
                htmlFor="remarks"
                className="mb-2 block text-sm font-medium text-slate-600"
              >
                Remarks <span className="text-red-500">*</span>
              </label>

              <textarea
                id="remarks"
                required
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                rows={4}
                placeholder="Enter your reason for rejecting..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}

          <p className="text-sm text-slate-500">
            Are you sure you want to{" "}
            <span className="font-medium">
              {isApprove ? "approve" : "reject"}
            </span>{" "}
            {requestCount === 1
              ? "this resignation request?"
              : `these ${requestCount} resignation requests?`}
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
            disabled={loading || (!isApprove && !remarks.trim())}
            className={`rounded-md px-5 py-2 text-sm font-medium text-white ${
              isApprove
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-red-500 hover:bg-red-600"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {loading
              ? "Processing..."
              : isApprove
                ? "Approve"
                : requestCount === 1
                  ? "Reject"
                  : `Reject ${requestCount} Requests`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResignationRequestModal;
