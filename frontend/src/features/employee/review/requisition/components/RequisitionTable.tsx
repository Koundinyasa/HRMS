import type {
  RequisitionTableProps,
} from "../types/requisition.types";

import RequisitionEmptyState from "./RequisitionEmptyState";

export default function RequisitionTable({
  requisitions,
  selectedIds,
  currentPage,
  rowsPerPage,
  onSelectAll,
  onSelect,
}: RequisitionTableProps) {
  const visibleRequisitions = requisitions.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  const allSelected =
    requisitions.length > 0 &&
    requisitions.every((item) =>
      selectedIds.includes(item.id)
    );

  return (
    <div className="w-full space-y-3 font-[Urbanist]">
      <div className="space-y-3 lg:hidden">
        <label className="flex items-center gap-2 rounded-md bg-[#d5e8f5] px-3 py-3 text-[15px] font-medium text-[#17243a]">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={onSelectAll}
            aria-label="Select all requisitions"
            className="h-4 w-4 cursor-pointer accent-sky-500"
          />
          Select all
        </label>

        {requisitions.length === 0 ? (
          <RequisitionEmptyState />
        ) : (
          visibleRequisitions.map((item) => (
            <div
              key={`card-${item.id}`}
              className="rounded-md border border-black bg-white p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-slate-900">{item.employeeName}</p>
                  <p className="text-xs text-slate-500">{item.employeeId}</p>
                </div>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(item.id)}
                  onChange={() => onSelect(item.id)}
                  aria-label={`Select ${item.employeeName}`}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-sky-500"
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Leave</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{item.leaveName}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">From Date</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{item.date}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">To Date</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{item.toDate || item.date}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Days</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{item.days}</p>
            </div>
                <div className="col-span-2 min-w-0">
                  <p className="text-[11px] uppercase tracking-wide text-slate-500">Reason</p>
                  <p className="mt-0.5 break-words text-sm text-slate-800">{item.reason}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-md font-[Urbanist] lg:block">
        <table className="w-full min-w-[850px] table-fixed border-separate border-spacing-0 font-[Urbanist]">
          <thead>
            <tr className="h-[67px] bg-[#d5e8f5] text-left text-[15px] font-medium text-[#17243a] font-[Urbanist]">
              <th className="w-[14%] px-3 font-medium font-[Urbanist]">
                Employee Id
              </th>

              <th className="w-[21%] px-3 font-medium font-[Urbanist]">
                Employee Name
              </th>

              <th className="w-[15%] px-3 font-medium font-[Urbanist]">
                Leave Name
              </th>

              <th className="w-[11%] px-3 font-medium font-[Urbanist]">
                From Date
              </th>

              <th className="w-[11%] px-3 font-medium font-[Urbanist]">
                To Date
              </th>

              <th className="w-[7%] px-3 font-medium font-[Urbanist]">
                Days
              </th>

              <th className="w-[16.5%] px-3 font-medium font-[Urbanist]">
                Reason
              </th>

              <th className="w-[4.5%] px-3 text-center font-[Urbanist]">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onSelectAll}
                  aria-label="Select all requisitions"
                  className="h-4 w-4 cursor-pointer accent-sky-500 font-[Urbanist]"
                />
              </th>
            </tr>
          </thead>
        </table>
      </div>

      <div className="hidden overflow-x-auto rounded-md border border-black bg-white font-[Urbanist] lg:block">
        {requisitions.length === 0 ? (
          <RequisitionEmptyState />
        ) : (
          <table className="w-full min-w-[850px] table-fixed border-collapse font-[Urbanist]">
            <tbody>
              {visibleRequisitions.map((item) => (
                <tr
                  key={item.id}
                  className="h-14 border-b border-black text-sm text-slate-700 hover:bg-slate-50 font-[Urbanist]"
                >
                  <td className="w-[14%] px-3 font-[Urbanist]">
                    {item.employeeId}
                  </td>

                  <td className="w-[21%] px-3 font-[Urbanist]">
                    {item.employeeName}
                  </td>

                  <td className="w-[15%] px-3 font-[Urbanist]">
                    {item.leaveName}
                  </td>

                  <td className="w-[11%] px-3 font-[Urbanist]">
                    {item.date}
                  </td>

                  <td className="w-[11%] px-3 font-[Urbanist]">
                    {item.toDate || item.date}
                  </td>

                  <td className="w-[7%] px-3 font-[Urbanist]">
                    {item.days}
                  </td>

                  <td className="w-[16.5%] truncate px-3 font-[Urbanist]">
                    {item.reason}
                  </td>

                  <td className="w-[4.5%] px-3 text-center font-[Urbanist]">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => onSelect(item.id)}
                      aria-label={`Select ${item.employeeName}`}
                      className="h-4 w-4 cursor-pointer accent-sky-500 font-[Urbanist]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}