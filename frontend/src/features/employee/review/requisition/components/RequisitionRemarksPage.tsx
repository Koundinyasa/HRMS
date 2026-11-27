import { useState } from "react";
import { createPortal } from "react-dom";
import type { Requisition } from "../types/requisition.types";

interface RequisitionRemarksPageProps {
  requisitions: Requisition[];
  onBack: () => void;
  onSubmit: (remarks: Record<string, string>) => void | Promise<void>;
}

export default function RequisitionRemarksPage({
  requisitions,
  onBack,
  onSubmit,
}: RequisitionRemarksPageProps) {
  const requisition = requisitions[0];

  const [remarks, setRemarks] = useState("");

  const submitRemarks = () => {
    const trimmedRemarks = remarks.trim();
    if (!trimmedRemarks) return;

    void onSubmit(
      requisitions.reduce<Record<string, string>>((allRemarks, item) => {
        allRemarks[item.id] = trimmedRemarks;
        return allRemarks;
      }, {}),
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-leave-title"
        className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-xl bg-white shadow-2xl"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between bg-white px-4 pb-2 pt-4 sm:px-6 sm:pt-6">
          <div>
            <h2
              id="reject-leave-title"
              className="text-lg font-semibold text-slate-900 font-[Urbanist]"
            >
              Reject Leave
            </h2>
            <p className="mt-1 text-sm text-slate-600 font-[Urbanist]">
              Please review the leave details before rejecting this leave.
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            aria-label="Close rejection dialog"
            className="text-2xl leading-none text-slate-900 hover:text-slate-500 font-[Urbanist]"
          >
            &times;
          </button>
        </div>

        <div className="px-4 sm:px-6">
        {requisitions.length === 1 ? (
          <div className="mt-2 grid gap-3 sm:mt-3 sm:grid-cols-2 sm:gap-4">
            <div>
              <p className="mb-1 text-sm font-medium text-slate-800 font-[Urbanist]">
                Employee Name
              </p>
              <div className="rounded-md border border-slate-900/80 bg-slate-50 px-3 py-2 text-sm text-slate-800 sm:py-3">
                {requisition.employeeName}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-slate-800 font-[Urbanist]">
                Leave Type
              </p>
              <div className="rounded-md border border-slate-900/80 bg-slate-50 px-3 py-2 text-sm text-slate-800 sm:py-3">
                {requisition.leaveName}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-slate-800 font-[Urbanist]">
                From Date
              </p>
              <div className="rounded-md border border-slate-900/80 bg-slate-50 px-3 py-2 text-sm text-slate-800 sm:py-3">
                {requisition.date}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-slate-800 font-[Urbanist]">
                To Date
              </p>
              <div className="rounded-md border border-slate-900/80 bg-slate-50 px-3 py-2 text-sm text-slate-800 sm:py-3">
                {requisition.toDate || requisition.date}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-2 max-h-44 overflow-y-auto rounded-md border border-slate-200 sm:mt-3">
            {requisitions.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-x-3 border-b border-slate-100 px-3 py-2 text-sm last:border-b-0 sm:grid-cols-[auto_1fr]"
              >
                <span className="font-medium text-slate-800 font-[Urbanist]">
                  {item.employeeName}
                </span>
                <span className="text-slate-600 font-[Urbanist] sm:text-right">
                  {item.leaveName} · {item.date} – {item.toDate || item.date}
                </span>
              </div>
            ))}
          </div>
        )}

        <label
          htmlFor="rejection-remarks"
          className="mt-5 block text-sm font-medium text-slate-800 font-[Urbanist]"
        >
          Remarks <span className="text-red-600">*</span>
        </label>
        <textarea
          id="rejection-remarks"
          required
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          rows={5}
          placeholder="Enter your reason for rejecting..."
          className="mt-1 w-full resize-none rounded-md border border-slate-900/80 px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 sm:py-3"
        />
        </div>

        <div className="sticky bottom-0 mx-4 mt-4 flex justify-end gap-2 border-t border-slate-300 bg-white pb-4 pt-3 sm:mx-6 sm:mt-6 sm:pb-6 sm:pt-5">
          <button
            type="button"
            onClick={onBack}
            className="rounded-md border border-black px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 font-[Urbanist]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={submitRemarks}
            disabled={!remarks.trim()}
            className="rounded-md bg-violet-400 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 font-[Urbanist]"
          >
            Submit
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
