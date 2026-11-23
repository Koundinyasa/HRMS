import type { ResignationRequest } from "../types/resignationRequest.types";

interface ResignationRequestTableProps {
  requests: ResignationRequest[];
  selectedIds: Array<string | number>;
  currentPage: number;
  rowsPerPage: number;
  onToggle: (id: string | number) => void;
  onToggleAll: () => void;
  onView: (request: ResignationRequest) => void;
}

const getStatusClass = (status: string) => {
  switch (status?.toUpperCase()) {
    case "APPROVED":
      return "bg-green-100 text-green-600";

    case "REJECTED":
      return "bg-red-100 text-red-600";

    case "CANCELLED":
      return "bg-gray-100 text-gray-600";

    default:
      return "bg-orange-100 text-orange-600";
  }
};

const formatDate = (date?: string) => {
  if (!date) {
    return "-";
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString("en-GB");
};

const ResignationRequestTable = ({
  requests,
  selectedIds,
  currentPage,
  rowsPerPage,
  onToggle,
  onToggleAll,
  onView,
}: ResignationRequestTableProps) => {
  const allSelected =
    requests.length > 0 &&
    requests.every((request) => selectedIds.includes(request.id));
  const visibleRequests = requests.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <>
    <div className="space-y-3 lg:hidden">
      <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#d8ebf8] px-3 py-3 text-sm font-semibold text-[#0b315d]">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={onToggleAll}
          className="h-4 w-4 cursor-pointer accent-blue-600"
        />
        Select all
      </label>

      {requests.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-400">
          No resignation requests found
        </div>
      ) : (
        visibleRequests.map((request) => (
          <div
            key={`card-${request.id}`}
            className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onView(request)}
                className="min-w-0 break-all text-left text-sm font-semibold text-blue-600 hover:underline"
              >
                {request.requestId || request.id}
              </button>
              <input
                type="checkbox"
                checked={selectedIds.includes(request.id)}
                onChange={() => onToggle(request.id)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Employee</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{request.employeeName || "-"}</p>
            </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-slate-500">Status</p>
                <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(request.status)}`}>
                  {request.status || "Pending"}
                </span>
              </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Resignation Date</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{formatDate(request.resignationDate)}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Last Working Date</p>
              <p className="mt-0.5 break-words text-sm text-slate-800">{formatDate(request.lastWorkingDate)}</p>
            </div>
              <div className="col-span-2 min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-slate-500">Reason</p>
                <p className="mt-0.5 break-words text-sm text-slate-800">{request.reason || "-"}</p>
              </div>
            </div>
          </div>
        ))
      )}
    </div>

    <div className="hidden w-full overflow-hidden rounded-lg border border-slate-200 bg-white lg:block">
      <div className="overflow-x-auto">
        <table className="min-w-[1050px] w-full border-collapse">
          <thead>
            <tr className="bg-[#d8ebf8] text-left">
              <th className="px-4 py-4 text-sm font-semibold text-[#0b315d]">
                Request ID
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-[#0b315d]">
                Employee Name
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-[#0b315d]">
                Resignation Date
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-[#0b315d]">
                Last Working Date
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-[#0b315d]">
                Reason
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-[#0b315d]">
                Status
              </th>

              <th className="w-[55px] px-4 py-4 text-center">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleAll}
                  className="h-4 w-4 cursor-pointer accent-blue-600"
                />
              </th>
            </tr>
          </thead>

          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="h-[115px] px-4 text-center text-sm text-slate-400"
                >
                  No resignation requests found
                </td>
              </tr>
            ) : (
              visibleRequests.map((request) => {
                const isSelected = selectedIds.includes(request.id);

                return (
                  <tr
                    key={request.id}
                    className="border-t border-slate-100 transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-4 text-sm text-slate-700">
                      <button
                        type="button"
                        onClick={() => onView(request)}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {request.requestId || request.id}
                      </button>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-700">
                      {request.employeeName || "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-700">
                      {formatDate(request.resignationDate)}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-700">
                      {formatDate(request.lastWorkingDate)}
                    </td>

                    <td
                      className="max-w-[280px] truncate px-4 py-4 text-sm text-slate-700"
                      title={request.reason}
                    >
                      {request.reason || "-"}
                    </td>

                    <td className="px-4 py-4 text-sm">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                          request.status,
                        )}`}
                      >
                        {request.status || "Pending"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggle(request.id)}
                        className="h-4 w-4 cursor-pointer accent-blue-600"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
};

export default ResignationRequestTable;