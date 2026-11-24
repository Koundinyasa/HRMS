import { useState } from "react";
import type { PolicySummary, ShiftSummary } from "../types/timeoffice.types";
import UnavailableHoverCard from "./UnavailableHoverCard";

export function PoliciesShiftsPanel({
  policies,
  shifts,
}: {
  policies: PolicySummary[];
  shifts: ShiftSummary[];
}) {
  const [tab, setTab] = useState<"policies" | "shifts">("policies");
  const [showAll, setShowAll] = useState(false);
  const activeCount = tab === "policies" ? policies.length : shifts.length;

  return (
    <div className="relative bg-white rounded-xl border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.12)] p-4 flex h-full max-h-[348px] min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {(["policies", "shifts"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setShowAll(false);
              }}
              className={`text-sm font-medium capitalize pb-1 border-b-2 transition-colors ${
                tab === key ? "border-sky-600 text-sky-600" : "border-transparent text-slate-500"
              }`}
            >
              {key}
            </button>
          ))}
        </div>
        {activeCount > 6 && (
          <button
            type="button"
            onClick={() => setShowAll((current) => !current)}
            aria-expanded={showAll}
            className="text-xs font-medium text-sky-600 hover:underline"
          >
            {showAll ? "See Less" : "See All"}
          </button>
        )}
      </div>

      <div className={`min-h-0 flex-1 pr-2 ${showAll ? "punch-scroll-container h-[200px] flex-none overflow-y-scroll" : "overflow-hidden"}`}>
        <div className={`flex flex-col ${showAll ? "gap-2" : "min-h-full justify-evenly gap-1"}`}>
        {tab === "policies" &&
          (showAll ? policies : policies.slice(0, 6)).map((policy) => (
            <div key={policy.name} className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-slate-800">{policy.name}</p>
                {policy.effectiveFrom && (
                  <p className="text-xs text-slate-500">{policy.effectiveFrom}</p>
                )}
              </div>
              {policy.updatedAgo && (
                <span className="text-xs text-slate-400 whitespace-nowrap">{policy.updatedAgo}</span>
              )}
            </div>
          ))}

        {tab === "shifts" &&
          (showAll ? shifts : shifts.slice(0, 6)).map((shift) => (
            <div key={shift.name} className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-800">{shift.name}</p>
              <span className="text-xs text-slate-500">{shift.timing}</span>
            </div>
          ))}

        {((tab === "policies" && policies.length === 0) || (tab === "shifts" && shifts.length === 0)) && (
          <p className="flex flex-1 items-center justify-center py-6 text-sm text-slate-400">No data found</p>
        )}
        </div>
      </div>
    </div>
  );
}

export function PendingRequestsCard({
  requests,
  monthLabel,
}: {
  requests: { id: string; label: string }[];
  monthLabel: string;
}) {
  return (
    <UnavailableHoverCard>
      <div className="flex h-full min-h-[200px] flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-400">Pending Requests</h3>
          <span className="text-xs font-medium text-slate-400">{monthLabel}</span>
        </div>

        {requests.length === 0 ? (
          <p className="flex-1 flex items-center justify-center text-lg font-semibold text-slate-200">
            No data found
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {requests.map((request) => (
              <li key={request.id} className="text-sm text-slate-400">{request.label}</li>
            ))}
          </ul>
        )}
      </div>
    </UnavailableHoverCard>
  );
}
